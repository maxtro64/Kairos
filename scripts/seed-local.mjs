import pg from "pg";

const { Client } = pg;

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://kairos_user:secure_local_password@localhost:5432/kairos?schema=public";

const now = new Date();
const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

const ids = {
  user: "demo_user",
  profile: "demo_profile",
  settings: "demo_settings",
  goal: "demo_goal_ai_engineer",
  roadmap: "demo_roadmap_ai_engineer",
  task: "demo_task_foundations",
  subtask: "demo_subtask_binary_trees",
  focusSession: "demo_focus_session_completed",
  note: "demo_note_binary_trees",
  doubt: "demo_doubt_traversal",
  challenge: "demo_challenge_binary_tree",
  challengeAttempt: "demo_challenge_attempt_binary_tree",
  masteryRecord: "demo_mastery_binary_trees",
  concept: "demo_concept_recursion",
  conceptMastery: "demo_concept_mastery_recursion",
  flashcard: "demo_flashcard_recursion",
  notification: "demo_notification_revision",
  achievement: "demo_achievement_focus_1",
  evidence: "demo_evidence_application",
  snapshot: "demo_understanding_snapshot",
};

async function main() {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      `
      INSERT INTO "User" ("id", "name", "email", "role", "createdAt", "updatedAt")
      VALUES ($1, 'Shivam', 'local-kairos-demo@kairos.dev', 'STUDENT', $2, $2)
      ON CONFLICT ("id") DO UPDATE
      SET "name" = EXCLUDED."name", "email" = EXCLUDED."email", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.user, now],
    );

    await client.query(
      `
      INSERT INTO "Profile" (
        "id", "userId", "onboardingCompleted", "educationLevel",
        "dailyStudyTarget", "mainLearningGoal", "subjects", "currentLevel",
        "deadline", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, true, 'College', 90, 'Become an AI Engineer',
        ARRAY['DSA','Machine Learning','System Design'], 'intermediate', $3, $4, $4)
      ON CONFLICT ("userId") DO UPDATE
      SET "onboardingCompleted" = true,
          "dailyStudyTarget" = EXCLUDED."dailyStudyTarget",
          "mainLearningGoal" = EXCLUDED."mainLearningGoal",
          "subjects" = EXCLUDED."subjects",
          "currentLevel" = EXCLUDED."currentLevel",
          "deadline" = EXCLUDED."deadline",
          "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.profile, ids.user, new Date(now.getTime() + 90 * 86400000), now],
    );

    await client.query(
      `
      INSERT INTO "UserSettings" (
        "id", "userId", "theme", "learningMode", "aiProvider",
        "notificationsEnabled", "emailNotificationsEnabled",
        "revisionRemindersEnabled", "challengeRemindersEnabled", "weeklyReportsEnabled",
        "profilePublic", "activityVisible", "dataSharingEnabled",
        "securityEmailsEnabled", "autoLogoutMinutes", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, 'dark', 'ai_mentor', 'auto', true, false, true, true, true,
        false, false, false, true, 120, $3, $3)
      ON CONFLICT ("userId") DO UPDATE
      SET "theme" = EXCLUDED."theme",
          "learningMode" = EXCLUDED."learningMode",
          "aiProvider" = EXCLUDED."aiProvider",
          "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.settings, ids.user, now],
    );

    await client.query(
      `
      INSERT INTO "Goal" (
        "id", "userId", "title", "description", "subjects", "currentLevel",
        "dailyStudyTarget", "deadline", "status", "progress", "archived",
        "aiRoadmapRequested", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, 'AI Engineer Roadmap', 'Master DSA, ML foundations, and system design with proof-based learning.',
        ARRAY['DSA','Machine Learning','System Design'], 'intermediate', 90, $3,
        'learning', 42, false, false, $4, $4)
      ON CONFLICT ("id") DO UPDATE
      SET "progress" = EXCLUDED."progress", "status" = EXCLUDED."status", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.goal, ids.user, new Date(now.getTime() + 90 * 86400000), now],
    );

    await client.query(
      `
      INSERT INTO "Roadmap" ("id", "goalId", "title", "description", "status", "progress", "order", "createdAt", "updatedAt")
      VALUES ($1, $2, 'Foundations to AI Mastery', 'A proof-driven path through DSA and ML basics.', 'learning', 48, 1, $3, $3)
      ON CONFLICT ("id") DO UPDATE
      SET "progress" = EXCLUDED."progress", "status" = EXCLUDED."status", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.roadmap, ids.goal, now],
    );

    await client.query(
      `
      INSERT INTO "Task" ("id", "roadmapId", "title", "description", "status", "progress", "order", "createdAt", "updatedAt")
      VALUES ($1, $2, 'Tree Algorithms', 'Understand traversal, recursion, and complexity patterns.', 'learning', 55, 1, $3, $3)
      ON CONFLICT ("id") DO UPDATE
      SET "progress" = EXCLUDED."progress", "status" = EXCLUDED."status", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.task, ids.roadmap, now],
    );

    await client.query(
      `
      INSERT INTO "Subtask" ("id", "taskId", "title", "description", "status", "progress", "order", "createdAt", "updatedAt")
      VALUES ($1, $2, 'Binary Tree Traversal', 'Prove preorder, inorder, postorder, and BFS traversal understanding.', 'needs_revision', 61, 1, $3, $3)
      ON CONFLICT ("id") DO UPDATE
      SET "progress" = EXCLUDED."progress", "status" = EXCLUDED."status", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.subtask, ids.task, now],
    );

    await client.query(
      `
      INSERT INTO "FocusSession" (
        "id", "userId", "subtaskId", "status", "startedAt", "endedAt",
        "accumulatedSeconds", "durationSeconds", "quickNote", "qualityRating",
        "confusionFlag", "lastSavedAt", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, 'completed', $4, $5, 2520, 2520,
        'Traversal order is clear, recursion base case still needs proof.', 4, true, $5, $4, $5)
      ON CONFLICT ("id") DO UPDATE
      SET "qualityRating" = EXCLUDED."qualityRating",
          "confusionFlag" = EXCLUDED."confusionFlag",
          "durationSeconds" = EXCLUDED."durationSeconds",
          "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.focusSession, ids.user, ids.subtask, yesterday, new Date(yesterday.getTime() + 2520 * 1000)],
    );

    await client.query(
      `
      INSERT INTO "Note" (
        "id", "userId", "subtaskId", "focusSessionId", "title", "template",
        "contentJson", "contentText", "manualSavedAt", "lastAutosavedAt", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, $4, 'Binary Tree Traversal Notes', 'concept_note',
        $5::jsonb, $6, $7, $7, $7, $7)
      ON CONFLICT ("id") DO UPDATE
      SET "contentJson" = EXCLUDED."contentJson",
          "contentText" = EXCLUDED."contentText",
          "lastAutosavedAt" = EXCLUDED."lastAutosavedAt",
          "updatedAt" = EXCLUDED."updatedAt"
      `,
      [
        ids.note,
        ids.user,
        ids.subtask,
        ids.focusSession,
        JSON.stringify({
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "DFS uses recursion depth; BFS uses a queue by level." }],
            },
          ],
        }),
        "DFS uses recursion depth; BFS uses a queue by level. I still mix up postorder.",
        now,
      ],
    );

    await client.query(
      `
      INSERT INTO "Doubt" (
        "id", "userId", "subtaskId", "focusSessionId", "title", "description",
        "status", "conceptTags", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, $4, 'Why does postorder use left-right-root?',
        'I understand the order mechanically but not when it is useful.', 'open',
        ARRAY['recursion','tree-traversal'], $5, $5)
      ON CONFLICT ("id") DO UPDATE
      SET "status" = EXCLUDED."status", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.doubt, ids.user, ids.subtask, ids.focusSession, now],
    );

    await client.query(
      `
      INSERT INTO "Concept" ("id", "userId", "tag", "label", "description", "createdAt", "updatedAt")
      VALUES ($1, $2, 'recursion', 'Recursion', 'Breaking a problem into smaller self-similar calls.', $3, $3)
      ON CONFLICT ("userId", "tag") DO UPDATE
      SET "label" = EXCLUDED."label", "description" = EXCLUDED."description", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.concept, ids.user, now],
    );

    await client.query(
      `
      INSERT INTO "ConceptSubtask" ("conceptId", "subtaskId", "createdAt")
      VALUES ($1, $2, $3)
      ON CONFLICT ("conceptId", "subtaskId") DO NOTHING
      `,
      [ids.concept, ids.subtask, now],
    );

    await client.query(
      `
      INSERT INTO "ConceptNote" ("conceptId", "noteId", "createdAt")
      VALUES ($1, $2, $3)
      ON CONFLICT ("conceptId", "noteId") DO NOTHING
      `,
      [ids.concept, ids.note, now],
    );

    await client.query(
      `
      INSERT INTO "Challenge" (
        "id", "userId", "subtaskId", "type", "status", "title", "difficulty",
        "concepts", "prompt", "expectedEvidence", "sourceContext", "studentAnswer",
        "score", "confidenceScore", "passed", "feedback", "evidenceGenerated",
        "weakConcepts", "failedAreas", "revisionSuggestion", "beltBefore", "beltAfter",
        "submittedAt", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, 'application', 'passed', 'Apply traversal to a real tree', 3,
        ARRAY['recursion','tree-traversal'],
        'Given a binary tree, explain when BFS is better than DFS and justify the data structure.',
        ARRAY['queue reasoning','tradeoff explanation'], '{}'::jsonb,
        'BFS is better when level order matters because the queue preserves frontier order.',
        82, 76, true, 'Good. Add one edge-case example next time.',
        ARRAY['APPLICATION_EVIDENCE'], ARRAY['postorder'], ARRAY['postorder intuition'],
        'Revise postorder with a deletion/freeing-memory analogy.', 'yellow', 'orange', $4, $5, $5)
      ON CONFLICT ("id") DO UPDATE
      SET "score" = EXCLUDED."score", "confidenceScore" = EXCLUDED."confidenceScore", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.challenge, ids.user, ids.subtask, now, now],
    );

    await client.query(
      `
      INSERT INTO "ChallengeAttempt" (
        "id", "challengeId", "userId", "answer", "score", "confidenceScore",
        "passed", "feedback", "rubricResults", "evidenceGenerated",
        "missingEvidence", "weakConcepts", "antiCheatFlags", "createdAt"
      )
      VALUES ($1, $2, $3, 'BFS uses a queue to process each level before going deeper.',
        82, 76, true, 'Good explanation, but postorder still needs clarity.',
        '{"queue": "pass", "tradeoff": "partial"}'::jsonb,
        ARRAY['APPLICATION_EVIDENCE'], ARRAY['postorder use case'], ARRAY['postorder'],
        ARRAY[]::text[], $4)
      ON CONFLICT ("id") DO UPDATE
      SET "score" = EXCLUDED."score", "confidenceScore" = EXCLUDED."confidenceScore"
      `,
      [ids.challengeAttempt, ids.challenge, ids.user, now],
    );

    await client.query(
      `
      INSERT INTO "MasteryRecord" (
        "id", "userId", "subtaskId", "belt", "recallPassed", "understandingPassed",
        "applicationPassed", "feynmanPassed", "crossSubjectPassed", "retainedPassed",
        "confidenceScore", "retentionScore", "understandingScore", "evidenceCount",
        "lastChallengeAt", "nextVerificationAt", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, 'orange', true, true, true, false, false, false,
        76, 58, 67, 3, $4, $5, $4, $4)
      ON CONFLICT ("userId", "subtaskId") DO UPDATE
      SET "belt" = EXCLUDED."belt",
          "confidenceScore" = EXCLUDED."confidenceScore",
          "retentionScore" = EXCLUDED."retentionScore",
          "understandingScore" = EXCLUDED."understandingScore",
          "evidenceCount" = EXCLUDED."evidenceCount",
          "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.masteryRecord, ids.user, ids.subtask, now, tomorrow],
    );

    await client.query(
      `
      INSERT INTO "MasteryEvidence" (
        "id", "userId", "subtaskId", "conceptId", "challengeId", "type",
        "confidenceContribution", "evidence", "createdAt"
      )
      VALUES ($1, $2, $3, $4, $5, 'APPLICATION_EVIDENCE', 18,
        'Applied BFS vs DFS tradeoff with queue reasoning.', $6)
      ON CONFLICT ("id") DO UPDATE
      SET "confidenceContribution" = EXCLUDED."confidenceContribution", "evidence" = EXCLUDED."evidence"
      `,
      [ids.evidence, ids.user, ids.subtask, ids.concept, ids.challenge, now],
    );

    await client.query(
      `
      INSERT INTO "ConceptMastery" (
        "id", "userId", "conceptId", "confidenceScore", "retentionScore",
        "understandingScore", "challengeSuccessRate", "revisionCount", "sessionCount",
        "lastEvidenceAt", "nextRevisionAt", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, 62, 51, 58, 70, 1, 1, $4, $5, $4, $4)
      ON CONFLICT ("userId", "conceptId") DO UPDATE
      SET "confidenceScore" = EXCLUDED."confidenceScore",
          "retentionScore" = EXCLUDED."retentionScore",
          "understandingScore" = EXCLUDED."understandingScore",
          "nextRevisionAt" = EXCLUDED."nextRevisionAt",
          "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.conceptMastery, ids.user, ids.concept, now, tomorrow],
    );

    await client.query(
      `
      INSERT INTO "UnderstandingSnapshot" ("id", "userId", "subtaskId", "before", "after", "delta", "source", "createdAt")
      VALUES ($1, $2, $3, 3, 7, 4, 'challenge', $4)
      ON CONFLICT ("id") DO UPDATE
      SET "before" = EXCLUDED."before", "after" = EXCLUDED."after", "delta" = EXCLUDED."delta"
      `,
      [ids.snapshot, ids.user, ids.subtask, now],
    );

    await client.query(
      `
      INSERT INTO "Flashcard" (
        "id", "userId", "subtaskId", "conceptId", "front", "back",
        "explanation", "intervalIndex", "nextReviewAt", "reviewCount", "easeScore",
        "createdFromNoteId", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, $4, 'What structure does BFS use?', 'A queue.',
        'The queue keeps nodes in frontier order so levels are processed left-to-right.', 0, $5, 0, 0, $6, $7, $7)
      ON CONFLICT ("id") DO UPDATE
      SET "nextReviewAt" = EXCLUDED."nextReviewAt", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.flashcard, ids.user, ids.subtask, ids.concept, now, ids.note, now],
    );

    await client.query(
      `
      INSERT INTO "Notification" (
        "id", "userId", "type", "channel", "title", "body", "actionHref",
        "dedupeKey", "scheduledFor", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, 'revision_due', 'in_app', 'Revision due: Recursion',
        'Your confidence in Recursion is below strong. Do one active recall pass.',
        '/revision', 'seed:revision-due-recursion', $3, $3, $3)
      ON CONFLICT ("userId", "dedupeKey") DO UPDATE
      SET "title" = EXCLUDED."title", "body" = EXCLUDED."body", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.notification, ids.user, now],
    );

    await client.query(
      `
      INSERT INTO "AchievementBadge" (
        "id", "userId", "badgeKey", "title", "description", "category", "state",
        "currentValue", "targetValue", "progress", "requirementText",
        "unlockedAt", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, 'first_focus_session', 'First Focus Session',
        'Complete your first focused study session.', 'focus', 'unlocked',
        1, 1, 100, 'Complete 1 focus session.', $3, $3, $3)
      ON CONFLICT ("userId", "badgeKey") DO UPDATE
      SET "state" = EXCLUDED."state", "progress" = EXCLUDED."progress", "updatedAt" = EXCLUDED."updatedAt"
      `,
      [ids.achievement, ids.user, now],
    );

    await client.query("COMMIT");
    console.log("Seeded Kairos local demo data.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
