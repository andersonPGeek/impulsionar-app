import { ACHIEVEMENTS } from '@/game/catalog';
import type { Backend, CompetencyMap, CvContact, Dashboard, Education, Experience, Feedback, PortfolioItem, Swot } from './backend';
import { EMPLOYMENT, LEVELS } from './labels';

/** Um item com título, organização, período e detalhes (experiência, formação ou projeto). */
export type CvEntry = { id: string; title: string; org: string | null; period: string; tag: string | null; text: string | null; bullets: string[]; result: string | null };

export type CvData = {
  name: string;
  headline: string;
  contact: CvContact;
  summary: string | null;
  goal: string | null;
  experiences: CvEntry[];
  education: CvEntry[];
  courses: CvEntry[];
  projects: CvEntry[];
  technical: string[];
  behavioral: string[];
  skills: string[];
  strengths: string[];
  recognitions: { text: string; from: string }[];
  medals: { code: string; name: string; category: string; icon: string }[];
  /** Quantas seções principais ainda estão vazias (para incentivar a completar). */
  missing: { key: 'trajetoria' | 'formacao' | 'projetos' | 'swot' | 'resumo' | 'competencias'; label: string }[];
};

const monthYear = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' });

function duration(start: string, end: string | null) {
  const a = new Date(`${start}T12:00:00`);
  const b = end ? new Date(`${end}T12:00:00`) : new Date();
  const months = Math.max(1, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1);
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} ano${y > 1 ? 's' : ''}` : '', m ? `${m} ${m > 1 ? 'meses' : 'mês'}` : ''].filter(Boolean).join(' e ');
}

const RELATION: Record<string, string> = { gestor: 'gestor(a)', colega: 'colega', cliente: 'cliente', mentor: 'mentor(a)', liderado: 'liderado(a)', outro: 'contato' };

/** Busca tudo que compõe o currículo. Falhas de partes opcionais não derrubam o resto. */
export async function loadCvSources(backend: Backend) {
  const safe = <T>(p: Promise<T>, fallback: T) => p.catch(() => fallback);
  const [experiences, education, portfolio, journal, feedbacks, swots, map] = await Promise.all([
    safe(backend.listExperiences(), [] as Experience[]),
    safe(backend.listEducation(), [] as Education[]),
    backend.listPortfolio(),
    safe(backend.listJournal(), []),
    safe(backend.listFeedbacks(), [] as Feedback[]),
    safe(backend.listSwot(), [] as Swot[]),
    safe(backend.competencyMap(), null as CompetencyMap | null),
  ]);
  return { experiences, education, portfolio, journalSkills: journal.flatMap((j) => j.skills), feedbacks, swot: swots[0] ?? null, map };
}
export type CvSources = Awaited<ReturnType<typeof loadCvSources>>;

export function buildCv(d: Dashboard | null, src: CvSources, summaryOverride?: string | null): CvData {
  const p = d?.profile;
  const current = src.experiences.find((e) => !e.endDate) ?? src.experiences[0];
  const headline = current ? `${current.roleTitle}${!current.endDate ? ` · ${current.company}` : ''}` : [p?.jobTitle, p?.area].filter(Boolean).join(' · ') || 'Profissional';

  const experiences: CvEntry[] = [
    ...src.experiences.map((e) => ({
      id: e.id ?? e.company,
      title: e.roleTitle,
      org: [e.company, e.employmentType ? EMPLOYMENT.find((t) => t.id === e.employmentType)?.label : null, e.location].filter(Boolean).join(' · '),
      period: `${monthYear(e.startDate)} – ${e.endDate ? monthYear(e.endDate) : 'atual'} (${duration(e.startDate, e.endDate)})`,
      tag: null,
      text: e.description,
      bullets: e.achievements,
      result: null,
    })),
    // Experiências antigas registradas no portfólio continuam aparecendo.
    ...src.portfolio.filter((i) => i.kind === 'experiencia').map((i) => portfolioEntry(i)),
  ];

  const formal = src.education.filter((e) => e.level !== 'curso_livre' && e.level !== 'certificacao');
  const short = src.education.filter((e) => e.level === 'curso_livre' || e.level === 'certificacao');
  const eduEntry = (e: Education): CvEntry => ({
    id: e.id ?? e.course,
    title: e.course,
    org: e.institution,
    period: [e.startDate && monthYear(e.startDate), e.endDate ? monthYear(e.endDate) : e.status === 'cursando' ? 'atual' : null].filter(Boolean).join(' – '),
    tag: `${LEVELS.find((l) => l.id === e.level)?.label ?? ''}${e.status !== 'concluido' ? ` · ${e.status === 'cursando' ? 'cursando' : 'trancado'}` : ''}`,
    text: e.description,
    bullets: [],
    result: null,
  });

  const comps = src.map?.competencies.filter((c) => c.status !== 'sem_evidencia') ?? [];
  const compNames = new Set(comps.map((c) => c.name.toLowerCase()));
  const counts = new Map<string, number>();
  [...src.experiences.flatMap((e) => e.skills), ...src.education.flatMap((e) => e.skills), ...src.portfolio.flatMap((i) => i.skills), ...src.journalSkills].forEach((s) => {
    const k = s.trim();
    if (k && !compNames.has(k.toLowerCase())) counts.set(k, (counts.get(k) ?? 0) + 1);
  });
  const skills = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 24);

  const strengths = (src.swot?.strengths ?? []).slice().sort((a, b) => b.priority - a.priority).map((s) => s.text).filter(Boolean).slice(0, 6);
  const recognitions = src.feedbacks
    .filter((f) => f.kind === 'reconhecimento')
    .slice(0, 3)
    .map((f) => ({ text: f.content, from: f.relation ? RELATION[f.relation] ?? 'contato' : 'contato' }));
  const medals = ACHIEVEMENTS.filter((a) => d?.unlockedCodes.includes(a.code)).map((a) => ({ code: a.code, name: a.name, category: a.category, icon: a.icon }));
  const summary = (summaryOverride ?? p?.cvSummary ?? '').trim() || null;
  const projects = src.portfolio.filter((i) => ['projeto', 'resultado', 'reconhecimento'].includes(i.kind)).map(portfolioEntry);

  const missing: CvData['missing'] = [];
  if (!summary) missing.push({ key: 'resumo', label: 'Resumo profissional' });
  if (!experiences.length) missing.push({ key: 'trajetoria', label: 'Experiências profissionais' });
  if (!src.education.length && !src.portfolio.some((i) => i.kind === 'formacao')) missing.push({ key: 'formacao', label: 'Formação acadêmica' });
  if (!projects.length) missing.push({ key: 'projetos', label: 'Projetos e resultados' });
  if (!strengths.length) missing.push({ key: 'swot', label: 'Pontos fortes (SWOT)' });
  if (!comps.length) missing.push({ key: 'competencias', label: 'Competências com evidência' });

  return {
    name: p?.displayName ?? '',
    headline,
    contact: p?.cvContact ?? {},
    summary,
    goal: d?.goal ? (d.goal.targetRole ? `${d.goal.title} · cargo-meta: ${d.goal.targetRole}` : d.goal.title) : null,
    experiences,
    education: [...formal.map(eduEntry), ...src.portfolio.filter((i) => i.kind === 'formacao').map(portfolioEntry)],
    courses: short.map(eduEntry),
    projects,
    technical: comps.filter((c) => c.kind === 'habilidade').map((c) => c.name),
    behavioral: comps.filter((c) => c.kind === 'comportamento').map((c) => c.name),
    skills,
    strengths,
    recognitions,
    medals,
    missing,
  };
}

function portfolioEntry(i: PortfolioItem): CvEntry {
  return {
    id: i.id,
    title: i.title,
    org: i.organization,
    period: i.startDate ? `${monthYear(i.startDate)} – ${i.endDate ? monthYear(i.endDate) : 'atual'}` : i.endDate ? monthYear(i.endDate) : '',
    tag: null,
    text: i.description,
    bullets: [],
    result: i.result,
  };
}
