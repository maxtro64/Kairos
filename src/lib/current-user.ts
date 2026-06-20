import { auth } from "@/auth";
import { isAuthBypassEnabled } from "@/lib/auth-bypass";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";

const LOCAL_BYPASS_EMAIL = "local-kairos-demo@kairos.dev";

async function getLocalBypassUserId() {
  const user = await prisma.user.upsert({
    where: { email: LOCAL_BYPASS_EMAIL },
    create: {
      email: LOCAL_BYPASS_EMAIL,
      name: "Kairos Learner",
      profile: {
        create: {
          onboardingCompleted: true,
          dailyStudyTarget: 90,
          mainLearningGoal: "Explore Kairos locally",
          subjects: ["Learning Systems"],
          currentLevel: "beginner",
        },
      },
      settings: {
        create: {
          theme: "dark",
          learningMode: "ai_mentor",
          aiProvider: "auto",
        },
      },
    },
    update: {},
    select: { id: true },
  });

  return user.id;
}

export async function getCurrentUserId() {
  if (isAuthBypassEnabled()) {
    return getLocalBypassUserId();
  }

  const session = await auth();
  return session?.user.id ?? null;
}

export async function getOptionalCurrentUserId(context: string) {
  try {
    return await getCurrentUserId();
  } catch (error) {
    logger.error(`${context} user resolution failed`, error);
    return null;
  }
}
