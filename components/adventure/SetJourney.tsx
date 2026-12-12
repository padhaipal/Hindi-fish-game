"use client";

// ---------------------------------------------------------------------------
// SET JOURNEY — teaches a few letters together with spaced repetition.
// ---------------------------------------------------------------------------
// Plays the stops from lib/letterSets.ts (buildSetStops) in order, using the
// same games as the per-letter adventure but with distractors drawn only from
// the set. A slim bar on top shows the set's letters (the current one lit),
// how far through the journey the child is, and the current game.
//
// Timed games (frog, fish) start at BASE_SECONDS and add RETRY_BONUS_SECONDS
// after each failed try. A game passed only after a failure is played again at
// the base time REPLAY_GAP stops later (a final-check game goes to the very
// end), so the journey ends only when every letter has been passed cleanly.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from "react";
import PondHopGame from "@/components/pondhop/PondHopGame";
import PondGame from "@/components/fish/PondGame";
import BalloonPop from "@/components/balloon/BalloonPop";
import FreeWriteStep from "@/components/adventure/FreeWriteStep";
import MemoryGame from "@/components/memory/MemoryGame";
import WordTrainGame from "@/components/wordtrain/WordTrainGame";
import { getLetter } from "@/lib/letters";
import { buildSetStops, getLetterSet, SetStop, STOP_ICON } from "@/lib/letterSets";
import { playWinSound, stopWinLoseSounds, unlockAudio } from "@/lib/audio";
import { track } from "@/lib/analytics";

const PADHAIPAL_URL = "https://wa.me/918528097842";
const BASE_SECONDS = 20;
const RETRY_BONUS_SECONDS = 5;
const REPLAY_GAP = 3; // other stops played before a replay comes round

type Phase = "playing" | "transition" | "done";
type Result = { slow: boolean } | undefined;

export default function SetJourney({ setId }: { setId: string }) {
  const set = getLetterSet(setId)!;
  const [queue, setQueue] = useState<SetStop[]>(() => buildSetStops(set));
  const [qPos, setQPos] = useState(0);
  const [phase, setPhase] = useState<Phase>("playing");
  const guardRef = useRef(false); // one onDone per stop
  const timers = useRef<number[]>([]);
  const stop = queue[qPos];

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (phase === "playing") {
      track("step_reached", {
        set: set.id,
        step: stop.kind,
        step_letter: stop.letterId ?? null,
        step_number: qPos + 1,
        total_steps: queue.length,
        check: !!stop.check,
      });
    } else if (phase === "done") {
      track("adventure_complete", { set: set.id, total_steps: queue.length });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qPos, phase]);

  const finishStop = useCallback(
    (result?: Result) => {
      if (guardRef.current) return;
      guardRef.current = true;
      stopWinLoseSounds();
      let next = queue;
      if (result?.slow) {
        // Needed extra time → play it again at the base time, a little later
        // (spaced), or at the very end for the final check.
        const at = stop.check ? queue.length : Math.min(queue.length, qPos + 1 + REPLAY_GAP);
        next = [...queue.slice(0, at), { ...stop }, ...queue.slice(at)];
      }
      setQueue(next);
      setPhase("transition");
      timers.current.push(
        window.setTimeout(() => {
          if (qPos + 1 >= next.length) {
            setPhase("done");
            unlockAudio();
            playWinSound();
            return;
          }
          setQPos(qPos + 1);
          setPhase("playing");
          guardRef.current = false;
        }, 900)
      );
    },
    [queue, qPos, stop]
  );

  const restart = useCallback(() => {
    stopWinLoseSounds();
    guardRef.current = false;
    setQueue(buildSetStops(set));
    setQPos(0);
    setPhase("playing");
  }, [set]);

  const renderStop = (s: SetStop) => {
    const pool = set.letters;
    switch (s.kind) {
      case "frog":
        return (
          <PondHopGame
            lockedLetter={s.letterId}
            lockedLevel={2}
            rounds={1}
            baseSeconds={BASE_SECONDS}
            retryBonusSeconds={RETRY_BONUS_SECONDS}
            pool={pool}
            onFinish={finishStop}
          />
        );
      case "fish":
        return (
          <PondGame
            lockedLetter={s.letterId}
            lockedLevel={6}
            lockedFishCount={6}
            rounds={1}
            baseSeconds={BASE_SECONDS}
            retryBonusSeconds={RETRY_BONUS_SECONDS}
            pool={pool}
            onFinish={finishStop}
          />
        );
      case "balloon":
        return <BalloonPop letterId={s.targets?.[0] ?? s.letterId!} targets={s.targets} pool={pool} onDone={() => finishStop()} />;
      case "write":
        return <FreeWriteStep letterId={s.letterId!} onDone={() => finishStop()} />;
      case "memory":
        return <MemoryGame letterIds={pool} onFinish={() => finishStop()} />;
      case "train":
        return <WordTrainGame wordIds={set.words} letterIds={pool} onFinish={() => finishStop()} />;
    }
  };

  const shown = phase === "done" ? queue.length : qPos + (phase === "transition" ? 1 : 0);
  const pct = Math.round((shown / queue.length) * 100);
  // Lit letters: the stop's target, or every letter for the mixed games.
  const lit = stop.letterId ? [stop.letterId] : set.letters;

  return (
    <div className="adv">
      <div className="advBar">
        <span className="setBarIcon" aria-hidden="true">
          {phase === "done" ? "🏆" : STOP_ICON[stop.kind]}
        </span>
        <div className="setChips">
          {set.letters.map((id) => (
            <span key={id} className={`setChip${phase !== "done" && lit.includes(id) ? " cur" : ""}`}>
              {getLetter(id).char}
            </span>
          ))}
        </div>
        <div className="setProgress" aria-label={`${pct}%`}>
          <div className="setProgressFill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {phase !== "done" && (
        <div key={qPos} className="advStage">
          {renderStop(stop)}
        </div>
      )}

      {phase === "transition" && (
        <div className="advFlash">
          <div className="advFlashInner">⭐ शाबाश!</div>
        </div>
      )}

      {phase === "done" && (
        <div className="advDone" style={{ background: "linear-gradient(#fff6da 0%, #ffe1a8 100%)" }}>
          <div className="overlayCard" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 54 }}>🏆</div>
            <div className="advDoneChar">{set.letters.map((id) => getLetter(id).char).join(" ")}</div>
            <div className="overlayTitle">शाबाश!</div>
            <p style={{ fontSize: 17, color: "#0a3d57", margin: "2px 0 16px" }}>तुमने चारों अक्षर सीख लिए!</p>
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
