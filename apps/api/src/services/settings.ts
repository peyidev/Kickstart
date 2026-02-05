import { db } from "../lib/db.js";
import { encrypt, decrypt } from "../lib/crypto.js";

/**
 * Settings service — read/write system configuration stored in the DB.
 * Sensitive values (API keys) are encrypted at rest.
 */
export const settingsService = {
  /** Get a setting by key. Decrypts if needed. */
  async get(key: string): Promise<string | null> {
    const setting = await db.setting.findUnique({ where: { key } });
    if (!setting) return null;
    return setting.encrypted ? decrypt(setting.value) : setting.value;
  },

  /** Set a setting. Encrypts if sensitive. */
  async set(key: string, value: string, options?: { encrypted?: boolean; group?: string }) {
    const encrypted = options?.encrypted ?? false;
    const storedValue = encrypted ? encrypt(value) : value;

    return db.setting.upsert({
      where: { key },
      update: { value: storedValue, encrypted, group: options?.group },
      create: { key, value: storedValue, encrypted, group: options?.group ?? "general" },
    });
  },

  /** Delete a setting. */
  async delete(key: string) {
    return db.setting.delete({ where: { key } }).catch(() => null);
  },

  /** Get all settings in a group. Decrypts sensitive values. */
  async getGroup(group: string): Promise<Record<string, string>> {
    const settings = await db.setting.findMany({ where: { group } });
    const result: Record<string, string> = {};
    for (const s of settings) {
      result[s.key] = s.encrypted ? decrypt(s.value) : s.value;
    }
    return result;
  },

  /** Get all settings (for admin display). Masks encrypted values. */
  async getAll(): Promise<Array<{ key: string; value: string; encrypted: boolean; group: string }>> {
    const settings = await db.setting.findMany({ orderBy: { group: "asc" } });
    return settings.map((s) => ({
      key: s.key,
      value: s.encrypted ? "••••••••" : s.value,
      encrypted: s.encrypted,
      group: s.group,
    }));
  },
};

// ── Well-known setting keys ──────────────────────────
export const SETTING_KEYS = {
  // AI providers
  OPENAI_API_KEY: "ai.openai_api_key",
  OPENAI_MODEL: "ai.openai_model",
  ANTHROPIC_API_KEY: "ai.anthropic_api_key",
  ANTHROPIC_MODEL: "ai.anthropic_model",
  AI_DEFAULT_PROVIDER: "ai.default_provider",

  // Rate limits per role
  AI_RATE_LIMIT_ADMIN: "ai.rate_limit_admin",   // requests per hour
  AI_RATE_LIMIT_USER: "ai.rate_limit_user",     // requests per hour
  AI_SYSTEM_PROMPT: "ai.system_prompt",          // default system prompt
} as const;
