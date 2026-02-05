import { settingsService, SETTING_KEYS } from "./settings.js";
import { db } from "../lib/db.js";

// ── Types ────────────────────────────────────────────

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiCompletionOptions {
  provider?: "openai" | "anthropic";
  model?: string;
  messages: AiMessage[];
  maxTokens?: number;
  temperature?: number;
  stream?: boolean;
}

export interface AiCompletionResult {
  content: string;
  provider: string;
  model: string;
  tokens: number;
}

// ── Provider Implementations ─────────────────────────

async function callOpenAI(
  apiKey: string,
  model: string,
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number }
): Promise<AiCompletionResult> {
  // Only include optional params if explicitly set — some models reject defaults
  const body: Record<string, unknown> = { model, messages };
  if (options.maxTokens) body.max_completion_tokens = options.maxTokens;
  if (options.temperature !== undefined) body.temperature = options.temperature;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`OpenAI error: ${(err as any)?.error?.message || response.statusText}`);
  }

  const data = (await response.json()) as any;
  return {
    content: data.choices[0].message.content,
    provider: "openai",
    model,
    tokens: data.usage?.total_tokens ?? 0,
  };
}

async function callAnthropic(
  apiKey: string,
  model: string,
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number }
): Promise<AiCompletionResult> {
  // Anthropic separates system prompt from messages
  const systemMsg = messages.find((m) => m.role === "system");
  const chatMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));

  const body: Record<string, unknown> = {
    model,
    messages: chatMessages,
    max_tokens: options.maxTokens ?? 2048,
    temperature: options.temperature ?? 0.7,
  };

  if (systemMsg) {
    body.system = systemMsg.content;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`Anthropic error: ${(err as any)?.error?.message || response.statusText}`);
  }

  const data = (await response.json()) as any;
  return {
    content: data.content[0].text,
    provider: "anthropic",
    model,
    tokens: (data.usage?.input_tokens ?? 0) + (data.usage?.output_tokens ?? 0),
  };
}

// ── Streaming Implementations ────────────────────────

async function* streamOpenAI(
  apiKey: string,
  model: string,
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number }
): AsyncGenerator<string> {
  // Only include optional params if explicitly set — some models reject defaults
  const body: Record<string, unknown> = { model, messages, stream: true };
  if (options.maxTokens) body.max_completion_tokens = options.maxTokens;
  if (options.temperature !== undefined) body.temperature = options.temperature;

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`OpenAI error: ${(err as any)?.error?.message || response.statusText}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ") && line !== "data: [DONE]") {
        try {
          const json = JSON.parse(line.slice(6));
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) yield delta;
        } catch {}
      }
    }
  }
}

async function* streamAnthropic(
  apiKey: string,
  model: string,
  messages: AiMessage[],
  options: { maxTokens?: number; temperature?: number }
): AsyncGenerator<string> {
  const systemMsg = messages.find((m) => m.role === "system");
  const chatMessages = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));

  const body: Record<string, unknown> = {
    model,
    messages: chatMessages,
    max_tokens: options.maxTokens ?? 2048,
    temperature: options.temperature ?? 0.7,
    stream: true,
  };

  if (systemMsg) {
    body.system = systemMsg.content;
  }

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(`Anthropic error: ${(err as any)?.error?.message || response.statusText}`);
  }

  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        try {
          const json = JSON.parse(line.slice(6));
          if (json.type === "content_block_delta") {
            yield json.delta?.text || "";
          }
        } catch {}
      }
    }
  }
}

// ── Main AI Service ──────────────────────────────────

export const aiService = {
  /** Get available providers (those with API keys configured). */
  async getAvailableProviders(): Promise<string[]> {
    const providers: string[] = [];
    if (await settingsService.get(SETTING_KEYS.OPENAI_API_KEY)) providers.push("openai");
    if (await settingsService.get(SETTING_KEYS.ANTHROPIC_API_KEY)) providers.push("anthropic");
    return providers;
  },

  /** Get the default provider + model from settings. */
  async getDefaults(): Promise<{ provider: string; model: string; systemPrompt: string }> {
    const provider = (await settingsService.get(SETTING_KEYS.AI_DEFAULT_PROVIDER)) || "openai";
    let model: string;

    if (provider === "anthropic") {
      model = (await settingsService.get(SETTING_KEYS.ANTHROPIC_MODEL)) || "claude-sonnet-4-5-20250929";
    } else {
      model = (await settingsService.get(SETTING_KEYS.OPENAI_MODEL)) || "gpt-4o-mini";
    }

    const systemPrompt =
      (await settingsService.get(SETTING_KEYS.AI_SYSTEM_PROMPT)) ||
      "You are a helpful assistant.";

    return { provider, model, systemPrompt };
  },

  /** Non-streaming completion. */
  async complete(options: AiCompletionOptions): Promise<AiCompletionResult> {
    const defaults = await this.getDefaults();
    const provider = options.provider || defaults.provider;
    const model = options.model || defaults.model;

    const apiKey =
      provider === "anthropic"
        ? await settingsService.get(SETTING_KEYS.ANTHROPIC_API_KEY)
        : await settingsService.get(SETTING_KEYS.OPENAI_API_KEY);

    if (!apiKey) {
      throw new Error(`No API key configured for provider: ${provider}. Set it in Admin > Settings.`);
    }

    const callOptions = { maxTokens: options.maxTokens, temperature: options.temperature };

    if (provider === "anthropic") {
      return callAnthropic(apiKey, model, options.messages, callOptions);
    }
    return callOpenAI(apiKey, model, options.messages, callOptions);
  },

  /** Streaming completion — returns an async generator of text chunks. */
  async stream(options: AiCompletionOptions): Promise<AsyncGenerator<string>> {
    const defaults = await this.getDefaults();
    const provider = options.provider || defaults.provider;
    const model = options.model || defaults.model;

    const apiKey =
      provider === "anthropic"
        ? await settingsService.get(SETTING_KEYS.ANTHROPIC_API_KEY)
        : await settingsService.get(SETTING_KEYS.OPENAI_API_KEY);

    if (!apiKey) {
      throw new Error(`No API key configured for provider: ${provider}. Set it in Admin > Settings.`);
    }

    const callOptions = { maxTokens: options.maxTokens, temperature: options.temperature };

    if (provider === "anthropic") {
      return streamAnthropic(apiKey, model, options.messages, callOptions);
    }
    return streamOpenAI(apiKey, model, options.messages, callOptions);
  },

  /** Check rate limit for a user role. Returns true if allowed. */
  async checkRateLimit(userId: number, role: string): Promise<boolean> {
    const limitKey = role === "admin" ? SETTING_KEYS.AI_RATE_LIMIT_ADMIN : SETTING_KEYS.AI_RATE_LIMIT_USER;
    const limitStr = await settingsService.get(limitKey);
    const limit = parseInt(limitStr || (role === "admin" ? "100" : "20"));

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await db.aiChat.count({
      where: { userId, createdAt: { gte: oneHourAgo } },
    });

    return recentCount < limit;
  },

  /** Save a conversation to the database. */
  async saveChat(
    userId: number,
    provider: string,
    model: string,
    messages: AiMessage[],
    tokens: number
  ) {
    const firstUserMsg = messages.find((m) => m.role === "user");
    const title = firstUserMsg?.content.slice(0, 100) || "Untitled";

    return db.aiChat.create({
      data: { userId, provider, model, messages, title, tokens },
    });
  },
};
