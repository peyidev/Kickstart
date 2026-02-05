// ── Shared Types ─────────────────────────────────────
// These types are used by both the API and the frontend.

export interface User {
  id: number;
  email: string;
  name: string;
  role: "admin" | "user";
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface JobTriggerRequest {
  jobName: string;
  data?: Record<string, unknown>;
}

// ── AI Types ─────────────────────────────────────────

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiChatRequest {
  messages: AiMessage[];
  provider?: "openai" | "anthropic";
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AiChatResponse {
  content: string;
  provider: string;
  model: string;
  tokens: number;
}

export interface AiProvidersResponse {
  providers: string[];
  defaults: {
    provider: string;
    model: string;
    systemPrompt: string;
  };
}
