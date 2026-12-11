// Coleta automática do Radar: lê os feeds RSS ativos em public.radar_sources e grava
// título + trecho curto + link em public.radar_items (sem copiar a matéria inteira).
// Roda no servidor (Supabase Edge Functions) com a service_role do próprio ambiente;
// nenhuma chave vai para o app. Chamada pelo agendamento (pg_cron + pg_net) com o
// cabeçalho x-cron-secret igual ao segredo RADAR_CRON_SECRET.
import { createClient } from 'npm:@supabase/supabase-js@2';

type Source = { id: string; name: string; feed_url: string; default_topics: string[] };
type Item = { title: string; link: string; description: string; pubDate: string | null; source: string | null };

const MAX_PER_SOURCE = 12;
const MAX_AGE_DAYS = 4;
const EXCERPT = 280;

// Tópicos por palavra-chave (minúsculas, sem acento) e o "por que importa" de cada um.
const TOPICS: { topic: string; words: string[]; why: string }[] = [
  { topic: 'ia', words: ['inteligencia artificial', ' ia ', 'chatgpt', 'ia generativa', 'machine learning', 'automacao'], why: 'IA e automação estão mudando tarefas em quase todas as áreas. Entender o impacto ajuda a escolher o que aprender e onde se posicionar.' },
  { topic: 'emprego', words: ['emprego', 'desemprego', 'vagas', 'contratacao', 'contratacoes', 'caged', 'mercado de trabalho', 'demissao', 'demissoes', 'layoff'], why: 'Movimentos do mercado de trabalho mostram onde há mais oportunidades e quais setores estão contratando.' },
  { topic: 'carreira', words: ['carreira', 'promocao', 'curriculo', 'entrevista', 'soft skill', 'competencia', 'profissionais'], why: 'Traz práticas e tendências que podem ser aplicadas diretamente no seu plano de carreira.' },
  { topic: 'lideranca', words: ['lideranca', 'lider ', 'lideres', 'gestor', 'gestao de equipe', 'gestao de pessoas'], why: 'Liderar bem é uma das competências mais valorizadas; boas práticas ajudam quem lidera ou quer liderar.' },
  { topic: 'salarios', words: ['salario', 'salarios', 'remuneracao', 'reajuste', 'piso salarial'], why: 'Ajuda a entender referências de remuneração e a se preparar para negociar.' },
  { topic: 'educacao', words: ['curso', 'cursos', 'capacitacao', 'qualificacao', 'certificacao', 'bolsa de estudo', 'graduacao', 'pos-graduacao'], why: 'Novas formas de se qualificar podem acelerar o caminho até o seu objetivo.' },
  { topic: 'tecnologia', words: ['tecnologia', 'software', 'programacao', 'desenvolvedor', 'ciberseguranca', 'cloud', 'nuvem'], why: 'Mudanças tecnológicas criam novas funções e mudam as competências mais valorizadas.' },
  { topic: 'dados', words: ['dados', 'analytics', 'cientista de dados', 'analista de dados', 'big data'], why: 'Saber trabalhar com dados abre portas em praticamente todas as áreas.' },
  { topic: 'produto', words: ['gestao de produto', 'product manager', 'produto digital'], why: 'Mostra como empresas criam e evoluem produtos, e o que se espera de quem trabalha com isso.' },
  { topic: 'design', words: ['design', ' ux ', 'experiencia do usuario', 'designer'], why: 'Tendências de design influenciam produtos, marcas e as competências pedidas em vagas.' },
  { topic: 'marketing', words: ['marketing', 'publicidade', 'branding', 'redes sociais', 'influenciador'], why: 'Mudanças no marketing afetam estratégias, ferramentas e perfis profissionais procurados.' },
  { topic: 'vendas', words: ['vendas', 'vendedor', 'comercial', 'varejo', 'e-commerce'], why: 'Entender o comportamento do mercado e do consumidor ajuda a vender melhor e a crescer na área comercial.' },
  { topic: 'rh', words: ['recursos humanos', ' rh ', 'recrutamento', 'selecao', 'clima organizacional', 'beneficios'], why: 'Mostra como as empresas estão contratando, desenvolvendo e retendo pessoas.' },
  { topic: 'financas', words: ['financas', 'financeiro', 'contabilidade', 'contador', 'mercado financeiro', 'bancos'], why: 'Mudanças no mercado financeiro afetam empresas, investimentos e oportunidades na área.' },
  { topic: 'operacoes', words: ['logistica', 'industria', 'producao', 'operacoes', 'engenharia', 'supply chain'], why: 'Transformações em operações e indústria mudam processos e as habilidades mais procuradas.' },
  { topic: 'saude', words: ['saude', 'hospital', 'enfermagem', 'medicos', 'profissionais de saude'], why: 'Acompanhar o setor de saúde ajuda a antecipar mudanças na área e nas oportunidades.' },
  { topic: 'direito', words: ['direito', 'juridico', 'advogado', 'advocacia', 'clt', 'trabalhista'], why: 'Mudanças legais e no mercado jurídico podem afetar sua rotina e seus direitos no trabalho.' },
  { topic: 'empreendedorismo', words: ['empreendedor', 'empreendedorismo', 'startup', 'startups', 'pequenos negocios', ' mei '], why: 'Ideias e tendências para quem pensa em empreender ou atuar em negócios em crescimento.' },
  { topic: 'trabalho_remoto', words: ['home office', 'remoto', 'hibrido', 'teletrabalho'], why: 'O modelo de trabalho influencia as vagas que você pode buscar e a rotina que vai ter.' },
  { topic: 'economia', words: ['economia', 'inflacao', 'juros', 'pib', 'selic', 'investimento'], why: 'O cenário econômico afeta contratações, orçamentos e o ritmo de crescimento das empresas.' },
];
const RELEVANT = new Set(TOPICS.map((t) => t.topic).filter((t) => t !== 'economia'));
const WHY = new Map(TOPICS.map((t) => [t.topic, t.why]));

const norm = (s: string) => ` ${s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')} `;

function decode(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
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
      source: decode(tag(b, 'source')) || null,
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

  const ingest = async (s: Source) => {
    try {
      const res = await fetch(s.feed_url, { headers: { 'user-agent': 'ImpulsionAR-Radar/1.0 (+rss reader)' }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = parseFeed(await res.text());
      const rows = items
        .filter((i) => i.title && /^https?:\/\//.test(i.link))
        .map((i) => {
          // Agregadores (Google Notícias): o veículo vem em <source> e no fim do título ("Título - Veículo").
          let title = i.title;
          let sourceName = s.name;
          if (i.source) {
            sourceName = i.source;
            if (title.endsWith(` - ${i.source}`)) title = title.slice(0, -(i.source.length + 3));
          }
          const descr = norm(i.description).includes(norm(title).trim()) || i.description.length < 40 ? '' : i.description;
          i = { ...i, title, description: descr };
          const published = i.pubDate ? new Date(i.pubDate) : new Date();
          const text = norm(`${i.title} ${i.description}`);
          const found = TOPICS.filter((t) => t.words.some((w) => text.includes(w.startsWith(' ') ? w : ` ${w}`)));
          const topics = [...new Set([...s.default_topics, ...found.map((t) => t.topic)])].slice(0, 4);
          return {
            title: i.title.slice(0, 300),
            summary: excerpt(i.description || `${i.title}. Leia a matéria completa em ${sourceName}.`),
            why_it_matters: found.find((t) => t.topic !== 'economia')?.why ?? WHY.get(s.default_topics[0]) ?? found[0]?.why ?? null,
            source_name: sourceName.slice(0, 80),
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
  };

  // Em paralelo, 5 fontes por vez, para caber no tempo limite da função.
  const queue = [...((sources ?? []) as Source[])];
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) await ingest(s);
  }));
  return Response.json({ ok: true, report });
});
