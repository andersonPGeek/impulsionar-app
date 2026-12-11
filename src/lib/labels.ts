import type { EducationLevel, EmploymentType } from './backend';

export const EMPLOYMENT: { id: EmploymentType; label: string }[] = [
  { id: 'clt', label: 'CLT' },
  { id: 'pj', label: 'PJ' },
  { id: 'estagio', label: 'Estágio' },
  { id: 'temporario', label: 'Temporário' },
  { id: 'freelancer', label: 'Freelancer' },
  { id: 'voluntario', label: 'Voluntário' },
  { id: 'outro', label: 'Outro' },
];
export const LEVELS: { id: EducationLevel; label: string }[] = [
  { id: 'ensino_medio', label: 'Ensino médio' },
  { id: 'tecnico', label: 'Técnico' },
  { id: 'tecnologo', label: 'Tecnólogo' },
  { id: 'graduacao', label: 'Graduação' },
  { id: 'pos_graduacao', label: 'Pós-graduação' },
  { id: 'mba', label: 'MBA' },
  { id: 'mestrado', label: 'Mestrado' },
  { id: 'doutorado', label: 'Doutorado' },
  { id: 'curso_livre', label: 'Curso livre' },
  { id: 'certificacao', label: 'Certificação' },
];
