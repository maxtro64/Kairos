import { aiRevisionResponseSchema } from "@/features/ai/validation";

const geminiFlashModel = "gemini-1.5-flash";

type GeminiGenerateResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
};

async function requestGeminiRevision(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${geminiFlashModel}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.55,
          topP: 0.9,
          maxOutputTokens: 1200,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Gemini revision request failed");
  }

  const body = (await response.json()) as GeminiGenerateResponse;
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!raw) {
    throw new Error("Gemini returned an empty response");
  }

  return aiRevisionResponseSchema.parse(JSON.parse(raw));
}

export async function generateGeminiRevision(prompt: string) {
  try {
    return await requestGeminiRevision(prompt);
  } catch (error) {
    if (error instanceof Error && error.message.includes("GEMINI_API_KEY")) {
      throw error;
    }
    return requestGeminiRevision(
      `${prompt}\n\nYour previous response was malformed. Return valid JSON only, matching the exact schema.`,
    );
  }
}

export const aiModels = {
  flash: geminiFlashModel,
  pro: "gemini-1.5-pro",
};
