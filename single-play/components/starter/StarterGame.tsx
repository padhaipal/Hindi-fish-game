"use client";
// ---------------------------------------------------------------------------
// STARTER GAME — the ~10 minute adaptive session (/start).
// ---------------------------------------------------------------------------
// intro (tap to start: unlocks audio) → for each round: a short card that
// names the game and plays its spoken instruction → the game → a star → …
// → at ~9 min: "well done" → the end video → a big button back to the bot.
//
// The engine (lib/starter/engine.ts) picks every round and decides the level.
// The result goes to analytics (with the child id from the link), to an
// optional webhook, and into the WhatsApp message the back button pre-fills.
//
// ?debug=1 shows a panel to pass/fail rounds and skip time (for testing).
// ?again=1 replays even if this device already finished.
// ?game=<kind>&band=<n> previews one game over and over (no result is saved).
// ---------------------------------------------------------------------------
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Band, GameKind, ruleFor, SESSION_MS } from "@/lib/starter/config";
import { EngineState, initialState, levelCode, nextRound, recordRound, result, RoundSpec, verdict } from "@/lib/starter/engine";
import { primeVoice, sayInstruction, stopVoice, cheerTone } from "@/lib/starter/voice";
import { identify, setEventProps, track } from "@/lib/analytics";
import { Balloons, Frog, LetterFish, LetterPic, WordFish } from "./LetterGames";
import { Builder, Detective, GapFill, SentPic, Story, TrueFalse, WordPic } from "./ReadingGames";
import { GameProps, RoundOutcome } from "./shared";
import StarterEnd from "./StarterEnd";

const META: Record<GameKind, { icon: string; name: string }> = {
  balloon: { icon: "🎈", name: "गुब्बारे" },
  letterpic: { icon: "🖼️", name: "अक्षर और चित्र" },
  frog: { icon: "🐸", name: "मेंढक की छलांग" },
  fish: { icon: "🐠", name: "मछली पकड़ो" },
  wordfish: { icon: "🐟", name: "शब्द मछली" },
  wordpic: { icon: "🔤", name: "शब्द और चित्र" },
  detective: { icon: "🕵️", name: "मात्रा जासूस" },
  sentpic: { icon: "🏞️", name: "वाक्य और चित्र" },
  truefalse: { icon: "✅", name: "सही या गलत" },
  builder: { icon: "🧩", name: "वाक्य बनाओ" },
  story: { icon: "📖", name: "छोटी कहानी" },
  gapfill: { icon: "✏️", name: "खाली जगह भरो" },
};

const GAMES: Record<GameKind, (p: GameProps) => React.ReactElement | null> = {
  balloon: Balloons,
  letterpic: LetterPic,
  frog: Frog,
  fish: LetterFish,
  wordfish: WordFish,
  wordpic: WordPic,
  detective: Detective,
  sentpic: SentPic,
  truefalse: TrueFalse,
  builder: Builder,
  story: Story,
  gapfill: GapFill,
};

type Phase = "intro" | "card" | "play" | "between" | "end";

function childIdFrom(propId?: string): string {
  if (propId) return propId;
  if (typeof window === "undefined") return "";
  const q = new URLSearchParams(window.location.search);
  return q.get("id") || q.get("u") || q.get("uid") || q.get("child") || "";
}

export default function StarterGame({ childId: propId }: { childId?: string }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [engine, setEngine] = useState<EngineState>(initialState);
  const [spec, setSpec] = useState<RoundSpec | null>(null);
  const [lastPass, setLastPass] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [debug, setDebug] = useState(false);
  const [tick, setTick] = useState(0);
  const elapsed = useRef(0); // active ms (paused while the tab is hidden)
  const roundStart = useRef(0);
  const seen = useRef(new Set<GameKind>());
  const childId = useRef("");
  const preview = useRef<{ game: GameKind; band: Band } | null>(null);
  const engineRef = useRef(engine);
  engineRef.current = engine;

  useEffect(() => {
    childId.current = childIdFrom(propId);
    const q = new URLSearchParams(window.location.search);
    setDebug(q.get("debug") === "1");
    const pg = q.get("game") as GameKind | null;
    if (pg && pg in META) preview.current = { game: pg, band: Number(q.get("band") ?? 1) as Band };
    // Tag every event (link open, time heartbeats, rounds) with the child id.
    // Shared test ids are not tied to one person, or every tester would merge.
    const testId = !childId.current || /^(test|demo|preview)\d*$/i.test(childId.current);
    setEventProps({ child: childId.current || null, test_link: testId || !!pg });
    if (!testId && !pg) identify(childId.current);
    const prev = localStorage.getItem(`pp_start_done_${childId.current}`);
    if (prev && q.get("again") !== "1" && !preview.current) {
      setCode(prev);
      setPhase("end");
    }
  }, [propId]);

  // Session clock: counts only while the page is visible and a session runs.
  useEffect(() => {
    if (phase === "intro" || phase === "end") return;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      if (document.visibilityState === "visible") elapsed.current += now - last;
      last = now;
      setTick((x) => x + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const finishSession = useCallback((st: EngineState) => {
    if (preview.current) return;
    const r = result(st);
    const c = levelCode(st);
    setCode(c);
    const summary = {
      child: childId.current,
      level: r.level,
      confidence: r.confidence,
      settled: r.settled,
      code: c,
      minutes: Math.round(elapsed.current / 6000) / 10,
      rounds: st.rounds.map((x) => ({ g: x.game, b: x.band, role: x.role, pass: x.pass, c: x.correct, w: x.wrong, net: x.net, ms: Math.round(x.ms) })),
    };
    track("starter_result", summary);
    try {
      localStorage.setItem(`pp_start_done_${childId.current}`, c);
    } catch {
      /* ignore */
    }
    const hook = process.env.NEXT_PUBLIC_STARTER_RESULT_URL;
    if (hook) {
      fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(summary), keepalive: true }).catch(() => {});
    }
    sayInstruction("finish", () => setPhase("end"));
    setPhase("between");
    setLastPass(true);
    window.setTimeout(() => setPhase("end"), 9000); // in case audio never ends
  }, []);

  const startNext = useCallback(
    (st: EngineState) => {
      const n = preview.current
        ? { state: st, spec: { ...preview.current, role: "play" as const, index: st.rounds.length } }
        : nextRound(st, elapsed.current);
      setEngine(n.state);
      if (!n.spec) {
        finishSession(n.state);
        return;
      }
      setSpec(n.spec);
      setPhase("card");
      const first = !seen.current.has(n.spec.game);
      seen.current.add(n.spec.game);
      const go = () => {
        roundStart.current = performance.now();
        setPhase((p) => (p === "card" ? "play" : p));
      };
      if (first) sayInstruction(n.spec.game, () => window.setTimeout(go, 300));
      else window.setTimeout(go, 1300);
    },
    [finishSession]
  );

  const begin = () => {
    primeVoice();
    track("starter_start", { child: childId.current });
    sayInstruction("welcome", () => startNext(engineRef.current));
  };

  const onRoundDone = useCallback(
    (o: RoundOutcome) => {
      if (!spec) return;
      stopVoice();
      const ms = performance.now() - roundStart.current;
      const rec = { ...spec, pass: o.pass, correct: o.correct, wrong: o.wrong, total: o.total, net: o.net, guessy: o.guessy, ms };
      track("starter_round", { child: childId.current, game: spec.game, band: spec.band, role: spec.role, pass: o.pass, correct: o.correct, wrong: o.wrong, total: o.total, net: o.net, guessy: !!o.guessy, ms: Math.round(ms), item_ms: o.items.map((x) => Math.round(x.ms)) });
      const st = recordRound(engineRef.current, rec);
      setEngine(st);
      setLastPass(o.pass);
      setPhase("between");
      cheerTone();
      const more = !!preview.current || (elapsed.current < SESSION_MS && nextRound(st, elapsed.current).spec !== null);
      if (!more) {
        startNext(st);
        return;
      }
      sayInstruction(o.pass === false ? "goodtry" : "nextgame", () => window.setTimeout(() => startNext(st), 200));
    },
    [spec, startNext]
  );

  const rule = useMemo(() => (spec ? ruleFor(spec.game, spec.band) : null), [spec]);
  const stars = engine.rounds.length;

  if (phase === "end") return <StarterEnd code={code} />;

  return (
    <main className="app stApp">
      {phase !== "intro" && (
        <div className="stTop">
          <span className="stStars">⭐ {stars}</span>
          {spec && <span className="stGameName">{META[spec.game].icon} {META[spec.game].name}</span>}
        </div>
      )}

      {phase === "intro" && (
        <div className="overlay stIntro">
          <div className="overlayCard">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="padhaipalImg" src="/images/shared/padhaipal.jpeg" alt="PadhaiPal" onError={(e) => ((e.target as HTMLImageElement).style.display = "none")} />
            <div className="overlayEmoji">🎈🐸🐠📖</div>
            <div className="overlayTitle">चलो खेलें!</div>
            <button className="bigButton" onClick={begin}>▶ शुरू करें</button>
          </div>
        </div>
      )}

      {phase === "card" && spec && (
        <div className="stCard" onClick={() => setPhase("play")}>
          <div className="stCardIcon">{META[spec.game].icon}</div>
          <div className="stCardName">{META[spec.game].name}</div>
          <button className="stCardGo">▶</button>
        </div>
      )}

      {phase === "play" && spec && rule && (() => {
        const G = GAMES[spec.game];
        return <G key={spec.index} spec={spec} rule={rule} learn={spec.band === 0} onDone={onRoundDone} />;
      })()}

      {phase === "between" && (
        <div className="stCard">
          <div className="stCardIcon stPop">{lastPass === false ? "👍" : "⭐"}</div>
        </div>
      )}

      {debug && (
        <div className="stDebug">
          <div>
            {Math.floor(elapsed.current / 60000)}:{String(Math.floor((elapsed.current % 60000) / 1000)).padStart(2, "0")} · {spec ? `${spec.game}@${spec.band} ${spec.role}` : "-"} · {levelCode(engine)}
            <span style={{ display: "none" }}>{tick}</span>
          </div>
          <div>
            {[1, 2, 3, 4].map((b) => `B${b}:${verdict(engine, b as 1 | 2 | 3 | 4)}`).join(" ")}
          </div>
          <button onClick={() => phase === "play" && onRoundDone({ pass: true, correct: 5, wrong: 0, total: 5, items: [] })}>✓ pass</button>
          <button onClick={() => phase === "play" && onRoundDone({ pass: false, correct: 1, wrong: 4, total: 5, items: [] })}>✗ fail</button>
          <button onClick={() => (elapsed.current += 60_000)}>+1 min</button>
        </div>
      )}
    </main>
  );
}
