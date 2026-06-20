-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "LearningStatus" AS ENUM ('not_started', 'learning', 'needs_revision', 'challenged', 'mastered', 'flagged');

-- CreateEnum
CREATE TYPE "FocusSessionStatus" AS ENUM ('running', 'paused', 'completed', 'abandoned');

-- CreateEnum
CREATE TYPE "NoteTemplate" AS ENUM ('revision_note', 'problem_solving_note', 'concept_note', 'debug_log');

-- CreateEnum
CREATE TYPE "NoteAssetProvider" AS ENUM ('cloudinary', 'supabase');

-- CreateEnum
CREATE TYPE "RevisionMode" AS ENUM ('quick_refresh', 'guided_revision', 'deep_dive');

-- CreateEnum
CREATE TYPE "RevisionMessageRole" AS ENUM ('user', 'assistant');

-- CreateEnum
CREATE TYPE "ChallengeType" AS ENUM ('recall', 'understanding', 'application', 'cross_subject_connection', 'feynman_explanation', 'retention');

-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('generated', 'submitted', 'passed', 'failed');

-- CreateEnum
CREATE TYPE "MasteryBelt" AS ENUM ('white', 'yellow', 'orange', 'green', 'blue', 'purple', 'red', 'black');

-- CreateEnum
CREATE TYPE "UnderstandingSource" AS ENUM ('self_rating', 'challenge', 'revision');

-- CreateEnum
CREATE TYPE "FlashcardDifficulty" AS ENUM ('easy', 'medium', 'hard', 'forgot');

-- CreateEnum
CREATE TYPE "StudyBlockStatus" AS ENUM ('planned', 'completed', 'skipped');

-- CreateEnum
CREATE TYPE "MilestoneType" AS ENUM ('milestone', 'exam', 'deadline');

-- CreateEnum
CREATE TYPE "JournalEntryType" AS ENUM ('daily', 'weekly');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('revision_due', 'challenge_ready', 'milestone_approaching', 'inactive_2_days', 'weekly_learning_summary', 'confidence_dropped', 'retention_check_ready', 'mastery_verification_ready', 'weak_area_resurfaced');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('in_app', 'email');

-- CreateEnum
CREATE TYPE "BackgroundJobStatus" AS ENUM ('queued', 'running', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "DoubtStatus" AS ENUM ('open', 'resolved', 'archived');

-- CreateEnum
CREATE TYPE "EvidenceType" AS ENUM ('SESSION_EVIDENCE', 'REVISION_EVIDENCE', 'RECALL_EVIDENCE', 'UNDERSTANDING_EVIDENCE', 'RETENTION_EVIDENCE', 'APPLICATION_EVIDENCE', 'FEYNMAN_EVIDENCE', 'CROSS_TOPIC_EVIDENCE');

-- CreateEnum
CREATE TYPE "BadgeState" AS ENUM ('locked', 'in_progress', 'unlocked');

-- CreateEnum
CREATE TYPE "BadgeCategory" AS ENUM ('consistency', 'focus', 'challenges', 'revision', 'concepts', 'special');

-- CreateEnum
CREATE TYPE "ThemePreference" AS ENUM ('dark', 'light', 'system');

-- CreateEnum
CREATE TYPE "LearningMode" AS ENUM ('ai_mentor', 'hybrid', 'self_directed');

-- CreateEnum
CREATE TYPE "AIProviderPreference" AS ENUM ('auto', 'qwen', 'deepseek', 'kimi', 'gemini', 'ollama');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "emailVerified" TIMESTAMP(3),
    "passwordHash" TEXT,
    "image" TEXT,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "educationLevel" TEXT,
    "dailyStudyTarget" INTEGER,
    "mainLearningGoal" TEXT,
    "subjects" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "currentLevel" TEXT,
    "deadline" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSettings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "theme" "ThemePreference" NOT NULL DEFAULT 'dark',
    "learningMode" "LearningMode" NOT NULL DEFAULT 'ai_mentor',
    "aiProvider" "AIProviderPreference" NOT NULL DEFAULT 'auto',
    "notificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "emailNotificationsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "revisionRemindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "challengeRemindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "weeklyReportsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "profilePublic" BOOLEAN NOT NULL DEFAULT false,
    "activityVisible" BOOLEAN NOT NULL DEFAULT false,
    "dataSharingEnabled" BOOLEAN NOT NULL DEFAULT false,
    "securityEmailsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "autoLogoutMinutes" INTEGER NOT NULL DEFAULT 120,
    "accountDeletionRequestedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "subjects" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "currentLevel" TEXT,
    "dailyStudyTarget" INTEGER,
    "deadline" TIMESTAMP(3),
    "status" "LearningStatus" NOT NULL DEFAULT 'not_started',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "aiRoadmapRequested" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Roadmap" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "LearningStatus" NOT NULL DEFAULT 'not_started',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Roadmap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "roadmapId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "LearningStatus" NOT NULL DEFAULT 'not_started',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subtask" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "LearningStatus" NOT NULL DEFAULT 'not_started',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subtask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FocusSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "status" "FocusSessionStatus" NOT NULL DEFAULT 'running',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "pausedAt" TIMESTAMP(3),
    "accumulatedSeconds" INTEGER NOT NULL DEFAULT 0,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "quickNote" TEXT,
    "qualityRating" INTEGER,
    "confusionFlag" BOOLEAN NOT NULL DEFAULT false,
    "lastSavedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FocusSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Note" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "focusSessionId" TEXT,
    "title" TEXT NOT NULL,
    "template" "NoteTemplate" NOT NULL DEFAULT 'concept_note',
    "contentJson" JSONB NOT NULL,
    "contentText" TEXT NOT NULL DEFAULT '',
    "manualSavedAt" TIMESTAMP(3),
    "lastAutosavedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteAsset" (
    "id" TEXT NOT NULL,
    "noteId" TEXT,
    "userId" TEXT NOT NULL,
    "provider" "NoteAssetProvider" NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "fileName" TEXT,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Doubt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "focusSessionId" TEXT,
    "revisionSessionId" TEXT,
    "generatedChallengeId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "DoubtStatus" NOT NULL DEFAULT 'open',
    "conceptTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "resolvedAt" TIMESTAMP(3),
    "sentToRevisionAt" TIMESTAMP(3),
    "challengeGeneratedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Doubt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIRevisionSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "mode" "RevisionMode" NOT NULL,
    "summary" TEXT,
    "conceptTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "analogiesUsed" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "model" TEXT NOT NULL DEFAULT 'gemini-1.5-flash',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIRevisionSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIRevisionMessage" (
    "id" TEXT NOT NULL,
    "revisionSessionId" TEXT NOT NULL,
    "role" "RevisionMessageRole" NOT NULL,
    "content" TEXT NOT NULL,
    "recallQuestion" TEXT,
    "expectedAnswer" TEXT,
    "practiceTask" TEXT,
    "challengeRecommendation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AIRevisionMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Challenge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "type" "ChallengeType" NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'generated',
    "title" TEXT NOT NULL DEFAULT 'Challenge',
    "difficulty" INTEGER NOT NULL DEFAULT 3,
    "concepts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "prompt" TEXT NOT NULL,
    "expectedEvidence" TEXT[],
    "rubric" JSONB,
    "antiCheatSignals" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "idealAnswerOutline" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "minimumPassingScore" INTEGER NOT NULL DEFAULT 70,
    "sourceContext" JSONB NOT NULL,
    "studentAnswer" TEXT,
    "score" INTEGER,
    "confidenceScore" INTEGER,
    "passed" BOOLEAN,
    "feedback" TEXT,
    "evaluationReasoning" TEXT,
    "evidenceGenerated" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "weakConcepts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "failedAreas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "revisionSuggestion" TEXT,
    "retryAllowedAt" TIMESTAMP(3),
    "beltBefore" "MasteryBelt" NOT NULL DEFAULT 'white',
    "beltAfter" "MasteryBelt" NOT NULL DEFAULT 'white',
    "model" TEXT NOT NULL DEFAULT 'gemini-1.5-flash',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChallengeAttempt" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "confidenceScore" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "feedback" TEXT NOT NULL,
    "rubricResults" JSONB,
    "evaluationReasoning" TEXT,
    "evidenceGenerated" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "missingEvidence" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "weakConcepts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "antiCheatFlags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "retryAllowedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChallengeAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasteryRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "belt" "MasteryBelt" NOT NULL DEFAULT 'white',
    "recallPassed" BOOLEAN NOT NULL DEFAULT false,
    "understandingPassed" BOOLEAN NOT NULL DEFAULT false,
    "applicationPassed" BOOLEAN NOT NULL DEFAULT false,
    "feynmanPassed" BOOLEAN NOT NULL DEFAULT false,
    "crossSubjectPassed" BOOLEAN NOT NULL DEFAULT false,
    "retainedPassed" BOOLEAN NOT NULL DEFAULT false,
    "confidenceScore" INTEGER NOT NULL DEFAULT 0,
    "retentionScore" INTEGER NOT NULL DEFAULT 0,
    "understandingScore" INTEGER NOT NULL DEFAULT 0,
    "evidenceCount" INTEGER NOT NULL DEFAULT 0,
    "lastChallengeAt" TIMESTAMP(3),
    "lastRetentionCheckAt" TIMESTAMP(3),
    "nextVerificationAt" TIMESTAMP(3),
    "masteryLockedUntil" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasteryRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasteryEvidence" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT,
    "conceptId" TEXT,
    "challengeId" TEXT,
    "type" "EvidenceType" NOT NULL,
    "confidenceContribution" INTEGER NOT NULL DEFAULT 0,
    "evidence" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasteryEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnderstandingSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "before" INTEGER NOT NULL,
    "after" INTEGER NOT NULL,
    "delta" INTEGER NOT NULL,
    "source" "UnderstandingSource" NOT NULL DEFAULT 'self_rating',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UnderstandingSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Concept" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Concept_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConceptMastery" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conceptId" TEXT NOT NULL,
    "confidenceScore" INTEGER NOT NULL DEFAULT 0,
    "retentionScore" INTEGER NOT NULL DEFAULT 0,
    "understandingScore" INTEGER NOT NULL DEFAULT 0,
    "challengeSuccessRate" INTEGER NOT NULL DEFAULT 0,
    "revisionCount" INTEGER NOT NULL DEFAULT 0,
    "sessionCount" INTEGER NOT NULL DEFAULT 0,
    "lastEvidenceAt" TIMESTAMP(3),
    "nextRevisionAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConceptMastery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConceptNote" (
    "conceptId" TEXT NOT NULL,
    "noteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConceptNote_pkey" PRIMARY KEY ("conceptId","noteId")
);

-- CreateTable
CREATE TABLE "ConceptSubtask" (
    "conceptId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConceptSubtask_pkey" PRIMARY KEY ("conceptId","subtaskId")
);

-- CreateTable
CREATE TABLE "ConceptRoadmap" (
    "conceptId" TEXT NOT NULL,
    "roadmapId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConceptRoadmap_pkey" PRIMARY KEY ("conceptId","roadmapId")
);

-- CreateTable
CREATE TABLE "Flashcard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subtaskId" TEXT NOT NULL,
    "conceptId" TEXT,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "explanation" TEXT,
    "intervalIndex" INTEGER NOT NULL DEFAULT 0,
    "nextReviewAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReviewedAt" TIMESTAMP(3),
    "reviewCount" INTEGER NOT NULL DEFAULT 0,
    "easeScore" INTEGER NOT NULL DEFAULT 0,
    "createdFromNoteId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashcardReview" (
    "id" TEXT NOT NULL,
    "flashcardId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "difficulty" "FlashcardDifficulty" NOT NULL,
    "previousIntervalIndex" INTEGER NOT NULL,
    "nextIntervalIndex" INTEGER NOT NULL,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlashcardReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyBlock" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taskId" TEXT,
    "title" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "startMinutes" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 60,
    "status" "StudyBlockStatus" NOT NULL DEFAULT 'planned',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudyBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Milestone" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "goalId" TEXT,
    "title" TEXT NOT NULL,
    "type" "MilestoneType" NOT NULL DEFAULT 'milestone',
    "dueDate" TIMESTAMP(3) NOT NULL,
    "examMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "JournalEntryType" NOT NULL DEFAULT 'daily',
    "entryDate" TIMESTAMP(3) NOT NULL,
    "moodBefore" INTEGER,
    "moodAfter" INTEGER,
    "problem" TEXT,
    "solution" TEXT,
    "reflection" TEXT,
    "weeklyWins" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "aiInsight" JSONB,
    "linkedTaskIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "linkedSubtaskIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "channel" "NotificationChannel" NOT NULL DEFAULT 'in_app',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "actionHref" TEXT,
    "dedupeKey" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "emailedAt" TIMESTAMP(3),
    "scheduledFor" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AchievementBadge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "badgeKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "BadgeCategory" NOT NULL,
    "state" "BadgeState" NOT NULL DEFAULT 'locked',
    "currentValue" INTEGER NOT NULL DEFAULT 0,
    "targetValue" INTEGER NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "requirementText" TEXT NOT NULL,
    "unlockedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AchievementBadge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiUsageLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "subjectDetected" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "tokensUsed" INTEGER,
    "fallbackUsed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiUsageLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BackgroundJob" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "type" TEXT NOT NULL,
    "status" "BackgroundJobStatus" NOT NULL DEFAULT 'queued',
    "payload" JSONB NOT NULL DEFAULT '{}',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BackgroundJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("provider","providerAccountId")
);

-- CreateTable
CREATE TABLE "Session" (
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationToken_pkey" PRIMARY KEY ("identifier","token")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_userId_key" ON "UserSettings"("userId");

-- CreateIndex
CREATE INDEX "UserSettings_userId_learningMode_idx" ON "UserSettings"("userId", "learningMode");

-- CreateIndex
CREATE INDEX "UserSettings_userId_theme_idx" ON "UserSettings"("userId", "theme");

-- CreateIndex
CREATE INDEX "Goal_userId_archived_idx" ON "Goal"("userId", "archived");

-- CreateIndex
CREATE INDEX "Goal_userId_createdAt_idx" ON "Goal"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Goal_userId_status_archived_idx" ON "Goal"("userId", "status", "archived");

-- CreateIndex
CREATE INDEX "Goal_userId_deadline_idx" ON "Goal"("userId", "deadline");

-- CreateIndex
CREATE INDEX "Roadmap_goalId_order_idx" ON "Roadmap"("goalId", "order");

-- CreateIndex
CREATE INDEX "Roadmap_goalId_status_idx" ON "Roadmap"("goalId", "status");

-- CreateIndex
CREATE INDEX "Task_roadmapId_order_idx" ON "Task"("roadmapId", "order");

-- CreateIndex
CREATE INDEX "Task_roadmapId_status_idx" ON "Task"("roadmapId", "status");

-- CreateIndex
CREATE INDEX "Subtask_taskId_order_idx" ON "Subtask"("taskId", "order");

-- CreateIndex
CREATE INDEX "Subtask_taskId_status_idx" ON "Subtask"("taskId", "status");

-- CreateIndex
CREATE INDEX "Subtask_status_updatedAt_idx" ON "Subtask"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "FocusSession_userId_status_idx" ON "FocusSession"("userId", "status");

-- CreateIndex
CREATE INDEX "FocusSession_userId_startedAt_idx" ON "FocusSession"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "FocusSession_userId_status_startedAt_idx" ON "FocusSession"("userId", "status", "startedAt");

-- CreateIndex
CREATE INDEX "FocusSession_userId_confusionFlag_startedAt_idx" ON "FocusSession"("userId", "confusionFlag", "startedAt");

-- CreateIndex
CREATE INDEX "FocusSession_subtaskId_startedAt_idx" ON "FocusSession"("subtaskId", "startedAt");

-- CreateIndex
CREATE INDEX "Note_userId_updatedAt_idx" ON "Note"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "Note_userId_subtaskId_updatedAt_idx" ON "Note"("userId", "subtaskId", "updatedAt");

-- CreateIndex
CREATE INDEX "Note_userId_template_updatedAt_idx" ON "Note"("userId", "template", "updatedAt");

-- CreateIndex
CREATE INDEX "Note_subtaskId_updatedAt_idx" ON "Note"("subtaskId", "updatedAt");

-- CreateIndex
CREATE INDEX "Note_focusSessionId_idx" ON "Note"("focusSessionId");

-- CreateIndex
CREATE INDEX "NoteAsset_userId_createdAt_idx" ON "NoteAsset"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "NoteAsset_noteId_idx" ON "NoteAsset"("noteId");

-- CreateIndex
CREATE INDEX "Doubt_userId_status_updatedAt_idx" ON "Doubt"("userId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "Doubt_userId_subtaskId_status_idx" ON "Doubt"("userId", "subtaskId", "status");

-- CreateIndex
CREATE INDEX "Doubt_focusSessionId_idx" ON "Doubt"("focusSessionId");

-- CreateIndex
CREATE INDEX "Doubt_generatedChallengeId_idx" ON "Doubt"("generatedChallengeId");

-- CreateIndex
CREATE INDEX "AIRevisionSession_userId_updatedAt_idx" ON "AIRevisionSession"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "AIRevisionSession_userId_completedAt_idx" ON "AIRevisionSession"("userId", "completedAt");

-- CreateIndex
CREATE INDEX "AIRevisionSession_subtaskId_updatedAt_idx" ON "AIRevisionSession"("subtaskId", "updatedAt");

-- CreateIndex
CREATE INDEX "AIRevisionMessage_revisionSessionId_createdAt_idx" ON "AIRevisionMessage"("revisionSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "Challenge_userId_createdAt_idx" ON "Challenge"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Challenge_userId_status_createdAt_idx" ON "Challenge"("userId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Challenge_userId_type_status_createdAt_idx" ON "Challenge"("userId", "type", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Challenge_subtaskId_createdAt_idx" ON "Challenge"("subtaskId", "createdAt");

-- CreateIndex
CREATE INDEX "Challenge_subtaskId_type_passed_idx" ON "Challenge"("subtaskId", "type", "passed");

-- CreateIndex
CREATE INDEX "Challenge_userId_confidenceScore_submittedAt_idx" ON "Challenge"("userId", "confidenceScore", "submittedAt");

-- CreateIndex
CREATE INDEX "ChallengeAttempt_challengeId_createdAt_idx" ON "ChallengeAttempt"("challengeId", "createdAt");

-- CreateIndex
CREATE INDEX "ChallengeAttempt_userId_createdAt_idx" ON "ChallengeAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ChallengeAttempt_userId_confidenceScore_createdAt_idx" ON "ChallengeAttempt"("userId", "confidenceScore", "createdAt");

-- CreateIndex
CREATE INDEX "MasteryRecord_userId_belt_idx" ON "MasteryRecord"("userId", "belt");

-- CreateIndex
CREATE INDEX "MasteryRecord_userId_confidenceScore_idx" ON "MasteryRecord"("userId", "confidenceScore");

-- CreateIndex
CREATE INDEX "MasteryRecord_userId_understandingScore_idx" ON "MasteryRecord"("userId", "understandingScore");

-- CreateIndex
CREATE INDEX "MasteryRecord_userId_nextVerificationAt_idx" ON "MasteryRecord"("userId", "nextVerificationAt");

-- CreateIndex
CREATE INDEX "MasteryRecord_userId_updatedAt_idx" ON "MasteryRecord"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "MasteryRecord_userId_subtaskId_key" ON "MasteryRecord"("userId", "subtaskId");

-- CreateIndex
CREATE INDEX "MasteryEvidence_userId_createdAt_idx" ON "MasteryEvidence"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "MasteryEvidence_userId_type_createdAt_idx" ON "MasteryEvidence"("userId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "MasteryEvidence_subtaskId_createdAt_idx" ON "MasteryEvidence"("subtaskId", "createdAt");

-- CreateIndex
CREATE INDEX "MasteryEvidence_conceptId_createdAt_idx" ON "MasteryEvidence"("conceptId", "createdAt");

-- CreateIndex
CREATE INDEX "MasteryEvidence_challengeId_idx" ON "MasteryEvidence"("challengeId");

-- CreateIndex
CREATE INDEX "UnderstandingSnapshot_userId_createdAt_idx" ON "UnderstandingSnapshot"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UnderstandingSnapshot_userId_source_createdAt_idx" ON "UnderstandingSnapshot"("userId", "source", "createdAt");

-- CreateIndex
CREATE INDEX "UnderstandingSnapshot_subtaskId_createdAt_idx" ON "UnderstandingSnapshot"("subtaskId", "createdAt");

-- CreateIndex
CREATE INDEX "Concept_userId_updatedAt_idx" ON "Concept"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "Concept_userId_label_idx" ON "Concept"("userId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "Concept_userId_tag_key" ON "Concept"("userId", "tag");

-- CreateIndex
CREATE INDEX "ConceptMastery_userId_understandingScore_idx" ON "ConceptMastery"("userId", "understandingScore");

-- CreateIndex
CREATE INDEX "ConceptMastery_userId_nextRevisionAt_idx" ON "ConceptMastery"("userId", "nextRevisionAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConceptMastery_userId_conceptId_key" ON "ConceptMastery"("userId", "conceptId");

-- CreateIndex
CREATE INDEX "ConceptNote_noteId_idx" ON "ConceptNote"("noteId");

-- CreateIndex
CREATE INDEX "ConceptSubtask_subtaskId_idx" ON "ConceptSubtask"("subtaskId");

-- CreateIndex
CREATE INDEX "ConceptRoadmap_roadmapId_idx" ON "ConceptRoadmap"("roadmapId");

-- CreateIndex
CREATE INDEX "Flashcard_userId_nextReviewAt_idx" ON "Flashcard"("userId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "Flashcard_userId_nextReviewAt_intervalIndex_idx" ON "Flashcard"("userId", "nextReviewAt", "intervalIndex");

-- CreateIndex
CREATE INDEX "Flashcard_userId_lastReviewedAt_idx" ON "Flashcard"("userId", "lastReviewedAt");

-- CreateIndex
CREATE INDEX "Flashcard_subtaskId_nextReviewAt_idx" ON "Flashcard"("subtaskId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "Flashcard_conceptId_nextReviewAt_idx" ON "Flashcard"("conceptId", "nextReviewAt");

-- CreateIndex
CREATE INDEX "FlashcardReview_userId_reviewedAt_idx" ON "FlashcardReview"("userId", "reviewedAt");

-- CreateIndex
CREATE INDEX "FlashcardReview_userId_difficulty_reviewedAt_idx" ON "FlashcardReview"("userId", "difficulty", "reviewedAt");

-- CreateIndex
CREATE INDEX "FlashcardReview_flashcardId_reviewedAt_idx" ON "FlashcardReview"("flashcardId", "reviewedAt");

-- CreateIndex
CREATE INDEX "StudyBlock_userId_scheduledDate_idx" ON "StudyBlock"("userId", "scheduledDate");

-- CreateIndex
CREATE INDEX "StudyBlock_userId_status_scheduledDate_idx" ON "StudyBlock"("userId", "status", "scheduledDate");

-- CreateIndex
CREATE INDEX "StudyBlock_taskId_scheduledDate_idx" ON "StudyBlock"("taskId", "scheduledDate");

-- CreateIndex
CREATE INDEX "Milestone_userId_dueDate_idx" ON "Milestone"("userId", "dueDate");

-- CreateIndex
CREATE INDEX "Milestone_goalId_dueDate_idx" ON "Milestone"("goalId", "dueDate");

-- CreateIndex
CREATE INDEX "JournalEntry_userId_entryDate_idx" ON "JournalEntry"("userId", "entryDate");

-- CreateIndex
CREATE INDEX "JournalEntry_userId_type_updatedAt_idx" ON "JournalEntry"("userId", "type", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_userId_type_entryDate_key" ON "JournalEntry"("userId", "type", "entryDate");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_type_scheduledFor_idx" ON "Notification"("userId", "type", "scheduledFor");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_dedupeKey_key" ON "Notification"("userId", "dedupeKey");

-- CreateIndex
CREATE INDEX "AchievementBadge_userId_category_state_idx" ON "AchievementBadge"("userId", "category", "state");

-- CreateIndex
CREATE INDEX "AchievementBadge_userId_state_updatedAt_idx" ON "AchievementBadge"("userId", "state", "updatedAt");

-- CreateIndex
CREATE INDEX "AchievementBadge_badgeKey_idx" ON "AchievementBadge"("badgeKey");

-- CreateIndex
CREATE UNIQUE INDEX "AchievementBadge_userId_badgeKey_key" ON "AchievementBadge"("userId", "badgeKey");

-- CreateIndex
CREATE INDEX "AiUsageLog_userId_createdAt_idx" ON "AiUsageLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AiUsageLog_provider_createdAt_idx" ON "AiUsageLog"("provider", "createdAt");

-- CreateIndex
CREATE INDEX "AiUsageLog_subjectDetected_taskType_createdAt_idx" ON "AiUsageLog"("subjectDetected", "taskType", "createdAt");

-- CreateIndex
CREATE INDEX "BackgroundJob_status_runAt_idx" ON "BackgroundJob"("status", "runAt");

-- CreateIndex
CREATE INDEX "BackgroundJob_type_status_runAt_idx" ON "BackgroundJob"("type", "status", "runAt");

-- CreateIndex
CREATE INDEX "BackgroundJob_userId_status_runAt_idx" ON "BackgroundJob"("userId", "status", "runAt");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSettings" ADD CONSTRAINT "UserSettings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Goal" ADD CONSTRAINT "Goal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Roadmap" ADD CONSTRAINT "Roadmap_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "Roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subtask" ADD CONSTRAINT "Subtask_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Note" ADD CONSTRAINT "Note_focusSessionId_fkey" FOREIGN KEY ("focusSessionId") REFERENCES "FocusSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteAsset" ADD CONSTRAINT "NoteAsset_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "Note"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteAsset" ADD CONSTRAINT "NoteAsset_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doubt" ADD CONSTRAINT "Doubt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doubt" ADD CONSTRAINT "Doubt_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Doubt" ADD CONSTRAINT "Doubt_focusSessionId_fkey" FOREIGN KEY ("focusSessionId") REFERENCES "FocusSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIRevisionSession" ADD CONSTRAINT "AIRevisionSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIRevisionSession" ADD CONSTRAINT "AIRevisionSession_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AIRevisionMessage" ADD CONSTRAINT "AIRevisionMessage_revisionSessionId_fkey" FOREIGN KEY ("revisionSessionId") REFERENCES "AIRevisionSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeAttempt" ADD CONSTRAINT "ChallengeAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeAttempt" ADD CONSTRAINT "ChallengeAttempt_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryRecord" ADD CONSTRAINT "MasteryRecord_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEvidence" ADD CONSTRAINT "MasteryEvidence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEvidence" ADD CONSTRAINT "MasteryEvidence_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEvidence" ADD CONSTRAINT "MasteryEvidence_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEvidence" ADD CONSTRAINT "MasteryEvidence_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnderstandingSnapshot" ADD CONSTRAINT "UnderstandingSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UnderstandingSnapshot" ADD CONSTRAINT "UnderstandingSnapshot_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Concept" ADD CONSTRAINT "Concept_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptMastery" ADD CONSTRAINT "ConceptMastery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptMastery" ADD CONSTRAINT "ConceptMastery_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptNote" ADD CONSTRAINT "ConceptNote_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptNote" ADD CONSTRAINT "ConceptNote_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "Note"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptSubtask" ADD CONSTRAINT "ConceptSubtask_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptSubtask" ADD CONSTRAINT "ConceptSubtask_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptRoadmap" ADD CONSTRAINT "ConceptRoadmap_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConceptRoadmap" ADD CONSTRAINT "ConceptRoadmap_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "Roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_subtaskId_fkey" FOREIGN KEY ("subtaskId") REFERENCES "Subtask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_conceptId_fkey" FOREIGN KEY ("conceptId") REFERENCES "Concept"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_flashcardId_fkey" FOREIGN KEY ("flashcardId") REFERENCES "Flashcard"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyBlock" ADD CONSTRAINT "StudyBlock_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyBlock" ADD CONSTRAINT "StudyBlock_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AchievementBadge" ADD CONSTRAINT "AchievementBadge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiUsageLog" ADD CONSTRAINT "AiUsageLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BackgroundJob" ADD CONSTRAINT "BackgroundJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
