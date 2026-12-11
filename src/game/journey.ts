import type { Href } from 'expo-router';

import type { Dashboard } from '@/lib/backend';

/**
 * Jornada = níveis. São 6 níveis fixos, iguais para qualquer cargo ou objetivo. Cada nível é um
 * capítulo de missões que leva a pessoa a usar cada funcionalidade do app pelo menos uma vez.
 * Concluir o capítulo sobe de nível; concluir o 6º é chegar ao cume: pronta para o objetivo
 * (prontidão estimada pelo app, não uma certificação nem promoção).
 * O XP continua sendo a pontuação oficial (calculada no servidor) e aparece junto.
 */
export type JourneyStep = { id: string; label: string; icon: string; done: boolean; soon?: boolean; href?: Href };
export type JourneyLevel = { index: number; name: string; icon: string; chapter: string; about: string; steps: JourneyStep[]; done: boolean };
export type Journey = {
  levels: JourneyLevel[];
  /** Nível atual (0..5). No cume, fica em 5 com summit = true. */
  current: number;
  summit: boolean;
  /** Missões do nível atual concluídas / total (as "em breve" não contam). */
  progress: number;
  remaining: number;
  /** O capítulo atual só tem missões ainda em construção. */
  waiting: boolean;
};

export function buildJourney(d: Dashboard | null): Journey {
  const p = d?.profile;
  const reads = d?.readsCount ?? 0;
  const journal = d?.journalCount ?? 0;
  const swot = d?.swotVersion ?? 0;
  const metasDone = d?.milestones.done ?? 0;
  const metasTotal = metasDone + (d?.milestones.open ?? 0);
  const has = (code: string) => Boolean(d?.unlockedCodes.includes(code));
  const comp = d?.competency ?? { hasProfile: false, total: 0, withEvidence: 0, evidenced: 0 };

  const raw: Omit<JourneyLevel, 'index' | 'done'>[] = [
    {
      name: 'Explorador',
      icon: 'compass',
      chapter: 'Primeiros passos',
      about: 'Você começa a mapear quem é e para onde quer ir.',
      steps: [
        { id: 'perfil', label: 'Primeiro passo', icon: 'shoe-print', done: Boolean(p?.onboarded), href: '/onboarding' },
        { id: 'avatar', label: 'Escolher avatar', icon: 'account-star', done: Boolean(p?.avatar), href: '/avatar' },
        { id: 'norte', label: 'Norte definido', icon: 'compass', done: Boolean(d?.goal), href: '/objetivo' },
        { id: 'interesses', label: 'Interesses do Radar', icon: 'tune-variant', done: (p?.radarTopics.length ?? 0) > 0, href: '/radar?interesses=1' as Href },
        { id: 'diario', label: 'Primeiro capítulo', icon: 'notebook-edit', done: journal > 0, href: '/diario/novo' },
      ],
    },
    {
      name: 'Protagonista',
      icon: 'sprout',
      chapter: 'Autoconhecimento',
      about: 'Você conhece suas forças e assume o comando do plano.',
      steps: [
        { id: 'trajetoria', label: 'Minha história (cargos e formação)', icon: 'timeline-text', done: has('minha_historia'), href: '/trajetoria' as Href },
        { id: 'swot', label: 'Eu me conheço', icon: 'head-lightbulb', done: swot >= 1, href: '/swot' as Href },
        { id: 'leitura1', label: 'Primeira leitura', icon: 'radar', done: reads >= 1, href: '/radar' as Href },
        { id: 'mentor1', label: 'Conversar com o Mentor IA', icon: 'robot-happy', done: (d?.counts.mentorMessages ?? 0) >= 3, href: '/mentor' as Href },
        { id: 'competencias', label: 'Competências do cargo-meta', icon: 'bullseye-arrow', done: comp.hasProfile, href: '/competencias' as Href },
        { id: 'meta1', label: 'Primeira meta', icon: 'map-marker-path', done: metasTotal > 0, href: '/metas' as Href },
        { id: 'mente', label: `Mente curiosa (${Math.min(reads, 5)}/5)`, icon: 'book-open-variant', done: reads >= 5, href: '/radar' as Href },
      ],
    },
    {
      name: 'Construtor',
      icon: 'wall',
      chapter: 'Plano em ação',
      about: 'Você transforma o plano em resultados e evidências.',
      steps: [
        { id: 'missao', label: 'Missão cumprida', icon: 'flag-checkered', done: metasDone >= 1, href: '/metas' as Href },
        { id: 'resultado', label: 'Resultado que importa', icon: 'star-circle', done: has('resultado_que_importa'), href: '/diario/novo' },
        { id: 'diario5', label: `Diário em dia (${Math.min(journal, 5)}/5)`, icon: 'notebook-multiple', done: journal >= 5, href: '/diario/novo' },
        { id: 'revisao', label: 'Revisar a SWOT', icon: 'compass-rose', done: swot >= 2, href: '/swot' as Href },
        { id: 'portfolio', label: 'Primeiro item no portfólio', icon: 'briefcase-check', done: (d?.counts.portfolio ?? 0) > 0, href: '/portfolio' as Href },
        { id: 'feedback', label: 'Feedback que transforma', icon: 'message-star', done: has('feedback_que_transforma'), href: '/feedbacks' as Href },
        { id: 'evidencias', label: `Evidências em competências (${Math.min(comp.withEvidence, 3)}/3)`, icon: 'check-decagram', done: comp.withEvidence >= 3, href: '/competencias' as Href },
      ],
    },
    {
      name: 'Evolução contínua',
      icon: 'rocket-launch',
      chapter: 'Aprendizado',
      about: 'Aprender e aplicar vira parte da sua rotina.',
      steps: [
        { id: 'formacao', label: 'Aprendizado em movimento', icon: 'school', done: has('aprendizado_movimento'), href: '/trajetoria?aba=formacao' as Href },
        { id: 'micro', label: 'Conhecimento comprovado', icon: 'head-check', done: has('conhecimento_comprovado'), soon: true },
        { id: 'pratica', label: 'Da teoria à prática', icon: 'hammer-wrench', done: has('teoria_pratica'), soon: true },
        { id: 'atualizado', label: `Sempre atualizado (${Math.min(reads, 25)}/25)`, icon: 'newspaper-variant', done: reads >= 25, href: '/radar' as Href },
      ],
    },
    {
      name: 'Multiplicador',
      icon: 'star-four-points',
      chapter: 'Mercado',
      about: 'Você testa seu valor no mercado e prepara as conversas certas.',
      steps: [
        { id: 'oportunidade', label: 'Olhar para o futuro (salvar uma vaga)', icon: 'telescope', done: has('olhar_futuro') || (d?.counts.savedJobs ?? 0) > 0, href: '/oportunidades' as Href },
        { id: 'entrevista', label: 'Pronto para a conversa', icon: 'microphone', done: has('pronto_conversa'), soon: true },
        { id: 'umum', label: 'Conversa de evolução (1:1)', icon: 'account-voice', done: has('conversa_evolucao'), href: '/feedbacks' as Href },
      ],
    },
    {
      name: 'Jornada avançada',
      icon: 'image-filter-hdr',
      chapter: 'Rumo ao cume',
      about: 'A reta final: evidências sólidas e metas do objetivo concluídas.',
      steps: [
        { id: 'legado', label: `Construindo legado (${Math.min(journal, 10)}/10)`, icon: 'pillar', done: journal >= 10, href: '/diario/novo' },
        { id: 'curriculo', label: 'Currículo vivo com resumo', icon: 'file-account', done: Boolean(p?.cvSummary), href: '/curriculo' as Href },
        {
          id: 'gap',
          label: comp.total ? `Competências evidenciadas (${comp.evidenced}/${comp.total})` : 'Competências evidenciadas',
          icon: 'bullseye-arrow',
          done: comp.total > 0 && comp.evidenced >= comp.total,
          href: '/competencias' as Href,
        },
        { id: 'metas3', label: `Metas concluídas (${Math.min(metasDone, 3)}/3)`, icon: 'flag-variant', done: metasDone >= 3, href: '/metas' as Href },
        { id: 'trilha', label: 'Trilha concluída', icon: 'road-variant', done: false, soon: true },
        { id: 'mentor', label: 'Revisão com o Mentor', icon: 'robot-happy-outline', done: false, soon: true },
      ],
    },
  ];

  const levels: JourneyLevel[] = raw.map((l, index) => ({ ...l, index, done: l.steps.every((s) => s.done) }));
  // Sobe de nível ao concluir o capítulo; os capítulos são em sequência.
  let current = 0;
  while (current < levels.length && levels[current].done) current++;
  const summit = current >= levels.length;
  if (summit) current = levels.length - 1;
  const steps = levels[current].steps;
  const available = steps.filter((s) => !s.soon);
  const doneCount = steps.filter((s) => s.done).length;
  return {
    levels,
    current,
    summit,
    progress: summit ? 1 : doneCount / steps.length,
    remaining: steps.length - doneCount,
    waiting: !summit && available.every((s) => s.done),
  };
}
