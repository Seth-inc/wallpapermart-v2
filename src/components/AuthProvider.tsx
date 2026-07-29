"use client";

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { saveAuth, getStoredToken, getStoredUser, clearAuth } from "@/lib/auth";

interface UserData {
  id: number;
  email: string;
  username: string;
  displayName: string | null;
  isAdmin: boolean;
  avatar: string | null;
  bio: string | null;
  totalUploads: number;
  totalDownloads: number;
  createdAt?: string;
}

interface AuthContextType {
  user: UserData | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: { email: string; username: string; password: string; displayName?: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: async () => {},
  refreshUser: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

function getAuthHeaders(): HeadersInit {
  const token = getStoredToken();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const token = getStoredToken();
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/auth/me", {
        credentials: "include",
        headers,
      });
      const data = await res.json();
      if (data.user) {
        setUser(data.user as UserData);
      } else {
        // Try stored user as fallback
        const stored = getStoredUser();
        if (stored && stored.id) {
          setUser(stored as unknown as UserData);
        } else {
          setUser(null);
        }
      }
    } catch {
      const stored = getStoredUser();
      if (stored && stored.id) {
        setUser(stored as unknown as UserData);
      } else {
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || "Login failed" };
      }

      // Save token and user to localStorage
      if (data.token) {
        saveAuth(data.token, data.user);
      }
      setUser(data.user as UserData);
      return { success: true };
    } catch (err) {
      console.error("Login error:", err);
      return { success: false, error: "Connection error. Please try again." };
    }
  };

  const register = async (regData: { email: string; username: string; password: string; displayName?: string }) => {
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(regData),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || "Registration failed" };
      }

      if (data.token) {
        saveAuth(data.token, data.user);
      }
      setUser(data.user as UserData);
      return { success: true };
    } catch {
      return { success: false, error: "Connection error. Please try again." };
    }
  };

  const logout = async () => {
    try {
      const token = getStoredToken();
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        headers,
      });
    } catch {
      // ignore
    }
    clearAuth();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
