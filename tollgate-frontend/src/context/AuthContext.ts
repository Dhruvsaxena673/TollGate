import { createContext, createElement, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../lib/api.js";
import type { User } from "../types.js";

interface AuthValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // on first load, ask the server who we are
  useEffect(() => {
    api
      .get("/users/me")
      .then((res) => setUser(res.data.data))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post("/users/login", { email, password });
    setUser(res.data.data.user);
  };

  const logout = async () => {
    await api.post("/users/logout").catch(() => {});
    setUser(null);
  };

  return createElement(AuthContext.Provider, { value: { user, loading, login, logout } }, children);
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};