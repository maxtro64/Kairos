export type AIProviderInput = {
  systemPrompt: string;
  userPrompt: string;
  context?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json";
};

export type AIProviderResult = {
  text: string;
  modelUsed: string;
  provider: string;
  tokensUsed?: number;
};

export interface AIProvider {
  name: string;
  generateResponse(input: AIProviderInput): Promise<AIProviderResult>;
}

export type ProviderId = "qwen" | "deepseek" | "kimi" | "gemini" | "ollama" | "openrouter";
