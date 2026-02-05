import { createContext } from "preact";
import { useState, useEffect, useContext, useCallback } from "preact/hooks";
import { api } from "../lib/api";
import type { User, ApiResponse, AuthResponse } from "@kickstart/shared";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
});

export function useAuthProvider(): AuthContextValue {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const token = api.getToken();
    if (token) {
      api
        .get<ApiResponse<User>>("/api/auth/me")
        .then((res) => {
          if (res.data) setUser(res.data);
        })
        .catch(() => {
          api.setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<ApiResponse<AuthResponse>>("/api/auth/login", { email, password });
    if (res.data) {
      api.setToken(res.data.token);
      setUser(res.data.user);
    }
  }, []);

  const register = useCallback(async (email: string, password: string, name: string) => {
    const res = await api.post<ApiResponse<AuthResponse>>("/api/auth/register", { email, password, name });
    if (res.data) {
      api.setToken(res.data.token);
      setUser(res.data.user);
    }
  }, []);

  const logout = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  return { user, loading, login, register, logout };
}

export function useAuth() {
  return useContext(AuthContext);
}
