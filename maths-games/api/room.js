// Live battle room. Two phones poll this; nothing is stored beyond a short-lived cache entry, and no names or ids are sent.
// Each player writes only their own record, so they never overwrite each other: h = host (made the link), g = guest.
import { getCache } from '@vercel/functions';

const TTL = 900;                                   // seconds a room lives after its last write
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const json = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
const pub = p => p && { round: p.round, n: p.n, d: p.d, skin: p.skin, lv: p.lv, seed: p.seed, startAt: p.startAt, seen: p.seen };

export async function POST(req) {
  let b;
  try { const t = await req.text(); if (t.length > 400) return json({ error: 'size' }, 413); b = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
  const { c, r, k } = b || {};
  if (!/^[a-z0-9]{10}$/.test(c || '') || !/^[a-z0-9]{10}$/.test(k || '') || !['h', 'g'].includes(r)) return json({ error: 'bad' }, 400);
  const round = int(b.round, 1, 99), n = int(b.n, 0, 10), d = int(b.d, 0, 3600000);
  if (round === null || n === null) return json({ error: 'bad' }, 400);
  const cache = getCache({ namespace: 'battle' }), now = Date.now(), other = r === 'h' ? 'g' : 'h';
  const [old, opp] = await Promise.all([cache.get(`${c}-${r}`), cache.get(`${c}-${other}`)]);
  if (r === 'g' && !opp) return json({ error: 'gone' }, 404);
  if (old && old.k !== k && (r === 'h' || now - old.seen < 20000)) return json({ error: 'full' }, 409); // someone else already holds this seat
  const me = { k, round, n, d, seen: now };
  if (r === 'h') {
    me.skin = ['race', 'tug', 'rocket', 'jungle'].includes(b.skin) ? b.skin : 'race';
    me.lv = int(b.lv, 0, 8) ?? 0; me.seed = int(b.seed, 0, 4294967295) ?? 1;
    me.startAt = old && old.round === round ? old.startAt : 0;
    // both on the page and ready for the same round: start in 5 seconds
    if (!me.startAt && opp && opp.round === round && now - opp.seen < 4000) me.startAt = now + 5000;
  }
  const changed = !old || old.round !== round || old.n !== n || old.d !== d || old.startAt !== me.startAt;
  if (changed || now - old.seen > 1800) await cache.set(`${c}-${r}`, me, { ttl: TTL, name: 'battle' });
  return json({ now, me: pub(me), opp: pub(opp) });
}
