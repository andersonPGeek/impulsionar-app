import type { Dashboard, RadarItem } from '@/lib/backend';
import { topicById, topicForArea, TOPICS } from './topics';

export type RankedItem = RadarItem & { score: number; reason: string | null };

const STOP = new Set(['para', 'como', 'mais', 'minha', 'meu', 'que', 'com', 'uma', 'ser', 'sobre', 'área', 'cargo', 'quero', 'virar', 'chegar']);
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const words = (s?: string | null) =>
  norm(s ?? '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && !STOP.has(w));

/** Interesses efetivos: os escolhidos pela pessoa ou, se nenhum, a área dela + carreira, mercado de trabalho e IA. */
export function effectiveTopics(d: Pick<Dashboard, 'profile'> | null): string[] {
  const chosen = d?.profile.radarTopics ?? [];
  if (chosen.length) return chosen;
  const area = topicForArea(d?.profile.area);
  return [...new Set([...(area ? [area] : []), 'carreira', 'emprego', 'ia'])];
}

/**
 * Ordena as notícias pelo que interessa à pessoa: temas seguidos, área, cargo e objetivo,
 * mais recentes primeiro. Temas marcados como "pouco relevante" perdem força.
 * Não completa a lista com notícias sem relação (spec F13).
 */
export function rankRadar(items: RadarItem[], d: Pick<Dashboard, 'profile' | 'goal'> | null): RankedItem[] {
  const topics = effectiveTopics(d);
  const disliked = new Map<string, number>();
  items.filter((i) => i.relevance === -1).forEach((i) => (i.topics ?? []).forEach((t) => disliked.set(t, (disliked.get(t) ?? 0) + 1)));
  const liked = new Set(items.filter((i) => i.relevance === 1).flatMap((i) => i.topics ?? []));
  const goalWords = [...words(d?.goal?.title), ...words(d?.goal?.targetRole)];
  const jobWords = words(d?.profile.jobTitle);
  const areaTopic = topicForArea(d?.profile.area);
  const areaWords = areaTopic ? (topicById(areaTopic)?.words ?? []).map(norm) : [];
  const now = Date.now();

  return items
    .map((it) => {
      const text = ` ${norm(`${it.title} ${it.summary}`)} `;
      let score = 0;
      let reason: string | null = null;
      const followed = (it.topics ?? []).filter((t) => topics.includes(t));
      if (followed.length) {
        score += 3 + followed.length;
        reason = `Você segue ${topicById(followed[0])?.label ?? followed[0]}`;
      }
      const goalHits = goalWords.filter((w) => text.includes(` ${w}`)).length;
      if (goalHits) {
        score += Math.min(4, goalHits * 2);
        reason = 'Ligada ao seu objetivo de carreira';
      }
      const jobHits = jobWords.filter((w) => text.includes(` ${w}`)).length;
      if (jobHits) {
        score += Math.min(3, jobHits * 2);
        reason ??= 'Relacionada ao seu cargo';
      }
      if (areaWords.some((w) => text.includes(` ${w}`))) {
        score += 2;
        reason ??= 'Da sua área';
      }
      if ((it.topics ?? []).some((t) => liked.has(t))) score += 1;
      (it.topics ?? []).forEach((t) => (score -= Math.min(3, disliked.get(t) ?? 0)));
      const days = (now - new Date(it.publishedAt).getTime()) / 86400000;
      score -= Math.max(0, days) * 0.5;
      if (it.example) score = Math.max(score, 3);
      return { ...it, score, reason };
    })
    .filter((it) => it.relevance !== -1)
    .sort((a, b) => b.score - a.score);
}

export const MIN_SCORE = 3;
export { TOPICS };
