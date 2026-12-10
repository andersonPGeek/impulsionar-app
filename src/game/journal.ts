import type { JournalKind } from '@/lib/backend';

export const JOURNAL_KINDS: { value: JournalKind; label: string; icon: string; color: string }[] = [
  { value: 'conquista', label: 'Conquista', icon: 'trophy-outline', color: '#D97706' },
  { value: 'desafio', label: 'Desafio superado', icon: 'sword', color: '#DC2626' },
  { value: 'aprendizado', label: 'Aprendizado', icon: 'lightbulb-on-outline', color: '#2563EB' },
  { value: 'feedback', label: 'Feedback', icon: 'message-star-outline', color: '#9333EA' },
  { value: 'evento', label: 'Evento', icon: 'calendar-star', color: '#0D9488' },
  { value: 'reflexao', label: 'Reflexão', icon: 'thought-bubble-outline', color: '#65758B' },
];

export const kindInfo = (k: JournalKind) => JOURNAL_KINDS.find((x) => x.value === k) ?? JOURNAL_KINDS[5];
