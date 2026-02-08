import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { validateMemberLogin, MemberData } from "@/services/authService";

interface AuthContextType {
  isAuthenticated: boolean;
  user: MemberData | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = "expenseApp_auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MemberData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load saved session on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed);
      } catch (e) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const result = await validateMemberLogin(email, password);
    
    if (result.success && result.member) {
      setUser(result.member);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(result.member));
      return { success: true };
    }
    
    return { success: false, error: result.error };
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
