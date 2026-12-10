import type { Swot, SwotQuadrant } from '@/lib/backend';

export type QuadrantInfo = {
  id: SwotQuadrant;
  letter: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  bg: string;
  private: boolean;
  linkLabel: string;
  questions: (ctx: { goal?: string | null; area?: string | null }) => string[];
  suggestions: string[];
};

/** Os quatro quadrantes da SWOT pessoal (F03), com perguntas guiadas e sugestões. */
export const QUADRANTS: QuadrantInfo[] = [
  {
    id: 'strengths',
    letter: 'F',
    title: 'Forças',
    subtitle: 'O que você faz bem e te diferencia',
    icon: 'arm-flex',
    color: '#16A34A',
    bg: '#DCFCE7',
    private: false,
    linkLabel: 'Evidência: onde isso já apareceu?',
    questions: ({ goal }) => [
      'Pelo que as pessoas costumam te procurar no trabalho?',
      'Que resultado recente te deixou orgulhoso(a)?',
      goal ? `Que habilidade sua mais ajuda no objetivo "${goal}"?` : 'Que habilidade sua mais ajuda nos seus objetivos?',
    ],
    suggestions: ['Comunicação clara', 'Resolver problemas', 'Aprender rápido', 'Organização', 'Trabalho em equipe', 'Liderança', 'Visão analítica', 'Criatividade'],
  },
  {
    id: 'weaknesses',
    letter: 'F',
    title: 'A desenvolver',
    subtitle: 'O que hoje te limita e você quer melhorar',
    icon: 'sprout',
    color: '#D97706',
    bg: '#FEF3C7',
    private: true,
    linkLabel: 'Ação de desenvolvimento: o que vai fazer?',
    questions: ({ goal }) => [
      'Que tarefa você costuma adiar ou evitar?',
      'Que feedback de melhoria você já recebeu mais de uma vez?',
      goal ? `O que falta para chegar em "${goal}"?` : 'O que falta para o próximo passo da sua carreira?',
    ],
    suggestions: ['Falar em público', 'Inglês', 'Delegar tarefas', 'Gestão do tempo', 'Negociação', 'Dados e planilhas', 'Dizer não'],
  },
  {
    id: 'opportunities',
    letter: 'O',
    title: 'Oportunidades',
    subtitle: 'O que está ao seu redor e pode te impulsionar',
    icon: 'door-open',
    color: '#2563EB',
    bg: '#DBEAFE',
    private: false,
    linkLabel: 'Meta relacionada: como aproveitar?',
    questions: ({ area }) => [
      area ? `Que tendências estão crescendo em ${area}?` : 'Que tendências estão crescendo na sua área?',
      'Quem na sua rede pode te ajudar ou ensinar algo?',
      'Que projeto, curso ou vaga está ao seu alcance agora?',
    ],
    suggestions: ['Projeto novo na empresa', 'Curso ou certificação', 'Mentoria', 'Networking', 'Inteligência artificial', 'Vaga interna', 'Trabalho voluntário'],
  },
  {
    id: 'threats',
    letter: 'A',
    title: 'Ameaças',
    subtitle: 'Fatores externos que podem atrapalhar',
    icon: 'weather-lightning',
    color: '#7C3AED',
    bg: '#EDE9FE',
    private: true,
    linkLabel: 'Como se preparar?',
    questions: () => [
      'O que está mudando no mercado e pode afetar sua função?',
      'Que obstáculos externos atrapalham seus planos hoje?',
      'Que habilidade pode ficar desatualizada nos próximos anos?',
    ],
    suggestions: ['Automação da função', 'Mercado competitivo', 'Pouco tempo para estudar', 'Mudanças na empresa', 'Cenário econômico'],
  },
];

export const quadrantInfo = (id: SwotQuadrant) => QUADRANTS.find((q) => q.id === id)!;

/** Diferenças entre duas versões: o que entrou e o que saiu em cada quadrante. */
export function diffSwot(current: Swot, previous: Swot) {
  return QUADRANTS.map((q) => {
    const now = current[q.id].map((i) => i.text.toLowerCase());
    const before = previous[q.id].map((i) => i.text.toLowerCase());
    return {
      quadrant: q,
      added: current[q.id].filter((i) => !before.includes(i.text.toLowerCase())).map((i) => i.text),
      removed: previous[q.id].filter((i) => !now.includes(i.text.toLowerCase())).map((i) => i.text),
    };
  }).filter((d) => d.added.length || d.removed.length);
}
