import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { validateMemberEmail, MemberData } from "@/services/authService";
import { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  isAuthenticated: boolean;
  user: MemberData | null;
  supabaseUser: User | null;
  session: Session | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const MEMBER_STORAGE_KEY = "expenseApp_member";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [memberData, setMemberData] = useState<MemberData | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setSupabaseUser(session?.user ?? null);
        
        // Load member data from storage if we have a session
        if (session?.user) {
          const saved = localStorage.getItem(MEMBER_STORAGE_KEY);
          if (saved) {
            try {
              setMemberData(JSON.parse(saved));
            } catch (e) {
              localStorage.removeItem(MEMBER_STORAGE_KEY);
            }
          }
        } else {
          setMemberData(null);
          localStorage.removeItem(MEMBER_STORAGE_KEY);
        }
        
        setIsLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setSupabaseUser(session?.user ?? null);
      
      if (session?.user) {
        const saved = localStorage.getItem(MEMBER_STORAGE_KEY);
        if (saved) {
          try {
            setMemberData(JSON.parse(saved));
          } catch (e) {
            localStorage.removeItem(MEMBER_STORAGE_KEY);
          }
        }
      }
      
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // First validate against Salesforce
    const memberResult = await validateMemberEmail(email);
    
    if (!memberResult.success || !memberResult.member) {
      return { success: false, error: memberResult.error || "Not a valid WMC member email" };
    }

    // Then authenticate with Supabase
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        return { success: false, error: "Invalid email or password" };
      }
      return { success: false, error: error.message };
    }

    // Save member data
    setMemberData(memberResult.member);
    localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(memberResult.member));
    
    return { success: true };
  };

  const signUp = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // First validate against Salesforce - only WMC members can sign up
    const memberResult = await validateMemberEmail(email);
    
    if (!memberResult.success || !memberResult.member) {
      return { success: false, error: memberResult.error || "Only WMC members can create an account" };
    }

    // Then create account with Supabase
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: redirectUrl,
      },
    });

    if (error) {
      if (error.message.includes("already registered")) {
        return { success: false, error: "An account with this email already exists. Please sign in." };
      }
      return { success: false, error: error.message };
    }

    // Save member data
    setMemberData(memberResult.member);
    localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(memberResult.member));
    
    return { success: true };
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setMemberData(null);
    localStorage.removeItem(MEMBER_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!session && !!memberData,
        user: memberData,
        supabaseUser,
        session,
        isLoading,
        login,
        signUp,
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
