// node tools/test_a1_replay_signature.mjs — ag yok; istek govdesi gercek dogrulayiciyla (sheet-ingest-verify) kontrol edilir.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const yukle = f => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../functions/api/' + f, import.meta.url), 'utf8')));
const { onRequestPost } = await yukle('a1-sales-replay.js'); const { onRequestPost: dogrula } = await yukle('sheet-ingest-verify.js');
const env = { APERION_BRIDGE_SECRET: 'x'.repeat(40), APERION_DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [{ event_key: 'k1', received_at: 'z', payload_json: '{"urun":"Çorap"}' }] }) }) }) } };
let govde; globalThis.fetch = async (_u, o) => { govde = JSON.parse(o.body); return new Response(JSON.stringify({ ok: true, appended: 0, duplicates: 1 })); };
const istek = yetki => new Request('https://x/', { method: 'POST', headers: { authorization: 'Bearer ' + yetki }, body: '{}' });
assert.equal((await onRequestPost({ request: istek('yanlis'), env })).status, 401);
const r = await (await onRequestPost({ request: istek(env.APERION_BRIDGE_SECRET), env })).json(); assert.equal(r.ok, true); assert.equal(r.duplicates, 1);
const v = async g => (await dogrula({ request: new Request('https://x/', { method: 'POST', body: JSON.stringify({ ...g, payload_json: JSON.stringify(g.records) }) }), env })).status;
assert.equal(await v(govde), 200); assert.equal(await v({ ...govde, records: [{ urun: 'baska' }] }), 401);
assert(!JSON.stringify(govde).includes(env.APERION_BRIDGE_SECRET)); assert.equal(govde.records[0].event_key, 'k1');
console.log('a1 replay imza: 7 kontrol gecti');
