import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from './supabase';

export type Progress = { displayName: string; xp: number; streakDays: number };

type SessionState = {
  loading: boolean;
  session: Session | null;
  /** Modo demonstração: sem Supabase configurado, ou o usuário escolheu "explorar sem conta". */
  demo: boolean;
  signedIn: boolean;
  progress: Progress;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, password: string) => Promise<string | null>;
  enterDemo: () => void;
  signOut: () => Promise<void>;
  refreshProgress: () => Promise<void>;
  /** Só para o modo demo: no modo real o XP é concedido pelo backend (RPC award_xp). */
  addDemoXp: (amount: number) => void;
};

const SessionContext = createContext<SessionState | null>(null);

const DEMO_PROGRESS: Progress = { displayName: 'Explorador(a)', xp: 120, streakDays: 3 };

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [demo, setDemo] = useState(false);
  const [progress, setProgress] = useState<Progress>(DEMO_PROGRESS);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  const refreshProgress = useCallback(async () => {
    if (!userId) return;
    const p = await fetchProgress(userId);
    if (p) setProgress(p);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchProgress(userId).then((p) => {
      if (alive && p) setProgress(p);
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  const value = useMemo<SessionState>(
    () => ({
      loading,
      session,
      demo,
      signedIn: demo || Boolean(session),
      progress,
      refreshProgress,
      enterDemo: () => {
        setProgress(DEMO_PROGRESS);
        setDemo(true);
      },
      addDemoXp: (amount) => setProgress((p) => ({ ...p, xp: p.xp + amount })),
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
    [loading, session, demo, progress, refreshProgress],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession precisa estar dentro de <SessionProvider>');
  return ctx;
}

async function fetchProgress(userId: string): Promise<Progress | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('display_name, xp_total, streak_days')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return { displayName: data.display_name ?? 'Você', xp: data.xp_total ?? 0, streakDays: data.streak_days ?? 0 };
}

function traduzErro(msg: string) {
  if (/invalid login credentials/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (/already registered/i.test(msg)) return 'Este e-mail já tem conta. Tente entrar.';
  if (/password should be at least/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (/email not confirmed/i.test(msg)) return 'Confirme seu e-mail antes de entrar.';
  return msg;
}
