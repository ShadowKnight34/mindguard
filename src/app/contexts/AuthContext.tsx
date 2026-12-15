import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import {
  supabase,
  getSession,
  signOut as authSignOut,
  isSupabaseConfigured,
} from '../utils/supabase';

const DEMO_STORAGE_KEY = 'mindguard_demo_mode';

export const DEMO_USER: User = {
  id: 'demo-user-00000000-0000-0000-0000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'demo@mindguard.example',
  email_confirmed_at: new Date().toISOString(),
  phone: '',
  confirmed_at: new Date().toISOString(),
  last_sign_in_at: new Date().toISOString(),
  app_metadata: { provider: 'demo' },
  user_metadata: { name: 'Demo Student' },
  identities: [],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isDemoMode: boolean;
  isConfigured: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return sessionStorage.getItem(DEMO_STORAGE_KEY) === 'true';
  });

  const isConfigured = isSupabaseConfigured();

  useEffect(() => {
    if (isDemoMode) {
      setUser(DEMO_USER);
      setSession(null);
      setLoading(false);
      return;
    }

    if (!supabase) {
      setUser(null);
      setSession(null);
      setLoading(false);
      return;
    }

    getSession()
      .then((initialSession) => {
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isDemoMode]);

  const enterDemoMode = () => {
    sessionStorage.setItem(DEMO_STORAGE_KEY, 'true');
    setIsDemoMode(true);
    setUser(DEMO_USER);
    setSession(null);
  };

  const exitDemoMode = () => {
    sessionStorage.removeItem(DEMO_STORAGE_KEY);
    setIsDemoMode(false);
    setUser(null);
    setSession(null);
  };

  const signOut = async () => {
    if (isDemoMode) {
      exitDemoMode();
      return;
    }
    try {
      await authSignOut();
    } finally {
      setSession(null);
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isDemoMode,
        isConfigured,
        enterDemoMode,
        exitDemoMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
