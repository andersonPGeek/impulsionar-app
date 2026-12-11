import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import type { CertificateSnapshot, PortfolioItem } from './backend';
import { LOGO_DATA_URI } from './logoData';

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const date = (iso: string, long = true) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR', long ? { day: '2-digit', month: 'long', year: 'numeric' } : { month: 'short', year: 'numeric' });

/** Ícone de cada medalha no PDF (o PDF não usa a fonte de ícones do app). */
const MEDAL: Record<string, string> = {
  primeiro_passo: '👣',
  eu_me_conheco: '💡',
  norte_definido: '🧭',
  primeiro_capitulo: '📓',
  resultado_que_importa: '⭐',
  construindo_legado: '🏛️',
  feedback_que_transforma: '💬',
  conversa_evolucao: '🗣️',
  olhar_futuro: '🔭',
  pronto_conversa: '🎤',
  aprendizado_movimento: '🎓',
  mente_curiosa: '📖',
  sempre_atualizado: '📰',
  conhecimento_comprovado: '🧠',
  teoria_pratica: '🛠️',
  missao_cumprida: '🏁',
};

const BRAND = `<div class="brand"><img src="${LOGO_DATA_URI}"/><span>Impulsion<b>AR</b></span></div>`;

const BASE_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0D3B68; }
  .brand { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 20px; }
  .brand img { width: 30px; height: 30px; }
  .brand b { color: #2ECC70; }
`;

/** Certificado oficial da plataforma: A4 paisagem, com números e todas as medalhas (quebra de página automática). */
export function certificateHtml(c: CertificateSnapshot, levelName: string) {
  const stats: [string, number][] = [
    ['Desafios superados', c.desafios],
    ['Aprendizados registrados', c.aprendizados],
    ['Eventos registrados', c.eventos],
    ['Feedbacks', c.feedbacks],
    ['Conquistas', c.conquistas],
    ['Metas concluídas', c.metas],
  ];
  const medals = c.medalhas.length
    ? c.medalhas
        .map(
          (m) => `<div class="medal"><div class="disc">${MEDAL[m.code] ?? '🏅'}</div><div><div class="mname">${esc(m.name)}</div><div class="mmeta">${esc(m.category)} · ${date(m.unlocked_at, false)}</div></div></div>`,
        )
        .join('')
    : '<p class="muted">As medalhas conquistadas aparecerão aqui.</p>';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  ${BASE_CSS}
  @page { size: A4 landscape; margin: 14mm; }
  .frame { border: 2px solid #FBBF24; border-radius: 14px; padding: 26px 34px; position: relative; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
  .frame:before { content: ''; position: absolute; inset: 6px; border: 1px solid rgba(13,59,104,.25); border-radius: 10px; pointer-events: none; }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .tag { font-size: 10px; letter-spacing: 3px; color: #65758B; font-weight: 700; }
  h1 { text-align: center; font-size: 28px; letter-spacing: 4px; margin-top: 18px; color: #0D3B68; }
  .kicker { text-align: center; font-size: 11px; letter-spacing: 3px; color: #D97706; font-weight: 700; margin-top: 4px; }
  .lead { text-align: center; font-size: 13px; color: #374151; margin-top: 16px; }
  .name { text-align: center; font-size: 30px; font-weight: 800; margin-top: 6px; }
  .role { text-align: center; font-size: 13px; color: #65758B; margin-top: 2px; }
  .stats { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; margin-top: 18px; }
  .stat { border: 1px solid #E1E7EF; border-radius: 10px; padding: 10px 6px; text-align: center; background: #F6F6F9; }
  .stat .n { font-size: 24px; font-weight: 800; color: #16A34A; }
  .stat .l { font-size: 10px; color: #65758B; margin-top: 2px; }
  .level { text-align: center; margin-top: 12px; font-size: 12px; color: #0D3B68; }
  .level b { color: #D97706; }
  h2 { font-size: 13px; letter-spacing: 2px; margin: 20px 0 10px; color: #0D3B68; }
  .medals { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
  .medal { display: flex; gap: 8px; align-items: center; border: 1px solid #FDE68A; background: #FFFBEB; border-radius: 10px; padding: 8px; break-inside: avoid; page-break-inside: avoid; }
  .disc { width: 30px; height: 30px; border-radius: 15px; background: linear-gradient(135deg,#FDE68A,#FBBF24,#D97706); display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0; }
  .mname { font-size: 11px; font-weight: 700; }
  .mmeta { font-size: 9px; color: #65758B; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 22px; font-size: 10px; color: #65758B; break-inside: avoid; }
  .sign { text-align: center; }
  .sign .line { width: 200px; border-top: 1px solid #0D3B68; margin-bottom: 4px; }
  .muted { color: #65758B; font-size: 11px; }
  .note { font-size: 9px; color: #65758B; margin-top: 10px; }
  </style></head><body><div class="frame">
    <div class="top">${BRAND}<span class="tag">CERTIFICADO OFICIAL DA PLATAFORMA</span></div>
    <h1>CERTIFICADO DE TRAJETÓRIA</h1>
    <div class="kicker">IMPULSIONAR CARREIRA</div>
    <p class="lead">Certificamos que</p>
    <p class="name">${esc(c.name)}</p>
    ${c.job_title || c.area ? `<p class="role">${esc([c.job_title, c.area].filter(Boolean).join(' · '))}</p>` : ''}
    <p class="lead">registrou na plataforma ImpulsionAR Carreira, até ${date(c.issued_at)}, a seguinte trajetória de desenvolvimento:</p>
    <div class="stats">${stats.map(([l, n]) => `<div class="stat"><div class="n">${n}</div><div class="l">${l}</div></div>`).join('')}</div>
    <p class="level">Nível da jornada: <b>${esc(levelName)}</b> · ${c.xp} XP · ${c.leituras} leituras confirmadas</p>
    <h2>MEDALHAS CONQUISTADAS (${c.medalhas.length})</h2>
    <div class="medals">${medals}</div>
    <div class="foot">
      <div>Emitido em ${date(c.issued_at)}<br/>Código de verificação: <b>${esc(c.verification_code)}</b></div>
      <div class="sign"><div class="line"></div>ImpulsionAR Talentos</div>
    </div>
    <p class="note">Os registros são informados pelo próprio profissional (autodeclarados), salvo indicação de validação. O nível da jornada indica o uso das ferramentas da plataforma, não senioridade profissional.</p>
  </div></body></html>`;
}


export type CvData = {
  name: string;
  headline: string;
  summary: string | null;
  goal: string | null;
  items: PortfolioItem[];
  skills: string[];
  medals: { name: string; category: string }[];
};

const period = (i: PortfolioItem) =>
  i.startDate ? `${date(i.startDate, false)} – ${i.endDate ? date(i.endDate, false) : 'atual'}` : i.endDate ? date(i.endDate, false) : '';

/** Currículo vivo em A4 retrato. */
export function cvHtml(cv: CvData) {
  const section = (title: string, list: PortfolioItem[]) =>
    list.length
      ? `<h2>${title}</h2>${list
          .map(
            (i) => `<div class="item"><div class="row"><b>${esc(i.title)}</b><span>${esc(period(i))}</span></div>
            ${i.organization ? `<div class="org">${esc(i.organization)}</div>` : ''}
            ${i.description ? `<p>${esc(i.description)}</p>` : ''}
            ${i.result ? `<p class="res">Resultado: ${esc(i.result)}</p>` : ''}</div>`,
          )
          .join('')}`
      : '';
  const exp = cv.items.filter((i) => i.kind === 'experiencia');
  const proj = cv.items.filter((i) => i.kind === 'projeto' || i.kind === 'resultado' || i.kind === 'reconhecimento');
  const edu = cv.items.filter((i) => i.kind === 'formacao');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  ${BASE_CSS}
  @page { size: A4; margin: 16mm; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #2ECC70; padding-bottom: 12px; }
  h1 { font-size: 26px; }
  .head { font-size: 13px; color: #65758B; margin-top: 2px; }
  h2 { font-size: 12px; letter-spacing: 2px; color: #2ECC70; margin: 18px 0 8px; text-transform: uppercase; }
  p { font-size: 11px; color: #374151; line-height: 1.5; margin-top: 3px; }
  .item { margin-bottom: 10px; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; font-size: 12px; }
  .row span { color: #65758B; font-size: 10px; }
  .org { font-size: 11px; color: #65758B; }
  .res { color: #16A34A; font-weight: 600; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { font-size: 10px; border: 1px solid #E1E7EF; border-radius: 99px; padding: 3px 8px; }
  .foot { margin-top: 24px; font-size: 9px; color: #65758B; text-align: center; }
  </style></head><body>
  <header><div><h1>${esc(cv.name)}</h1><div class="head">${esc(cv.headline)}</div></div>${BRAND}</header>
  ${cv.summary ? `<h2>Resumo</h2><p>${esc(cv.summary)}</p>` : ''}
  ${cv.goal ? `<h2>Objetivo</h2><p>${esc(cv.goal)}</p>` : ''}
  ${section('Experiência', exp)}
  ${section('Projetos e resultados', proj)}
  ${section('Formação', edu)}
  ${cv.skills.length ? `<h2>Competências</h2><div class="chips">${cv.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>` : ''}
  ${cv.medals.length ? `<h2>Conquistas na plataforma</h2><div class="chips">${cv.medals.map((m) => `<span class="chip">🏅 ${esc(m.name)}</span>`).join('')}</div>` : ''}
  <p class="foot">Currículo gerado pelo ImpulsionAR Carreira em ${date(new Date().toISOString())}. Informações autodeclaradas pelo profissional.</p>
  </body></html>`;
}

/** Gera o PDF e abre o menu do sistema para salvar ou compartilhar. No navegador, abre a impressão. */
export async function exportPdf(html: string, opts: { landscape?: boolean; title: string; fileName?: string }) {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html, orientation: opts.landscape ? Print.Orientation.landscape : Print.Orientation.portrait });
    return;
  }
  const size = opts.landscape ? { width: 842, height: 595 } : { width: 595, height: 842 };
  try {
    await sharePdf(html, size, opts);
  } catch {
    // Plano B: a tela de impressão do sistema também deixa "Salvar como PDF".
    await Print.printAsync({ html, orientation: opts.landscape ? Print.Orientation.landscape : Print.Orientation.portrait });
  }
}

async function sharePdf(html: string, size: { width: number; height: number }, opts: { title: string; fileName?: string }) {
  // O PDF vem em base64 e é gravado no cache do próprio app: no Expo Go, o arquivo que o
  // expo-print cria fica numa pasta que nem o compartilhamento nem o FileSystem podem ler.
  const { base64 } = await Print.printToFileAsync({ html, ...size, base64: true });
  if (!base64) throw new Error('Não foi possível gerar o PDF.');
  const name = `${(opts.fileName ?? opts.title).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'documento'}.pdf`;
  const dest = new File(Paths.cache, name);
  if (dest.exists) dest.delete();
  await dest.write(base64, { encoding: 'base64' });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(dest.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: opts.title });
  }
}
