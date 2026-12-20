"use client";
// ---------------------------------------------------------------------------
// STARTER — letter games (band 0/1) + the fish tank shared with word fish.
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getLetter, LETTERS } from "@/lib/letters";
import { LOOK_ALIKES, TEST_LETTERS, WORDFISH_GROUPS } from "@/lib/starter/content";
import { buzzTone, dingTone, say, sayLetter, sayWord } from "@/lib/starter/voice";
import LetterPicture from "@/components/shared/LetterPicture";
import { GameProps, ItemResult, scoreItems, shuffle, takeFresh, TimerBar, useTimeout, Speaker } from "./shared";

// Distractor letters for a target: look-alikes first, then random others.
function distractors(target: string, n: number): string[] {
  const out: string[] = [];
  for (const id of LOOK_ALIKES[target] ?? []) if (id !== target && !out.includes(id) && LETTERS.some((l) => l.id === id)) out.push(id);
  for (const id of shuffle(TEST_LETTERS)) {
    if (out.length >= n) break;
    if (id !== target && !out.includes(id)) out.push(id);
  }
  return out.slice(0, n);
}

function letterWordAudio(id: string, onEnd?: () => void) {
  const l = getLetter(id);
  say(`/audio/letters-word/${id}.mp3`, `${l.char} ... ${l.word}`, onEnd);
}

// ---- shared "target" header (learn mode shows the letter + picture) --------
function LetterTarget({ id, show, onReplay }: { id: string; show: boolean; onReplay: () => void }) {
  const l = getLetter(id);
  return (
    <div className="stTarget">
      {show ? (
        <>
          <span className="stTargetChar">{l.char}</span>
          <LetterPicture letter={l} size={54} style={{ fontSize: 46, lineHeight: 1 }} />
        </>
      ) : (
        <span className="stTargetHint">👂</span>
      )}
      <Speaker onClick={onReplay} />
    </div>
  );
}

// ===========================================================================
// FISH TANK — letters (2 targets / item) or words (3 targets / item)
// ===========================================================================
interface TankItem {
  target: string; // label to catch
  others: string[];
  prompt: (onEnd?: () => void) => void;
  showId?: string; // learn mode: letter id to show
}

function FishTank({ items, perItem, itemMs, learn, onFinish }: { items: TankItem[]; perItem: number; itemMs: number; learn: boolean; onFinish: (r: ItemResult[]) => void }) {
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const [caught, setCaught] = useState<Set<number>>(new Set());
  const [shake, setShake] = useState<number | null>(null);
  const wrongs = useRef(0);
  const start = useRef(0);
  const results = useRef<ItemResult[]>([]);
  const item = items[i];

  const fish = useMemo(() => {
    if (!item) return [];
    const total = perItem + 4;
    const pool = shuffle(item.others);
    const otherLabels = Array.from({ length: total - perItem }, (_, k) => pool[k % pool.length]);
    const labels = shuffle([...Array(perItem).fill(item.target), ...otherLabels]);
    return labels.map((label, k) => ({
      label,
      lane: k,
      dir: k % 2 === 0 ? "R" : "L",
      dur: 9 + ((k * 37) % 6),
      delay: -((k * 2.3) % 8),
      color: ["#ff8a3d", "#ffcc33", "#ff5f8f", "#7bd389", "#b48cff", "#4fc3f7", "#ff9f6b"][k % 7],
    }));
  }, [item, perItem]);

  useEffect(() => {
    if (!item) return;
    setReady(false);
    setCaught(new Set());
    wrongs.current = 0;
    item.prompt(() => {
      setReady(true);
      start.current = performance.now();
    });
  }, [i, item]);

  const endItem = useCallback(
    (ok: boolean) => {
      results.current.push({ ok, ms: performance.now() - start.current });
      if (i + 1 >= items.length) onFinish(results.current);
      else window.setTimeout(() => setI(i + 1), 500);
    },
    [i, items.length, onFinish]
  );

  useTimeout(learn ? 0 : itemMs, ready, () => endItem(false), i);

  const tap = (k: number) => {
    if (!ready || caught.has(k)) return;
    if (fish[k].label === item.target) {
      dingTone();
      const next = new Set(caught);
      next.add(k);
      setCaught(next);
      if (next.size >= perItem) {
        setReady(false);
        endItem(wrongs.current <= 1);
      }
    } else {
      buzzTone();
      wrongs.current++;
      setShake(k);
      window.setTimeout(() => setShake(null), 400);
    }
  };

  if (!item) return null;
  return (
    <div className="stPond">
      {item.showId ? <LetterTarget id={item.showId} show={learn} onReplay={() => item.prompt()} /> : (
        <div className="stTarget"><span className="stTargetHint">👂</span><Speaker onClick={() => item.prompt()} /></div>
      )}
      <TimerBar key={`t${i}${ready}`} ms={learn ? 0 : itemMs} paused={!ready} />
      <div className="stWater">
        {fish.map((f, k) => (
          <button
            key={`${i}-${k}`}
            className={`stFish stSwim${f.dir} ${caught.has(k) ? "stCaught" : ""} ${shake === k ? "stShake" : ""}`}
            style={{ top: `${6 + f.lane * 13}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }}
            onClick={() => tap(k)}
          >
            <span className="stFishBody" style={{ background: f.color }}>
              {f.label}
            </span>
            <span className="stFishTail" style={{ borderLeftColor: f.color, borderRightColor: f.color }} />
          </button>
        ))}
      </div>
      <div className="stDots">{items.map((_, k) => <span key={k} className={k < i ? "on" : k === i ? "cur" : ""} />)}</div>
    </div>
  );
}

export function LetterFish({ rule, learn, onDone }: GameProps) {
  const items = useMemo<TankItem[]>(() => {
    const ids = takeFresh("letters", TEST_LETTERS, rule.items);
    return ids.map((id) => ({
      target: getLetter(id).char,
      others: distractors(id, 5).map((d) => getLetter(d).char),
      prompt: (onEnd) => (learn ? letterWordAudio(id, onEnd) : sayLetter(id, getLetter(id).char, onEnd)),
      showId: id,
    }));
  }, [rule.items, learn]);
  return <FishTank items={items} perItem={2} itemMs={rule.itemMs} learn={learn} onFinish={(r) => onDone(scoreItems(r, rule, !learn))} />;
}

export function WordFish({ rule, onDone }: GameProps) {
  const items = useMemo<TankItem[]>(() => {
    const groups = takeFresh("wordfish", WORDFISH_GROUPS, rule.items);
    return groups.map((g) => {
      const t = g[Math.floor(Math.random() * g.length)];
      return {
        target: t.w,
        others: g.filter((x) => x !== t).map((x) => x.w),
        prompt: (onEnd) => sayWord(t.w, t.file, onEnd),
      };
    });
  }, [rule.items]);
  return <FishTank items={items} perItem={3} itemMs={rule.itemMs} learn={false} onFinish={(r) => onDone(scoreItems(r, rule))} />;
}

// ===========================================================================
// FROG HOP — 5 hops; each hop: hear a letter, tap its stone (of 3)
// ===========================================================================
export function Frog({ rule, learn, onDone }: GameProps) {
  const hops = useMemo(() => {
    const ids = takeFresh("letters", TEST_LETTERS, rule.items);
    return ids.map((id) => ({ id, stones: shuffle([id, ...distractors(id, 2)]) }));
  }, [rule.items]);
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState<{ k: number; ok: boolean } | null>(null);
  const start = useRef(0);
  const results = useRef<ItemResult[]>([]);
  const hop = hops[i];

  const prompt = useCallback(
    (onEnd?: () => void) => (learn ? letterWordAudio(hop.id, onEnd) : sayLetter(hop.id, getLetter(hop.id).char, onEnd)),
    [hop, learn]
  );

  useEffect(() => {
    if (!hop) return;
    setReady(false);
    setFlash(null);
    prompt(() => {
      setReady(true);
      start.current = performance.now();
    });
  }, [i, hop, prompt]);

  const finishHop = (ok: boolean, k: number) => {
    setReady(false);
    results.current.push({ ok, ms: performance.now() - start.current });
    setFlash({ k, ok });
    if (ok) sayLetter(hop.id, getLetter(hop.id).char);
    window.setTimeout(() => {
      if (i + 1 >= hops.length) onDone(scoreItems(results.current, rule, !learn));
      else setI(i + 1);
    }, ok ? 700 : 1100);
  };

  useTimeout(learn ? 0 : rule.itemMs, ready, () => {
    buzzTone();
    finishHop(false, hop.stones.indexOf(hop.id));
  }, i);

  const tap = (k: number) => {
    if (!ready) return;
    const ok = hop.stones[k] === hop.id;
    if (ok) dingTone();
    else if (learn) {
      buzzTone();
      setFlash({ k, ok: false });
      window.setTimeout(() => setFlash(null), 450);
      return; // learn mode: try again
    } else buzzTone();
    finishHop(ok, k);
  };

  if (!hop) return null;
  return (
    <div className="stRiver">
      <LetterTarget id={hop.id} show={learn} onReplay={() => prompt()} />
      <TimerBar key={`t${i}${ready}`} ms={learn ? 0 : rule.itemMs} paused={!ready} />
      <div className="stRiverBody">
        <div className="stBank stBankTop">🏁</div>
        {hops
          .map((h, r) => (
            <div key={r} className={`stStoneRow ${r === i ? "cur" : r < i ? "done" : "todo"}`}>
              {h.stones.map((sid, k) => {
                const isFlash = r === i && flash?.k === k;
                const cls = isFlash ? (flash!.ok ? "ok" : "bad") : "";
                const showRight = r === i && flash && !flash.ok && sid === h.id && !learn;
                return (
                  <button key={k} className={`stStone ${cls} ${showRight ? "ok" : ""}`} onClick={() => r === i && tap(k)} disabled={r !== i}>
                    {r <= i ? getLetter(sid).char : ""}
                    {r === i - 1 && sid === h.id && <span className="stFrog">🐸</span>}
                  </button>
                );
              })}
            </div>
          ))
          .reverse()}
        <div className="stBank">{i === 0 && <span className="stFrog stFrogBank">🐸</span>}</div>
      </div>
    </div>
  );
}

// ===========================================================================
// BALLOONS — warm-up / beginner play: pop balloons with the heard letter
// ===========================================================================
export function Balloons({ rule, onDone }: GameProps) {
  const target = useMemo(() => takeFresh("balloonletters", TEST_LETTERS.slice(4), 1)[0], []);
  const others = useMemo(() => distractors(target, 3), [target]);
  const [balloons, setBalloons] = useState<{ id: number; letter: string; left: number; dur: number; color: string }[]>([]);
  const [popped, setPopped] = useState(0);
  const correct = useRef(0);
  const wrong = useRef(0);
  const nextId = useRef(0);
  const finished = useRef(false);
  const need = rule.items;

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onDone({ pass: null, correct: correct.current, wrong: wrong.current, total: correct.current + wrong.current, items: [] });
  }, [onDone]);

  useEffect(() => {
    letterWordAudio(target);
    const spawn = window.setInterval(() => {
      setBalloons((bs) => {
        const live = bs.slice(-7);
        const isT = Math.random() < 0.5;
        return [
          ...live,
          {
            id: nextId.current++,
            letter: isT ? target : others[Math.floor(Math.random() * others.length)],
            left: 5 + Math.random() * 75,
            dur: 6 + Math.random() * 3,
            color: ["#ff5f6d", "#ffc371", "#7bd389", "#4fc3f7", "#b48cff", "#ff8ad8"][Math.floor(Math.random() * 6)],
          },
        ];
      });
    }, 1100);
    const end = window.setTimeout(finish, rule.roundMs ?? 50_000);
    return () => {
      window.clearInterval(spawn);
      window.clearTimeout(end);
    };
  }, [target, others, finish, rule.roundMs]);

  const tap = (id: number, letter: string) => {
    setBalloons((bs) => bs.filter((b) => b.id !== id));
    if (letter === target) {
      correct.current++;
      dingTone();
      sayLetter(target, getLetter(target).char);
      setPopped((p) => {
        if (p + 1 >= need) window.setTimeout(finish, 700);
        return p + 1;
      });
    } else {
      wrong.current++;
      buzzTone();
    }
  };

  return (
    <div className="stSky">
      <LetterTarget id={target} show onReplay={() => letterWordAudio(target)} />
      <div className="stPopCount">{"🎈".repeat(Math.min(popped, need))}<span className="dim">{"🎈".repeat(Math.max(0, need - popped))}</span></div>
      <div className="stSkyBody">
        {balloons.map((b) => (
          <button key={b.id} className="stBalloon" style={{ left: `${b.left}%`, animationDuration: `${b.dur}s`, background: b.color }} onClick={() => tap(b.id, b.letter)}>
            {getLetter(b.letter).char}
          </button>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
// LETTER → PICTURE — beginner learning: see + hear a letter, tap its picture
// ===========================================================================
export function LetterPic({ rule, onDone }: GameProps) {
  const items = useMemo(() => {
    const ids = takeFresh("letterpic", TEST_LETTERS, rule.items);
    return ids.map((id) => ({ id, opts: shuffle([id, ...shuffle(TEST_LETTERS.filter((x) => x !== id)).slice(0, 2)]) }));
  }, [rule.items]);
  const [i, setI] = useState(0);
  const [bad, setBad] = useState<string | null>(null);
  const [good, setGood] = useState(false);
  const firstTry = useRef(true);
  const results = useRef<ItemResult[]>([]);
  const item = items[i];

  useEffect(() => {
    if (!item) return;
    firstTry.current = true;
    setGood(false);
    setBad(null);
    letterWordAudio(item.id);
  }, [item]);

  const tap = (id: string) => {
    if (good) return;
    if (id === item.id) {
      setGood(true);
      dingTone();
      results.current.push({ ok: firstTry.current, ms: 0 });
      letterWordAudio(item.id, () => {
        if (i + 1 >= items.length) onDone(scoreItems(results.current, rule, false));
        else setI(i + 1);
      });
    } else {
      firstTry.current = false;
      setBad(id);
      buzzTone();
      window.setTimeout(() => setBad(null), 400);
    }
  };
  if (!item) return null;
  return (
    <div className="stCardGame">
      <div className="stBigLetter" onClick={() => letterWordAudio(item.id)}>{getLetter(item.id).char}</div>
      <div className="stOptions">
        {item.opts.map((id) => (
          <button key={id} className={`stOpt stPicOpt ${bad === id ? "bad stShake" : ""} ${good && id === item.id ? "ok" : ""}`} onClick={() => tap(id)}>
            <LetterPicture letter={getLetter(id)} size={72} style={{ fontSize: 60, lineHeight: 1 }} />
          </button>
        ))}
      </div>
      <div className="stDots">{items.map((_, k) => <span key={k} className={k < i ? "on" : k === i ? "cur" : ""} />)}</div>
    </div>
  );
}
