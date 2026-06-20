import { OpenAICompatibleProvider } from "./openai-compatible";

export function createKimiProvider() {
  return new OpenAICompatibleProvider({
    name: "kimi",
    apiKey: process.env.KIMI_API_KEY,
    baseUrl: process.env.KIMI_BASE_URL || "https://api.moonshot.ai/v1",
    model: process.env.KIMI_MODEL || "moonshot-v1-32k",
  });
}
