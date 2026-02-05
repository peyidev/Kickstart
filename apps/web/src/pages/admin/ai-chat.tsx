import { useState, useRef, useEffect } from "preact/hooks";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { api } from "../../lib/api";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface ProvidersInfo {
  providers: string[];
  defaults: { provider: string; model: string; systemPrompt: string };
}

export function AiChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [providers, setProviders] = useState<ProvidersInfo | null>(null);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get<{ success: boolean; data: ProvidersInfo }>("/api/ai/providers").then((res) => {
      if (res.data) setProviders(res.data);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setError("");
    setLoading(true);
    setStreaming(true);

    // Add placeholder for assistant response
    setMessages([...newMessages, { role: "assistant", content: "" }]);

    try {
      const response = await fetch("/api/ai/stream", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${api.getToken()}`,
        },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "AI request failed");
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data:")) {
            try {
              const json = JSON.parse(line.slice(5).trim());
              if (json.content && !json.done) {
                fullContent += json.content;
                setMessages([...newMessages, { role: "assistant", content: fullContent }]);
              }
            } catch {}
          }
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to get AI response");
      // Remove empty assistant message on error
      setMessages(newMessages);
    } finally {
      setLoading(false);
      setStreaming(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([]);
    setError("");
  };

  const noProviders = providers && providers.providers.length === 0;

  return (
    <div class="page ai-chat-page">
      <div class="page-header">
        <h1 class="page-title">AI Chat</h1>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          {providers && providers.providers.length > 0 && (
            <span class="badge badge-active">{providers.defaults.provider} / {providers.defaults.model}</span>
          )}
          <Button variant="secondary" size="sm" onClick={clearChat}>Clear</Button>
        </div>
      </div>

      {noProviders && (
        <div class="alert alert-error">
          No AI providers configured. Go to <a href="/admin/settings">Settings</a> and add an API key.
        </div>
      )}

      {error && <div class="alert alert-error">{error}</div>}

      <Card class="chat-container">
        <div class="chat-messages">
          {messages.length === 0 && (
            <div class="chat-empty">
              <p>Send a message to start a conversation.</p>
              <p class="text-muted">This uses the AI provider configured in Settings.</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} class={`chat-message chat-${msg.role}`}>
              <div class="chat-role">{msg.role === "user" ? "You" : "AI"}</div>
              <div class="chat-content">{msg.content || (streaming ? "..." : "")}</div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div class="chat-input-area">
          <textarea
            class="chat-input"
            value={input}
            onInput={(e) => setInput((e.target as HTMLTextAreaElement).value)}
            onKeyDown={handleKeyDown}
            placeholder={noProviders ? "Configure an AI provider first..." : "Type a message... (Enter to send, Shift+Enter for newline)"}
            disabled={loading || noProviders}
            rows={2}
          />
          <Button onClick={sendMessage} loading={loading} disabled={!input.trim() || noProviders}>
            Send
          </Button>
        </div>
      </Card>
    </div>
  );
}
