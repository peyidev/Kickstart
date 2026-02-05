import { useAuth } from "../../hooks/use-auth";
import { useLocation } from "wouter-preact";
import type { ComponentChildren } from "preact";

interface AuthGuardProps {
  children: ComponentChildren;
  requireAdmin?: boolean;
}

export function AuthGuard({ children, requireAdmin = false }: AuthGuardProps) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();

  if (loading) {
    return (
      <div class="loading-screen">
        <div class="spinner" />
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  if (requireAdmin && user.role !== "admin") {
    setLocation("/");
    return null;
  }

  return <>{children}</>;
}
