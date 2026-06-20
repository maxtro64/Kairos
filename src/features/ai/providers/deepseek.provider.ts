import { OpenAICompatibleProvider } from "./openai-compatible";

export function createDeepSeekCoderProvider() {
  return new OpenAICompatibleProvider({
    name: "deepseek",
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseUrl: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1",
    model: process.env.DEEPSEEK_CODER_MODEL || "deepseek-coder",
  });
}

export function createDeepSeekReasonerProvider() {
  return new OpenAICompatibleProvider({
    name: "deepseek",
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseUrl: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1",
    model: process.env.DEEPSEEK_REASONER_MODEL || "deepseek-reasoner",
  });
}
