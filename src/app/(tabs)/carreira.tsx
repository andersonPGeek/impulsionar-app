import { WorldScreen } from '@/components/WorldScreen';

export default function Carreira() {
  return (
    <WorldScreen
      title="Carreira"
      subtitle="Seu mapa de evolução profissional"
      icon="map-marker-path"
      items={[
        { icon: 'account-star', title: 'Perfil 360°', text: 'Quem você é, o que sabe e o que já entregou' },
        { icon: 'compass-rose', title: 'SWOT pessoal', text: 'Forças, fraquezas, oportunidades e ameaças' },
        { icon: 'target', title: 'Objetivos e plano', text: 'Seu norte e as etapas até ele' },
        { icon: 'notebook-edit', title: 'Diário de carreira', text: 'Registre conquistas por voz ou texto' },
        { icon: 'briefcase-check', title: 'Portfólio', text: 'Linha do tempo das suas realizações' },
        { icon: 'tree', title: 'Árvore da Vida', text: 'Bem-estar privado, só seu' },
      ]}
    />
  );
}
