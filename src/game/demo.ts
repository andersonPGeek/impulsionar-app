/** Dados de demonstração usados enquanto as telas reais não estão ligadas ao Supabase. */
export type Mission = {
  id: string;
  title: string;
  description: string;
  xp: number;
  icon: string;
  color: string;
  done?: boolean;
};

export const DEMO_MISSIONS: Mission[] = [
  {
    id: 'onboarding',
    title: 'O primeiro passo',
    description: 'Complete seu perfil essencial',
    xp: 100,
    icon: 'flag-checkered',
    color: '#2ECC70',
  },
  {
    id: 'swot',
    title: 'Eu me conheço',
    description: 'Faça seu diagnóstico SWOT',
    xp: 60,
    icon: 'compass-rose',
    color: '#9333EA',
  },
  {
    id: 'objetivo',
    title: 'Norte definido',
    description: 'Defina seu primeiro objetivo de carreira',
    xp: 50,
    icon: 'target',
    color: '#FBBF24',
  },
  {
    id: 'diario',
    title: 'Meu primeiro capítulo',
    description: 'Registre algo no diário de carreira',
    xp: 20,
    icon: 'notebook-edit',
    color: '#3B82F6',
  },
];

export const DEMO_BADGES = [
  { id: 'primeiro-passo', name: 'O primeiro passo', icon: 'shoe-print', unlocked: true },
  { id: 'eu-me-conheco', name: 'Eu me conheço', icon: 'head-lightbulb', unlocked: false },
  { id: 'norte-definido', name: 'Norte definido', icon: 'compass', unlocked: false },
  { id: 'mente-curiosa', name: 'Mente curiosa', icon: 'book-open-variant', unlocked: false },
  { id: 'pronto-conversa', name: 'Pronto para a conversa', icon: 'microphone', unlocked: false },
  { id: 'missao-cumprida', name: 'Missão cumprida', icon: 'trophy', unlocked: false },
];
