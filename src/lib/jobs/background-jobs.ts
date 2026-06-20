import { Prisma } from "@/generated/prisma/client";
import { generateSmartNotifications } from "@/features/notifications/service";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

export const JOB_TYPES = {
  generateNotifications: "notifications.generate",
} as const;

type JobType = (typeof JOB_TYPES)[keyof typeof JOB_TYPES];

export async function enqueueBackgroundJob(input: {
  type: JobType;
  userId?: string | null;
  payload?: Prisma.InputJsonValue;
  runAt?: Date;
  maxAttempts?: number;
}) {
  return prisma.backgroundJob.create({
    data: {
      type: input.type,
      userId: input.userId ?? null,
      payload: input.payload ?? {},
      runAt: input.runAt ?? new Date(),
      maxAttempts: input.maxAttempts ?? 3,
    },
  });
}

async function executeJob(job: { id: string; type: string; userId: string | null }) {
  if (job.type === JOB_TYPES.generateNotifications) {
    if (!job.userId) throw new Error("Notification job requires userId");
    await generateSmartNotifications(job.userId);
    return;
  }

  throw new Error(`Unknown background job type: ${job.type}`);
}

export async function processDueBackgroundJobs(limit = 25) {
  const jobs = await prisma.backgroundJob.findMany({
    where: {
      status: "queued",
      runAt: { lte: new Date() },
    },
    orderBy: { runAt: "asc" },
    take: limit,
  });

  let completed = 0;
  let failed = 0;

  for (const job of jobs) {
    if (job.attempts >= job.maxAttempts) {
      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { status: "failed", lastError: "Max attempts exhausted" },
      });
      failed += 1;
      continue;
    }

    const locked = await prisma.backgroundJob.updateMany({
      where: { id: job.id, status: "queued" },
      data: {
        status: "running",
        lockedAt: new Date(),
        attempts: { increment: 1 },
      },
    });

    if (locked.count !== 1) continue;

    try {
      await executeJob(job);
      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: { status: "completed", lastError: null },
      });
      completed += 1;
    } catch (error) {
      failed += 1;
      const exhausted = job.attempts + 1 >= job.maxAttempts;
      await prisma.backgroundJob.update({
        where: { id: job.id },
        data: {
          status: exhausted ? "failed" : "queued",
          lastError: error instanceof Error ? error.message.slice(0, 1000) : "Job failed",
          runAt: new Date(Date.now() + Math.min(15, job.attempts + 1) * 60_000),
        },
      });
      logger.error("Background job failed", error, { jobId: job.id, type: job.type });
    }
  }

  return { scanned: jobs.length, completed, failed };
}
