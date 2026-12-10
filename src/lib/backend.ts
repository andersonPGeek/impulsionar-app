import { achievementByCode } from '@/game/catalog';
import { supabase } from './supabase';

export type Situation = 'empregado' | 'transicao' | 'buscando' | 'estudante' | 'autonomo';
export type JournalKind = 'conquista' | 'desafio' | 'feedback' | 'reflexao' | 'evento' | 'aprendizado';
export type Horizon = '6_meses' | '1_ano' | '2_anos' | '5_anos';

export type Profile = {
  displayName: string;
  xp: number;
  streakDays: number;
  area: string | null;
  jobTitle: string | null;
  situation: Situation | null;
  onboarded: boolean;
  avatar: string | null;
};
export type XpEvent = { id: string; ruleCode: string; description: string; xp: number; createdAt: string };
export type UnlockedInfo = { id: string; code: string; unlockedAt: string; verificationCode: string | null };
export type Goal = { id: string; title: string; targetRole: string | null; horizon: Horizon | null; motivation: string | null };
export type JournalEntry = {
  id: string;
  kind: JournalKind;
  body: string;
  context: string | null;
  action: string | null;
  result: string | null;
  learning: string | null;
  skills: string[];
  entryDate: string;
};
export type RadarItem = {
  id: string;
  title: string;
  summary: string;
  whyItMatters: string | null;
  sourceName: string;
  url: string | null;
  publishedAt: string;
  saved: boolean;
  read: boolean;
  example?: boolean;
};
export type Unlocked = { id: string; code: string; name: string; criterion: string; icon: string };
export type AwardResult = { xp: number; unlocked: Unlocked[] };

export type Dashboard = {
  profile: Profile;
  goal: Goal | null;
  journalCount: number;
  readsCount: number;
  unlockedCodes: string[];
  unlocked: UnlockedInfo[];
  xpEvents: XpEvent[];
  radar: RadarItem[];
};

export type OnboardingInput = { displayName: string; area: string; jobTitle: string; situation: Situation; prefs: { resumo_semanal: boolean; radar: boolean } };
export type GoalInput = { title: string; targetRole: string; horizon: Horizon; motivation: string };
export type JournalInput = {
  kind: JournalKind;
  body: string;
  context?: string;
  action?: string;
  result?: string;
  learning?: string;
  skills?: string[];
};
export type RadarActionType = 'ler' | 'salvar' | 'remover_salvo' | 'descartar';

export interface Backend {
  loadDashboard(): Promise<Dashboard>;
  completeOnboarding(input: OnboardingInput): Promise<AwardResult>;
  setGoal(input: GoalInput): Promise<AwardResult>;
  addJournal(input: JournalInput): Promise<AwardResult>;
  listJournal(search?: string): Promise<JournalEntry[]>;
  radarAction(itemId: string, action: RadarActionType): Promise<AwardResult>;
  touchActivity(): Promise<void>;
  setAvatar(avatar: string): Promise<void>;
  pendingCelebrations(): Promise<Unlocked[]>;
  markCelebrated(id: string): Promise<void>;
}

// ---------------------------------------------------------------- Supabase

function sb() {
  if (!supabase) throw new Error('Supabase não configurado');
  return supabase;
}

type Row = any;

function check(res: { data: unknown; error: { message: string } | null }): Row {
  if (res.error) throw new Error(traduz(res.error.message));
  return res.data;
}

export function traduz(msg: string) {
  if (/Could not find the function/i.test(msg)) return 'O servidor está desatualizado. Tente de novo em instantes.';
  if (/relation .* does not exist|Could not find the table|schema cache/i.test(msg)) return 'O servidor ainda está sendo configurado. Tente de novo em instantes.';
  if (/foreign key constraint .*user_id|Cannot coerce the result to a single JSON object/i.test(msg))
    return 'Não encontramos seu perfil. Feche e abra o app; se continuar, saia e entre de novo.';
  if (/Failed to fetch|Network request failed|fetch failed|NetworkError/i.test(msg)) return 'Sem conexão com o servidor. Verifique sua internet.';
  if (/JWT expired|invalid JWT|Auth session missing|refresh token/i.test(msg)) return 'Sua sessão expirou. Saia e entre de novo.';
  if (/violates check constraint/i.test(msg)) return 'Algum campo está com um valor inválido. Revise e tente de novo.';
  if (/row-level security/i.test(msg)) return 'Você não tem permissão para fazer isso.';
  return msg;
}

/** Cria o perfil se a conta ainda não tiver (contas antigas). Ignora se a RPC ainda não existir. */
async function ensureProfile() {
  const { error } = await sb().rpc('ensure_profile');
  if (error && !/Could not find the function/i.test(error.message)) throw new Error(traduz(error.message));
}

function toAward(data: unknown): AwardResult {
  const d = (data ?? {}) as { xp?: number; unlocked?: Unlocked[] };
  return { xp: d.xp ?? 0, unlocked: d.unlocked ?? [] };
}

export const supabaseBackend: Backend = {
  async loadDashboard() {
    const db = sb();
    const { data: auth } = await db.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) throw new Error('Sua sessão expirou. Saia e entre de novo.');

    const profileQuery = () =>
      db.from('profiles').select('display_name, xp_total, streak_days, area, job_title, career_situation, onboarding_completed_at, avatar').eq('id', uid).maybeSingle();

    const [profileFirst, goal, journal, achievements, items, interactions, events] = await Promise.all([
      profileQuery(),
      db.from('career_goals').select('id, title, target_role, horizon, motivation').eq('user_id', uid).eq('status', 'ativo').maybeSingle(),
      db.from('journal_entries').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      db.from('user_achievements').select('id, achievement_code, unlocked_at, verification_code').eq('user_id', uid).order('unlocked_at'),
      db.from('radar_items').select('id, title, summary, why_it_matters, source_name, url, published_at').order('published_at', { ascending: false }).limit(30),
      db.from('radar_interactions').select('item_id, saved, dismissed, read_confirmed_at').eq('user_id', uid),
      db.from('xp_events').select('id, rule_code, xp, created_at, xp_rules(description)').eq('user_id', uid).order('created_at', { ascending: false }).limit(300),
    ]);
    const ach = check(achievements) as Row[];

    let p = check(profileFirst);
    if (!p) {
      await ensureProfile();
      p = check(await profileQuery());
      if (!p) throw new Error(traduz('Cannot coerce the result to a single JSON object'));
    }
    const g = check(goal);
    if (journal.error) throw new Error(traduz(journal.error.message));
    const inter = new Map<string, Row>((check(interactions) as Row[]).map((i) => [i.item_id as string, i]));

    const radar: RadarItem[] = (check(items) as Row[])
      .filter((it) => !inter.get(it.id)?.dismissed)
      .slice(0, 5)
      .map((it: Row) => ({
        id: it.id,
        title: it.title,
        summary: it.summary,
        whyItMatters: it.why_it_matters,
        sourceName: it.source_name,
        url: it.url,
        publishedAt: it.published_at,
        saved: Boolean(inter.get(it.id)?.saved),
        read: Boolean(inter.get(it.id)?.read_confirmed_at),
      }));

    return {
      profile: {
        displayName: p.display_name,
        xp: p.xp_total,
        streakDays: p.streak_days,
        area: p.area,
        jobTitle: p.job_title,
        situation: p.career_situation,
        onboarded: Boolean(p.onboarding_completed_at),
        avatar: p.avatar ?? null,
      },
      goal: g ? { id: g.id, title: g.title, targetRole: g.target_role, horizon: g.horizon, motivation: g.motivation } : null,
      journalCount: journal.count ?? 0,
      readsCount: [...inter.values()].filter((i) => i.read_confirmed_at).length,
      unlockedCodes: ach.map((a) => a.achievement_code as string),
      unlocked: ach.map((a) => ({ id: a.id, code: a.achievement_code, unlockedAt: a.unlocked_at, verificationCode: a.verification_code })),
      xpEvents: (check(events) as Row[]).map((e) => ({
        id: e.id,
        ruleCode: e.rule_code,
        description: e.xp_rules?.description ?? e.rule_code,
        xp: e.xp,
        createdAt: e.created_at,
      })),
      radar,
    };
  },

  async completeOnboarding(i) {
    return toAward(
      check(
        await sb().rpc('complete_onboarding', {
          p_display_name: i.displayName,
          p_area: i.area,
          p_job_title: i.jobTitle,
          p_situation: i.situation,
          p_prefs: i.prefs,
        }),
      ),
    );
  },

  async setGoal(i) {
    return toAward(
      check(await sb().rpc('set_career_goal', { p_title: i.title, p_target_role: i.targetRole, p_horizon: i.horizon, p_motivation: i.motivation })),
    );
  },

  async addJournal(i) {
    return toAward(
      check(
        await sb().rpc('add_journal_entry', {
          p_kind: i.kind,
          p_body: i.body,
          p_context: i.context ?? null,
          p_action: i.action ?? null,
          p_result: i.result ?? null,
          p_learning: i.learning ?? null,
          p_skills: i.skills ?? [],
          p_origin: 'texto',
        }),
      ),
    );
  },

  async listJournal(search) {
    let q = sb()
      .from('journal_entries')
      .select('id, kind, body, context, action, result, learning, skills, entry_date')
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(100);
    if (search?.trim()) q = q.ilike('body', `%${search.trim()}%`);
    return (check(await q) as Row[]).map((e) => ({
      id: e.id,
      kind: e.kind,
      body: e.body,
      context: e.context,
      action: e.action,
      result: e.result,
      learning: e.learning,
      skills: e.skills ?? [],
      entryDate: e.entry_date,
    }));
  },

  async radarAction(itemId, action) {
    return toAward(check(await sb().rpc('radar_action', { p_item: itemId, p_action: action })));
  },

  async touchActivity() {
    await ensureProfile();
    await sb().rpc('touch_activity');
  },

  async setAvatar(avatar) {
    const db = sb();
    const { data } = await db.auth.getUser();
    check(await db.from('profiles').update({ avatar }).eq('id', data.user?.id ?? ''));
  },

  async pendingCelebrations() {
    const rows: Row[] = check(await sb().from('user_achievements').select('id, achievement_code').is('celebrated_at', null).order('unlocked_at'));
    return rows.flatMap((r: Row) => {
      const a = achievementByCode(r.achievement_code);
      return a ? [{ id: r.id, code: a.code, name: a.name, criterion: a.criterion, icon: a.icon }] : [];
    });
  },

  async markCelebrated(id) {
    await sb().rpc('mark_achievement_celebrated', { p_id: id });
  },
};

// ---------------------------------------------------------------- Demonstração (memória)

const XP = { onboarding: 100, objetivo: 50, diario: 20, leitura: 5 };

const EXAMPLE_RADAR: RadarItem[] = [
  {
    id: 'ex-1',
    title: 'Exemplo: como acompanhar tendências da sua área',
    summary: 'Este é um conteúdo de exemplo. No app conectado, o Radar traz até cinco novidades reais por dia, com fonte e link.',
    whyItMatters: 'Ler e confirmar novidades relevantes mantém você atualizado e rende XP.',
    sourceName: 'ImpulsionAR (exemplo)',
    url: null,
    publishedAt: new Date().toISOString(),
    saved: false,
    read: false,
    example: true,
  },
  {
    id: 'ex-2',
    title: 'Exemplo: competências que mais aparecem em vagas',
    summary: 'Conteúdo de exemplo para mostrar como o Radar relaciona notícias com as suas competências e metas.',
    whyItMatters: 'Ajuda a decidir o que aprender em seguida.',
    sourceName: 'ImpulsionAR (exemplo)',
    url: null,
    publishedAt: new Date().toISOString(),
    saved: false,
    read: false,
    example: true,
  },
];

let demoId = 0;
const nextId = () => `demo-${++demoId}`;

export function createDemoBackend(): Backend {
  const state = {
    profile: {
      displayName: 'Explorador(a)',
      xp: 0,
      streakDays: 1,
      area: null,
      jobTitle: null,
      situation: null,
      onboarded: false,
      avatar: null,
    } as Profile,
    goal: null as Goal | null,
    journal: [] as JournalEntry[],
    unlocked: [] as { id: string; code: string; celebrated: boolean; unlockedAt: string }[],
    events: [] as XpEvent[],
    radar: EXAMPLE_RADAR.map((r) => ({ ...r, dismissed: false })),
    xpSources: new Set<string>(),
  };

  const RULES: Record<number, [string, string]> = {
    [XP.onboarding]: ['onboarding_essencial', 'Concluir onboarding essencial'],
    [XP.objetivo]: ['objetivo_definido', 'Definir objetivo de carreira'],
    [XP.diario]: ['registro_diario_portfolio', 'Confirmar registro relevante de diário/portfólio'],
    [XP.leitura]: ['leitura_relevante', 'Confirmar leitura relevante'],
  };
  const award = (source: string, amount: number) => {
    if (state.xpSources.has(source)) return 0;
    state.xpSources.add(source);
    state.profile.xp += amount;
    const [ruleCode, description] = RULES[amount] ?? ['outro', 'Atividade'];
    state.events.unshift({ id: nextId(), ruleCode, description, xp: amount, createdAt: new Date().toISOString() });
    return amount;
  };
  const unlock = (code: string): Unlocked[] => {
    if (state.unlocked.some((u) => u.code === code)) return [];
    const a = achievementByCode(code);
    if (!a) return [];
    const id = nextId();
    state.unlocked.push({ id, code, celebrated: false, unlockedAt: new Date().toISOString() });
    return [{ id, code, name: a.name, criterion: a.criterion, icon: a.icon }];
  };

  return {
    async loadDashboard() {
      return {
        profile: { ...state.profile },
        goal: state.goal,
        journalCount: state.journal.length,
        readsCount: state.radar.filter((r) => r.read).length,
        unlockedCodes: state.unlocked.map((u) => u.code),
        unlocked: state.unlocked.map((u) => ({ id: u.id, code: u.code, unlockedAt: u.unlockedAt, verificationCode: null })),
        xpEvents: [...state.events],
        radar: state.radar.filter((r) => !r.dismissed).map(({ dismissed: _d, ...r }) => r),
      };
    },
    async completeOnboarding(i) {
      Object.assign(state.profile, { displayName: i.displayName, area: i.area, jobTitle: i.jobTitle, situation: i.situation, onboarded: true });
      return { xp: award('onboarding', XP.onboarding), unlocked: unlock('primeiro_passo') };
    },
    async setGoal(i) {
      state.goal = { id: nextId(), title: i.title, targetRole: i.targetRole, horizon: i.horizon, motivation: i.motivation };
      return { xp: award('objetivo', XP.objetivo), unlocked: unlock('norte_definido') };
    },
    async addJournal(i) {
      const entry: JournalEntry = {
        id: nextId(),
        kind: i.kind,
        body: i.body,
        context: i.context ?? null,
        action: i.action ?? null,
        result: i.result ?? null,
        learning: i.learning ?? null,
        skills: i.skills ?? [],
        entryDate: new Date().toISOString().slice(0, 10),
      };
      state.journal.unshift(entry);
      const xp = state.journal.length <= 3 ? award(entry.id, XP.diario) : 0;
      const unlocked = [...unlock('primeiro_capitulo'), ...(i.kind === 'conquista' ? unlock('resultado_que_importa') : [])];
      return { xp, unlocked };
    },
    async listJournal(search) {
      const s = search?.trim().toLowerCase();
      return s ? state.journal.filter((e) => e.body.toLowerCase().includes(s)) : [...state.journal];
    },
    async radarAction(itemId, action) {
      const it = state.radar.find((r) => r.id === itemId);
      if (!it) return { xp: 0, unlocked: [] };
      if (action === 'salvar') it.saved = true;
      if (action === 'remover_salvo') it.saved = false;
      if (action === 'descartar') it.dismissed = true;
      if (action === 'ler' && !it.read) {
        it.read = true;
        return { xp: award(`radar-${itemId}`, XP.leitura), unlocked: [] };
      }
      return { xp: 0, unlocked: [] };
    },
    async touchActivity() {},
    async setAvatar(avatar) {
      state.profile.avatar = avatar;
    },
    async pendingCelebrations() {
      return [];
    },
    async markCelebrated(id) {
      const u = state.unlocked.find((x) => x.id === id);
      if (u) u.celebrated = true;
    },
  };
}
