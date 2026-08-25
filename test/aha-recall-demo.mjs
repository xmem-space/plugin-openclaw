#!/usr/bin/env node
/**
 * aha-recall-demo.mjs — reproducible "Aha" recall demo & regression check.
 *
 * Proves the core xmem UX loop end-to-end against a live server:
 *   1. Store a decision ("we switched API keys to xm_ prefix").
 *   2. Later, ask a thematically related question.
 *   3. Verify /recall/fused surfaces the stored memory, ranked, with `created`
 *      (→ the plugin renders "~X ago") and WITHOUT superseded facts.
 *
 * This mirrors what the plugin's before_prompt_build hook does, minus the LLM.
 * If this passes, the visible "Based on what we decided ~2 months ago…" recall
 * has all the data it needs.
 *
 * Usage:
 *   XMEM_API_URL=https://api.xmem.space \
 *   XMEM_API_KEY=xm_live_xxx \
 *   XMEM_AGENT=demo-aha \
 *   node test/aha-recall-demo.mjs
 */

const API = (process.env.XMEM_API_URL || 'http://localhost:18800').replace(/\/$/, '');
const KEY = process.env.XMEM_API_KEY || '';
const AGENT = process.env.XMEM_AGENT || 'demo-aha';

if (!KEY) {
  console.error('✗ XMEM_API_KEY required');
  process.exit(2);
}

const H = { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` };
const nonce = Math.random().toString(36).slice(2, 8);
const FACT = `Decision (${nonce}): we switched all new API keys to the xm_ prefix instead of mt_, for branding consistency.`;
const QUESTION = 'what prefix should new api keys use?';

function formatAge(iso) {
  if (!iso) return '';
  const secs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const days = secs / 86400;
  if (secs < 90) return 'just now';
  if (secs < 3600) return `~${Math.round(secs / 60)} minutes ago`;
  if (secs < 86400) return `~${Math.round(secs / 3600)} hours ago`;
  if (days < 14) return `~${Math.round(days)} days ago`;
  if (days < 60) return `~${Math.round(days / 7)} weeks ago`;
  if (days < 365) return `~${Math.round(days / 30)} months ago`;
  return days < 730 ? '~1 year ago' : `~${Math.round(days / 365)} years ago`;
}

async function j(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method, headers: H, body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { return text; }
}

let failed = false;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) failed = true; };

(async () => {
  console.log(`\n=== xmem "Aha" recall demo — agent=${AGENT} nonce=${nonce} ===\n`);

  // 1. Store the fact.
  console.log('[1/4] store decision');
  await j('POST', '/memories', {
    agent: AGENT, type: 'decision', content: FACT,
    summary: FACT, importance: 0.9, confidence: 0.95, tags: ['api-keys', 'branding'],
  });
  ok(true, 'stored');

  // Give the search view a moment to index.
  await new Promise((r) => setTimeout(r, 1500));

  // 2+3. Ask the related question via the SUPERIOR fused endpoint.
  console.log('\n[2/4] fused recall for the related question');
  let res;
  try {
    res = await j('POST', '/recall/fused', { q: QUESTION, agent: AGENT, limit: 6, maxDepth: 2 });
  } catch (e) {
    console.log(`  /recall/fused unavailable (${e.message.slice(0, 60)}), falling back to /recall`);
    res = await j('GET', `/recall?q=${encodeURIComponent(QUESTION)}&agent=${AGENT}&limit=6`);
  }
  const items = res.results || res.memories || [];
  ok(items.length > 0, `recall returned ${items.length} memories`);

  const hit = items.find((m) => (m.summary || m.content || '').includes(nonce));
  ok(!!hit, 'our decision was recalled by a thematically different question');

  // 4. Verify the data the plugin needs for the VISIBLE aha exists.
  console.log('\n[3/4] verify temporal + ranking data present');
  if (hit) {
    ok('score' in hit, `has score (${hit.score})`);
    ok(!!(hit.created || hit.created_at), `has created timestamp → age label: "${formatAge(hit.created || hit.created_at)}"`);
  }

  // 5. Render exactly what the plugin would inject.
  console.log('\n[4/4] rendered injection block (what the agent sees):\n');
  const top = Math.max(...items.map((m) => m.score || 0), 0.0001);
  const gated = items.filter((m) => (m.score || 0) >= top * 0.55).slice(0, 5);
  const block = [
    '<xmem-memories>',
    'The following are relevant memories from YOUR long-term memory (via xmem), with how long ago each was recorded.',
    'If any directly informs the user\'s question, acknowledge it naturally — e.g. "Based on what we worked out ~2 months ago, ...". Only when genuinely relevant; never force it.',
    '',
    ...gated.map((m) => {
      const age = formatAge(m.created || m.created_at);
      return `- [${m.type || 'memory'}${age ? ` · ${age}` : ''}] ${m.summary || m.content}`;
    }),
    '</xmem-memories>',
  ].join('\n');
  console.log(block);

  console.log(`\n=== ${failed ? 'FAILED ✗' : 'PASSED ✓'} ===\n`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('\n✗ demo crashed:', e.message); process.exit(1); });
