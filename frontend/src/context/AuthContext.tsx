"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { fetchApi } from "@/lib/api";

export interface WebUser {
  id: number;
  email: string;
  firstname?: string | null;
  lastname?: string | null;
  tel?: string | null;
  bio?: string | null;
  avatar_ref?: string | null;
  role: string;
  is_phone_verified?: boolean;
  is_platform_admin?: boolean;
}

interface AuthContextType {
  user: WebUser | null;
  isLoggedIn: boolean;
  isStaff: boolean;
  isLoading: boolean;
  refreshUser: () => Promise<void>;
  setUser: (u: WebUser | null) => void;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isLoggedIn: false,
  isStaff: false,
  isLoading: true,
  refreshUser: async () => {},
  setUser: () => {},
  logout: async () => {},
  deleteAccount: async () => false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<WebUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await fetchApi<WebUser>("/v1/auth/me");
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await fetchApi<WebUser>("/v1/auth/me");
        if (active) setUser(data);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetchApi("/v1/auth/logout", { method: "POST" });
    } catch {
      // Ignore network error on logout
    } finally {
      setUser(null);
    }
  }, []);

  const deleteAccount = useCallback(async (): Promise<boolean> => {
    try {
      await fetchApi("/v1/auth/me", { method: "DELETE" });
      setUser(null);
      return true;
    } catch {
      return false;
    }
  }, []);

  const roleLower = (user?.role || "").toLowerCase();
  const isStaff =
    user?.is_platform_admin === true ||
    ["super_admin", "admin", "redacteur"].includes(roleLower);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: Boolean(user),
        isStaff,
        isLoading,
        refreshUser,
        setUser,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
