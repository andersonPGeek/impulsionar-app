/** Espelho do catálogo de conquistas do banco (spec 5.4). A fonte oficial é a tabela `achievements`. */
export type Achievement = { code: string; name: string; criterion: string; category: string; icon: string };

export const ACHIEVEMENTS: Achievement[] = [
  { code: 'primeiro_passo', name: 'O primeiro passo', criterion: 'Concluir onboarding essencial', category: 'Marco de jornada', icon: 'shoe-print' },
  { code: 'eu_me_conheco', name: 'Eu me conheço', criterion: 'Concluir SWOT inicial', category: 'Autoconhecimento', icon: 'head-lightbulb' },
  { code: 'norte_definido', name: 'Norte definido', criterion: 'Confirmar primeiro objetivo de carreira', category: 'Planejamento', icon: 'compass' },
  { code: 'primeiro_capitulo', name: 'Meu primeiro capítulo', criterion: 'Confirmar primeiro registro do diário', category: 'Registro de trajetória', icon: 'notebook-edit' },
  { code: 'minha_historia', name: 'Minha história', criterion: 'Registrar a trajetória profissional e a formação acadêmica', category: 'Registro de trajetória', icon: 'timeline-text' },
  { code: 'resultado_que_importa', name: 'Resultado que importa', criterion: 'Confirmar primeira conquista profissional no portfólio', category: 'Realização autodeclarada ou validada', icon: 'star-circle' },
  { code: 'construindo_legado', name: 'Construindo meu legado', criterion: 'Registrar 10 realizações distintas no portfólio', category: 'Marco de trajetória', icon: 'pillar' },
  { code: 'feedback_que_transforma', name: 'Feedback que transforma', criterion: 'Registrar primeiro feedback confirmado', category: 'Desenvolvimento', icon: 'message-star' },
  { code: 'conversa_evolucao', name: 'Conversa de evolução', criterion: 'Registrar primeiro 1:1 com próximos passos', category: 'Desenvolvimento', icon: 'account-voice' },
  { code: 'olhar_futuro', name: 'Olhar para o futuro', criterion: 'Analisar primeira oportunidade com justificativa de matching', category: 'Exploração de carreira', icon: 'telescope' },
  { code: 'pronto_conversa', name: 'Pronto para a conversa', criterion: 'Concluir primeira simulação de entrevista', category: 'Prática de entrevista', icon: 'microphone' },
  { code: 'aprendizado_movimento', name: 'Aprendizado em movimento', criterion: 'Registrar primeira formação concluída', category: 'Formação registrada, com origem', icon: 'school' },
  { code: 'mente_curiosa', name: 'Mente curiosa', criterion: 'Confirmar cinco leituras relevantes e distintas', category: 'Atualização profissional', icon: 'book-open-variant' },
  { code: 'sempre_atualizado', name: 'Sempre atualizado', criterion: 'Confirmar 25 leituras relevantes e distintas', category: 'Atualização profissional', icon: 'newspaper-variant' },
  { code: 'conhecimento_comprovado', name: 'Conhecimento comprovado', criterion: 'Atingir critério de uma microavaliação', category: 'Avaliação realizada pela plataforma', icon: 'head-check' },
  { code: 'teoria_pratica', name: 'Da teoria à prática', criterion: 'Registrar e confirmar aplicação prática de conhecimento', category: 'Aplicação autodeclarada ou validada', icon: 'hammer-wrench' },
  { code: 'missao_cumprida', name: 'Missão cumprida', criterion: 'Concluir primeira meta com critério de sucesso', category: 'Marco de desenvolvimento', icon: 'flag-checkered' },
  { code: 'nova_competencia', name: 'Uma nova competência', criterion: 'Obter primeira validação de competência conforme rubrica', category: 'Competência validada', icon: 'certificate' },
  { code: 'jornada_completa', name: 'Jornada completa', criterion: 'Concluir uma trilha e seus requisitos de validação', category: 'Conclusão de trilha', icon: 'road-variant' },
  { code: 'proximo_nivel', name: 'Próximo nível de carreira', criterion: 'Registrar promoção ou transição profissional confirmada', category: 'Marco profissional', icon: 'stairs-up' },
  { code: 'evolucao_compartilhada', name: 'Evolução compartilhada', criterion: 'Receber reconhecimento confirmado de terceiro', category: 'Reconhecimento', icon: 'hand-heart' },
];

export const achievementByCode = (code: string) => ACHIEVEMENTS.find((a) => a.code === code);
