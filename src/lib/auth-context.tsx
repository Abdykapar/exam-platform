"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, ApiError, User } from "./api";

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { firstName: string; lastName: string; email: string; password: string; role: string }) => Promise<void>;
  /** Signs in (or signs up) with a Google ID token. role only applies to new accounts. */
  loginWithGoogle: (credential: string, role?: string) => Promise<void>;
  logout: () => void;
  /** Signs in with a token from elsewhere (guest exam join, password reset). */
  setSession: (token: string, user: User) => void;
  /** Replaces the signed-in user's data, e.g. after confirming the email. */
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("token");
    const restore = stored
      ? api.auth.getMe()
        .then(res => { setToken(stored); setUser(res.data.user); })
        // Only a rejected token logs out; a network error keeps it for the next visit
        .catch(err => { if (err instanceof ApiError && err.status === 401) localStorage.removeItem("token"); })
      : Promise.resolve();
    restore.finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.auth.login({ email, password });
    localStorage.setItem("token", res.token);
    setToken(res.token);
    setUser(res.data.user);
  };

  const register = async (data: Parameters<typeof api.auth.register>[0]) => {
    const res = await api.auth.register(data);
    localStorage.setItem("token", res.token);
    setToken(res.token);
    setUser(res.data.user);
  };

  const loginWithGoogle = async (credential: string, role?: string) => {
    const res = await api.auth.google({ credential, role });
    localStorage.setItem("token", res.token);
    setToken(res.token);
    setUser(res.data.user);
  };

  const setSession = (t: string, u: User) => {
    localStorage.setItem("token", t);
    setToken(t);
    setUser(u);
  };

  const updateUser = (u: User) => setUser(u);

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, loginWithGoogle, logout, setSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
