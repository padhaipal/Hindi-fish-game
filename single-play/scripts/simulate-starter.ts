// Simulates the starter engine with pretend children of each true reading
// level, to check placement accuracy and that sessions stay near 10 minutes.
// Run: npx tsx scripts/simulate-starter.ts
import { initialState, nextRound, recordRound, result } from "../lib/starter/engine";
import { Band } from "../lib/starter/config";

const ROUND_MS: Record<string, number> = { story: 95_000, gapfill: 100_000, truefalse: 70_000, builder: 80_000 };

function simulate(trueLevel: Band, pRight = 0.92, pWrongAbove = 0.08) {
  let s = initialState();
  let t = 0;
  for (;;) {
    const n = nextRound(s, t);
    s = n.state;
    const spec = n.spec;
    if (!spec) break;
    const canDo = spec.band <= trueLevel || spec.band === 0;
    // fluent at this band -> quicker; + ~6 s spoken instruction
    const dur = (ROUND_MS[spec.game] ?? 60_000) * (canDo && spec.band < trueLevel ? 0.6 : 1) * (0.8 + Math.random() * 0.4) + 6_000;
    t += dur;
    const pass = spec.role === "warmup" || spec.game === "balloon" || spec.game === "letterpic" ? null : Math.random() < (canDo ? pRight : pWrongAbove);
    s = recordRound(s, { ...spec, pass, correct: 0, wrong: 0, total: 5, ms: dur });
  }
  return { r: result(s), t, games: s.rounds.map((r) => `${r.game}@${r.band}${r.role === "test" ? (r.pass ? "✓" : "✗") : ""}`) };
}

for (const lvl of [0, 1, 2, 3, 4] as Band[]) {
  const N = 2000;
  let right = 0, off1 = 0, minT = 1e9, maxT = 0, sumT = 0, distinct = 0, minDistinct = 99;
  const conf: Record<string, number> = {};
  for (let i = 0; i < N; i++) {
    const { r, t, games } = simulate(lvl);
    if (r.level === lvl) right++; else if (Math.abs(r.level - lvl) === 1) off1++;
    conf[r.confidence] = (conf[r.confidence] ?? 0) + 1;
    minT = Math.min(minT, t); maxT = Math.max(maxT, t); sumT += t;
    const d = new Set(games.map((g) => g.split("@")[0])).size; distinct += d; minDistinct = Math.min(minDistinct, d);
    if (i === 0) console.log(`level ${lvl} example: ${games.join(" → ")}`);
  }
  console.log(`  correct ${(100 * right / N).toFixed(1)}%, off by one ${(100 * off1 / N).toFixed(1)}%, confidence ${JSON.stringify(conf)}, minutes min ${(minT / 60000).toFixed(1)} avg ${(sumT / N / 60000).toFixed(1)} max ${(maxT / 60000).toFixed(1)}, distinct games avg ${(distinct / N).toFixed(1)} min ${minDistinct}`);
}
