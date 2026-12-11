import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import type { CertificateSnapshot } from './backend';
import type { CvData, CvEntry } from './cv';
import { ICON_PATHS } from './iconPaths';
import { LOGO_DATA_URI } from './logoData';

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const date = (iso: string, long = true) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR', long ? { day: '2-digit', month: 'long', year: 'numeric' } : { month: 'short', year: 'numeric' });

/** Ícone do app em SVG (o PDF não carrega a fonte de ícones). */
export function iconSvg(name: string, size: number, color: string) {
  const d = ICON_PATHS[name] ?? ICON_PATHS.medal;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="display:block"><path fill="${color}" d="${d}"/></svg>`;
}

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
          (m) => `<div class="medal"><div class="disc">${iconSvg(m.icon, 17, '#FFFFFF')}</div><div><div class="mname">${esc(m.name)}</div><div class="mmeta">${esc(m.category)} · ${date(m.unlocked_at, false)}</div></div></div>`,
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


const entries = (title: string, icon: string, list: CvEntry[]) =>
  list.length
    ? `${h2(title, icon)}${list
        .map(
          (i) => `<div class="item"><div class="row"><b>${esc(i.title)}</b><span>${esc(i.period)}</span></div>
          ${i.org || i.tag ? `<div class="org">${esc([i.org, i.tag].filter(Boolean).join(' · '))}</div>` : ''}
          ${i.text ? `<p>${esc(i.text)}</p>` : ''}
          ${i.bullets.length ? `<ul>${i.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
          ${i.result ? `<p class="res">Resultado: ${esc(i.result)}</p>` : ''}</div>`,
        )
        .join('')}`
    : '';
const h2 = (title: string, icon: string) => `<h2><span class="ic">${iconSvg(icon, 13, '#16A34A')}</span>${esc(title)}</h2>`;
const chips = (list: string[], cls = '') => `<div class="chips">${list.map((s) => `<span class="chip ${cls}">${esc(s)}</span>`).join('')}</div>`;

/** Currículo vivo em A4 retrato, com todas as seções que o app conhece. */
export function cvHtml(cv: CvData) {
  const contact = [
    cv.contact.city && ['map-marker', cv.contact.city],
    cv.contact.email && ['email-outline', cv.contact.email],
    cv.contact.phone && ['phone', cv.contact.phone],
    cv.contact.linkedin && ['linkedin', cv.contact.linkedin],
  ].filter(Boolean) as [string, string][];
  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
  ${BASE_CSS}
  @page { size: A4; margin: 16mm; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #2ECC70; padding-bottom: 12px; }
  h1 { font-size: 26px; }
  .head { font-size: 13px; color: #65758B; margin-top: 2px; }
  .contact { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 8px; font-size: 10px; color: #374151; }
  .contact span { display: inline-flex; align-items: center; gap: 4px; }
  h2 { display: flex; align-items: center; gap: 6px; font-size: 12px; letter-spacing: 2px; color: #16A34A; margin: 18px 0 8px; text-transform: uppercase; break-after: avoid; }
  .ic { display: inline-flex; }
  p { font-size: 11px; color: #374151; line-height: 1.5; margin-top: 3px; }
  ul { margin: 4px 0 0 16px; } li { font-size: 11px; color: #374151; line-height: 1.5; }
  .item { margin-bottom: 10px; break-inside: avoid; }
  .row { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; }
  .row span { color: #65758B; font-size: 10px; white-space: nowrap; }
  .org { font-size: 11px; color: #1B5A94; font-weight: 600; }
  .res { color: #16A34A; font-weight: 600; }
  .sub { font-size: 10px; font-weight: 700; color: #65758B; margin: 6px 0 4px; letter-spacing: 1px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { font-size: 10px; border: 1px solid #E1E7EF; border-radius: 99px; padding: 3px 8px; }
  .chip.ok { border-color: #86EFAC; background: #F0FDF4; color: #166534; }
  .quote { border-left: 3px solid #2ECC70; padding: 4px 10px; margin-bottom: 6px; break-inside: avoid; }
  .quote small { color: #65758B; font-size: 9px; }
  .medals { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
  .medal { display: flex; align-items: center; gap: 6px; font-size: 10px; break-inside: avoid; }
  .disc { width: 20px; height: 20px; border-radius: 10px; background: linear-gradient(135deg,#FDE68A,#FBBF24,#D97706); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .foot { margin-top: 24px; font-size: 9px; color: #65758B; text-align: center; }
  </style></head><body>
  <header><div><h1>${esc(cv.name)}</h1><div class="head">${esc(cv.headline)}</div>
    ${contact.length ? `<div class="contact">${contact.map(([i, t]) => `<span>${iconSvg(i, 11, '#1B5A94')}${esc(t)}</span>`).join('')}</div>` : ''}
  </div>${BRAND}</header>
  ${cv.summary ? `${h2('Resumo', 'account-tie')}<p>${esc(cv.summary)}</p>` : ''}
  ${cv.goal ? `${h2('Objetivo', 'bullseye-arrow')}<p>${esc(cv.goal)}</p>` : ''}
  ${entries('Experiência profissional', 'briefcase-variant', cv.experiences)}
  ${entries('Formação acadêmica', 'school', cv.education)}
  ${entries('Cursos e certificações', 'certificate', cv.courses)}
  ${entries('Projetos e resultados', 'rocket-launch', cv.projects)}
  ${
    cv.technical.length || cv.behavioral.length || cv.skills.length
      ? `${h2('Competências', 'tools')}
    ${cv.technical.length ? `<div class="sub">TÉCNICAS COM EVIDÊNCIA</div>${chips(cv.technical, 'ok')}` : ''}
    ${cv.behavioral.length ? `<div class="sub">COMPORTAMENTAIS COM EVIDÊNCIA</div>${chips(cv.behavioral, 'ok')}` : ''}
    ${cv.skills.length ? `<div class="sub">OUTRAS HABILIDADES</div>${chips(cv.skills)}` : ''}`
      : ''
  }
  ${cv.strengths.length ? `${h2('Pontos fortes', 'head-lightbulb')}<ul>${cv.strengths.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
  ${cv.recognitions.length ? `${h2('Reconhecimentos recebidos', 'message-star')}${cv.recognitions.map((r) => `<div class="quote"><p>“${esc(r.text)}”</p><small>— ${esc(r.from)}</small></div>`).join('')}` : ''}
  ${
    cv.medals.length
      ? `${h2('Conquistas na plataforma', 'medal')}<div class="medals">${cv.medals.map((m) => `<div class="medal"><div class="disc">${iconSvg(m.icon, 12, '#FFFFFF')}</div><span><b>${esc(m.name)}</b> · ${esc(m.category)}</span></div>`).join('')}</div>`
      : ''
  }
  <p class="foot">Currículo gerado pelo ImpulsionAR Carreira em ${date(new Date().toISOString())}. Informações autodeclaradas pelo profissional; competências "com evidência" foram confirmadas por ele a partir dos próprios registros.</p>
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
