// Teste rápido do backend real: cadastro, perfil, onboarding, objetivo, diário, XP e segurança.
// Uso: node scripts/smoke-test.mjs   (lê EXPO_PUBLIC_* do .env.local)
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const db = createClient(env.EXPO_PUBLIC_SUPABASE_URL, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });

const ok = (c, m) => console.log(`${c ? 'OK  ' : 'FALHA'} ${m}`);
const email = process.argv[2] ?? `teste.impulsionar+${Date.now()}@example.com`;
const password = `Teste-${Math.random().toString(36).slice(2)}!9`;

const { data: su, error: e1 } = await db.auth.signUp({ email, password, options: { data: { display_name: 'Teste Automatizado' } } });
if (e1) { ok(false, `cadastro: ${e1.message}`); process.exit(1); }
if (!su.session) { ok(true, `cadastro criado (${email}), mas o Supabase exige confirmar o e-mail antes de entrar. Desligue "Confirm email" para testar o resto.`); process.exit(0); }
ok(true, `cadastro e login (${email})`);
const uid = su.user.id;

const prof = await db.from('profiles').select('display_name, xp_total').eq('id', uid).single();
ok(prof.data?.display_name === 'Teste Automatizado' && prof.data?.xp_total === 0, `perfil criado pelo trigger: ${JSON.stringify(prof.data ?? prof.error)}`);

const onb = await db.rpc('complete_onboarding', { p_display_name: 'Teste', p_area: 'Dados', p_job_title: 'Analista', p_situation: 'empregado', p_prefs: null });
ok(onb.data?.xp === 100 && onb.data?.unlocked?.[0]?.code === 'primeiro_passo', `onboarding +100 XP e "O primeiro passo": ${JSON.stringify(onb.data ?? onb.error)}`);
const onb2 = await db.rpc('complete_onboarding', { p_display_name: 'Teste', p_area: 'Dados', p_job_title: 'Analista', p_situation: 'empregado', p_prefs: null });
ok(onb2.data?.xp === 0, 'onboarding repetido não dá XP de novo');

const goal = await db.rpc('set_career_goal', { p_title: 'Liderar um time', p_target_role: 'Coordenador', p_horizon: '1_ano', p_motivation: null });
ok(goal.data?.xp === 50, `objetivo +50 XP: ${JSON.stringify(goal.error ?? goal.data?.xp)}`);

const j = await db.rpc('add_journal_entry', { p_kind: 'conquista', p_body: 'Entreguei o painel de vendas em produção', p_skills: ['SQL'] });
ok(j.data?.xp === 20 && j.data?.unlocked?.length === 2, `diário +20 XP e 2 conquistas: ${JSON.stringify(j.error ?? j.data?.unlocked?.map((u) => u.code))}`);

const touch = await db.rpc('touch_activity');
ok(touch.data === 1, `sequência de dias: ${JSON.stringify(touch.data ?? touch.error)}`);

const after = await db.from('profiles').select('xp_total').eq('id', uid).single();
ok(after.data?.xp_total === 170, `XP total = 170: ${after.data?.xp_total}`);

const cheat = await db.from('profiles').update({ xp_total: 99999 }).eq('id', uid).select();
ok(Boolean(cheat.error) || (cheat.data ?? []).length === 0, 'app não consegue alterar o próprio XP');
const cheat2 = await db.rpc('award_xp', { p_user: uid, p_rule: 'trilha_concluida', p_source: 'x' });
ok(Boolean(cheat2.error), 'app não consegue chamar award_xp');

const pend = await db.from('user_achievements').select('id').is('celebrated_at', null);
ok((pend.data ?? []).length === 3, `3 celebrações pendentes: ${(pend.data ?? []).length}`);

await db.auth.signOut();
const anon = await db.from('profiles').select('id');
ok((anon.data ?? []).length === 0, 'sem login ninguém lê perfis');
console.log(`\nUsuário de teste: ${email} (pode apagar em Authentication > Users)`);
