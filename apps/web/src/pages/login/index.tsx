import { useState } from "preact/hooks";
import { useLocation } from "wouter-preact";
import { useAuth } from "../../hooks/use-auth";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

export function LoginPage() {
  const { login, register } = useAuth();
  const [, setLocation] = useLocation();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "", name: "" });

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isRegister) {
        await register(form.email, form.password, form.name);
      } else {
        await login(form.email, form.password);
      }
      setLocation("/admin");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: string) => (e: Event) => {
    setForm({ ...form, [field]: (e.target as HTMLInputElement).value });
  };

  return (
    <div class="login-page">
      <div class="login-container">
        <h1>{isRegister ? "Create Account" : "Sign In"}</h1>
        <p class="login-subtitle">
          {isRegister
            ? "Fill in your details to get started"
            : "Welcome back. Enter your credentials."}
        </p>

        {error && <div class="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <Input
              label="Name"
              id="name"
              type="text"
              placeholder="Your name"
              value={form.name}
              onInput={updateField("name")}
              required
            />
          )}
          <Input
            label="Email"
            id="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onInput={updateField("email")}
            required
          />
          <Input
            label="Password"
            id="password"
            type="password"
            placeholder="Min 6 characters"
            value={form.password}
            onInput={updateField("password")}
            required
          />
          <Button type="submit" loading={loading} style={{ width: "100%", marginTop: "1rem" }}>
            {isRegister ? "Create Account" : "Sign In"}
          </Button>
        </form>

        <p class="login-toggle">
          {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
          <a href="#" onClick={(e) => { e.preventDefault(); setIsRegister(!isRegister); setError(""); }}>
            {isRegister ? "Sign in" : "Create one"}
          </a>
        </p>

        <p class="login-hint">
          Default admin: admin@example.com / admin123
        </p>
      </div>
    </div>
  );
}
