import type { JSX } from "preact";

interface ButtonProps extends JSX.HTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      class={`btn btn-${variant} btn-${size} ${loading ? "btn-loading" : ""}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <span class="spinner-sm" /> : null}
      {children}
    </button>
  );
}
