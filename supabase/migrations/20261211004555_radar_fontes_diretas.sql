-- O Google Notícias bloqueia a coleta vinda da Edge Function (HTTP 503): desativa essas fontes
-- e adiciona feeds diretos de veículos por tema. Fontes que falharem ficam com last_error preenchido.
update public.radar_sources set active = false where feed_url like 'https://news.google.com/%';

insert into public.radar_sources (name, feed_url, default_topics, license_note) values
  ('Agência Brasil · Educação', 'https://agenciabrasil.ebc.com.br/rss/educacao/feed.xml', '{educacao}', 'Conteúdo CC BY 4.0 com atribuição'),
  ('Administradores', 'https://administradores.com.br/feed', '{carreira,lideranca}', 'Só título, trecho curto e link para a fonte'),
  ('Melhor RH', 'https://melhorrh.com.br/feed/', '{rh,lideranca}', 'Só título, trecho curto e link para a fonte'),
  ('MIT Technology Review Brasil', 'https://mittechreview.com.br/feed/', '{ia,tecnologia}', 'Só título, trecho curto e link para a fonte'),
  ('Tecnoblog', 'https://tecnoblog.net/feed/', '{tecnologia}', 'Só título, trecho curto e link para a fonte'),
  ('Olhar Digital', 'https://olhardigital.com.br/feed/', '{tecnologia,ia}', 'Só título, trecho curto e link para a fonte'),
  ('Meio & Mensagem', 'https://www.meioemensagem.com.br/feed', '{marketing}', 'Só título, trecho curto e link para a fonte'),
  ('Startups', 'https://startups.com.br/feed/', '{empreendedorismo,tecnologia}', 'Só título, trecho curto e link para a fonte'),
  ('InfoMoney · Negócios', 'https://www.infomoney.com.br/negocios/feed/', '{financas,empreendedorismo}', 'Só título, trecho curto e link para a fonte'),
  ('Conjur', 'https://www.conjur.com.br/rss.xml', '{direito}', 'Só título, trecho curto e link para a fonte'),
  ('Migalhas', 'https://www.migalhas.com.br/rss/quentes', '{direito}', 'Só título, trecho curto e link para a fonte'),
  ('Logweb', 'https://www.logweb.com.br/feed/', '{operacoes}', 'Só título, trecho curto e link para a fonte')
on conflict (feed_url) do nothing;
