"use client";

// ---------------------------------------------------------------------------
// LETTER ADVENTURE — a guided journey through one letter.
// ---------------------------------------------------------------------------
// For a single letter, the child travels through four mini-games in order:
//   🐸 Frog hop → 🐠 Fish → 🎈 Balloon pop → ✏️ Write it
// A slim progress bar floats across the top the whole time (the letter + the
// four stops — no home button, so the child stays on the journey). Each game
// hands back with onDone/onFinish; we show a quick "शाबाश!" flash and flow
// straight into the next stop. The timed games (frog,
// fish) start at 20s and add 5s after each failed try; one passed only with that
// extra time is played again at 20s after the others, so the journey goes on
// until the last game in line is passed. Finishing the last stop
// celebrates and sends the child back to PadhaiPal on WhatsApp (no navigation
// to other screens from there).
//
// The games run in a locked single-letter, forgiving "adventure" mode (see the
// lockedLetter/onFinish props on PondGame + PondHopGame); the other steps are
// purpose-built for one letter.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from "react";
import PondHopGame from "@/components/pondhop/PondHopGame";
import PondGame from "@/components/fish/PondGame";
import BalloonPop from "@/components/balloon/BalloonPop";
import FreeWriteStep from "@/components/adventure/FreeWriteStep";
import { getLetter } from "@/lib/letters";
import { playWinSound, stopWinLoseSounds, unlockAudio } from "@/lib/audio";
import { trackStepReached, trackAdventureComplete } from "@/lib/analytics";

// Finishing the letter sends the child back to the PadhaiPal WhatsApp bot.
const PADHAIPAL_URL = "https://wa.me/918528097842";

type StepResult = { slow: boolean } | undefined;
type StepDef = { key: string; icon: string; render: (letterId: string, done: (r?: StepResult) => void) => React.ReactNode };

// Timed games start at BASE_SECONDS; every failed try adds RETRY_BONUS_SECONDS
// (20s → 25s → 30s …). A game only passed with that extra time goes back on the
// end of the journey, to be played again at BASE_SECONDS after the others.
const BASE_SECONDS = 20;
const RETRY_BONUS_SECONDS = 5;

// Recognise the letter first (moving games), then write it.
const STEPS: StepDef[] = [
  {
    key: "pond",
    icon: "🐸",
    render: (id, done) => (
      <PondHopGame lockedLetter={id} lockedLevel={2} rounds={1} baseSeconds={BASE_SECONDS} retryBonusSeconds={RETRY_BONUS_SECONDS} onFinish={done} />
    ),
  },
  {
    key: "fish",
    icon: "🐠",
    render: (id, done) => (
      <PondGame lockedLetter={id} lockedLevel={6} lockedFishCount={6} rounds={1} baseSeconds={BASE_SECONDS} retryBonusSeconds={RETRY_BONUS_SECONDS} onFinish={done} />
    ),
  },
  { key: "balloon", icon: "🎈", render: (id, done) => <BalloonPop letterId={id} onDone={() => done()} /> },
  { key: "write", icon: "✏️", render: (id, done) => <FreeWriteStep letterId={id} onDone={() => done()} /> },
];

const FIRST_QUEUE = STEPS.map((_, i) => i);

type Phase = "playing" | "transition" | "done";

export default function LetterAdventure({ letterId }: { letterId: string }) {
  const letter = getLetter(letterId);
  // The journey is a queue of step indices; a timed game passed only with extra
  // time is appended again. It ends when the last game in the queue is passed.
  const [queue, setQueue] = useState<number[]>(FIRST_QUEUE);
  const [qPos, setQPos] = useState(0);
  const [phase, setPhase] = useState<Phase>("playing");
  const guardRef = useRef(false); // one onDone per stop
  const timers = useRef<number[]>([]);
  const step = queue[qPos];

  useEffect(() => {
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, []);

  // Analytics: which step of this journey the child has reached, and whether
  // they finished it. Fires on entering each stop (incl. replays, "फिर से").
  useEffect(() => {
    if (phase === "playing") trackStepReached(STEPS[step].key, step + 1, STEPS.length, qPos >= STEPS.length);
    else if (phase === "done") trackAdventureComplete(STEPS.length);
  }, [step, qPos, phase]);

  const finishStep = useCallback(
    (result?: StepResult) => {
      if (guardRef.current) return;
      guardRef.current = true;
      stopWinLoseSounds();
      // Passed only with extra time → play it again later, at the base time.
      const nextQueue = result?.slow ? [...queue, step] : queue;
      setQueue(nextQueue);
      setPhase("transition");
      timers.current.push(
        window.setTimeout(() => {
          const next = qPos + 1;
          if (next >= nextQueue.length) {
            setPhase("done");
            unlockAudio();
            playWinSound(); // big clap on finishing the whole letter
            return;
          }
          setQPos(next);
          setPhase("playing");
          guardRef.current = false;
        }, 900)
      );
    },
    [queue, qPos, step]
  );

  const restart = useCallback(() => {
    stopWinLoseSounds();
    guardRef.current = false;
    setQueue(FIRST_QUEUE);
    setQPos(0);
    setPhase("playing");
  }, []);

  // A step's dot is ticked once it no longer appears in what's left of the
  // queue (a game sent back for a replay loses its tick until it's passed).
  const remaining = phase === "done" ? [] : queue.slice(phase === "transition" ? qPos + 1 : qPos);

  return (
    <div className="adv">
      {/* Floating progress bar */}
      <div className="advBar">
        <span className="advBarLetter">{letter.char}</span>
        <div className="advTrack">
          {STEPS.map((s, i) => {
            const done = !remaining.includes(i);
            const cur = i === step && phase === "playing";
            return (
              <span key={s.key} className={`advDot${done ? " done" : ""}${cur ? " cur" : ""}`}>
                {done ? "✓" : s.icon}
              </span>
            );
          })}
        </div>
      </div>

      {/* The current stop (full-screen game / activity) — keyed by queue
          position so a replayed game starts completely fresh. */}
      {phase !== "done" && (
        <div key={qPos} className="advStage">
          {STEPS[step].render(letterId, finishStep)}
        </div>
      )}

      {/* Quick "well done" flash between stops */}
      {phase === "transition" && (
        <div className="advFlash">
          <div className="advFlashInner">⭐ शाबाश!</div>
        </div>
      )}

      {/* Finished the whole letter */}
      {phase === "done" && (
        <div className="advDone" style={{ background: "linear-gradient(#fff6da 0%, #ffe1a8 100%)" }}>
          <div className="overlayCard" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 54 }}>🏆</div>
            <div className="advDoneChar">{letter.char}</div>
            <div className="overlayTitle">शाबाश!</div>
            <p style={{ fontSize: 17, color: "#0a3d57", margin: "2px 0 16px" }}>
              तुमने “{letter.char}” की सैर पूरी कर ली!
            </p>
            <a className="bigButton" href={PADHAIPAL_URL} onClick={() => stopWinLoseSounds()}>
              वापस WhatsApp खोलें
            </a>
            <button type="button" className="bigButton blue" style={{ marginTop: 12 }} onClick={restart}>
              🔁 फिर से
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
