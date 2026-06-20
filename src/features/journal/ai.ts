import { aiModels } from "@/features/ai/gemini";
import { aiWeeklyInsightSchema } from "@/features/journal/validation";

type GeminiGenerateResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

export async function generateWeeklyJournalInsight(context: {
  weekLabel: string;
  studiedTasks: string[];
  avoidedSubjects: string[];
  bestFocusHours: string[];
  lowQualitySessions: string[];
  strongestImprovementArea: string;
  repeatedlyFlaggedConcept: string;
  weeklyWins: string[];
  journalReflections: string[];
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const prompt = `
You are Kairos, a supportive but honest learning reflection coach.
Write a concise weekly insight for a student.
Tone: supportive, honest, concise. No therapy language. No corporate dashboard language.
Use the student's actual study data. If data is missing, say what is missing briefly.

Week: ${context.weekLabel}
Studied tasks: ${context.studiedTasks.join(" | ") || "none"}
Avoided subjects: ${context.avoidedSubjects.join(" | ") || "none detected"}
Best focus hours: ${context.bestFocusHours.join(" | ") || "not enough data"}
Low-quality sessions: ${context.lowQualitySessions.join(" | ") || "none"}
Strongest improvement area: ${context.strongestImprovementArea}
Repeatedly flagged concept: ${context.repeatedlyFlaggedConcept}
Weekly wins: ${context.weeklyWins.join(" | ") || "none yet"}
Journal reflections:
${context.journalReflections.join("\n---\n").slice(0, 5000) || "none"}

Return JSON only:
{
  "summary": "2-4 supportive sentences",
  "avoidedSubjects": ["short labels"],
  "bestFocusHours": ["short labels"],
  "lowQualitySessions": ["specific short observations"],
  "strongestImprovementArea": "one concise observation",
  "repeatedlyFlaggedConcept": "one concise observation",
  "weeklyWins": ["specific wins"],
  "nextAction": "one practical action for tomorrow"
}
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${aiModels.flash}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 1100,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) throw new Error("Gemini weekly insight request failed");
  const body = (await response.json()) as GeminiGenerateResponse;
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini returned an empty weekly insight");
  return aiWeeklyInsightSchema.parse(JSON.parse(raw));
}
