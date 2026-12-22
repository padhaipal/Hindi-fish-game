"use client";
// ---------------------------------------------------------------------------
// STARTER — reading games (bands 2–4). Nothing the child must READ is spoken
// before they answer; the word/sentence is only spoken afterwards as a reward.
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DOTTED } from "@/lib/starter/text";
import {
  BUILD_LONG, BUILD_SHORT, DETECTIVE, GAPFILL, parseGapfill, SENTPIC, STORIES, TF_LONG, TF_SHORT, WORDPIC_SETS,
} from "@/lib/starter/content";
import { buzzTone, dingTone, say, sayInstruction, sayWord, speak } from "@/lib/starter/voice";
import { GameProps, ItemResult, RoundOutcome, scoreItems, Scene, shuffle, takeFresh, TimerBar, useTimeout } from "./shared";
import { GUESS_MS } from "@/lib/starter/config";

// Generic "one question per item, pick an option" round with a per-item timer.
interface ChoiceItem {
  key: string;
  prompt: React.ReactNode;
  options: { id: string; node: React.ReactNode }[];
  answer: string;
  after?: () => void; // reward after answering (e.g. say the word)
}

function ChoiceRound({ items, itemMs, optClass, onFinish }: { items: ChoiceItem[]; itemMs: number; optClass?: string; onFinish: (r: ItemResult[]) => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const start = useRef(performance.now());
  const results = useRef<ItemResult[]>([]);
  const item = items[i];

  useEffect(() => {
    start.current = performance.now();
    setPicked(null);
    setTimedOut(false);
  }, [i]);

  const answer = useCallback(
    (id: string | null) => {
      if (picked !== null || timedOut) return;
      const ok = id === item.answer;
      results.current.push({ ok, ms: performance.now() - start.current });
      if (id === null) setTimedOut(true);
      else setPicked(id);
      if (ok) dingTone();
      else buzzTone();
      item.after?.();
      window.setTimeout(() => {
        if (i + 1 >= items.length) onFinish(results.current);
        else setI(i + 1);
      }, ok ? 900 : 1400);
    },
    [picked, timedOut, item, i, items.length, onFinish]
  );

  useTimeout(itemMs, picked === null && !timedOut, () => answer(null), i);

  if (!item) return null;
  const done = picked !== null || timedOut;
  return (
    <div className="stCardGame">
      <TimerBar key={`t${i}`} ms={itemMs} paused={done} />
      <div className="stPrompt">{item.prompt}</div>
      <div className={`stOptions ${optClass ?? ""}`}>
        {item.options.map((o) => {
          const cls = done && o.id === item.answer ? "ok" : picked === o.id ? "bad" : "";
          return (
            <button key={o.id} className={`stOpt ${cls}`} onClick={() => answer(o.id)} disabled={done}>
              {o.node}
            </button>
          );
        })}
      </div>
      <div className="stDots">{items.map((_, k) => <span key={k} className={k < i ? "on" : k === i ? "cur" : ""} />)}</div>
    </div>
  );
}

// ---- WORD → PICTURE ---------------------------------------------------------
export function WordPic({ rule, onDone }: GameProps) {
  const items = useMemo<ChoiceItem[]>(() => {
    return takeFresh("wordpic", WORDPIC_SETS, rule.items).map((set, k) => {
      const t = set[Math.floor(Math.random() * set.length)];
      return {
        key: `${k}`,
        prompt: <span className="stWord">{t.w}</span>,
        options: shuffle(set).map((x) => ({ id: x.w, node: <span className="stEmoji" style={{ fontSize: 52 }}>{x.e}</span> })),
        answer: t.w,
        after: () => speak(t.w),
      };
    });
  }, [rule.items]);
  return <ChoiceRound items={items} itemMs={rule.itemMs} optClass="grid2" onFinish={(r) => onDone(scoreItems(r, rule))} />;
}

// ---- MATRA DETECTIVE --------------------------------------------------------
export function Detective({ rule, onDone }: GameProps) {
  const items = useMemo<ChoiceItem[]>(() => {
    const isMatra = (x: string) => /^[\u093E-\u094C]$/.test(x);
    const show = (x: string) => (isMatra(x) ? DOTTED + x : x);
    return takeFresh("detective", DETECTIVE, rule.items).map((d, k) => {
      const word = d.pre + d.ans + d.post;
      return {
        key: `${k}`,
        prompt: (
          <span className="stDetective" onClick={() => sayWord(word, d.file)}>
            <span className="stEmoji" style={{ fontSize: 64 }}>{d.e}</span>
            <span className="stWord">
              {d.pre}
              <span className="stGapBox">?</span>
              {d.post}
            </span>
          </span>
        ),
        options: shuffle([d.ans, ...d.opts]).map((x) => ({ id: x, node: <span className="stWord small">{show(x)}</span> })),
        answer: d.ans,
        after: () => sayWord(word, d.file),
      };
    });
  }, [rule.items]);
  return <ChoiceRound items={items} itemMs={rule.itemMs} onFinish={(r) => onDone(scoreItems(r, rule))} />;
}

// ---- SENTENCE → PICTURE -----------------------------------------------------
export function SentPic({ rule, onDone }: GameProps) {
  const items = useMemo<ChoiceItem[]>(() => {
    return takeFresh("sentpic", SENTPIC, rule.items).map((sp, k) => ({
      key: `${k}`,
      prompt: <span className="stSentence">{sp.s}</span>,
      options: shuffle(sp.scenes.map((sc, j) => ({ id: String(j), node: <Scene s={sc} size={40} /> }))),
      answer: "0",
      after: () => speak(sp.s),
    }));
  }, [rule.items]);
  return <ChoiceRound items={items} itemMs={rule.itemMs} optClass="col" onFinish={(r) => onDone(scoreItems(r, rule))} />;
}

// ---- TRUE OR FALSE (timed, net score) ---------------------------------------
export function TrueFalse({ spec, rule, onDone }: GameProps) {
  const pool = spec.band >= 4 ? TF_LONG : TF_SHORT;
  const list = useMemo(() => takeFresh(spec.band >= 4 ? "tflong" : "tfshort", pool, pool.length), [pool, spec.band]);
  const [i, setI] = useState(0);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const c = useRef(0);
  const w = useRef(0);
  const fastWrong = useRef(0);
  const t0 = useRef(performance.now());
  const items = useRef<ItemResult[]>([]);
  const done = useRef(false);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    const net = c.current - w.current;
    onDone({ pass: net >= (rule.passNet ?? 6), correct: c.current, wrong: w.current, total: c.current + w.current, net, guessy: fastWrong.current >= 3, items: items.current });
  }, [onDone, rule.passNet]);

  useTimeout(rule.roundMs ?? 60_000, true, finish, "tf");
  useTimeout((rule.roundMs ?? 60_000) - 10_000, true, () => sayInstruction("hurry"), "tfh");

  const answer = (v: boolean) => {
    if (done.current || flash) return;
    const [, truth] = list[i % list.length];
    const ms = performance.now() - t0.current;
    const ok = v === truth;
    items.current.push({ ok, ms });
    if (ok) {
      c.current++;
      dingTone();
    } else {
      w.current++;
      if (ms < GUESS_MS) fastWrong.current++;
      buzzTone();
    }
    setFlash(ok ? "ok" : "bad");
    window.setTimeout(() => {
      setFlash(null);
      t0.current = performance.now();
      if (i + 1 >= list.length) finish();
      else setI(i + 1);
    }, 350);
  };

  return (
    <div className="stCardGame">
      <TimerBar ms={rule.roundMs ?? 60_000} />
      <div className={`stPrompt stTfCard ${flash ?? ""}`}>
        <span className="stSentence">{list[i % list.length][0]}</span>
      </div>
      <div className="stTfButtons">
        <button className="stTfBtn yes" onClick={() => answer(true)} aria-label="सही">✓</button>
        <button className="stTfBtn no" onClick={() => answer(false)} aria-label="गलत">✗</button>
      </div>
      <div className="stScore">⭐ {c.current}</div>
    </div>
  );
}

// ---- SENTENCE BUILDER -------------------------------------------------------
export function Builder({ spec, rule, onDone }: GameProps) {
  const long = spec.band >= 4;
  const sentences = useMemo(() => takeFresh(long ? "buildlong" : "buildshort", long ? BUILD_LONG : BUILD_SHORT, rule.items), [long, rule.items]);
  const [i, setI] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [usedTiles, setUsedTiles] = useState<Set<number>>(new Set());
  const [shake, setShake] = useState<number | null>(null);
  const [over, setOver] = useState<"ok" | "late" | null>(null);
  const wrongs = useRef(0);
  const start = useRef(performance.now());
  const results = useRef<ItemResult[]>([]);
  const s = sentences[i];
  const tiles = useMemo(() => {
    if (!s) return [];
    let t = shuffle(s.words.map((w, k) => ({ w, k })));
    if (t.every((x, k) => x.k === k)) t = t.reverse();
    return t;
  }, [s]);

  useEffect(() => {
    setPlaced(0);
    setUsedTiles(new Set());
    setOver(null);
    wrongs.current = 0;
    start.current = performance.now();
  }, [i]);

  const next = (ok: boolean) => {
    results.current.push({ ok, ms: performance.now() - start.current });
    say(`/audio/sentences/${s.id}.mp3`, s.words.join(" "), () => {
      window.setTimeout(() => {
        if (i + 1 >= sentences.length) onDone(scoreItems(results.current, rule));
        else setI(i + 1);
      }, 400);
    });
  };

  useTimeout(rule.itemMs, over === null, () => {
    setOver("late");
    setPlaced(s.words.length);
    buzzTone();
    next(false);
  }, i);

  const tap = (idx: number) => {
    if (over || usedTiles.has(idx)) return;
    const tile = tiles[idx];
    if (tile.w === s.words[placed]) {
      dingTone();
      const u = new Set(usedTiles);
      u.add(idx);
      setUsedTiles(u);
      const p = placed + 1;
      setPlaced(p);
      if (p >= s.words.length) {
        setOver("ok");
        next(wrongs.current <= 1);
      }
    } else {
      wrongs.current++;
      buzzTone();
      setShake(idx);
      window.setTimeout(() => setShake(null), 400);
    }
  };

  if (!s) return null;
  return (
    <div className="stCardGame">
      <TimerBar key={`t${i}`} ms={rule.itemMs} paused={over !== null} />
      <div className="stPrompt"><Scene s={s.scene} size={54} /></div>
      <div className="stSlots">
        {s.words.map((w, k) => (
          <span key={k} className={`stSlot ${k < placed ? "filled" : ""} ${over === "late" ? "late" : ""}`}>{k < placed ? w : ""}</span>
        ))}
      </div>
      <div className="stTiles">
        {tiles.map((t, k) => (
          <button key={k} className={`stTile ${usedTiles.has(k) || over ? "used" : ""} ${shake === k ? "stShake" : ""}`} onClick={() => tap(k)}>
            {t.w}
          </button>
        ))}
      </div>
      <div className="stDots">{sentences.map((_, k) => <span key={k} className={k < i ? "on" : k === i ? "cur" : ""} />)}</div>
    </div>
  );
}

// ---- SHORT STORY + QUESTIONS -------------------------------------------------
export function Story({ rule, onDone }: GameProps) {
  const story = useMemo(() => takeFresh("story", STORIES, 1)[0], []);
  const [phase, setPhase] = useState<"read" | "qs">("read");
  const readMs = useRef(0);
  const t0 = useRef(performance.now());
  const limit = rule.roundMs ?? 60_000;
  const words = story.text.split(/\s+/).length;

  const doneReading = useCallback(() => {
    if (phase !== "read") return;
    readMs.current = performance.now() - t0.current;
    setPhase("qs");
    sayInstruction("storyq");
  }, [phase]);

  useTimeout(limit, phase === "read", doneReading, "read");

  const items = useMemo<ChoiceItem[]>(
    () =>
      story.qs.map((q, k) => ({
        key: `${k}`,
        prompt: <span className="stSentence">{q.q}</span>,
        options: shuffle([q.ans, ...q.opts]).map((o) => ({ id: o, node: <span className="stOptText">{o}</span> })),
        answer: q.ans,
      })),
    [story]
  );

  if (phase === "read") {
    return (
      <div className="stCardGame">
        <TimerBar ms={limit} />
        <div className="stStory">
          <div className="stStoryTitle">{story.title}</div>
          <p>{story.text}</p>
        </div>
        <button className="bigButton" onClick={doneReading}>पढ़ लिया ✓</button>
      </div>
    );
  }
  // The story stays on screen under the questions, so the child (and whoever
  // is watching) can look back at it.
  return (
    <div className="stStoryQs">
      <ChoiceRound
        items={items}
        itemMs={rule.itemMs}
        optClass="col"
        onFinish={(r) => {
          const o: RoundOutcome = scoreItems(r, rule);
          const readOk = readMs.current < limit - 50;
          const wpm = Math.round(words / (readMs.current / 60000));
          onDone({ ...o, pass: !!o.pass && readOk, items: [...r, { ok: readOk, ms: readMs.current }], net: wpm });
        }}
      />
      <div className="stStory stStoryRef">
        <div className="stStoryTitle">{story.title}</div>
        <p>{story.text}</p>
      </div>
    </div>
  );
}

// ---- STORY GAP-FILL (maze) ---------------------------------------------------
export function GapFill({ rule, onDone }: GameProps) {
  const parts = useMemo(() => parseGapfill(takeFresh("gapfill", GAPFILL, 1)[0]), []);
  const gaps = useMemo(() => parts.map((p, k) => (p.gap ? k : -1)).filter((k) => k >= 0), [parts]);
  const opts = useMemo(() => gaps.map((k) => shuffle([parts[k].gap!.ans, ...parts[k].gap!.opts])), [gaps, parts]);
  const [g, setG] = useState(0);
  const [chosen, setChosen] = useState<{ w: string; ok: boolean }[]>([]);
  const c = useRef(0);
  const w = useRef(0);
  const t0 = useRef(performance.now());
  const items = useRef<ItemResult[]>([]);
  const done = useRef(false);
  const curRef = useRef<HTMLSpanElement>(null);

  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    const net = c.current - w.current;
    onDone({ pass: net >= (rule.passNet ?? 5), correct: c.current, wrong: w.current, total: c.current + w.current, net, items: items.current });
  }, [onDone, rule.passNet]);
  useTimeout(rule.roundMs ?? 90_000, true, finish, "gap");

  useEffect(() => {
    curRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [g]);

  const pick = (word: string) => {
    if (done.current) return;
    const k = gaps[g];
    const ok = word === parts[k].gap!.ans;
    items.current.push({ ok, ms: performance.now() - t0.current });
    t0.current = performance.now();
    if (ok) {
      c.current++;
      dingTone();
    } else {
      w.current++;
      buzzTone();
    }
    setChosen([...chosen, { w: word, ok }]);
    if (g + 1 >= gaps.length) window.setTimeout(finish, 600);
    else setG(g + 1);
  };

  return (
    <div className="stCardGame">
      <TimerBar ms={rule.roundMs ?? 90_000} />
      <div className="stStory stMaze">
        {parts.map((p, k) => {
          if (p.text) return <span key={k} className={gaps[g] !== undefined && k > gaps[g] ? "dim" : ""}>{p.text}</span>;
          const gi = gaps.indexOf(k);
          if (gi < g) return <span key={k} className={`stGapDone ${chosen[gi]?.ok ? "ok" : "bad"}`}>{chosen[gi]?.ok ? chosen[gi].w : p.gap!.ans}</span>;
          if (gi === g) return <span key={k} ref={curRef} className="stGapBox cur">?</span>;
          return <span key={k} className="stGapBox dim">&nbsp;</span>;
        })}
      </div>
      <div className="stOptions row">
        {g < gaps.length && opts[g].map((o) => (
          <button key={o} className="stOpt" onClick={() => pick(o)}>
            <span className="stOptText">{o}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
