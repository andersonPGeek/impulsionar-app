import { WorldScreen } from '@/components/WorldScreen';

export default function Mentor() {
  return (
    <WorldScreen
      title="Mentor IA"
      subtitle="Um mentor de carreira sempre ao seu lado"
      icon="robot-happy"
      items={[
        { icon: 'chat-processing', title: 'Conversas', text: 'Tire dúvidas e planeje próximos passos' },
        { icon: 'lightbulb-on', title: 'Orientações', text: 'Sugestões a partir do seu perfil' },
        { icon: 'calendar-check', title: 'Revisões de carreira', text: 'Check-ins periódicos da sua evolução' },
      ]}
    />
  );
}
