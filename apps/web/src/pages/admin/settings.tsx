import { useState, useEffect } from "preact/hooks";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { api } from "../../lib/api";

interface Setting {
  key: string;
  value: string;
  encrypted: boolean;
  group: string;
}

// Pre-defined AI settings for easy configuration
const AI_SETTINGS = [
  { key: "ai.default_provider", label: "Default Provider", placeholder: "openai or anthropic", encrypted: false, group: "ai" },
  { key: "ai.openai_api_key", label: "OpenAI API Key", placeholder: "sk-...", encrypted: true, group: "ai" },
  { key: "ai.openai_model", label: "OpenAI Model", placeholder: "gpt-4o-mini", encrypted: false, group: "ai" },
  { key: "ai.anthropic_api_key", label: "Anthropic API Key", placeholder: "sk-ant-...", encrypted: true, group: "ai" },
  { key: "ai.anthropic_model", label: "Anthropic Model", placeholder: "claude-sonnet-4-5-20250929", encrypted: false, group: "ai" },
  { key: "ai.system_prompt", label: "Default System Prompt", placeholder: "You are a helpful assistant.", encrypted: false, group: "ai" },
  { key: "ai.rate_limit_admin", label: "Rate Limit (Admin, per hour)", placeholder: "100", encrypted: false, group: "ai" },
  { key: "ai.rate_limit_user", label: "Rate Limit (User, per hour)", placeholder: "20", encrypted: false, group: "ai" },
];

export function SettingsPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const res = await api.get<{ success: boolean; data: Setting[] }>("/api/settings");
      if (res.data) {
        setSettings(res.data);
        // Pre-fill values for non-encrypted settings
        const vals: Record<string, string> = {};
        for (const s of res.data) {
          vals[s.key] = s.encrypted ? "" : s.value;
        }
        setValues(vals);
      }
    } catch {
      // Settings might not exist yet, that's fine
    }
    setLoading(false);
  };

  const saveSetting = async (key: string, encrypted: boolean, group: string) => {
    const value = values[key];
    if (!value && encrypted) return; // Don't save empty encrypted values (would overwrite)

    setSaving(key);
    setMessage("");
    try {
      await api.put("/api/settings", { key, value, encrypted, group });
      setMessage(`Saved "${key}"`);
      if (encrypted) setValues((v) => ({ ...v, [key]: "" })); // Clear the input for security
      loadSettings();
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to save");
    }
    setSaving(null);
  };

  if (loading) return <div class="page-loading">Loading settings...</div>;

  return (
    <div class="page">
      <h1 class="page-title">Settings</h1>
      {message && <div class="alert" style={{ marginBottom: "1rem", background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534" }}>{message}</div>}

      <Card title="AI Configuration">
        <div class="settings-grid">
          {AI_SETTINGS.map((def) => {
            const existing = settings.find((s) => s.key === def.key);
            const isSet = !!existing;

            return (
              <div key={def.key} class="setting-row">
                <div class="setting-info">
                  <label>{def.label}</label>
                  {isSet && def.encrypted && <span class="badge badge-active" style={{ marginLeft: "0.5rem" }}>Set</span>}
                </div>
                <div class="setting-input">
                  <Input
                    type={def.encrypted ? "password" : "text"}
                    placeholder={def.encrypted && isSet ? "••••••• (already set, enter to update)" : def.placeholder}
                    value={values[def.key] || ""}
                    onInput={(e) => setValues({ ...values, [def.key]: (e.target as HTMLInputElement).value })}
                  />
                  <Button
                    size="sm"
                    loading={saving === def.key}
                    onClick={() => saveSetting(def.key, def.encrypted, def.group)}
                    disabled={!values[def.key]}
                  >
                    Save
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="All Settings" class="mt-2">
        {settings.length > 0 ? (
          <table class="table">
            <thead>
              <tr>
                <th>Key</th>
                <th>Value</th>
                <th>Group</th>
                <th>Encrypted</th>
              </tr>
            </thead>
            <tbody>
              {settings.map((s) => (
                <tr key={s.key}>
                  <td><code>{s.key}</code></td>
                  <td>{s.value}</td>
                  <td><span class="badge badge-user">{s.group}</span></td>
                  <td>{s.encrypted ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No settings configured yet. Add AI keys above to get started.</p>
        )}
      </Card>
    </div>
  );
}
