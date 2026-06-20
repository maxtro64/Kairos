"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const onboardingSchema = z.object({
  mainLearningGoal: z.string().trim().min(8).max(220),
  dailyStudyTarget: z.coerce.number().min(1).max(16),
  subjects: z
    .string()
    .trim()
    .min(2)
    .transform((value) =>
      value
        .split(",")
        .map((subject) => subject.trim())
        .filter(Boolean)
        .slice(0, 12),
    ),
  currentLevel: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  deadline: z.string().optional(),
});

export type OnboardingActionState = {
  error?: string;
};

export async function completeOnboardingAction(
  _previousState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const session = await auth();

  if (!session?.user.id) {
    redirect("/login");
  }

  const parsed = onboardingSchema.safeParse({
    mainLearningGoal: formData.get("mainLearningGoal"),
    dailyStudyTarget: formData.get("dailyStudyTarget"),
    subjects: formData.get("subjects"),
    currentLevel: formData.get("currentLevel"),
    deadline: formData.get("deadline"),
  });

  if (!parsed.success) {
    return {
      error:
        "Fill your goal, daily hours, subjects, current level, and an optional deadline.",
    };
  }

  const deadline =
    parsed.data.deadline && parsed.data.deadline.length > 0
      ? new Date(`${parsed.data.deadline}T00:00:00.000Z`)
      : null;

  await prisma.$transaction([
    prisma.profile.upsert({
      where: { userId: session.user.id },
      update: {
        onboardingCompleted: true,
        mainLearningGoal: parsed.data.mainLearningGoal,
        dailyStudyTarget: parsed.data.dailyStudyTarget,
        subjects: parsed.data.subjects,
        currentLevel: parsed.data.currentLevel,
        deadline,
      },
      create: {
        userId: session.user.id,
        onboardingCompleted: true,
        mainLearningGoal: parsed.data.mainLearningGoal,
        dailyStudyTarget: parsed.data.dailyStudyTarget,
        subjects: parsed.data.subjects,
        currentLevel: parsed.data.currentLevel,
        deadline,
      },
    }),
    prisma.goal.create({
      data: {
        userId: session.user.id,
        title: parsed.data.mainLearningGoal,
        description: "Created from Kairos onboarding.",
        subjects: parsed.data.subjects,
        currentLevel: parsed.data.currentLevel,
        dailyStudyTarget: parsed.data.dailyStudyTarget,
        deadline,
      },
    }),
  ]);

  redirect("/dashboard");
}
