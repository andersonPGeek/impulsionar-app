import { WorldScreen } from '@/components/WorldScreen';

export default function Oportunidades() {
  return (
    <WorldScreen
      title="Oportunidades"
      subtitle="Vagas que combinam com você, com o porquê"
      icon="briefcase-variant"
      items={[
        { icon: 'magnify', title: 'Hub de vagas', text: 'Vagas de várias fontes em um só lugar' },
        { icon: 'puzzle', title: 'Matching explicado', text: 'Veja o quanto você combina e o que falta' },
        { icon: 'clipboard-list', title: 'Candidaturas', text: 'Acompanhe cada processo seletivo' },
        { icon: 'microphone-variant', title: 'Simulador de entrevista', text: 'Treine com o mentor e ganhe XP' },
        { icon: 'chart-line', title: 'Radar de empregabilidade', text: 'Inteligência de mercado da sua área' },
      ]}
    />
  );
}
