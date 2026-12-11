import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  createDemoBackend,
  supabaseBackend,
  type AwardResult,
  type Backend,
  type Dashboard,
  type GoalInput,
  type JournalInput,
  type OnboardingInput,
  type RadarActionType,
  type SwotInput,
  type MilestoneInput,
  type PortfolioInput,
  type FeedbackInput,
  type OneOnOne,
  type Experience,
  type Education,
  type Unlocked,
  traduz,
} from './backend';
import { useSession } from './session';

type GameState = {
  backend: Backend;
  dashboard: Dashboard | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Último ganho de XP, para animar o "+XP" na Home. */
  lastGain: { amount: number; key: number } | null;
  completeOnboarding: (i: OnboardingInput) => Promise<AwardResult>;
  setGoal: (i: GoalInput) => Promise<AwardResult>;
  addJournal: (i: JournalInput) => Promise<AwardResult>;
  radarAction: (id: string, a: RadarActionType) => Promise<AwardResult>;
  saveSwot: (i: SwotInput) => Promise<AwardResult>;
  completeMilestone: (id: string, evidence: string) => Promise<AwardResult>;
  addMilestone: (i: MilestoneInput) => Promise<void>;
  setRadarTopics: (topics: string[]) => Promise<void>;
  addPortfolio: (i: PortfolioInput) => Promise<AwardResult>;
  addFeedback: (i: FeedbackInput) => Promise<AwardResult>;
  saveOneOnOne: (i: OneOnOne) => Promise<AwardResult>;
  decideEvidence: (id: string, accept: boolean) => Promise<AwardResult>;
  saveExperience: (i: Experience) => Promise<AwardResult>;
  saveEducation: (i: Education) => Promise<AwardResult>;
  setAvatar: (avatar: string) => Promise<void>;
  /** Fila de celebrações: uma por vez, sem animações concorrentes (spec 5.5). */
  celebration: Unlocked | null;
  dismissCelebration: () => void;
};

const GameContext = createContext<GameState | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const { demo, session } = useSession();
  const userId = session?.user.id;
  const backend = useMemo<Backend>(() => (demo ? createDemoBackend() : supabaseBackend), [demo]);

  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<Unlocked[]>([]);
  const [lastGain, setLastGain] = useState<GameState['lastGain']>(null);
  const gainKey = useRef(0);

  const reload = useCallback(async () => {
    try {
      const d = await backend.loadDashboard();
      setDashboard(d);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [backend]);

  // Ao abrir: registra atividade (sequência), carrega o painel e as celebrações pendentes.
  useEffect(() => {
    if (!demo && !userId) return;
    let alive = true;
    (async () => {
      try {
        await backend.touchActivity();
      } catch {
        // sem tabela/RPC ainda: o erro aparece no carregamento do painel
      }
      const [d, pending] = await Promise.allSettled([backend.loadDashboard(), backend.pendingCelebrations()]);
      if (!alive) return;
      if (d.status === 'fulfilled') {
        setDashboard(d.value);
        setError(null);
      } else {
        setError(d.reason instanceof Error ? d.reason.message : String(d.reason));
      }
      if (pending.status === 'fulfilled' && pending.value.length) setQueue(pending.value);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [backend, demo, userId]);

  const run = useCallback(
    async (fn: () => Promise<AwardResult>) => {
      let res: AwardResult;
      try {
        res = await fn();
      } catch (e) {
        throw new Error(traduz(e instanceof Error ? e.message : String(e)));
      }
      if (res.xp > 0) setLastGain({ amount: res.xp, key: ++gainKey.current });
      if (res.unlocked.length) setQueue((q) => [...q, ...res.unlocked.filter((u) => !q.some((x) => x.id === u.id))]);
      await reload();
      return res;
    },
    [reload],
  );

  const value = useMemo<GameState>(
    () => ({
      backend,
      dashboard,
      loading,
      error,
      reload,
      lastGain,
      completeOnboarding: (i) => run(() => backend.completeOnboarding(i)),
      setGoal: (i) => run(() => backend.setGoal(i)),
      addJournal: (i) => run(() => backend.addJournal(i)),
      radarAction: (id, a) => run(() => backend.radarAction(id, a)),
      saveSwot: (i) => run(() => backend.saveSwot(i)),
      completeMilestone: (id, evidence) => run(() => backend.completeMilestone(id, evidence)),
      addMilestone: async (i) => {
        await run(async () => {
          await backend.addMilestone(i);
          return { xp: 0, unlocked: [] };
        });
      },
      addPortfolio: (i) => run(() => backend.addPortfolio(i)),
      addFeedback: (i) => run(() => backend.addFeedback(i)),
      saveOneOnOne: (i) => run(() => backend.saveOneOnOne(i)),
      decideEvidence: (id, accept) => run(() => backend.decideEvidence(id, accept)),
      saveExperience: (i) => run(() => backend.saveExperience(i)),
      saveEducation: (i) => run(() => backend.saveEducation(i)),
      setRadarTopics: async (topics) => {
        await run(async () => {
          await backend.setRadarTopics(topics);
          return { xp: 0, unlocked: [] };
        });
      },
      setAvatar: async (avatar) => {
        try {
          await backend.setAvatar(avatar);
        } catch (e) {
          throw new Error(traduz(e instanceof Error ? e.message : String(e)));
        }
        await reload();
      },
      celebration: queue[0] ?? null,
      dismissCelebration: () => {
        const current = queue[0];
        if (current) backend.markCelebrated(current.id).catch(() => {});
        setQueue((q) => q.slice(1));
      },
    }),
    [backend, dashboard, loading, error, reload, lastGain, run, queue],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

/** Recria o estado do jogo ao trocar de conta ou entrar/sair do modo demo (nada de dados velhos na tela). */
export function GameScope({ children }: { children: ReactNode }) {
  const { demo, session } = useSession();
  return <GameProvider key={demo ? 'demo' : (session?.user.id ?? 'anon')}>{children}</GameProvider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame precisa estar dentro de <GameProvider>');
  return ctx;
}
