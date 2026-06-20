import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OpenRouterProvider } from "@/features/ai/providers/openrouter.provider";

const originalEnv = process.env;

describe("OpenRouterProvider", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    process.env = {
      ...originalEnv,
      OPENROUTER_API_KEY: "test-openrouter-key",
      OPENROUTER_BASE_URL: "https://openrouter.ai/api/v1",
      NEXT_PUBLIC_APP_URL: "https://kairos.example.com",
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    process.env = originalEnv;
  });

  it("builds a valid OpenRouter chat completion request", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        model: "qwen/qwen3-8b:free",
        choices: [{ message: { content: "Study arrays with one example." } }],
        usage: { total_tokens: 42 },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const provider = new OpenRouterProvider({ taskType: "friendly_revision" });
    const result = await provider.generateResponse({
      systemPrompt: "system",
      userPrompt: "revise arrays",
      context: "note excerpt",
      temperature: 0.3,
      maxTokens: 1200,
    });

    expect(result.provider).toBe("openrouter");
    expect(result.tokensUsed).toBe(42);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://openrouter.ai/api/v1/chat/completions",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-openrouter-key",
          "HTTP-Referer": "https://kairos.example.com",
          "X-Title": "Kairos LearnOS",
        }),
      }),
    );

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.model).toBe("qwen/qwen3-8b:free");
    expect(body.max_tokens).toBe(1200);
    expect(body.messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ role: "system", content: "system" }),
        expect.objectContaining({ role: "user", content: "revise arrays" }),
      ]),
    );
  });

  it("disables safely when the API key is missing", async () => {
    process.env.OPENROUTER_API_KEY = "";
    const provider = new OpenRouterProvider({ taskType: "general_chat" });

    await expect(
      provider.generateResponse({
        systemPrompt: "system",
        userPrompt: "hello",
      }),
    ).rejects.toThrow("OpenRouter is not configured");
  });

  it("selects a reasoning model for challenge evaluation", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: "score: 80" } }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await new OpenRouterProvider({ taskType: "challenge_evaluation" }).generateResponse({
      systemPrompt: "system",
      userPrompt: "evaluate",
    });

    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.model).toContain("deepseek");
  });

  it("retries once when JSON output is malformed", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "not-json" } }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "{\"ok\":true}" } }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const result = await new OpenRouterProvider({ taskType: "challenge_generation" }).generateResponse(
      {
        systemPrompt: "system",
        userPrompt: "make JSON challenge",
        responseFormat: "json",
      },
    );

    expect(result.text).toBe("{\"ok\":true}");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
