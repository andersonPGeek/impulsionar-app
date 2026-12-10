/** Pseudoaleatório determinístico (puro) para posicionar partículas sem quebrar as regras de render do React. */
export function seeded(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
