import { aiModels } from "@/features/ai/gemini";
import {
  aiConceptSuggestionSchema,
  aiCrossTopicRevisionSchema,
} from "@/features/concepts/validation";

type GeminiGenerateResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

async function generateJson(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${aiModels.flash}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 900,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) throw new Error("Gemini concept request failed");
  const body = (await response.json()) as GeminiGenerateResponse;
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini returned an empty concept response");
  return JSON.parse(raw) as unknown;
}

export async function suggestConceptTagsFromText(noteTitle: string, contentText: string) {
  const prompt = `
Suggest reusable concept tags from this student note.
Tags should be short, lowercase concept handles without #.
Prefer ideas that could appear across multiple subjects.

Note title: ${noteTitle}
Note text:
${contentText.slice(0, 5000)}

Return JSON:
{ "tags": ["gradient", "chain-rule"] }
`;

  return aiConceptSuggestionSchema.parse(await generateJson(prompt));
}

export async function generateCrossTopicRevision(input: {
  tag: string;
  label: string;
  notes: string[];
  sessions: string[];
  challenges: string[];
  roadmaps: string[];
}) {
  const prompt = `
Create a cross-topic revision for #${input.tag}.
Help the student realize the same idea appears in different forms.
Be concise, personal, and practical.

Context:
${JSON.stringify(input, null, 2)}

Return JSON:
{
  "title": "short title",
  "insight": "main cross-topic insight",
  "connections": ["connection across subjects"],
  "revisionPrompt": "one active recall prompt"
}
`;

  return aiCrossTopicRevisionSchema.parse(await generateJson(prompt));
}
