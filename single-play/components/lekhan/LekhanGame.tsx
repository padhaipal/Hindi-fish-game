"use client";

// ---------------------------------------------------------------------------
// LEKHAN (WRITING) GAME
// ---------------------------------------------------------------------------
// The child TRACES letters (L1-L2) then short words (L3-L4) on a chalkboard
// slate, one stroke at a time. A picture (+ letter/word, depending on the level)
// shows at the top and its sound plays. The slate draws every stroke as a faint
// guide with a red start dot, and the child must trace each stroke IN ORDER,
// from its start (see TraceSlate.tsx + lib/lekhan/hindiStrokes.ts) — so the head
// line (शिरोरेखा), the डंडा and every matra are all mandatory. Each level
// finishes after 5 items, then applause; the last screen shows the reward video.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from "react";
import TraceSlate from "./TraceSlate";
import { LEKHAN_LEVELS, TOTAL_LEKHAN_LEVELS } from "@/lib/lekhan/levels";
import { LETTERS, getLetter, letterWordAudio } from "@/lib/letters";
import { BLOCK_WORDS } from "@/lib/blocks/words";
import LetterPicture from "@/components/shared/LetterPicture";
import EndVideo from "@/components/shared/EndVideo";
import SpeakerIcon from "@/components/shared/SpeakerIcon";
import { getLetterStrokes, getWordStrokes, type Stroke } from "@/lib/lekhan/hindiStrokes";
import {
  playLetterSound,
  playWordSound,
  playWinSound,
  playBingSound,
  stopWinLoseSounds,
  unlockAudio,
} from "@/lib/audio";
import { trackLevelReached } from "@/lib/analytics";

const SKIP_AFTER_MS = 15000; // offer "आगे बढ़ें" if a child is stuck this long

type Phase = "start" | "playing" | "levelComplete" | "allDone";

interface Item {
  write: string; // text to write on the slate
  id: string; // letter id (letter mode) — for stroke regions; "" for words
  emoji: string; // picture
  glyph: string; // the letter / word shown at top (when visible)
  isLa: boolean; // draw the lattu SVG instead of an emoji
  kab: boolean; // the kab picture needs a smaller font
  strokes: Stroke[]; // ordered pen strokes to trace
  play: () => void; // its spoken audio
}

function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildSequence(mode: "letter" | "word", items: number): Item[] {
  if (mode === "letter") {
    const ids = shuffle(LETTERS.map((l) => l.id)).slice(0, items);
    return ids.map((id) => {
      const l = getLetter(id);
      return {
        write: l.char,
        id,
        emoji: l.emoji,
        glyph: l.char,
        isLa: id === "la",
        kab: false,
        strokes: getLetterStrokes(id),
        play: () => playLetterSound(letterWordAudio(id)),
      };
    });
  }
  const ws = shuffle([...BLOCK_WORDS]).slice(0, items);
  return ws.map((w) => ({
    write: w.word,
    id: "",
    emoji: w.emoji,
    glyph: w.word,
    isLa: false,
    kab: w.id === "kab",
    strokes: getWordStrokes(w.letters),
    play: () => playWordSound(w.audio),
  }));
}

export default function LekhanGame() {
  const [phase, setPhase] = useState<Phase>("start");
  const [level, setLevel] = useState(1);
  const [seq, setSeq] = useState<Item[]>([]);
  const [itemIdx, setItemIdx] = useState(0);
  const [view, setView] = useState({ w: 390, h: 800 });
  const [showSkip, setShowSkip] = useState(false); // offer "next" if stuck a while
  const introRef = useRef("");

  const cfg = LEKHAN_LEVELS[level - 1];
  const isLastLevel = level >= TOTAL_LEKHAN_LEVELS;
  const item = seq[itemIdx];

  // slate size from the viewport — width AND height, so short screens (a phone
  // on its side) don't push the slate off the bottom.
  useEffect(() => {
    const f = () => setView({ w: window.innerWidth, h: window.innerHeight });
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);
  // Short & wide screens put the prompt on the left and the slate on the right
  // (see .lekhanApp media query in globals.css).
  const sideBySide = view.h <= 520 && view.w > view.h;
  const vw = sideBySide ? view.w - 330 : Math.min(view.w, 460);
  const maxH = Math.max(140, sideBySide ? view.h - 32 : view.h - 300);
  const aspect = cfg.shape === "square" ? 1 : 0.6;
  const slateW = Math.round(
    Math.min(cfg.shape === "square" ? Math.min(vw - 44, 320) : Math.min(vw - 28, 400), maxH / aspect)
  );
  const slateH = Math.round(slateW * aspect);

  const startLevel = useCallback((levelNumber: number) => {
    const lvl = LEKHAN_LEVELS[levelNumber - 1];
    setLevel(levelNumber);
    setSeq(buildSequence(lvl.mode, lvl.items));
    setItemIdx(0);
    setShowSkip(false);
    setPhase("playing");
    trackLevelReached(levelNumber);
  }, []);

  const newGame = useCallback(() => startLevel(1), [startLevel]);

  // play each new item's sound (once), a beat after it appears
  useEffect(() => {
    if (phase !== "playing" || !item) return;
    const key = `${level}-${itemIdx}`;
    if (introRef.current === key) return;
    introRef.current = key;
    const t = window.setTimeout(() => item.play(), 450);
    return () => window.clearTimeout(t);
  }, [phase, level, itemIdx, item]);

  // Offer a gentle "आगे बढ़ें" only after the child has lingered on one item —
  // tracing can't be "failed", so this is the escape hatch if they get stuck.
  useEffect(() => {
    if (phase !== "playing") return;
    setShowSkip(false);
    const t = window.setTimeout(() => setShowSkip(true), SKIP_AFTER_MS);
    return () => window.clearTimeout(t);
  }, [phase, level, itemIdx]);

  // Move to the next item. `skip` = they moved on without finishing tracing, so
  // there's no celebratory "bing".
  const goNext = useCallback(
    (skip: boolean) => {
      setShowSkip(false);
      const next = itemIdx + 1;
      if (next >= seq.length) {
        playWinSound(); // applause
        setPhase(isLastLevel ? "allDone" : "levelComplete");
      } else {
        if (!skip) playBingSound();
        setItemIdx(next);
      }
    },
    [itemIdx, seq.length, isLastLevel]
  );
  const onComplete = useCallback(() => goNext(false), [goNext]);

  return (
    <div className="lekhanApp" style={{ background: cfg.bg }}>
      {phase !== "start" && (
        <div className="blocksLevelPill">
          स्तर {level}/{TOTAL_LEKHAN_LEVELS}
        </div>
      )}

      {phase === "playing" && item && (
        <>
          {/* Top: the picture, and (when the level shows it) the letter/word */}
          <div className="lekhanTop">
            <div className="lekhanPrompt">
              {item.id ? (
                <LetterPicture letter={getLetter(item.id)} size={84} className="lekhanEmoji" />
              ) : (
                <span className="lekhanEmoji" style={item.kab ? { fontSize: 66 } : undefined}>
                  {item.emoji}
                </span>
              )}
              {cfg.showGlyph && <span className="lekhanGlyph">{item.glyph}</span>}
            </div>
            <button
              type="button"
              className="soundBtn"
              onClick={() => {
                unlockAudio();
                item.play();
              }}
              aria-label="सुनो"
            >
              <SpeakerIcon /> सुनो
            </button>
            <div className="lekhanProgress">
              {seq.map((_, i) => (
                <span key={i} className={`lekhanDot ${i < itemIdx ? "done" : i === itemIdx ? "cur" : ""}`} />
              ))}
            </div>
          </div>

          {/* The slate */}
          <div className="lekhanSlateWrap">
            <TraceSlate
              key={`${level}-${itemIdx}`}
              strokes={item.strokes}
              width={slateW}
              height={slateH}
              onComplete={onComplete}
            />
          </div>

          {/* If a child lingers on one item, let them move on. */}
          {showSkip && (
            <button type="button" className="lekhanSkip" onClick={() => goNext(true)}>
              आगे बढ़ें →
            </button>
          )}
        </>
      )}

      {/* ---- Overlays ---- */}
      {phase === "start" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">✍️</div>
            <div className="overlayTitle">लेखन खेल</div>
            <p style={{ fontSize: 18, color: "#0a3d57", margin: "4px 0 18px" }}>
              उंगली से अक्षर बनाना सीखो
            </p>
            <button
              type="button"
              className="bigButton"
              onClick={() => {
                unlockAudio();
                newGame();
              }}
            >
              ▶ खेलो
            </button>
          </div>
        </div>
      )}

      {phase === "levelComplete" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">🎉</div>
            <div className="overlayTitle">शाबाश!</div>
            <div style={{ fontSize: 18, color: "#0a3d57", margin: "2px 0 16px" }}>
              स्तर {level} पूरा!
            </div>
            <button
              type="button"
              className="bigButton"
              onClick={() => {
                unlockAudio();
                stopWinLoseSounds();
                startLevel(level + 1);
              }}
            >
              ▶ अगला स्तर
            </button>
          </div>
        </div>
      )}

      {phase === "allDone" && <EndVideo />}
    </div>
  );
}
