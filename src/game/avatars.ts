/** Arquétipos de avatar ligados à personalidade profissional. Arte original desenhada em SVG. */
export type ArchetypeId = 'explorador' | 'estrategista' | 'criativo' | 'construtor' | 'analista' | 'comunicador' | 'guardiao' | 'visionario';

export type Archetype = {
  id: ArchetypeId;
  name: string;
  tagline: string;
  traits: string[];
  bg: [string, string];
  outfit: string;
  accent: string;
};

export const ARCHETYPES: Archetype[] = [
  { id: 'explorador', name: 'Explorador(a)', tagline: 'Curioso(a), adora descobrir caminhos novos.', traits: ['curiosidade', 'coragem', 'adaptação'], bg: ['#4ADE80', '#15803D'], outfit: '#166534', accent: '#D6A55B' },
  { id: 'estrategista', name: 'Estrategista', tagline: 'Enxerga o tabuleiro e planeja cada jogada.', traits: ['planejamento', 'visão', 'foco'], bg: ['#60A5FA', '#1E3A8A'], outfit: '#0D3B68', accent: '#FBBF24' },
  { id: 'criativo', name: 'Criativo(a)', tagline: 'Transforma ideias em algo que ninguém viu.', traits: ['criatividade', 'originalidade', 'sensibilidade'], bg: ['#F0ABFC', '#9333EA'], outfit: '#7E22CE', accent: '#F472B6' },
  { id: 'construtor', name: 'Construtor(a)', tagline: 'Mão na massa: faz acontecer.', traits: ['execução', 'persistência', 'pragmatismo'], bg: ['#FDBA74', '#C2410C'], outfit: '#9A3412', accent: '#FACC15' },
  { id: 'analista', name: 'Analista', tagline: 'Dados, lógica e precisão em cada decisão.', traits: ['raciocínio', 'precisão', 'investigação'], bg: ['#5EEAD4', '#0F766E'], outfit: '#115E59', accent: '#E0F2FE' },
  { id: 'comunicador', name: 'Comunicador(a)', tagline: 'Conecta pessoas e faz a mensagem chegar.', traits: ['comunicação', 'empatia', 'influência'], bg: ['#FDA4AF', '#E11D48'], outfit: '#BE123C', accent: '#1F2937' },
  { id: 'guardiao', name: 'Guardião(ã)', tagline: 'Cuida do time e ajuda os outros a crescer.', traits: ['cuidado', 'confiança', 'mentoria'], bg: ['#2ECC70', '#0D3B68'], outfit: '#0D3B68', accent: '#2ECC70' },
  { id: 'visionario', name: 'Visionário(a)', tagline: 'Olha para o futuro antes de todo mundo.', traits: ['inovação', 'imaginação', 'ousadia'], bg: ['#A5B4FC', '#3730A3'], outfit: '#312E81', accent: '#FDE047' },
];

export const SKIN_TONES = ['#FAD9BD', '#EBB58C', '#C68642', '#8D5524'];

export const archetypeById = (id?: string | null) => ARCHETYPES.find((a) => a.id === id) ?? ARCHETYPES[0];

export function parseAvatar(value?: string | null): { archetype: ArchetypeId; tone: number } | null {
  if (!value) return null;
  const [a, t] = value.split(':');
  if (!ARCHETYPES.some((x) => x.id === a)) return null;
  return { archetype: a as ArchetypeId, tone: Math.min(SKIN_TONES.length - 1, Number(t) || 0) };
}

export const formatAvatar = (archetype: ArchetypeId, tone: number) => `${archetype}:${tone}`;

/** Quiz rápido: cada resposta soma pontos para arquétipos. */
export const QUIZ: { q: string; options: { label: string; votes: ArchetypeId[] }[] }[] = [
  {
    q: 'Num projeto novo, o que você faz primeiro?',
    options: [
      { label: 'Exploro as possibilidades', votes: ['explorador', 'visionario'] },
      { label: 'Monto o plano', votes: ['estrategista', 'analista'] },
      { label: 'Coloco a mão na massa', votes: ['construtor'] },
      { label: 'Reúno as pessoas', votes: ['comunicador', 'guardiao'] },
    ],
  },
  {
    q: 'O que mais te dá energia no trabalho?',
    options: [
      { label: 'Aprender algo novo', votes: ['explorador'] },
      { label: 'Resolver um problema difícil', votes: ['analista', 'construtor'] },
      { label: 'Criar algo do zero', votes: ['criativo', 'visionario'] },
      { label: 'Ver alguém crescer', votes: ['guardiao', 'comunicador'] },
    ],
  },
  {
    q: 'Seus colegas diriam que você é...',
    options: [
      { label: 'Criativo(a)', votes: ['criativo'] },
      { label: 'Organizado(a)', votes: ['estrategista'] },
      { label: 'Comunicativo(a)', votes: ['comunicador'] },
      { label: 'Confiável', votes: ['guardiao', 'construtor'] },
    ],
  },
  {
    q: 'Qual é o seu superpoder?',
    options: [
      { label: 'Ter ideias', votes: ['visionario', 'criativo'] },
      { label: 'Dados e lógica', votes: ['analista'] },
      { label: 'Estratégia', votes: ['estrategista'] },
      { label: 'Coragem para começar', votes: ['explorador', 'construtor'] },
    ],
  },
];

export function quizResult(answers: number[]): ArchetypeId {
  const score = new Map<ArchetypeId, number>();
  answers.forEach((opt, qi) => QUIZ[qi]?.options[opt]?.votes.forEach((v, i) => score.set(v, (score.get(v) ?? 0) + (i === 0 ? 2 : 1))));
  let best: ArchetypeId = 'explorador';
  let max = -1;
  ARCHETYPES.forEach((a) => {
    const s = score.get(a.id) ?? 0;
    if (s > max) {
      max = s;
      best = a.id;
    }
  });
  return best;
}
