/** Temas do Radar (iguais aos da coleta no servidor). As palavras servem para relacionar notícias ao perfil. */
export type Topic = { id: string; label: string; icon: string; words: string[] };

export const TOPICS: Topic[] = [
  { id: 'carreira', label: 'Carreira', icon: 'stairs-up', words: ['carreira', 'promoção', 'currículo', 'entrevista', 'soft skill'] },
  { id: 'emprego', label: 'Mercado de trabalho', icon: 'briefcase-search', words: ['emprego', 'vagas', 'contratação', 'demissões', 'mercado de trabalho'] },
  { id: 'ia', label: 'Inteligência artificial', icon: 'robot-outline', words: ['inteligência artificial', 'ia generativa', 'chatgpt', 'automação'] },
  { id: 'lideranca', label: 'Liderança e gestão', icon: 'account-group', words: ['liderança', 'gestão', 'gestor', 'líder', 'equipe'] },
  { id: 'tecnologia', label: 'Tecnologia', icon: 'laptop', words: ['tecnologia', 'software', 'programação', 'desenvolvedor', 'cloud'] },
  { id: 'dados', label: 'Dados', icon: 'chart-box-outline', words: ['dados', 'analytics', 'cientista de dados', 'big data', 'bi '] },
  { id: 'produto', label: 'Produto', icon: 'puzzle-outline', words: ['produto', 'product manager', 'roadmap'] },
  { id: 'design', label: 'Design e UX', icon: 'palette-outline', words: ['design', 'ux', 'experiência do usuário'] },
  { id: 'marketing', label: 'Marketing', icon: 'bullhorn-outline', words: ['marketing', 'marca', 'publicidade', 'redes sociais'] },
  { id: 'vendas', label: 'Vendas', icon: 'handshake-outline', words: ['vendas', 'comercial', 'varejo', 'cliente'] },
  { id: 'rh', label: 'Pessoas e RH', icon: 'account-heart-outline', words: ['rh', 'recursos humanos', 'recrutamento', 'clima', 'benefícios'] },
  { id: 'financas', label: 'Finanças', icon: 'cash-multiple', words: ['finanças', 'financeiro', 'contabilidade', 'banco', 'investimento'] },
  { id: 'operacoes', label: 'Operações e indústria', icon: 'factory', words: ['operações', 'logística', 'indústria', 'produção', 'engenharia'] },
  { id: 'saude', label: 'Saúde', icon: 'medical-bag', words: ['saúde', 'hospital', 'enfermagem', 'médico'] },
  { id: 'educacao', label: 'Educação e cursos', icon: 'school-outline', words: ['curso', 'educação', 'qualificação', 'certificação', 'bolsa'] },
  { id: 'direito', label: 'Jurídico', icon: 'scale-balance', words: ['direito', 'jurídico', 'advogado', 'lei', 'clt'] },
  { id: 'empreendedorismo', label: 'Empreendedorismo', icon: 'rocket-launch-outline', words: ['empreendedor', 'startup', 'negócio próprio', 'mei'] },
  { id: 'salarios', label: 'Salários', icon: 'currency-usd', words: ['salário', 'remuneração', 'reajuste', 'piso'] },
  { id: 'trabalho_remoto', label: 'Trabalho remoto', icon: 'home-city-outline', words: ['home office', 'remoto', 'híbrido'] },
];

export const topicById = (id: string) => TOPICS.find((t) => t.id === id);

/** Área escolhida no onboarding → tema do Radar. */
const AREA_TOPIC: Record<string, string> = {
  tecnologia: 'tecnologia',
  dados: 'dados',
  produto: 'produto',
  design: 'design',
  marketing: 'marketing',
  vendas: 'vendas',
  'pessoas/rh': 'rh',
  rh: 'rh',
  finanças: 'financas',
  operações: 'operacoes',
  saúde: 'saude',
  educação: 'educacao',
  jurídico: 'direito',
};
export const topicForArea = (area?: string | null) => (area ? AREA_TOPIC[area.trim().toLowerCase()] : undefined);
