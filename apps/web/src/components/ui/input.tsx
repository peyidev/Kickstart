import type { JSX } from "preact";

interface InputProps extends JSX.HTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, id, ...props }: InputProps) {
  return (
    <div class="form-group">
      {label && <label for={id}>{label}</label>}
      <input id={id} class={`input ${error ? "input-error" : ""}`} {...props} />
      {error && <span class="error-text">{error}</span>}
    </div>
  );
}
