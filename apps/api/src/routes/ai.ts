import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { authMiddleware } from "../middleware/auth.js";
import { aiService, type AiMessage } from "../services/ai.js";

const ai = new Hono();

// All AI routes require auth (any role — user or admin)
ai.use("/*", authMiddleware);

// ── GET /ai/providers ────────────────────────────────
// Returns available providers (those with keys configured)
ai.get("/providers", async (c) => {
  const providers = await aiService.getAvailableProviders();
  const defaults = await aiService.getDefaults();
  return c.json({ success: true, data: { providers, defaults } });
});

// ── POST /ai/chat ────────────────────────────────────
// Non-streaming chat completion.
// Body: { messages: [{ role, content }], provider?, model?, maxTokens?, temperature? }
ai.post("/chat", async (c) => {
  const user = c.get("user");

  // Rate limit check
  const allowed = await aiService.checkRateLimit(user.userId, user.role);
  if (!allowed) {
    return c.json({ success: false, error: "Rate limit exceeded. Try again later." }, 429);
  }

  const body = await c.req.json();
  const { messages, provider, model, maxTokens, temperature } = body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return c.json({ success: false, error: "messages array is required" }, 400);
  }

  // Prepend system prompt if not already present
  const defaults = await aiService.getDefaults();
  const allMessages: AiMessage[] =
    messages[0]?.role === "system"
      ? messages
      : [{ role: "system", content: defaults.systemPrompt }, ...messages];

  try {
    const result = await aiService.complete({
      provider,
      model,
      messages: allMessages,
      maxTokens,
      temperature,
    });

    // Save conversation
    await aiService.saveChat(user.userId, result.provider, result.model, allMessages, result.tokens);

    return c.json({ success: true, data: result });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AI request failed";
    return c.json({ success: false, error: message }, 500);
  }
});

// ── POST /ai/stream ─────────────────────────────────
// Streaming chat completion via SSE.
// Same body as /ai/chat, but returns a text/event-stream.
ai.post("/stream", async (c) => {
  const user = c.get("user");

  const allowed = await aiService.checkRateLimit(user.userId, user.role);
  if (!allowed) {
    return c.json({ success: false, error: "Rate limit exceeded. Try again later." }, 429);
  }

  const body = await c.req.json();
  const { messages, provider, model, maxTokens, temperature } = body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return c.json({ success: false, error: "messages array is required" }, 400);
  }

  const defaults = await aiService.getDefaults();
  const allMessages: AiMessage[] =
    messages[0]?.role === "system"
      ? messages
      : [{ role: "system", content: defaults.systemPrompt }, ...messages];

  try {
    const generator = await aiService.stream({
      provider,
      model,
      messages: allMessages,
      maxTokens,
      temperature,
      stream: true,
    });

    return streamSSE(c, async (stream) => {
      let fullContent = "";

      for await (const chunk of generator) {
        fullContent += chunk;
        await stream.writeSSE({ data: JSON.stringify({ content: chunk }) });
      }

      // Send done event
      await stream.writeSSE({ data: JSON.stringify({ done: true, content: fullContent }) });

      // Save conversation after streaming completes
      const finalMessages: AiMessage[] = [
        ...allMessages,
        { role: "assistant", content: fullContent },
      ];
      await aiService.saveChat(
        user.userId,
        provider || defaults.provider,
        model || defaults.model,
        finalMessages,
        0 // Token count not available in streaming
      );
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AI request failed";
    return c.json({ success: false, error: message }, 500);
  }
});

// ── GET /ai/history ──────────────────────────────────
// Get the current user's chat history
ai.get("/history", async (c) => {
  const user = c.get("user");
  const { db } = await import("../lib/db.js");

  const chats = await db.aiChat.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      provider: true,
      model: true,
      title: true,
      tokens: true,
      createdAt: true,
    },
  });

  return c.json({ success: true, data: chats });
});

// ── GET /ai/history/:id ─────────────────────────────
// Get a specific chat by ID (only if owned by user)
ai.get("/history/:id", async (c) => {
  const user = c.get("user");
  const id = parseInt(c.req.param("id"));
  const { db } = await import("../lib/db.js");

  const chat = await db.aiChat.findFirst({
    where: { id, userId: user.userId },
  });

  if (!chat) return c.json({ success: false, error: "Chat not found" }, 404);
  return c.json({ success: true, data: chat });
});

export default ai;
