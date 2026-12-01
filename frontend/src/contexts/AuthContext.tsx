import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { REFRESH_STORAGE_KEY, TOKEN_STORAGE_KEY } from "../services/api";
import { focusflowService } from "../services/focusflowService";
import type { TokenResponse, User, UserPreferences } from "../types/focusflow";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  loginWithTokens: (res: TokenResponse) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<UserPreferences>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await focusflowService.getMe();
      setUser(me);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_STORAGE_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const loginWithTokens = useCallback((res: TokenResponse) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
    localStorage.setItem(REFRESH_STORAGE_KEY, res.refresh_token);
    setUser(res.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    setUser(null);
  }, []);

  const updatePreferences = useCallback(async (patch: Partial<UserPreferences>) => {
    const updated = await focusflowService.updatePreferences(patch);
    setUser((prev) => (prev ? { ...prev, preferences: updated } : prev));
    return updated;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, loginWithTokens, logout, refreshUser, updatePreferences }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
