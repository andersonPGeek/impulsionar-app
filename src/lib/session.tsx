import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from './supabase';

type SessionState = {
  loading: boolean;
  session: Session | null;
  /** Modo demonstração: sem Supabase configurado, ou o usuário escolheu "explorar sem conta". */
  demo: boolean;
  signedIn: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, password: string) => Promise<string | null>;
  enterDemo: () => void;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      loading,
      session,
      demo,
      signedIn: demo || Boolean(session),
      enterDemo: () => setDemo(true),
      signIn: async (email, password) => {
        if (!supabase) return 'Supabase ainda não configurado. Use "Explorar sem conta".';
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error ? traduzErro(error.message) : null;
      },
      signUp: async (name, email, password) => {
        if (!supabase) return 'Supabase ainda não configurado. Use "Explorar sem conta".';
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name } },
        });
        if (error) return traduzErro(error.message);
        if (!data.session) return 'Conta criada! Confirme o e-mail que enviamos para entrar.';
        return null;
      },
      signOut: async () => {
        setDemo(false);
        if (supabase) await supabase.auth.signOut();
      },
    }),
    [loading, session, demo],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession precisa estar dentro de <SessionProvider>');
  return ctx;
}

function traduzErro(msg: string) {
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (/already registered/i.test(msg)) return 'Este e-mail já tem conta. Tente entrar.';
  if (/password should be at least/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/email not confirmed/i.test(msg)) return 'Confirme seu e-mail antes de entrar.';
  return msg;
}
