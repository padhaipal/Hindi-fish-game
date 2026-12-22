"use client";
// ---------------------------------------------------------------------------
// STARTER — letter games (band 0/1) + the fish tank shared with word fish.
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getLetter, LETTERS } from "@/lib/letters";
import { SHOW_LETTER_IN_TESTS } from "@/lib/starter/config";
import { LOOK_ALIKES, TEST_LETTERS, WORDFISH_GROUPS } from "@/lib/starter/content";
import { buzzTone, dingTone, say, sayLetter, sayWord } from "@/lib/starter/voice";
import LetterPicture from "@/components/shared/LetterPicture";
import SpeakerIcon from "@/components/shared/SpeakerIcon";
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

// ---- shared "target" header: the letter + its picture, always shown --------
function LetterTarget({ id, onReplay, hideLetter }: { id: string; onReplay: () => void; hideLetter?: boolean }) {
  const l = getLetter(id);
  // Same look as the main fish game: "यह पकड़ो", picture card on the left,
  // letter card on the right, and a सुनो button underneath.
  return (
    <div className="target stTargetBox">
      <div className="targetLabel">यह पकड़ो</div>
      <div className="targetRow">
        <div className="wordPic" aria-label={l.word} key={`p-${id}`}>
          <LetterPicture letter={l} size={78} className="wordEmoji" />
        </div>
        {!hideLetter && (
          <div className="targetCard" key={`c-${id}`}>
            {l.char}
          </div>
        )}
      </div>
      <ListenButton onClick={onReplay} />
    </div>
  );
}

function ListenButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="targetSound" onClick={onClick} aria-label="सुनो">
      <SpeakerIcon /> सुनो
    </button>
  );
}

// ===========================================================================
// FISH TANK — letters (2 targets / item) or words (3 targets / item)
// ===========================================================================
interface TankItem {
  target: string; // label to catch
  others: string[];
  prompt: (onEnd?: () => void) => void;
  showId?: string; // letter fish: the letter id shown at the top
  pic?: string; // word fish: emoji picture of the target word
}

// Fish motion: the original fish art, moved with requestAnimationFrame. Fish
// bounce off the pond walls and off each other (as in the main fish game).
function facingTransform(vx: number, vy: number): string {
  const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  if (vx >= 0) return `rotate(${deg}deg)`;
  return `scaleX(-1) rotate(${180 - deg}deg)`;
}

interface Motion {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bob: number;
  facing: string;
}

const FISH_COLORS = ["#ff8a3d", "#ffb020", "#ff5f8f", "#3fbf6a", "#9b6bff", "#2fa8e0", "#ff6f4f"];

function FishTank({ items, perItem, itemMs, learn, words, hideLetter, onFinish }: { items: TankItem[]; perItem: number; itemMs: number; learn: boolean; words?: boolean; hideLetter?: boolean; onFinish: (r: ItemResult[]) => void }) {
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  const [caught, setCaught] = useState<Set<number>>(new Set());
  const [shake, setShake] = useState<number | null>(null);
  const wrongs = useRef(0);
  const start = useRef(0);
  const results = useRef<ItemResult[]>([]);
  const pondRef = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<number, HTMLButtonElement>());
  const graphics = useRef(new Map<number, HTMLSpanElement>());
  const motion = useRef(new Map<number, Motion>());
  const caughtRef = useRef(new Set<number>());
  const item = items[i];
  const SIZE = words ? 118 : 88; // must match .fish / .stBigFish in globals.css
  const COLLIDE = words ? 84 : 62;
  const SPEED = words ? 95 : 115; // px per second

  const fish = useMemo(() => {
    if (!item) return [];
    const total = perItem + 4;
    const pool = shuffle(item.others);
    const otherLabels = Array.from({ length: total - perItem }, (_, k) => pool[k % pool.length]);
    const colors = shuffle(FISH_COLORS);
    return shuffle([...Array(perItem).fill(item.target), ...otherLabels]).map((label, k) => ({ label, color: colors[k % colors.length] }));
  }, [item, perItem]);

  // Place the fish and run the swim loop for this item.
  useLayoutEffect(() => {
    const pond = pondRef.current;
    if (!pond || !fish.length) return;
    caughtRef.current = new Set();
    const W = pond.clientWidth;
    const H = pond.clientHeight;
    const placed: { x: number; y: number }[] = [];
    const m = new Map<number, Motion>();
    fish.forEach((_, k) => {
      let x = 0;
      let y = 0;
      for (let t = 0; t < 40; t++) {
        x = Math.random() * Math.max(1, W - SIZE);
        y = Math.random() * Math.max(1, H - SIZE);
        if (!placed.some((p) => Math.hypot(p.x - x, p.y - y) < COLLIDE)) break;
      }
      placed.push({ x, y });
      const a = Math.random() * Math.PI * 2;
      const sp = SPEED * (0.85 + Math.random() * 0.3);
      m.set(k, { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, bob: Math.random() * 6, facing: "" });
    });
    motion.current = m;

    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      let dt = (t - last) / 1000;
      last = t;
      if (dt > 0.05) dt = 0.05;
      const w = pond.clientWidth;
      const h = pond.clientHeight;
      const ids = [...motion.current.keys()].filter((id) => !caughtRef.current.has(id));
      for (const id of ids) {
        const f = motion.current.get(id)!;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x <= 0) { f.x = 0; f.vx = Math.abs(f.vx); }
        else if (f.x >= w - SIZE) { f.x = w - SIZE; f.vx = -Math.abs(f.vx); }
        if (f.y <= 0) { f.y = 0; f.vy = Math.abs(f.vy); }
        else if (f.y >= h - SIZE) { f.y = h - SIZE; f.vy = -Math.abs(f.vy); }
      }
      for (let a = 0; a < ids.length; a++) {
        for (let b = a + 1; b < ids.length; b++) {
          const p = motion.current.get(ids[a])!;
          const q = motion.current.get(ids[b])!;
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < COLLIDE) {
            const nx = dx / d;
            const ny = dy / d;
            const o = (COLLIDE - d) / 2;
            p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
            const rel = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
            if (rel < 0) { p.vx += rel * nx; p.vy += rel * ny; q.vx -= rel * nx; q.vy -= rel * ny; }
          }
        }
      }
      for (const id of ids) {
        const f = motion.current.get(id)!;
        f.x = Math.min(Math.max(0, f.x), Math.max(0, w - SIZE));
        f.y = Math.min(Math.max(0, f.y), Math.max(0, h - SIZE));
        f.bob += dt * 3;
        const el = els.current.get(id);
        if (el) el.style.transform = `translate3d(${f.x}px, ${f.y + Math.sin(f.bob) * 3}px, 0)`;
        const g = graphics.current.get(id);
        const ft = facingTransform(f.vx, f.vy);
        if (g && ft !== f.facing) { f.facing = ft; g.style.transform = ft; }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fish, SIZE, COLLIDE, SPEED]);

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
      caughtRef.current.add(k);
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
      window.setTimeout(() => setShake(null), 420);
    }
  };

  if (!item) return null;
  return (
    <div className="stPond">
      {item.showId ? (
        <LetterTarget id={item.showId} hideLetter={hideLetter} onReplay={() => item.prompt()} />
      ) : (
        <div className="target stTargetBox">
          <div className="targetLabel">यह पकड़ो</div>
          {item.pic && (
            <div className="targetRow">
              <div className="wordPic" key={`wp-${i}`}>
                <span className="wordEmoji">{item.pic}</span>
              </div>
            </div>
          )}
          <ListenButton onClick={() => item.prompt()} />
        </div>
      )}
      <TimerBar key={`t${i}${ready}`} ms={learn ? 0 : itemMs} paused={!ready} />
      <div className="stWater" ref={pondRef}>
        {fish.map((f, k) => (
          <button
            key={`${i}-${k}`}
            type="button"
            className={`fish ${words ? "stBigFish" : ""} ${caught.has(k) ? "caught" : ""} ${shake === k ? "shake" : ""}`}
            ref={(el) => { if (el) els.current.set(k, el); else els.current.delete(k); }}
            onPointerDown={(e) => { e.preventDefault(); tap(k); }}
          >
            <span className="stFishScale">
              <span className="fishInner">
                <span className="fishGraphic" ref={(el) => { if (el) graphics.current.set(k, el); else graphics.current.delete(k); }} style={{ ["--fish-color" as string]: f.color }}>
                  <span className="fTail" />
                  <span className="fFin" />
                  <span className="fBody" />
                  <span className="fEye" />
                </span>
                <span className={`fishLetter ${words ? "stFishWord" : ""}`}>{f.label}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
      <div className="stDots">{items.map((_, k) => <span key={k} className={k < i ? "on" : k === i ? "cur" : ""} />)}</div>
    </div>
  );
}

export function LetterFish({ spec, rule, learn, onDone }: GameProps) {
  const items = useMemo<TankItem[]>(() => {
    const ids = takeFresh("letters", TEST_LETTERS, rule.items);
    return ids.map((id) => ({
      target: getLetter(id).char,
      others: distractors(id, 5).map((d) => getLetter(d).char),
      prompt: (onEnd) => letterWordAudio(id, onEnd),
      showId: id,
    }));
  }, [rule.items, learn]);
  return <FishTank items={items} perItem={2} itemMs={rule.itemMs} learn={learn} hideLetter={spec.role === "test" && !SHOW_LETTER_IN_TESTS} onFinish={(r) => onDone(scoreItems(r, rule, !learn))} />;
}

export function WordFish({ rule, onDone }: GameProps) {
  const items = useMemo<TankItem[]>(() => {
    const groups = takeFresh("wordfish", WORDFISH_GROUPS, rule.items);
    return groups.map((g) => {
      const pictured = g.filter((x) => x.e);
      const t = pictured[Math.floor(Math.random() * pictured.length)];
      return {
        target: t.w,
        others: g.filter((x) => x !== t).map((x) => x.w),
        pic: t.e,
        prompt: (onEnd) => sayWord(t.w, t.file, onEnd),
      };
    });
  }, [rule.items]);
  return <FishTank items={items} perItem={3} itemMs={rule.itemMs} learn={false} words onFinish={(r) => onDone(scoreItems(r, rule))} />;
}

// ===========================================================================
// FROG HOP — 5 hops; each hop: hear a letter, tap its stone (of 3)
// ===========================================================================
export function Frog({ spec, rule, learn, onDone }: GameProps) {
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
    (onEnd?: () => void) => letterWordAudio(hop.id, onEnd),
    [hop]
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
      <LetterTarget id={hop.id} hideLetter={spec.role === "test" && !SHOW_LETTER_IN_TESTS} onReplay={() => prompt()} />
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
// Same fills as the original balloon game.
const BALLOON_COLORS = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#da77f2"];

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
            color: BALLOON_COLORS[nextId.current % BALLOON_COLORS.length],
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

  const [shaking, setShaking] = useState<number | null>(null);
  const tap = (id: number, letter: string) => {
    if (letter === target) {
      setBalloons((bs) => bs.filter((b) => b.id !== id));
      correct.current++;
      dingTone();
      sayLetter(target, getLetter(target).char);
      setPopped((p) => {
        if (p + 1 >= need) window.setTimeout(finish, 700);
        return p + 1;
      });
    } else {
      // Wrong balloon: it wobbles and floats on (as in the balloon game).
      wrong.current++;
      buzzTone();
      setShaking(id);
      window.setTimeout(() => setShaking((s) => (s === id ? null : s)), 420);
    }
  };

  return (
    <div className="stSky">
      <LetterTarget id={target} onReplay={() => letterWordAudio(target)} />
      <div className="stPopCount">{"🎈".repeat(Math.min(popped, need))}<span className="dim">{"🎈".repeat(Math.max(0, need - popped))}</span></div>
      <div className="stSkyBody">
        {balloons.map((b) => (
          <button key={b.id} type="button" className="stBalloon" style={{ left: `${b.left}%`, animationDuration: `${b.dur}s` }} onPointerDown={(e) => { e.preventDefault(); tap(b.id, b.letter); }}>
            <span className={`stSway ${shaking === b.id ? "bpop-shake" : ""}`} style={{ animationDelay: `${-(b.id % 5) * 0.6}s` }}>
              <span className="bpop-body" style={{ background: b.color }}>
                <span className="bpop-shine" />
                <span className="bpop-char">{getLetter(b.letter).char}</span>
                <span className="bpop-knot" />
              </span>
              <span className="bpop-string" />
            </span>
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
