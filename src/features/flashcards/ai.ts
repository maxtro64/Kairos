import { aiModels } from "@/features/ai/gemini";
import { aiFlashcardsSchema } from "@/features/flashcards/validation";

type GeminiGenerateResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

export async function generateFlashcardsFromNote(input: {
  noteTitle: string;
  noteText: string;
  conceptTags: string[];
}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const prompt = `
Generate active-recall flashcards from this student's note.
Make cards concise, useful for spaced repetition, and tied to concepts.
Avoid trivia. Prefer "prove you understand" prompts.

Note title: ${input.noteTitle}
Concept tags: ${input.conceptTags.join(", ") || "none"}
Note text:
${input.noteText.slice(0, 6000)}

Return JSON only:
{
  "cards": [
    {
      "front": "question/prompt",
      "back": "ideal answer",
      "explanation": "brief nuance or common mistake",
      "conceptTag": "optional matching concept tag"
    }
  ]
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
          maxOutputTokens: 1500,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) throw new Error("Gemini flashcard generation failed");
  const body = (await response.json()) as GeminiGenerateResponse;
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini returned empty flashcards");
  return aiFlashcardsSchema.parse(JSON.parse(raw));
}
