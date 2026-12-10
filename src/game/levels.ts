/** Níveis de jornada da spec (seção 5.3). O XP oficial vem do backend; aqui só exibimos. */
export const LEVELS = [
  { name: 'Explorador', minXp: 0, emoji: '🧭' },
  { name: 'Protagonista', minXp: 300, emoji: '🌱' },
  { name: 'Construtor', minXp: 750, emoji: '🧱' },
  { name: 'Evolução contínua', minXp: 1500, emoji: '🚀' },
  { name: 'Multiplicador', minXp: 3000, emoji: '✨' },
  { name: 'Jornada avançada', minXp: 6000, emoji: '🏔️' },
] as const;

export type LevelInfo = {
  index: number;
  name: string;
  emoji: string;
  currentMin: number;
  nextMin: number | null;
  /** 0..1 dentro do nível atual */
  progress: number;
  xpToNext: number;
};

export function levelFor(xp: number): LevelInfo {
  let index = 0;
  LEVELS.forEach((l, i) => {
    if (xp >= l.minXp) index = i;
  });
  const cur = LEVELS[index];
  const next = LEVELS[index + 1];
  const span = next ? next.minXp - cur.minXp : 1;
  return {
    index,
    name: cur.name,
    emoji: cur.emoji,
    currentMin: cur.minXp,
    nextMin: next ? next.minXp : null,
    progress: next ? Math.min(1, (xp - cur.minXp) / span) : 1,
    xpToNext: next ? next.minXp - xp : 0,
  };
}
