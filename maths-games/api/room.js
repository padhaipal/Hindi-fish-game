// Live battle room. Two phones keep saying "I'm here" (about once a second while ready, every three seconds otherwise).
// Only short-lived cache entries; no names or ids. Each player writes only their own record, so they never overwrite each other:
// h = host (sent the invite), g = guest. A cache lookup can fail or miss now and then, so a missing record is never an error:
// the phone that owns it writes it again within seconds, and the invite link itself holds the game's settings.
import { getCache } from '@vercel/functions';

const TTL = 1200;                                  // seconds a record lives after its last write
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const json = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
const pub = p => (p ? { round: p.round, n: p.n, d: p.d, ready: p.ready, startAt: p.startAt, seen: p.seen } : null);

export function GET() { return json({ now: Date.now() }); }

export async function POST(req) {
  let b;
  try { const t = await req.text(); if (t.length > 400) return json({ error: 'size' }, 413); b = JSON.parse(t); } catch { return json({ error: 'json' }, 400); }
  const { c, r, k } = b || {};
  if (!/^[a-z0-9]{10}$/.test(c || '') || !/^[a-z0-9]{10}$/.test(k || '') || !['h', 'g'].includes(r)) return json({ error: 'bad' }, 400);
  const round = int(b.round, 1, 999), n = int(b.n, 0, 60), d = int(b.d, 0, 3600000);
  if (round === null || n === null) return json({ error: 'bad' }, 400);
  const cache = getCache({ namespace: 'battle2' }), now = Date.now(), other = r === 'h' ? 'g' : 'h';
  const [old, opp] = await Promise.all([cache.get(`${c}-${r}`), cache.get(`${c}-${other}`)]);
  if (old && old.k !== k && (r === 'h' || now - old.seen < 20000)) return json({ error: 'full' }, 409); // someone else holds this seat
  const me = { k, round, n, d, ready: b.ready === true, startAt: 0, seen: now };
  if (r === 'h') {
    // keep a start time already given for this round, also if this lookup missed it (the host's phone sends it back)
    const sent = int(b.startAt, now - 3600000, now + 10000);
    me.startAt = (old && old.round === round && old.startAt) || sent || 0;
    if (!me.ready) me.startAt = 0;
    // both on the page and ready for the same round: start in 5 seconds
    else if (!me.startAt && opp && opp.ready && opp.round === round && now - opp.seen < 5000) me.startAt = now + 5000;
  }
  const changed = !old || old.round !== round || old.n !== n || old.d !== d || old.ready !== me.ready || old.startAt !== me.startAt;
  if (changed || now - old.seen > 1800) await cache.set(`${c}-${r}`, me, { ttl: TTL, name: 'battle' });
  return json({ now, me: pub(me), opp: pub(opp) });
}
