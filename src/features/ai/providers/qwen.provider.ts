import { OpenAICompatibleProvider } from "./openai-compatible";

export function createQwenProvider() {
  return new OpenAICompatibleProvider({
    name: "qwen",
    apiKey: process.env.QWEN_API_KEY,
    baseUrl: process.env.QWEN_BASE_URL || "https://dashscope-intl.aliyuncs.com/compatible-mode/v1",
    model: process.env.QWEN_MODEL || "qwen-plus",
  });
}
