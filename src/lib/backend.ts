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
  radarTopics: string[];
  cvSummary: string | null;
  cvContact: CvContact;
  jobPrefs: JobPrefs;
};
export type MilestoneStatus = 'ativa' | 'pausada' | 'concluida';
export type Milestone = {
  id: string;
  title: string;
  criterion: string;
  skill: string | null;
  dueDate: string | null;
  status: MilestoneStatus;
  evidence: string | null;
  completedAt: string | null;
  createdAt: string;
};
export type PortfolioKind = 'experiencia' | 'projeto' | 'resultado' | 'formacao' | 'reconhecimento';
export type PortfolioItem = {
  id: string;
  kind: PortfolioKind;
  title: string;
  organization: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  result: string | null;
  skills: string[];
  evidenceUrl: string | null;
  createdAt: string;
};
export type PortfolioInput = Omit<PortfolioItem, 'id' | 'createdAt'>;
export type FeedbackKind = 'reconhecimento' | 'desenvolvimento';
export type Feedback = {
  id: string;
  kind: FeedbackKind;
  fromName: string | null;
  relation: string | null;
  content: string;
  action: string | null;
  receivedOn: string;
};
export type FeedbackInput = Omit<Feedback, 'id'>;
export type Agreement = { text: string; done: boolean };
export type OneOnOne = {
  id: string | null;
  withName: string | null;
  date: string;
  agenda: string | null;
  summary: string | null;
  agreements: Agreement[];
  status: 'planejada' | 'realizada';
};
export type LifeTreeVersion = { id: string; scores: Record<string, number>; note: string | null; createdAt: string };
export type Checkin = { id: string; mood: number; reason: string | null; createdAt: string };
export type CertificateMedal = { code: string; name: string; category: string; icon: string; unlocked_at: string };
export type CertificateSnapshot = {
  name: string;
  xp: number;
  area: string | null;
  job_title: string | null;
  desafios: number;
  aprendizados: number;
  eventos: number;
  feedbacks: number;
  conquistas: number;
  metas: number;
  leituras: number;
  medalhas: CertificateMedal[];
  verification_code: string;
  issued_at: string;
};
export type MilestoneInput = { title: string; criterion: string; skill?: string; dueDate?: string | null };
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
  opened?: boolean;
  dismissed?: boolean;
  relevance?: -1 | 1 | null;
  topics?: string[];
  example?: boolean;
};
export type SwotItem = { text: string; priority: 1 | 2 | 3; link: string };
export type SwotQuadrant = 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
export type SwotInput = Record<SwotQuadrant, SwotItem[]> & { reflection?: string };
export type Swot = SwotInput & { version: number; createdAt: string };
export type Unlocked = { id: string; code: string; name: string; criterion: string; icon: string };
export type AwardResult = { xp: number; unlocked: Unlocked[] };

export type CvContact = { city?: string; email?: string; phone?: string; linkedin?: string };
export type EmploymentType = 'clt' | 'pj' | 'estagio' | 'temporario' | 'freelancer' | 'voluntario' | 'outro';
export type Experience = {
  id: string | null;
  company: string;
  roleTitle: string;
  employmentType: EmploymentType | null;
  location: string | null;
  startDate: string;
  endDate: string | null;
  description: string | null;
  achievements: string[];
  skills: string[];
};
export type EducationLevel = 'ensino_medio' | 'tecnico' | 'tecnologo' | 'graduacao' | 'pos_graduacao' | 'mba' | 'mestrado' | 'doutorado' | 'curso_livre' | 'certificacao';
export type Education = {
  id: string | null;
  institution: string;
  course: string;
  level: EducationLevel;
  status: 'concluido' | 'cursando' | 'trancado';
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  skills: string[];
};

export type MentorGoal = { titulo: string; criterio: string };
export type MentorMessage = { id: string; role: 'user' | 'assistant'; content: string; metas: MentorGoal[]; perguntas: string[]; createdAt: string };
export type MentorConversation = { id: string; title: string; updatedAt: string };

export type JobPrefs = { cidade?: string; remoto?: boolean };
export type JobMatch = {
  id: string;
  provider: string;
  title: string;
  company: string | null;
  location: string | null;
  snippet: string | null;
  salary: string | null;
  link: string | null;
  postedAt: string | null;
  score: number;
  reason: string | null;
  skillsHave: string[];
  skillsMissing: string[];
  saved: boolean;
  /** Vaga fictícia do modo de exemplo (antes de ligar as plataformas de vagas). */
  example?: boolean;
};
export type JobsState = {
  /** false enquanto nenhuma plataforma de vagas estiver ligada no servidor. */
  providerReady: boolean;
  refreshedAt: string | null;
  found: number;
  matches: JobMatch[];
};

export type Course = {
  provider: 'mslearn' | 'evg' | 'youtube' | 'exemplo' | string;
  id: string;
  title: string;
  summary: string | null;
  durationMin: number | null;
  level: string | null;
  free: boolean;
  certificate: boolean;
  url: string | null;
  imageUrl: string | null;
  score: number;
  reason: string | null;
};

export type CompetencyKind = 'habilidade' | 'comportamento';
export type CompetencyStatus = 'sem_evidencia' | 'em_desenvolvimento' | 'evidenciada';
export type EvidenceSource = 'diario' | 'portfolio' | 'feedback' | 'umum' | 'leitura' | 'swot' | 'experiencia' | 'formacao';
export type CompetencyEvidence = { id: string; sourceKind: EvidenceSource; sourceId: string; sourceTitle: string | null; rationale: string | null };
export type Competency = {
  key: string;
  name: string;
  kind: CompetencyKind;
  description: string;
  indicators: string[];
  importance: 1 | 2 | 3;
  confirmed: number;
  sourceKinds: number;
  status: CompetencyStatus;
  evidence: CompetencyEvidence[];
};
export type CompetencyMap = {
  goal: { title: string; targetRole: string | null } | null;
  profile: { id: string; roleLabel: string; summary: string | null; source: 'ia' | 'catalogo' | 'exemplo' } | null;
  competencies: Competency[];
  pending: number;
};
export type CompetencySuggestion = CompetencyEvidence & { competencyKey: string };

export type Dashboard = {
  profile: Profile;
  goal: Goal | null;
  journalCount: number;
  readsCount: number;
  unlockedCodes: string[];
  unlocked: UnlockedInfo[];
  xpEvents: XpEvent[];
  radar: RadarItem[];
  swotVersion: number | null;
  milestones: { open: number; done: number };
  counts: { portfolio: number; feedbacks: number; oneOnOnes: number; experiences: number; education: number; mentorMessages: number; savedJobs: number };
  /** Competências do cargo-meta: total, quantas têm alguma evidência confirmada e quantas estão evidenciadas. */
  competency: { hasProfile: boolean; total: number; withEvidence: number; evidenced: number };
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
export type RadarActionType = 'ler' | 'salvar' | 'remover_salvo' | 'descartar' | 'relevante' | 'pouco_relevante';

export interface Backend {
  loadDashboard(): Promise<Dashboard>;
  completeOnboarding(input: OnboardingInput): Promise<AwardResult>;
  setGoal(input: GoalInput): Promise<AwardResult>;
  addJournal(input: JournalInput): Promise<AwardResult>;
  listJournal(search?: string): Promise<JournalEntry[]>;
  radarAction(itemId: string, action: RadarActionType): Promise<AwardResult>;
  /** Registra que a pessoa abriu a matéria completa (sem XP). */
  radarOpen(itemId: string): Promise<void>;
  /** Todas as notícias recentes com o estado da pessoa (novas, salvas, lidas, descartadas). */
  listRadar(): Promise<RadarItem[]>;
  listSwot(): Promise<Swot[]>;
  setRadarTopics(topics: string[]): Promise<void>;
  listMilestones(): Promise<Milestone[]>;
  addMilestone(input: MilestoneInput): Promise<void>;
  setMilestoneStatus(id: string, status: 'ativa' | 'pausada' | 'remover'): Promise<void>;
  completeMilestone(id: string, evidence: string): Promise<AwardResult>;
  listPortfolio(): Promise<PortfolioItem[]>;
  addPortfolio(input: PortfolioInput): Promise<AwardResult>;
  deletePortfolio(id: string): Promise<void>;
  listFeedbacks(): Promise<Feedback[]>;
  addFeedback(input: FeedbackInput): Promise<AwardResult>;
  deleteFeedback(id: string): Promise<void>;
  listOneOnOnes(): Promise<OneOnOne[]>;
  saveOneOnOne(input: OneOnOne): Promise<AwardResult>;
  deleteOneOnOne(id: string): Promise<void>;
  setCvSummary(text: string): Promise<void>;
  setCvContact(contact: CvContact): Promise<void>;
  listExperiences(): Promise<Experience[]>;
  saveExperience(input: Experience): Promise<AwardResult>;
  deleteExperience(id: string): Promise<void>;
  listEducation(): Promise<Education[]>;
  saveEducation(input: Education): Promise<AwardResult>;
  deleteEducation(id: string): Promise<void>;
  listLifeTree(): Promise<LifeTreeVersion[]>;
  saveLifeTree(scores: Record<string, number>, note?: string): Promise<void>;
  listCheckins(): Promise<Checkin[]>;
  addCheckin(mood: number, reason?: string): Promise<void>;
  /** Apaga registros de bem-estar: um item (id) ou tudo (sem id). */
  deleteWellbeing(kind: 'arvore' | 'checkin', id?: string): Promise<void>;
  issueCertificate(): Promise<CertificateSnapshot>;
  competencyMap(): Promise<CompetencyMap>;
  /** Gera (ou reaproveita) as competências do cargo-meta com IA no servidor. */
  ensureCompetencyProfile(): Promise<void>;
  /** IA lê os registros novos e sugere evidências (a pessoa confirma depois). */
  analyzeEvidence(): Promise<{ analyzed: number; suggested: number }>;
  listSuggestions(): Promise<CompetencySuggestion[]>;
  decideEvidence(id: string, accept: boolean): Promise<AwardResult>;
  removeEvidence(id: string): Promise<void>;
  saveSwot(input: SwotInput): Promise<AwardResult & { version: number }>;
  touchActivity(): Promise<void>;
  setAvatar(avatar: string): Promise<void>;
  pendingCelebrations(): Promise<Unlocked[]>;
  markCelebrated(id: string): Promise<void>;
  /** Cursos com nota >= 70 para uma competência do gap (lista vazia quando nenhum serve). */
  recommendCourses(competencyKey: string): Promise<Course[]>;
  listMentorConversations(): Promise<MentorConversation[]>;
  listMentorMessages(conversationId: string): Promise<MentorMessage[]>;
  /** Envia a pergunta ao Mentor IA (no servidor) e devolve a pergunta e a resposta gravadas. */
  sendMentor(conversationId: string | null, text: string): Promise<{ conversationId: string; messages: MentorMessage[] }>;
  deleteMentorConversation(id: string): Promise<void>;
  setJobPrefs(prefs: JobPrefs): Promise<void>;
  /** Pede ao servidor para buscar vagas novas (respeita cache e cota das plataformas). */
  refreshJobs(force?: boolean): Promise<{ providerReady: boolean }>;
  listJobs(): Promise<JobsState>;
  dismissJob(id: string): Promise<void>;
  saveJob(id: string, saved: boolean): Promise<void>;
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
  if (/leitura não confirmada/i.test(msg)) return 'Abra a matéria completa e leia antes de confirmar a leitura.';
  if (/conte em uma frase/i.test(msg)) return 'Conte em uma frase como você atingiu o critério de sucesso.';
  if (/limite de metas abertas/i.test(msg)) return 'Você já tem 12 metas abertas. Conclua ou pause alguma antes de criar outra.';
  if (/career_milestones_title_check/i.test(msg)) return 'O título da meta precisa ter de 3 a 120 caracteres.';
  if (/career_milestones_success_criterion_check/i.test(msg)) return 'Descreva o critério de sucesso com pelo menos 5 caracteres.';
  if (/preencha ao menos um item/i.test(msg)) return 'Preencha ao menos um item em cada quadrante.';
  return msg;
}

/** Cria o perfil se a conta ainda não tiver (contas antigas). Ignora se a RPC ainda não existir. */
async function ensureProfile() {
  const { error } = await sb().rpc('ensure_profile');
  if (error && !/Could not find the function/i.test(error.message)) throw new Error(traduz(error.message));
}

const RADAR_COLS = 'id, title, summary, why_it_matters, source_name, url, published_at, topics';

function toRadar(it: Row, i: Row | undefined): RadarItem {
  return {
    id: it.id,
    title: it.title,
    summary: it.summary,
    whyItMatters: it.why_it_matters,
    sourceName: it.source_name,
    url: it.url,
    publishedAt: it.published_at,
    topics: it.topics ?? [],
    saved: Boolean(i?.saved),
    read: Boolean(i?.read_confirmed_at),
    opened: Boolean(i?.opened_at),
    dismissed: Boolean(i?.dismissed),
    relevance: i?.relevance ?? null,
  };
}

function toAward(data: unknown): AwardResult {
  const d = (data ?? {}) as { xp?: number; unlocked?: Unlocked[] };
  return { xp: d.xp ?? 0, unlocked: d.unlocked ?? [] };
}

const IA_ERRORS: Record<string, string> = {
  ia_indisponivel: 'A IA ainda não foi ligada no servidor. Tente mais tarde.',
  ia_ocupada: 'A IA está ocupada agora. Tente de novo em alguns minutos.',
  ia_recusou: 'A IA não conseguiu analisar esse conteúdo. Revise o texto do objetivo e tente de novo.',
  ia_incompleta: 'A resposta da IA veio incompleta. Tente de novo.',
  ia_falhou: 'A IA falhou agora. Tente de novo em instantes.',
  sem_objetivo: 'Defina seu objetivo e o cargo-meta antes.',
  limite_diario: 'Você chegou ao limite de conversas com o Mentor por hoje. Volte amanhã!',
  mensagem_longa: 'Sua mensagem ficou longa demais. Resuma em até 2.000 caracteres.',
  mensagem_vazia: 'Escreva sua pergunta antes de enviar.',
  conversa_nao_encontrada: 'Essa conversa não existe mais. Comece uma nova.',
  competencia_nao_encontrada: 'Essa competência mudou. Atualize a tela.',
};

const MENTOR_IA_ERRORS: Record<string, string> = {
  ia_recusou: 'O Mentor não conseguiu responder a essa mensagem. Tente escrever de outro jeito.',
};

async function callCompetencias(action: 'perfil' | 'analisar') {
  return callFunction('competencias', { action });
}

async function callFunction(name: string, body: Record<string, unknown>, extraErrors: Record<string, string> = {}) {
  const { data, error } = await sb().functions.invoke(name, { body });
  if (error) {
    let code = '';
    try {
      code = ((await (error as { context?: Response }).context?.json()) as { error?: string })?.error ?? '';
    } catch {
      /* resposta sem corpo */
    }
    if (/Failed to send|Function not found|404/i.test(error.message) && !code) throw new Error('O servidor ainda está sendo configurado. Tente de novo em instantes.');
    throw new Error(extraErrors[code] ?? IA_ERRORS[code] ?? (code ? `Falha no servidor (${code}). Tente de novo em instantes.` : traduz(error.message)));
  }
  return data as Row;
}

function competencySummary(m: Row | null): Dashboard['competency'] {
  const list = ((m?.profile ? m.competencies : null) ?? []) as Row[];
  return {
    hasProfile: Boolean(m?.profile),
    total: list.length,
    withEvidence: list.filter((c) => c.status !== 'sem_evidencia').length,
    evidenced: list.filter((c) => c.status === 'evidenciada').length,
  };
}

function toMentorMessage(m: Row): MentorMessage {
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    metas: (m.extras?.metas ?? []) as MentorGoal[],
    perguntas: (m.extras?.perguntas ?? []) as string[],
    createdAt: m.created_at,
  };
}

function toJob(j: Row): JobMatch {
  return {
    id: j.id,
    provider: j.provider,
    title: j.title,
    company: j.company,
    location: j.location,
    snippet: j.snippet,
    salary: j.salary,
    link: j.link,
    postedAt: j.posted_at,
    score: j.score,
    reason: j.reason,
    skillsHave: j.skills_have ?? [],
    skillsMissing: j.skills_missing ?? [],
    saved: j.saved,
  };
}

function toEvidence(e: Row): CompetencyEvidence {
  return { id: e.id, sourceKind: e.source_kind, sourceId: e.source_id, sourceTitle: e.source_title ?? null, rationale: e.rationale ?? null };
}

export const supabaseBackend: Backend = {
  async loadDashboard() {
    const db = sb();
    const { data: auth } = await db.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) throw new Error('Sua sessão expirou. Saia e entre de novo.');

    const profileQuery = () =>
      db.from('profiles').select('*').eq('id', uid).maybeSingle();

    const [profileFirst, goal, journal, achievements, items, interactions, events, swot, milestones, cPortfolio, cFeedbacks, cOneOnOnes, evidence, cExp, cEdu, cMentor, cJobs] = await Promise.all([
      profileQuery(),
      db.from('career_goals').select('id, title, target_role, horizon, motivation').eq('user_id', uid).eq('status', 'ativo').maybeSingle(),
      db.from('journal_entries').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      db.from('user_achievements').select('id, achievement_code, unlocked_at, verification_code').eq('user_id', uid).order('unlocked_at'),
      db.from('radar_items').select(RADAR_COLS).order('published_at', { ascending: false }).limit(120),
      db.from('radar_interactions').select('item_id, saved, dismissed, read_confirmed_at, opened_at, relevance').eq('user_id', uid),
      db.from('xp_events').select('id, rule_code, xp, created_at, xp_rules(description)').eq('user_id', uid).order('created_at', { ascending: false }).limit(300),
      db.from('personal_swot').select('version').eq('user_id', uid).order('version', { ascending: false }).limit(1),
      db.from('career_milestones').select('status').eq('user_id', uid),
      db.from('portfolio_items').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      db.from('feedbacks').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      db.from('one_on_ones').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('status', 'realizada'),
      db.rpc('competency_map'),
      db.from('career_experiences').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      db.from('education_records').select('id', { count: 'exact', head: true }).eq('user_id', uid),
      db.from('mentor_messages').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('role', 'user'),
      db.from('job_matches').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('saved', true),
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

    const radar: RadarItem[] = (check(items) as Row[]).map((it: Row) => toRadar(it, inter.get(it.id)));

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
        radarTopics: p.radar_topics ?? [],
        cvSummary: p.cv_summary ?? null,
        cvContact: (p.cv_contact ?? {}) as CvContact,
        jobPrefs: (p.job_prefs ?? {}) as JobPrefs,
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
      // A SWOT pode ainda não existir no servidor: nesse caso, só não mostra a versão.
      swotVersion: swot.error ? null : ((swot.data as Row[])[0]?.version ?? null),
      milestones: milestones.error
        ? { open: 0, done: 0 }
        : {
            open: (milestones.data as Row[]).filter((m) => m.status !== 'concluida').length,
            done: (milestones.data as Row[]).filter((m) => m.status === 'concluida').length,
          },
      counts: { portfolio: cPortfolio.count ?? 0, feedbacks: cFeedbacks.count ?? 0, oneOnOnes: cOneOnOnes.count ?? 0, experiences: cExp.count ?? 0, education: cEdu.count ?? 0, mentorMessages: cMentor.count ?? 0, savedJobs: cJobs.count ?? 0 },
      // Competências podem ainda não existir no servidor: nesse caso, conta como zero.
      competency: competencySummary(evidence.error ? null : (evidence.data as Row)),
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

  async radarOpen(itemId) {
    check(await sb().rpc('radar_open', { p_item: itemId }));
  },

  async listRadar() {
    const db = sb();
    const { data: auth } = await db.auth.getUser();
    const uid = auth.user?.id ?? '';
    const [items, interactions] = await Promise.all([
      db.from('radar_items').select(RADAR_COLS).order('published_at', { ascending: false }).limit(200),
      db.from('radar_interactions').select('item_id, saved, dismissed, read_confirmed_at, opened_at, relevance').eq('user_id', uid),
    ]);
    const inter = new Map<string, Row>((check(interactions) as Row[]).map((i) => [i.item_id as string, i]));
    const list = (check(items) as Row[]).map((it) => toRadar(it, inter.get(it.id)));
    // Itens salvos ou lidos que já saíram dos 60 mais recentes continuam acessíveis.
    const missing = [...inter.keys()].filter((id) => !list.some((x) => x.id === id));
    if (missing.length) {
      const extra = check(await db.from('radar_items').select(RADAR_COLS).in('id', missing.slice(0, 100))) as Row[];
      list.push(...extra.map((it) => toRadar(it, inter.get(it.id))));
    }
    return list;
  },

  async listSwot() {
    const rows = check(
      await sb().from('personal_swot').select('version, strengths, weaknesses, opportunities, threats, reflection, created_at').order('version', { ascending: false }).limit(20),
    ) as Row[];
    return rows.map((r) => ({
      version: r.version,
      strengths: r.strengths ?? [],
      weaknesses: r.weaknesses ?? [],
      opportunities: r.opportunities ?? [],
      threats: r.threats ?? [],
      reflection: r.reflection ?? undefined,
      createdAt: r.created_at,
    }));
  },

  async setRadarTopics(topics) {
    const db = sb();
    const { data } = await db.auth.getUser();
    check(await db.from('profiles').update({ radar_topics: topics }).eq('id', data.user?.id ?? ''));
  },

  async listMilestones() {
    const rows = check(
      await sb()
        .from('career_milestones')
        .select('id, title, success_criterion, skill, due_date, status, evidence, completed_at, created_at')
        .order('created_at', { ascending: false }),
    ) as Row[];
    return rows.map((m) => ({
      id: m.id,
      title: m.title,
      criterion: m.success_criterion,
      skill: m.skill,
      dueDate: m.due_date,
      status: m.status,
      evidence: m.evidence,
      completedAt: m.completed_at,
      createdAt: m.created_at,
    }));
  },

  async addMilestone(i) {
    check(await sb().rpc('add_milestone', { p_title: i.title, p_criterion: i.criterion, p_skill: i.skill ?? null, p_due: i.dueDate ?? null }));
  },

  async setMilestoneStatus(id, status) {
    check(await sb().rpc('set_milestone_status', { p_id: id, p_status: status }));
  },

  async completeMilestone(id, evidence) {
    return toAward(check(await sb().rpc('complete_milestone', { p_id: id, p_evidence: evidence })));
  },

  async listPortfolio() {
    const rows = check(await sb().from('portfolio_items').select('*').order('start_date', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false })) as Row[];
    return rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      title: r.title,
      organization: r.organization,
      startDate: r.start_date,
      endDate: r.end_date,
      description: r.description,
      result: r.result,
      skills: r.skills ?? [],
      evidenceUrl: r.evidence_url,
      createdAt: r.created_at,
    }));
  },

  async addPortfolio(i) {
    return toAward(
      check(
        await sb().rpc('add_portfolio_item', {
          p_kind: i.kind,
          p_title: i.title,
          p_organization: i.organization,
          p_start: i.startDate,
          p_end: i.endDate,
          p_description: i.description,
          p_result: i.result,
          p_skills: i.skills,
          p_evidence_url: i.evidenceUrl,
        }),
      ),
    );
  },

  async deletePortfolio(id) {
    check(await sb().rpc('delete_portfolio_item', { p_id: id }));
  },

  async listFeedbacks() {
    const rows = check(await sb().from('feedbacks').select('*').order('received_on', { ascending: false })) as Row[];
    return rows.map((r) => ({ id: r.id, kind: r.kind, fromName: r.from_name, relation: r.relation, content: r.content, action: r.action, receivedOn: r.received_on }));
  },

  async addFeedback(i) {
    return toAward(
      check(
        await sb().rpc('add_feedback', { p_kind: i.kind, p_content: i.content, p_from: i.fromName, p_relation: i.relation, p_action: i.action, p_date: i.receivedOn }),
      ),
    );
  },

  async deleteFeedback(id) {
    check(await sb().rpc('delete_feedback', { p_id: id }));
  },

  async listOneOnOnes() {
    const rows = check(await sb().from('one_on_ones').select('*').order('meeting_date', { ascending: false })) as Row[];
    return rows.map((r) => ({
      id: r.id,
      withName: r.with_name,
      date: r.meeting_date,
      agenda: r.agenda,
      summary: r.summary,
      agreements: r.agreements ?? [],
      status: r.status,
    }));
  },

  async saveOneOnOne(i) {
    return toAward(
      check(
        await sb().rpc('save_one_on_one', {
          p_id: i.id,
          p_with: i.withName,
          p_date: i.date,
          p_agenda: i.agenda,
          p_summary: i.summary,
          p_agreements: i.agreements,
          p_status: i.status,
        }),
      ),
    );
  },

  async deleteOneOnOne(id) {
    check(await sb().rpc('delete_one_on_one', { p_id: id }));
  },

  async setCvContact(contact) {
    const db = sb();
    const { data } = await db.auth.getUser();
    const clean = Object.fromEntries(Object.entries(contact).map(([k, v]) => [k, (v ?? '').trim()]).filter(([, v]) => v));
    check(await db.from('profiles').update({ cv_contact: clean }).eq('id', data.user?.id ?? ''));
  },

  async listExperiences() {
    const rows = check(await sb().from('career_experiences').select('*').order('start_date', { ascending: false })) as Row[];
    return rows.map((r) => ({
      id: r.id,
      company: r.company,
      roleTitle: r.role_title,
      employmentType: r.employment_type,
      location: r.location,
      startDate: r.start_date,
      endDate: r.end_date,
      description: r.description,
      achievements: r.achievements ?? [],
      skills: r.skills ?? [],
    }));
  },

  async saveExperience(i) {
    return toAward(
      check(
        await sb().rpc('save_experience', {
          p_id: i.id,
          p_company: i.company,
          p_role_title: i.roleTitle,
          p_employment_type: i.employmentType,
          p_location: i.location,
          p_start: i.startDate,
          p_end: i.endDate,
          p_description: i.description,
          p_achievements: i.achievements,
          p_skills: i.skills,
        }),
      ),
    );
  },

  async deleteExperience(id) {
    check(await sb().rpc('delete_experience', { p_id: id }));
  },

  async listEducation() {
    const rows = check(await sb().from('education_records').select('*').order('end_date', { ascending: false, nullsFirst: true })) as Row[];
    return rows.map((r) => ({
      id: r.id,
      institution: r.institution,
      course: r.course,
      level: r.level,
      status: r.status,
      startDate: r.start_date,
      endDate: r.end_date,
      description: r.description,
      skills: r.skills ?? [],
    }));
  },

  async saveEducation(i) {
    return toAward(
      check(
        await sb().rpc('save_education', {
          p_id: i.id,
          p_institution: i.institution,
          p_course: i.course,
          p_level: i.level,
          p_status: i.status,
          p_start: i.startDate,
          p_end: i.endDate,
          p_description: i.description,
          p_skills: i.skills,
        }),
      ),
    );
  },

  async deleteEducation(id) {
    check(await sb().rpc('delete_education', { p_id: id }));
  },

  async setCvSummary(text) {
    const db = sb();
    const { data } = await db.auth.getUser();
    check(await db.from('profiles').update({ cv_summary: text.trim() || null }).eq('id', data.user?.id ?? ''));
  },

  async listLifeTree() {
    const rows = check(await sb().from('life_tree_versions').select('id, scores, note, created_at').order('created_at', { ascending: false }).limit(20)) as Row[];
    return rows.map((r) => ({ id: r.id, scores: r.scores ?? {}, note: r.note, createdAt: r.created_at }));
  },

  async saveLifeTree(scores, note) {
    check(await sb().from('life_tree_versions').insert({ scores, note: note?.trim() || null }));
  },

  async listCheckins() {
    const rows = check(await sb().from('wellbeing_checkins').select('id, mood, reason, created_at').order('created_at', { ascending: false }).limit(30)) as Row[];
    return rows.map((r) => ({ id: r.id, mood: r.mood, reason: r.reason, createdAt: r.created_at }));
  },

  async addCheckin(mood, reason) {
    check(await sb().from('wellbeing_checkins').insert({ mood, reason: reason?.trim() || null }));
  },

  async deleteWellbeing(kind, id) {
    const db = sb();
    const { data } = await db.auth.getUser();
    const table = kind === 'arvore' ? 'life_tree_versions' : 'wellbeing_checkins';
    const q = db.from(table).delete().eq('user_id', data.user?.id ?? '');
    check(await (id ? q.eq('id', id) : q));
  },

  async issueCertificate() {
    return check(await sb().rpc('issue_platform_certificate')) as CertificateSnapshot;
  },

  async competencyMap() {
    const d = check(await sb().rpc('competency_map')) as Row;
    return {
      goal: d.goal ? { title: d.goal.title, targetRole: d.goal.target_role ?? null } : null,
      profile: d.profile ? { id: d.profile.id, roleLabel: d.profile.role_label, summary: d.profile.summary ?? null, source: d.profile.source } : null,
      competencies: ((d.competencies ?? []) as Row[]).map((c) => ({
        key: c.key,
        name: c.name,
        kind: c.kind,
        description: c.description ?? '',
        indicators: c.indicators ?? [],
        importance: c.importance ?? 2,
        confirmed: c.confirmed ?? 0,
        sourceKinds: c.source_kinds ?? 0,
        status: c.status,
        evidence: ((c.evidence ?? []) as Row[]).map(toEvidence),
      })),
      pending: d.pending ?? 0,
    };
  },

  async ensureCompetencyProfile() {
    await callCompetencias('perfil');
  },

  async analyzeEvidence() {
    const d = await callCompetencias('analisar');
    return { analyzed: d?.analyzed ?? 0, suggested: d?.suggested ?? 0 };
  },

  async listSuggestions() {
    return ((check(await sb().rpc('competency_suggestions')) ?? []) as Row[]).map((e) => ({ ...toEvidence(e), competencyKey: e.competency_key }));
  },

  async decideEvidence(id, accept) {
    return toAward(check(await sb().rpc('decide_competency_evidence', { p_id: id, p_accept: accept })));
  },

  async removeEvidence(id) {
    check(await sb().rpc('remove_competency_evidence', { p_id: id }));
  },

  async recommendCourses(competencyKey) {
    const d = await callFunction('cursos', { action: 'recomendar', competency_key: competencyKey });
    return ((d?.courses ?? []) as Row[]).map((c) => ({
      provider: c.provider,
      id: c.external_id,
      title: c.title,
      summary: c.summary,
      durationMin: c.duration_min,
      level: c.level,
      free: c.free,
      certificate: c.certificate,
      url: c.url,
      imageUrl: c.image_url,
      score: c.score,
      reason: c.reason,
    }));
  },

  async listMentorConversations() {
    const rows = check(await sb().from('mentor_conversations').select('id, title, updated_at').order('updated_at', { ascending: false }).limit(50)) as Row[];
    return rows.map((c) => ({ id: c.id, title: c.title, updatedAt: c.updated_at }));
  },

  async listMentorMessages(conversationId) {
    const rows = check(await sb().from('mentor_messages').select('id, role, content, extras, created_at').eq('conversation_id', conversationId).order('created_at')) as Row[];
    return rows.map(toMentorMessage);
  },

  async sendMentor(conversationId, text) {
    const d = await callFunction('mentor', { action: 'enviar', conversation_id: conversationId, message: text }, MENTOR_IA_ERRORS);
    return { conversationId: d.conversation_id, messages: ((d.messages ?? []) as Row[]).map(toMentorMessage) };
  },

  async deleteMentorConversation(id) {
    check(await sb().rpc('delete_mentor_conversation', { p_id: id }));
  },

  async setJobPrefs(prefs) {
    const { data: auth } = await sb().auth.getUser();
    if (!auth.user) throw new Error('Sua sessão expirou. Saia e entre de novo.');
    check(await sb().from('profiles').update({ job_prefs: prefs }).eq('id', auth.user.id));
  },

  async refreshJobs(force) {
    const d = await callFunction('vagas', { action: 'buscar', force: Boolean(force) });
    return { providerReady: d?.provider_ready !== false };
  },

  async listJobs() {
    const [rows, last] = await Promise.all([
      sb().from('job_matches').select('*').order('saved', { ascending: false }).order('score', { ascending: false }).limit(60),
      sb().from('job_refreshes').select('refreshed_at, found').maybeSingle(),
    ]);
    return {
      providerReady: true,
      refreshedAt: last.data?.refreshed_at ?? null,
      found: last.data?.found ?? 0,
      matches: (check(rows) as Row[]).map(toJob),
    };
  },

  async dismissJob(id) {
    check(await sb().rpc('dismiss_job', { p_id: id }));
  },

  async saveJob(id, saved) {
    check(await sb().rpc('save_job', { p_id: id, p_saved: saved }));
  },

  async saveSwot(i) {
    const data = check(
      await sb().rpc('save_swot', {
        p_strengths: i.strengths,
        p_weaknesses: i.weaknesses,
        p_opportunities: i.opportunities,
        p_threats: i.threats,
        p_reflection: i.reflection ?? null,
      }),
    );
    return { ...toAward(data), version: (data as Row)?.version ?? 0 };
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

const XP = { onboarding: 100, objetivo: 50, diario: 20, leitura: 5, swot: 60, meta: 100, competencia: 15, trajetoria: 25, formacao: 25 };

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

/** Competências de exemplo do modo demonstração (no servidor, a IA monta as do cargo-meta). */
const DEMO_COMPETENCIES: (Omit<Competency, 'confirmed' | 'sourceKinds' | 'status' | 'evidence'> & { words: string[] })[] = [
  { key: 'analise_dados', name: 'Análise de dados', kind: 'habilidade', importance: 3, description: 'Transformar dados em decisões, com números que sustentam a recomendação.', indicators: ['Montou uma análise que mudou uma decisão', 'Mostrou um resultado com antes e depois'], words: ['dado', 'sql', 'consulta', 'relatorio', 'indicador', 'analise', 'planilha'] },
  { key: 'gestao_projetos', name: 'Gestão de projetos', kind: 'habilidade', importance: 3, description: 'Planejar, priorizar e entregar no prazo combinando escopo e recursos.', indicators: ['Entregou um projeto no prazo', 'Replanejou quando o escopo mudou'], words: ['projeto', 'prazo', 'entrega', 'cronograma', 'planej'] },
  { key: 'ferramentas_area', name: 'Domínio técnico da área', kind: 'habilidade', importance: 2, description: 'Usar bem as ferramentas e métodos principais do cargo.', indicators: ['Resolveu um problema técnico difícil', 'Concluiu uma formação na área'], words: ['otimiz', 'performance', 'curso', 'certifica', 'ferramenta', 'automat'] },
  { key: 'comunicacao', name: 'Comunicação', kind: 'comportamento', importance: 3, description: 'Explicar ideias com clareza para públicos diferentes.', indicators: ['Apresentou um resultado para a liderança', 'Recebeu feedback sobre clareza'], words: ['apresent', 'comunic', 'explic', 'reuniao', 'clareza'] },
  { key: 'lideranca', name: 'Liderança', kind: 'comportamento', importance: 2, description: 'Mobilizar pessoas em torno de um objetivo e desenvolver o time.', indicators: ['Conduziu uma iniciativa com outras pessoas', 'Ajudou alguém a se desenvolver'], words: ['lider', 'time', 'equipe', 'mentor', 'conduzi'] },
  { key: 'aprendizado_continuo', name: 'Aprendizado contínuo', kind: 'comportamento', importance: 2, description: 'Buscar e aplicar conhecimento novo com frequência.', indicators: ['Aplicou algo que acabou de aprender', 'Mantém uma rotina de estudo'], words: ['aprendi', 'estud', 'curso', 'leitura', 'feedback'] },
];

// ---------------------------------------------------------------- Mentor e vagas no modo demonstração

function demoMentorReply(msg: string, goal: Goal | null, hasProfile: boolean): { content: string; metas: MentorGoal[]; perguntas: string[] } {
  const role = goal?.targetRole || goal?.title;
  const n = msg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const head = 'Modo demonstração: com o servidor ligado, o Mentor IA responde com base no seu objetivo, nas suas competências e nos seus registros.\n\n';
  if (!role)
    return {
      content: `${head}Para eu te ajudar de verdade, comece definindo **seu objetivo de carreira** e o cargo que você quer alcançar. Com isso, consigo mostrar o que o cargo pede e qual o próximo passo.`,
      metas: [],
      perguntas: ['Como escolho um cargo-meta?', 'O que faço primeiro no app?'],
    };
  if (/entrevista|curriculo|vaga/.test(n))
    return {
      content: `${head}Para chegar bem em processos de **${role}**:\n- Separe 3 histórias suas no formato situação, ação e resultado.\n- Mostre números sempre que puder.\n- Registre essas histórias no **Diário**: elas viram evidência das suas competências e alimentam o currículo vivo.`,
      metas: [{ titulo: 'Escrever 3 histórias de resultado', criterio: 'Três registros no Diário com contexto, ação e resultado medido' }],
      perguntas: ['Como conto uma conquista com números?', 'Quais perguntas costumam cair?'],
    };
  return {
    content: `${head}Rumo a **${role}**, o caminho mais rápido é fechar o gap das competências que o cargo pede.\n- ${hasProfile ? 'Abra **Minhas competências** e escolha uma competência ainda sem evidência.' : 'Gere as competências do cargo em **Minhas competências**.'}\n- Defina uma meta pequena para praticá-la nas próximas 2 semanas.\n- Registre o que fez no Diário para virar evidência.`,
    metas: [{ titulo: 'Praticar uma competência do gap', criterio: 'Uma entrega concreta registrada no Diário em até 2 semanas' }],
    perguntas: ['Qual competência devo priorizar?', 'Como ganho experiência sem mudar de cargo?'],
  };
}

const DEMO_JOB_POOL: { title: string; company: string; words: string[] }[] = [
  { title: 'Analista de Dados Pleno', company: 'Empresa Exemplo A', words: ['dados', 'data', 'bi', 'analytics'] },
  { title: 'Cientista de Dados', company: 'Empresa Exemplo B', words: ['dados', 'data', 'cientista'] },
  { title: 'Gerente de Projetos', company: 'Empresa Exemplo C', words: ['projeto', 'projetos', 'pmo', 'gerente'] },
  { title: 'Coordenador(a) de Projetos', company: 'Empresa Exemplo D', words: ['projeto', 'projetos', 'coordenador'] },
  { title: 'Product Manager', company: 'Empresa Exemplo E', words: ['produto', 'product', 'pm'] },
  { title: 'Analista de RH Sênior', company: 'Empresa Exemplo F', words: ['rh', 'recursos', 'humanos', 'pessoas', 'talentos'] },
  { title: 'Desenvolvedor(a) Front-end', company: 'Empresa Exemplo G', words: ['desenvolvedor', 'front', 'frontend', 'react', 'software', 'programador'] },
  { title: 'Engenheiro(a) de Software', company: 'Empresa Exemplo H', words: ['desenvolvedor', 'software', 'engenheiro', 'backend', 'programador'] },
  { title: 'Analista de Marketing Digital', company: 'Empresa Exemplo I', words: ['marketing', 'digital', 'growth'] },
  { title: 'Coordenador(a) Comercial', company: 'Empresa Exemplo J', words: ['comercial', 'vendas', 'negocios'] },
  { title: 'Analista Financeiro', company: 'Empresa Exemplo K', words: ['financeiro', 'financas', 'controladoria', 'contabil'] },
  { title: 'Designer UX', company: 'Empresa Exemplo L', words: ['ux', 'ui', 'design', 'designer'] },
];

/** Vagas fictícias para mostrar o filtro: só aparecem as que têm relação com o cargo-meta. */
export function demoJobs(goal: Goal, prefs: JobPrefs): JobMatch[] {
  const n = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const role = n(`${goal.targetRole ?? ''} ${goal.title}`);
  const tokens = new Set(role.split(/[^a-z0-9]+/).filter((w) => w.length > 1));
  const city = prefs.cidade?.trim() || 'Brasil';
  return DEMO_JOB_POOL.filter((j) => j.words.some((w) => tokens.has(w))).map((j, i) => ({
    id: `exemplo-${n(j.title).replace(/[^a-z0-9]+/g, '-')}`,
    provider: 'exemplo',
    title: j.title,
    company: j.company,
    location: prefs.remoto && i % 2 ? 'Remoto' : city,
    snippet: 'Vaga de exemplo para você ver como a tela funciona. As vagas reais chegam quando as plataformas de vagas forem conectadas.',
    salary: null,
    link: null,
    postedAt: new Date().toISOString(),
    score: 90 - i * 6,
    reason: `Exemplo: o título combina com o seu cargo-meta (${goal.targetRole || goal.title}).`,
    skillsHave: [],
    skillsMissing: [],
    saved: false,
    example: true,
  }));
}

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
      radarTopics: [],
      cvSummary: null,
      cvContact: {},
      jobPrefs: {},
    } as Profile,
    goal: null as Goal | null,
    journal: [] as JournalEntry[],
    unlocked: [] as { id: string; code: string; celebrated: boolean; unlockedAt: string }[],
    events: [] as XpEvent[],
    radar: EXAMPLE_RADAR.map((r) => ({ ...r, dismissed: false })),
    swots: [] as Swot[],
    milestones: [] as Milestone[],
    portfolio: [] as PortfolioItem[],
    feedbacks: [] as Feedback[],
    oneOnOnes: [] as OneOnOne[],
    lifeTree: [] as LifeTreeVersion[],
    checkins: [] as Checkin[],
    competencyProfile: false,
    experiences: [] as Experience[],
    education: [] as Education[],
    evidence: [] as (CompetencySuggestion & { status: 'sugerida' | 'confirmada' | 'descartada' })[],
    scanned: new Set<string>(),
    mentor: [] as (MentorConversation & { messages: MentorMessage[] })[],
    jobs: null as JobMatch[] | null,
    dismissedJobs: new Set<string>(),
    xpSources: new Set<string>(),
  };

  const RULES: Record<number, [string, string]> = {
    [XP.onboarding]: ['onboarding_essencial', 'Concluir onboarding essencial'],
    [XP.objetivo]: ['objetivo_definido', 'Definir objetivo de carreira'],
    [XP.diario]: ['registro_diario_portfolio', 'Confirmar registro relevante de diário/portfólio'],
    [XP.leitura]: ['leitura_relevante', 'Confirmar leitura relevante'],
    [XP.swot]: ['swot_concluido', 'Concluir diagnóstico SWOT'],
    [XP.meta]: ['meta_concluida', 'Concluir meta de carreira'],
    [XP.trajetoria]: ['trajetoria_experiencia', 'Registrar uma experiência profissional na trajetória'],
    [XP.competencia]: ['competencia_evidenciada', 'Confirmar a primeira evidência de uma competência do cargo-meta'],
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

  const api: Backend = {
    async loadDashboard() {
      return {
        profile: { ...state.profile },
        goal: state.goal,
        journalCount: state.journal.length,
        readsCount: state.radar.filter((r) => r.read).length,
        unlockedCodes: state.unlocked.map((u) => u.code),
        unlocked: state.unlocked.map((u) => ({ id: u.id, code: u.code, unlockedAt: u.unlockedAt, verificationCode: null })),
        xpEvents: [...state.events],
        radar: state.radar.filter((r) => !r.dismissed).map((r) => ({ ...r })),
        swotVersion: state.swots[0]?.version ?? null,
        milestones: {
          open: state.milestones.filter((m) => m.status !== 'concluida').length,
          done: state.milestones.filter((m) => m.status === 'concluida').length,
        },
        counts: { portfolio: state.portfolio.length, feedbacks: state.feedbacks.length, oneOnOnes: state.oneOnOnes.filter((o) => o.status === 'realizada').length, experiences: state.experiences.length, education: state.education.length, mentorMessages: state.mentor.reduce((n, c) => n + c.messages.filter((m) => m.role === 'user').length, 0), savedJobs: (state.jobs ?? []).filter((j) => j.saved).length },
        competency: await api.competencyMap().then((m) => ({
          hasProfile: Boolean(m.profile),
          total: m.competencies.length,
          withEvidence: m.competencies.filter((c) => c.status !== 'sem_evidencia').length,
          evidenced: m.competencies.filter((c) => c.status === 'evidenciada').length,
        })),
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
      if (action === 'relevante') it.relevance = 1;
      if (action === 'pouco_relevante') it.relevance = -1;
      if (action === 'ler' && !it.read) {
        it.read = true;
        return { xp: award(`radar-${itemId}`, XP.leitura), unlocked: [] };
      }
      return { xp: 0, unlocked: [] };
    },
    async radarOpen(itemId) {
      const it = state.radar.find((r) => r.id === itemId);
      if (it) it.opened = true;
    },
    async listRadar() {
      return state.radar.map((r) => ({ ...r }));
    },
    async listSwot() {
      return state.swots.map((x) => ({ ...x }));
    },
    async setRadarTopics(topics) {
      state.profile.radarTopics = topics;
    },
    async listMilestones() {
      return state.milestones.map((m) => ({ ...m }));
    },
    async addMilestone(i) {
      if (i.title.trim().length < 3) throw new Error('O título da meta precisa ter de 3 a 120 caracteres.');
      if (i.criterion.trim().length < 5) throw new Error('Descreva o critério de sucesso com pelo menos 5 caracteres.');
      state.milestones.unshift({
        id: nextId(),
        title: i.title.trim(),
        criterion: i.criterion.trim(),
        skill: i.skill?.trim() || null,
        dueDate: i.dueDate ?? null,
        status: 'ativa',
        evidence: null,
        completedAt: null,
        createdAt: new Date().toISOString(),
      });
    },
    async setMilestoneStatus(id, status) {
      if (status === 'remover') state.milestones = state.milestones.filter((m) => m.id !== id || m.status === 'concluida');
      else state.milestones.forEach((m) => m.id === id && m.status !== 'concluida' && (m.status = status));
    },
    async completeMilestone(id, evidence) {
      if (evidence.trim().length < 10) throw new Error('Conte em uma frase como você atingiu o critério de sucesso.');
      const m = state.milestones.find((x) => x.id === id);
      if (!m || m.status === 'concluida') return { xp: 0, unlocked: [] };
      Object.assign(m, { status: 'concluida', evidence: evidence.trim(), completedAt: new Date().toISOString() });
      return { xp: award(`meta-${id}`, XP.meta), unlocked: unlock('missao_cumprida') };
    },
    async listPortfolio() {
      return state.portfolio.map((x) => ({ ...x }));
    },
    async addPortfolio(i) {
      if (i.title.trim().length < 3) throw new Error('O título precisa ter pelo menos 3 caracteres.');
      const item = { ...i, id: nextId(), createdAt: new Date().toISOString() };
      state.portfolio.unshift(item);
      return { xp: award(`portfolio-${item.id}`, XP.diario), unlocked: i.kind === 'resultado' ? unlock('resultado_que_importa') : [] };
    },
    async deletePortfolio(id) {
      state.portfolio = state.portfolio.filter((x) => x.id !== id);
    },
    async listFeedbacks() {
      return state.feedbacks.map((x) => ({ ...x }));
    },
    async addFeedback(i) {
      if (i.content.trim().length < 5) throw new Error('Escreva o feedback com pelo menos 5 caracteres.');
      const f = { ...i, id: nextId() };
      state.feedbacks.unshift(f);
      return { xp: award(`feedback-${f.id}`, XP.diario), unlocked: unlock('feedback_que_transforma') };
    },
    async deleteFeedback(id) {
      state.feedbacks = state.feedbacks.filter((x) => x.id !== id);
    },
    async listOneOnOnes() {
      return state.oneOnOnes.map((x) => ({ ...x, agreements: x.agreements.map((a) => ({ ...a })) }));
    },
    async saveOneOnOne(i) {
      const clean = { ...i, agreements: i.agreements.filter((a) => a.text.trim()) };
      let id = i.id;
      if (!id) {
        id = nextId();
        state.oneOnOnes.unshift({ ...clean, id });
      } else state.oneOnOnes = state.oneOnOnes.map((x) => (x.id === id ? { ...clean, id } : x));
      if (clean.status === 'realizada' && clean.agreements.length)
        return { xp: award(`umum-${id}`, XP.diario), unlocked: unlock('conversa_evolucao') };
      return { xp: 0, unlocked: [] };
    },
    async deleteOneOnOne(id) {
      state.oneOnOnes = state.oneOnOnes.filter((x) => x.id !== id);
    },
    async setCvContact(contact) {
      state.profile.cvContact = { ...contact };
    },
    async listExperiences() {
      return [...state.experiences].sort((a, b) => b.startDate.localeCompare(a.startDate)).map((x) => ({ ...x }));
    },
    async saveExperience(i) {
      if (i.id) {
        state.experiences = state.experiences.map((x) => (x.id === i.id ? { ...i } : x));
        return { xp: 0, unlocked: [] };
      }
      const id = nextId();
      state.experiences.push({ ...i, id });
      const xp = state.experiences.length <= 5 ? award(`experiencia-${id}`, XP.trajetoria) : 0;
      return { xp, unlocked: state.education.length ? unlock('minha_historia') : [] };
    },
    async deleteExperience(id) {
      state.experiences = state.experiences.filter((x) => x.id !== id);
    },
    async listEducation() {
      return state.education.map((x) => ({ ...x }));
    },
    async saveEducation(i) {
      let xp = 0;
      if (i.id) state.education = state.education.map((x) => (x.id === i.id ? { ...i } : x));
      else {
        const id = nextId();
        state.education.unshift({ ...i, id });
        xp = state.education.length <= 3 ? award(`formacao-${id}`, XP.formacao) : 0;
      }
      const unlocked = [...(state.experiences.length ? unlock('minha_historia') : []), ...(i.status === 'concluido' ? unlock('aprendizado_movimento') : [])];
      return { xp, unlocked };
    },
    async deleteEducation(id) {
      state.education = state.education.filter((x) => x.id !== id);
    },
    async setCvSummary(text) {
      state.profile.cvSummary = text.trim() || null;
    },
    async listLifeTree() {
      return state.lifeTree.map((x) => ({ ...x }));
    },
    async saveLifeTree(scores, note) {
      state.lifeTree.unshift({ id: nextId(), scores, note: note?.trim() || null, createdAt: new Date().toISOString() });
    },
    async listCheckins() {
      return state.checkins.map((x) => ({ ...x }));
    },
    async addCheckin(mood, reason) {
      state.checkins.unshift({ id: nextId(), mood, reason: reason?.trim() || null, createdAt: new Date().toISOString() });
    },
    async deleteWellbeing(kind, id) {
      if (kind === 'arvore') state.lifeTree = id ? state.lifeTree.filter((x) => x.id !== id) : [];
      else state.checkins = id ? state.checkins.filter((x) => x.id !== id) : [];
    },
    async competencyMap() {
      const goal = state.goal ? { title: state.goal.title, targetRole: state.goal.targetRole } : null;
      if (!goal || !state.competencyProfile) return { goal, profile: null, competencies: [], pending: 0 };
      return {
        goal,
        profile: { id: 'demo', roleLabel: goal.targetRole || goal.title, summary: 'Exemplo do modo demonstração: com o servidor ligado, a IA monta a lista específica do seu cargo-meta.', source: 'exemplo' as const },
        competencies: DEMO_COMPETENCIES.map((c) => {
          const ev = state.evidence.filter((e) => e.competencyKey === c.key && e.status === 'confirmada');
          const kinds = new Set(ev.map((e) => e.sourceKind)).size;
          const practical = ev.some((e) => e.sourceKind !== 'leitura');
          return {
            ...c,
            confirmed: ev.length,
            sourceKinds: kinds,
            status: ev.length === 0 ? 'sem_evidencia' : ev.length >= 3 && kinds >= 2 && practical ? 'evidenciada' : 'em_desenvolvimento',
            evidence: ev.map(({ id, sourceKind, sourceId, sourceTitle, rationale }) => ({ id, sourceKind, sourceId, sourceTitle, rationale })),
          };
        }),
        pending: state.evidence.filter((e) => e.status === 'sugerida').length,
      };
    },
    async ensureCompetencyProfile() {
      if (!state.goal) throw new Error('Defina seu objetivo e o cargo-meta antes.');
      state.competencyProfile = true;
    },
    async analyzeEvidence() {
      if (!state.goal) throw new Error('Defina seu objetivo e o cargo-meta antes.');
      state.competencyProfile = true;
      const items: { kind: EvidenceSource; id: string; title: string; text: string }[] = [
        ...state.journal.map((j) => ({ kind: 'diario' as const, id: j.id, title: j.body.slice(0, 80), text: [j.body, j.action, j.result, j.learning, j.skills.join(' ')].join(' ') })),
        ...state.portfolio.map((p) => ({ kind: 'portfolio' as const, id: p.id, title: p.title, text: [p.title, p.description, p.result, p.skills.join(' ')].join(' ') })),
        ...state.feedbacks.map((f) => ({ kind: 'feedback' as const, id: f.id, title: `Feedback: ${f.content.slice(0, 60)}`, text: f.content })),
        ...state.oneOnOnes.filter((o) => o.status === 'realizada').map((o) => ({ kind: 'umum' as const, id: o.id ?? '', title: `Conversa 1:1: ${(o.summary ?? '').slice(0, 60)}`, text: `${o.summary ?? ''} ${o.agreements.map((a) => a.text).join(' ')}` })),
      ].filter((i) => !state.scanned.has(`${i.kind}:${i.id}`));
      let suggested = 0;
      const n = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      for (const it of items) {
        state.scanned.add(`${it.kind}:${it.id}`);
        const text = n(it.text);
        for (const c of DEMO_COMPETENCIES.filter((c) => c.words.some((w) => text.includes(w))).slice(0, 3)) {
          state.evidence.push({ id: nextId(), competencyKey: c.key, sourceKind: it.kind, sourceId: it.id, sourceTitle: it.title, rationale: `Exemplo: o registro fala de ${c.name.toLowerCase()}.`, status: 'sugerida' });
          suggested++;
        }
      }
      return { analyzed: items.length, suggested };
    },
    async listSuggestions() {
      return state.evidence.filter((e) => e.status === 'sugerida').map(({ status: _s, ...e }) => e);
    },
    async decideEvidence(id, accept) {
      const ev = state.evidence.find((e) => e.id === id);
      if (!ev) throw new Error('Evidência não encontrada.');
      ev.status = accept ? 'confirmada' : 'descartada';
      return { xp: accept ? award(`competencia:${ev.competencyKey}`, XP.competencia) : 0, unlocked: [] };
    },
    async removeEvidence(id) {
      const ev = state.evidence.find((e) => e.id === id);
      if (ev) ev.status = 'descartada';
    },
    async issueCertificate() {
      const j = (k: JournalKind) => state.journal.filter((e) => e.kind === k).length;
      return {
        name: state.profile.displayName,
        xp: state.profile.xp,
        area: state.profile.area,
        job_title: state.profile.jobTitle,
        desafios: j('desafio'),
        aprendizados: j('aprendizado') + state.portfolio.filter((p) => p.kind === 'formacao').length,
        eventos: j('evento'),
        feedbacks: j('feedback') + state.feedbacks.length,
        conquistas: j('conquista') + state.portfolio.filter((p) => p.kind === 'resultado' || p.kind === 'reconhecimento').length,
        metas: state.milestones.filter((m) => m.status === 'concluida').length,
        leituras: state.radar.filter((r) => r.read).length,
        medalhas: state.unlocked.flatMap((u) => {
          const a = achievementByCode(u.code);
          return a ? [{ code: a.code, name: a.name, category: a.category, icon: a.icon, unlocked_at: u.unlockedAt }] : [];
        }),
        verification_code: 'DEMONSTRACAO',
        issued_at: new Date().toISOString(),
      };
    },
    async saveSwot(i) {
      const version = (state.swots[0]?.version ?? 0) + 1;
      state.swots.unshift({ ...i, version, createdAt: new Date().toISOString() });
      return { xp: award('swot-inicial', XP.swot), unlocked: unlock('eu_me_conheco'), version };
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
    async recommendCourses(competencyKey) {
      await new Promise((r) => setTimeout(r, 600));
      const c = DEMO_COMPETENCIES.find((x) => x.key === competencyKey);
      if (!c) return [];
      return [
        { provider: 'exemplo', id: `${c.key}-1`, title: `${c.name} na prática`, summary: 'Curso de exemplo do modo demonstração.', durationMin: 240, level: null, free: true, certificate: true, url: null, imageUrl: null, score: 88, reason: `Exemplo: desenvolve ${c.name.toLowerCase()} com exercícios.` },
        { provider: 'exemplo', id: `${c.key}-2`, title: `Fundamentos de ${c.name.toLowerCase()}`, summary: 'Curso de exemplo do modo demonstração.', durationMin: 90, level: null, free: true, certificate: false, url: null, imageUrl: null, score: 76, reason: 'Exemplo: base teórica para começar.' },
      ];
    },
    async listMentorConversations() {
      return state.mentor.map(({ messages: _m, ...c }) => c).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async listMentorMessages(conversationId) {
      return [...(state.mentor.find((c) => c.id === conversationId)?.messages ?? [])];
    },
    async sendMentor(conversationId, text) {
      const msg = text.trim();
      if (!msg) throw new Error('Escreva sua pergunta antes de enviar.');
      await new Promise((r) => setTimeout(r, 900));
      let conv = conversationId ? state.mentor.find((c) => c.id === conversationId) : undefined;
      const now = new Date();
      if (!conv) {
        conv = { id: nextId(), title: msg.slice(0, 60), updatedAt: now.toISOString(), messages: [] };
        state.mentor.push(conv);
      }
      const reply = demoMentorReply(msg, state.goal, state.competencyProfile);
      const pair: MentorMessage[] = [
        { id: nextId(), role: 'user', content: msg, metas: [], perguntas: [], createdAt: now.toISOString() },
        { id: nextId(), role: 'assistant', content: reply.content, metas: reply.metas, perguntas: reply.perguntas, createdAt: new Date(now.getTime() + 1).toISOString() },
      ];
      conv.messages.push(...pair);
      conv.updatedAt = pair[1].createdAt;
      return { conversationId: conv.id, messages: pair };
    },
    async deleteMentorConversation(id) {
      state.mentor = state.mentor.filter((c) => c.id !== id);
    },
    async setJobPrefs(prefs) {
      state.profile.jobPrefs = { ...prefs };
      state.jobs = null;
    },
    async refreshJobs() {
      if (!state.goal) throw new Error('Defina seu objetivo e o cargo-meta antes.');
      const saved = (state.jobs ?? []).filter((j) => j.saved);
      const fresh = demoJobs(state.goal, state.profile.jobPrefs).filter((j) => !state.dismissedJobs.has(j.id) && !saved.some((s) => s.id === j.id));
      state.jobs = [...saved, ...fresh];
      return { providerReady: false };
    },
    async listJobs() {
      return {
        providerReady: false,
        refreshedAt: state.jobs ? new Date().toISOString() : null,
        found: state.jobs?.length ?? 0,
        matches: [...(state.jobs ?? [])].sort((a, b) => Number(b.saved) - Number(a.saved) || b.score - a.score),
      };
    },
    async dismissJob(id) {
      state.dismissedJobs.add(id);
      state.jobs = (state.jobs ?? []).filter((j) => j.id !== id);
    },
    async saveJob(id, saved) {
      const j = (state.jobs ?? []).find((x) => x.id === id);
      if (j) j.saved = saved;
    },
  };
  return api;
}
