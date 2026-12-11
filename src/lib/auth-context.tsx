"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, ApiError, type RegisterInput, type User } from "./api";

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  /** Signs in (or signs up) with a Google ID token. role only applies to new accounts. */
  loginWithGoogle: (credential: string, role?: string) => Promise<void>;
  logout: () => void;
  /** Signs in with a token from elsewhere (guest exam join, password reset). */
  setSession: (token: string, user: User) => void;
  /** Replaces the signed-in user's data, e.g. after confirming the email. */
  updateUser: (user: User) => void;
  /** Gets a new token with the user's current role (after joining or creating a school). */
  refreshSession: () => Promise<void>;
}

/** The role inside a JWT, without verifying it (the server does that). */
function tokenRole(token: string): string | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role ?? null;
  } catch {
    return null;
  }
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
        .then(async res => {
          let t = stored;
          // The role changed since the token was issued (e.g. a school approved this user as a
          // teacher): get a token with the new role, or role-protected requests fail with 403
          if (tokenRole(stored) !== res.data.user.role) {
            const fresh = await api.auth.refresh().catch(() => null);
            if (fresh) { t = fresh.token; localStorage.setItem("token", t); }
          }
          setToken(t);
          setUser(res.data.user);
        })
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

  const register = async (data: RegisterInput) => {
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

  const refreshSession = async () => {
    const res = await api.auth.refresh();
    setSession(res.token, res.data.user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, loginWithGoogle, logout, setSession, updateUser, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
