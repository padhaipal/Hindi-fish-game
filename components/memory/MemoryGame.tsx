"use client";

// ---------------------------------------------------------------------------
// HINDI MEMORY GAME
// ---------------------------------------------------------------------------
// Match each PICTURE card to its LETTER card. Tap a card -> it flips and its
// sound plays (picture = the word "batakh", letter = "ba"). Two cards a turn:
//   - match  -> flash green, a "bing!" plays, the pair disappears.
//   - no match -> flash red, both flip back.
// A moves bar at the top (coloured like the fish timer) gives cols*rows moves.
// Clear the board in time -> applause + next level. Run out of moves -> "wa wa
// wa" and you retry the same level. Levels grow + change background colour.
// ---------------------------------------------------------------------------

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Card, { MemCard } from "./Card";
import { MEMORY_LEVELS } from "@/lib/memory/levels";
import { LETTERS, getLetter } from "@/lib/letters";
import { hasLetterVideo, letterVideoSrc } from "@/lib/letterVideos";
import {
  playPictureSound,
  playLetterSound,
  playBingSound,
  playWinSound,
  playLoseSound,
  stopWinLoseSounds,
  unlockAudio,
} from "@/lib/audio";
import PadhaipalButton from "@/components/shared/PadhaipalButton";

const CARD_W = 78;
const CARD_H = 96;
const GAP = 10;

type Phase =
  | "start"
  | "playing"
  | "levelVideo" // reward clip for the winning letter (plays instead of applause)
  | "levelComplete"
  | "levelFail"
  | "allDone";

interface Flash {
  ids: number[];
  color: "green" | "red";
}

// Embedded (in a letter-set journey): pass `letterIds` — one picture/letter pair
// per letter, no home link, level pill or overlays. Running out of moves quietly
// reshuffles and retries; clearing the board calls onFinish().
export default function MemoryGame({
  letterIds,
  onFinish,
}: { letterIds?: string[]; onFinish?: () => void } = {}) {
  const embedded = !!letterIds;
  const [phase, setPhase] = useState<Phase>("start");
  const [levelIdx, setLevelIdx] = useState(0);
  const [cards, setCards] = useState<MemCard[]>([]);
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [matchedIds, setMatchedIds] = useState<Set<number>>(new Set());
  const [flash, setFlash] = useState<Flash | null>(null);
  const [movesUsed, setMovesUsed] = useState(0);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoStarted, setVideoStarted] = useState(false);
  const busyRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  // Which screen to show after the reward video (level-complete or all-done).
  const afterVideoRef = useRef<Phase>("levelComplete");

  const cfg = MEMORY_LEVELS[levelIdx];
  // Embedded gets a little more slack (3 moves per pair instead of 2).
  const movesAllowed = embedded ? (cfg.cols * cfg.rows * 3) / 2 : cfg.cols * cfg.rows;
  const isLastLevel = levelIdx >= MEMORY_LEVELS.length - 1;

  // Shrink the whole board to fit the space we have (e.g. 4 rows of cards on a
  // phone held sideways) instead of letting cards run off the screen.
  const areaRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = areaRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setArea({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  });
  const boardW = cfg.cols * CARD_W + (cfg.cols - 1) * GAP;
  const boardH = cfg.rows * CARD_H + (cfg.rows - 1) * GAP;
  const boardScale = area ? Math.max(0.45, Math.min(1, area.w / boardW, area.h / boardH)) : 1;

  // ---- build a level -----------------------------------------------------
  const startLevel = useCallback((idx: number) => {
    const lvl = MEMORY_LEVELS[idx];
    const pairs = (lvl.cols * lvl.rows) / 2;
    // pick `pairs` distinct letters
    const ids = LETTERS.map((l) => l.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    const chosen = letterIds ?? ids.slice(0, pairs);
    // two cards per letter (picture + letter), then shuffle
    let nextId = 0;
    const deck: MemCard[] = [];
    for (const letterId of chosen) {
      deck.push({ id: nextId++, letterId, kind: "picture" });
      deck.push({ id: nextId++, letterId, kind: "letter" });
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    setLevelIdx(idx);
    setCards(deck);
    setFlippedIds([]);
    setMatchedIds(new Set());
    setFlash(null);
    setMovesUsed(0);
    setVideoSrc(null);
    busyRef.current = false;
    setPhase("playing");
  }, [letterIds]);

  // Embedded: start straight away on the level whose grid fits the letters.
  const embeddedStarted = useRef(false);
  useEffect(() => {
    if (!letterIds || embeddedStarted.current) return;
    embeddedStarted.current = true;
    const idx = MEMORY_LEVELS.findIndex((l) => (l.cols * l.rows) / 2 === letterIds.length);
    startLevel(idx >= 0 ? idx : 1);
  }, [letterIds, startLevel]);

  const newGame = useCallback(() => startLevel(0), [startLevel]);

  // ---- after a turn resolves, see if the level is won or lost ------------
  const resolve = useCallback(
    (
      matched: Set<number>,
      moves: number,
      total: number,
      lastLevel: boolean,
      lastLetterId: string
    ) => {
      if (embedded) {
        if (matched.size === total) {
          busyRef.current = true;
          window.setTimeout(() => onFinish?.(), 700);
        } else if (moves >= movesAllowed) {
          busyRef.current = true;
          window.setTimeout(() => startLevel(levelIdx), 700); // quietly reshuffle
        }
        return;
      }
      if (matched.size === total) {
        const after: Phase = lastLevel ? "allDone" : "levelComplete";
        // Reward: play the winning letter's video (instead of applause) if we
        // have one; otherwise fall back to the applause sound.
        if (hasLetterVideo(lastLetterId)) {
          afterVideoRef.current = after;
          setVideoStarted(false);
          setVideoSrc(letterVideoSrc(lastLetterId));
          setPhase("levelVideo");
        } else {
          playWinSound(); // applause
          setPhase(after);
        }
      } else if (moves >= movesAllowed) {
        playLoseSound(); // wa wa wa
        setPhase("levelFail");
      }
    },
    [movesAllowed, embedded, onFinish, startLevel, levelIdx]
  );

  // Autoplay the reward video; if the browser blocks autoplay-with-sound, the
  // child can tap the video (or the "आगे" button) to continue.
  useEffect(() => {
    if (phase === "levelVideo" && videoRef.current) {
      videoRef.current.play().catch(() => {
        /* a tap will start it */
      });
    }
  }, [phase]);

  // Leave the video and move on to the level-complete / all-done screen.
  const goAfterVideo = useCallback(() => {
    const v = videoRef.current;
    if (v) {
      try {
        v.pause();
      } catch {
        /* ignore */
      }
    }
    setVideoSrc(null);
    setPhase(afterVideoRef.current);
  }, []);

  // ---- tap a card --------------------------------------------------------
  const handleTap = useCallback(
    (id: number) => {
      if (phase !== "playing" || busyRef.current) return;
      if (matchedIds.has(id) || flippedIds.includes(id)) return;

      const card = cards.find((c) => c.id === id);
      if (!card) return;
      unlockAudio();
      // flip + play this card's sound
      if (card.kind === "picture") playPictureSound(card.letterId);
      else playLetterSound(getLetter(card.letterId).audio);

      const next = [...flippedIds, id];
      setFlippedIds(next);
      if (next.length < 2) return;

      // second card -> a complete move
      busyRef.current = true;
      const moves = movesUsed + 1;
      setMovesUsed(moves);
      const a = cards.find((c) => c.id === next[0])!;
      const b = cards.find((c) => c.id === next[1])!;
      const isMatch = a.letterId === b.letterId;

      if (isMatch) {
        window.setTimeout(() => {
          setFlash({ ids: next, color: "green" });
          playBingSound();
          window.setTimeout(() => {
            const nm = new Set(matchedIds);
            nm.add(a.id);
            nm.add(b.id);
            setMatchedIds(nm);
            setFlash(null);
            setFlippedIds([]);
            busyRef.current = false;
            resolve(nm, moves, cards.length, isLastLevel, a.letterId);
          }, 550);
        }, 500);
      } else {
        window.setTimeout(() => {
          setFlash({ ids: next, color: "red" });
          window.setTimeout(() => {
            setFlash(null);
            setFlippedIds([]);
            busyRef.current = false;
            resolve(matchedIds, moves, cards.length, isLastLevel, "");
          }, 750);
        }, 450);
      }
    },
    [phase, cards, flippedIds, matchedIds, movesUsed, isLastLevel, resolve]
  );

  const movesPct = Math.max(0, (movesAllowed - movesUsed) / movesAllowed);

  return (
    <div className={`memoryApp${embedded ? " memoryApp--adv" : ""}`} style={{ background: cfg.bg }}>
      {!embedded && (
        <Link href="/" className="cornerLink" aria-label="games home">
          🏠
        </Link>
      )}
      {!embedded && phase !== "start" && (
        <div className="blocksLevelPill">
          स्तर {levelIdx + 1}/{MEMORY_LEVELS.length}
        </div>
      )}

      {/* Moves bar (coloured like the fish timer, but counts moves not time). */}
      {phase !== "start" && (
        <div className="memMovesTop">
          <span className="memMovesLabel">चालें</span>
          <div className="timerWrap memMovesWrap">
            <div
              className={`timerFill ${movesPct < 0.25 ? "low" : ""}`}
              style={{ width: `${movesPct * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Card grid */}
      <div className="memArea" ref={areaRef}>
        <div
          className="memBoard"
          style={{ gridTemplateColumns: `repeat(${cfg.cols}, ${CARD_W}px)`, gap: GAP, zoom: boardScale }}
        >
          {cards.map((c) => (
            <Card
              key={c.id}
              card={c}
              flipped={flippedIds.includes(c.id)}
              matched={matchedIds.has(c.id)}
              flash={flash && flash.ids.includes(c.id) ? flash.color : null}
              w={CARD_W}
              h={CARD_H}
              onTap={handleTap}
            />
          ))}
        </div>
      </div>

      {/* ---- Overlays ---- */}
      {phase === "start" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">🧠</div>
            <div className="overlayTitle">जोड़ी मिलाओ</div>
            <p style={{ fontSize: 18, color: "#0a3d57", margin: "4px 0 18px" }}>
              तस्वीर और अक्षर की जोड़ी बनाओ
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

      {phase === "levelVideo" && videoSrc && (
        <div className="overlay">
          <div className="videoCard">
            <div className="letterVideoWrap" onClick={() => videoRef.current?.play().catch(() => {})}>
              <video
                ref={videoRef}
                className="letterVideo"
                src={videoSrc}
                playsInline
                autoPlay
                preload="auto"
                onPlay={() => setVideoStarted(true)}
                onEnded={goAfterVideo}
              />
              {/* shown until the clip is actually playing (e.g. if the browser
                  blocks autoplay-with-sound) — tap to start it */}
              {!videoStarted && <span className="letterVideoPlay">▶</span>}
            </div>
            <button type="button" className="bigButton" onClick={goAfterVideo}>
              आगे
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
              स्तर {levelIdx + 1} पूरा!
            </div>
            <button
              type="button"
              className="bigButton"
              onClick={() => {
                unlockAudio();
                stopWinLoseSounds();
                startLevel(levelIdx + 1);
              }}
            >
              ▶ अगला स्तर
            </button>
          </div>
        </div>
      )}

      {phase === "levelFail" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">⏳</div>
            <div className="overlayTitle">फिर कोशिश करो</div>
            <button
              type="button"
              className="bigButton blue"
              onClick={() => {
                unlockAudio();
                stopWinLoseSounds();
                startLevel(levelIdx); // retry same level
              }}
            >
              🔁 दोबारा
            </button>
          </div>
        </div>
      )}

      {phase === "allDone" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">🏆</div>
            <div className="overlayTitle">शाबाश!</div>
            <div style={{ fontSize: 18, color: "#0a3d57", margin: "2px 0 16px" }}>
              सभी स्तर पूरे!
            </div>
            <PadhaipalButton>
              पाठ पर जाएं
            </PadhaipalButton>
          </div>
        </div>
      )}
    </div>
  );
}
