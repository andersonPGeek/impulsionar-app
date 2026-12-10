import { WorldScreen } from '@/components/WorldScreen';

export default function Formacao() {
  return (
    <WorldScreen
      title="Formação"
      subtitle="Feche seus gaps com trilhas e desafios"
      icon="school"
      items={[
        { icon: 'chart-donut', title: 'Meus gaps', text: 'O que falta para o próximo passo' },
        { icon: 'road-variant', title: 'Trilhas', text: 'Caminhos de aprendizado com fases' },
        { icon: 'play-box-multiple', title: 'Cursos', text: 'Os melhores cursos para seu objetivo' },
        { icon: 'head-check', title: 'Microavaliações', text: 'Prove o que aprendeu e ganhe medalhas' },
        { icon: 'history', title: 'Currículo vivo', text: 'Seu histórico de aprendizado contínuo' },
      ]}
    />
  );
}
