// Coleta automática do Radar: lê os feeds RSS ativos em public.radar_sources e grava
// título + trecho curto + link em public.radar_items (sem copiar a matéria inteira).
// Roda no servidor (Supabase Edge Functions) com a service_role do próprio ambiente;
// nenhuma chave vai para o app. Chamada pelo agendamento (pg_cron + pg_net) com o
// cabeçalho x-cron-secret igual ao segredo RADAR_CRON_SECRET.
import { createClient } from 'npm:@supabase/supabase-js@2';

type Source = { id: string; name: string; feed_url: string; default_topics: string[] };
type Item = { title: string; link: string; description: string; pubDate: string | null };

const MAX_PER_SOURCE = 15;
const MAX_AGE_DAYS = 4;
const EXCERPT = 280;

// Tópicos por palavra-chave (minúsculas, sem acento) e o "por que importa" de cada um.
const TOPICS: { topic: string; words: string[]; why: string }[] = [
  { topic: 'ia', words: ['inteligencia artificial', ' ia ', 'chatgpt', 'ia generativa', 'machine learning', 'automacao'], why: 'IA e automação estão mudando tarefas em quase todas as áreas. Entender o impacto ajuda a escolher o que aprender e onde se posicionar.' },
  { topic: 'emprego', words: ['emprego', 'desemprego', 'vagas', 'contratacao', 'contratacoes', 'caged', 'mercado de trabalho', 'demissao', 'demissoes', 'layoff'], why: 'Movimentos do mercado de trabalho mostram onde há mais oportunidades e quais setores estão contratando.' },
  { topic: 'carreira', words: ['carreira', 'promocao', 'lideranca', 'gestor', 'profissional', 'competencia', 'soft skill', 'curriculo', 'entrevista'], why: 'Traz práticas e tendências que podem ser aplicadas diretamente no seu plano de carreira.' },
  { topic: 'salarios', words: ['salario', 'salarios', 'remuneracao', 'beneficios', 'reajuste', 'piso'], why: 'Ajuda a entender referências de remuneração e a se preparar para negociar.' },
  { topic: 'educacao', words: ['curso', 'cursos', 'capacitacao', 'qualificacao', 'certificacao', 'bolsa', 'educacao', 'ensino'], why: 'Novas formas de se qualificar podem acelerar o caminho até o seu objetivo.' },
  { topic: 'tecnologia', words: ['tecnologia', 'software', 'startup', 'startups', 'digital', 'dados', 'ciberseguranca', 'cloud'], why: 'Mudanças tecnológicas criam novas funções e mudam as competências mais valorizadas.' },
  { topic: 'trabalho_remoto', words: ['home office', 'remoto', 'hibrido', 'teletrabalho'], why: 'O modelo de trabalho influencia as vagas que você pode buscar e a rotina que vai ter.' },
  { topic: 'economia', words: ['economia', 'inflacao', 'juros', 'pib', 'selic', 'investimento', 'industria', 'comercio'], why: 'O cenário econômico afeta contratações, orçamentos e o ritmo de crescimento das empresas.' },
];
const RELEVANT = new Set(['ia', 'emprego', 'carreira', 'salarios', 'educacao', 'tecnologia', 'trabalho_remoto']);

const norm = (s: string) => ` ${s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')} `;

function decode(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

function tag(xml: string, name: string) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : '';
}

function parseFeed(xml: string): Item[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  return blocks.map((b) => {
    let link = decode(tag(b, 'link'));
    if (!link) link = b.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '';
    return {
      title: decode(tag(b, 'title')),
      link: link.trim(),
      description: decode(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')),
      pubDate: decode(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date')) || null,
    };
  });
}

function excerpt(text: string) {
  if (text.length <= EXCERPT) return text;
  const cut = text.slice(0, EXCERPT);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 200 ? cut.lastIndexOf(' ') : EXCERPT)}…`;
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

  // O segredo do agendamento fica só no Vault (radar_cron_secret); RADAR_CRON_SECRET é opcional.
  const given = req.headers.get('x-cron-secret') ?? '';
  const envSecret = Deno.env.get('RADAR_CRON_SECRET');
  let authorized = Boolean(envSecret) && given === envSecret;
  if (!authorized && given) {
    const { data: ok } = await db.rpc('radar_cron_secret_ok', { p_secret: given });
    authorized = ok === true;
  }
  if (!authorized) return new Response('unauthorized', { status: 401 });
  const { data: sources, error } = await db.from('radar_sources').select('id, name, feed_url, default_topics').eq('active', true);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const minDate = Date.now() - MAX_AGE_DAYS * 86400_000;
  const report: Record<string, number | string> = {};

  for (const s of (sources ?? []) as Source[]) {
    try {
      const res = await fetch(s.feed_url, { headers: { 'user-agent': 'ImpulsionAR-Radar/1.0 (+rss reader)' }, signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = parseFeed(await res.text());
      const rows = items
        .filter((i) => i.title && /^https?:\/\//.test(i.link))
        .map((i) => {
          const published = i.pubDate ? new Date(i.pubDate) : new Date();
          const text = norm(`${i.title} ${i.description}`);
          const found = TOPICS.filter((t) => t.words.some((w) => text.includes(w.startsWith(' ') ? w : ` ${w}`)));
          const topics = [...new Set([...found.map((t) => t.topic), ...s.default_topics])].slice(0, 4);
          return {
            title: i.title.slice(0, 300),
            summary: excerpt(i.description || i.title),
            why_it_matters: found[0]?.why ?? null,
            source_name: s.name,
            url: i.link,
            published_at: isNaN(published.getTime()) ? new Date().toISOString() : published.toISOString(),
            topics,
            relevant: topics.some((t) => RELEVANT.has(t)),
          };
        })
        // Só notícias recentes e ligadas a carreira/trabalho (economia pura fica de fora).
        .filter((r) => r.relevant && new Date(r.published_at).getTime() >= minDate && r.why_it_matters)
        .slice(0, MAX_PER_SOURCE)
        .map(({ relevant: _r, ...r }) => r);

      if (rows.length) {
        const { error: insErr } = await db.from('radar_items').upsert(rows, { onConflict: 'url', ignoreDuplicates: true });
        if (insErr) throw new Error(insErr.message);
      }
      await db.from('radar_sources').update({ last_fetched_at: new Date().toISOString(), last_error: null }).eq('id', s.id);
      report[s.name] = rows.length;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await db.from('radar_sources').update({ last_fetched_at: new Date().toISOString(), last_error: msg.slice(0, 500) }).eq('id', s.id);
      report[s.name] = `erro: ${msg}`;
    }
  }
  return Response.json({ ok: true, report });
});
