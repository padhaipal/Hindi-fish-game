"use client";

// ---------------------------------------------------------------------------
// LETTER RACE — your car against another car.
// ---------------------------------------------------------------------------
// A picture is shown and its word is spoken (e.g. 🕊️ "कबूतर"). The set's
// letters are always the same buttons at the bottom; tap the letter the word
// starts with. Right → your car ACCELERATES; wrong → it BRAKES to a stop. Then
// the next picture. The other car drives at a steady speed; reach the flag
// first to win. Losing offers another go with a slower rival car.
//
// Motion runs in one requestAnimationFrame loop that writes transforms straight
// to the DOM (no re-render per frame). Used as the last stop of a letter-set
// journey (embedded) and on its own at /race/<set-id>.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from "react";
import LetterPic from "@/components/shared/LetterPic";
import { getLetter, hasLetterRecording } from "@/lib/letters";
import { playPictureSound, playLoseSound, playWinSound, playWrongSound, stopWinLoseSounds, unlockAudio } from "@/lib/audio";
import { speakLetterName, speakLetterWord } from "@/lib/letterVoice";
import { track } from "@/lib/analytics";
import PadhaipalButton from "@/components/shared/PadhaipalButton";


// Track positions run 0 (start) → 1 (finish line). Speeds are track-lengths/s.
const RIVAL_SECONDS = 45; // the rival's time for the whole race…
const RIVAL_RETRY_BONUS = 8; // …and how much slower it gets after each loss
const IDLE_SPEED = 0.006; // your car creeps along on its own
const BOOST = 0.04; // added speed for a right answer
const MAX_SPEED = 0.09;
const COAST_TAU = 2.2; // seconds for a boost to fade (≈ BOOST*TAU ≈ 0.09 track per right answer)
const BRAKE_SECONDS = 0.9; // a wrong answer stops the car this long
const COUNTDOWN = ["3", "2", "1", "चलो!"];

type Phase = "start" | "countdown" | "racing" | "won" | "lost";

interface Props {
  letterIds: string[]; // the button letters (and the pictures asked about)
  embedded?: boolean; // inside a set journey: no start screen / end screen
  onFinish?: (result: { clean: boolean }) => void; // embedded: after a win
}

// Picture word for a letter: the trimmed recording where we have one, else the
// letter+word prompt (recording or TTS).
function sayPicture(id: string) {
  if (hasLetterRecording(id)) playPictureSound(id);
  else speakLetterWord(id);
}

function Car({ color, roof }: { color: string; roof: string }) {
  return (
    <svg viewBox="0 0 120 56" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="60" cy="52" rx="52" ry="4" fill="#00000025" />
      {/* body */}
      <path d="M6 38 Q6 28 18 26 L38 24 L52 12 Q56 9 62 9 L84 9 Q90 9 94 14 L102 24 Q114 26 116 34 L116 40 Q116 44 111 44 L10 44 Q6 44 6 40 Z" fill={color} />
      {/* windows */}
      <path d="M56 14 Q58 12 62 12 L70 12 L70 24 L45 24 Z" fill={roof} />
      <path d="M74 12 L84 12 Q88 12 91 16 L97 24 L74 24 Z" fill={roof} />
      {/* stripe + lights */}
      <rect x="14" y="31" width="96" height="4" rx="2" fill="#ffffff88" />
      <rect x="108" y="28" width="7" height="5" rx="2" fill="#fff3a0" />
      <rect x="6" y="30" width="5" height="5" rx="2" fill="#ff5a4f" />
      {/* wheels */}
      <circle cx="30" cy="44" r="10" fill="#222" />
      <circle cx="30" cy="44" r="4" fill="#bbb" />
      <circle cx="92" cy="44" r="10" fill="#222" />
      <circle cx="92" cy="44" r="4" fill="#bbb" />
    </svg>
  );
}

export default function RaceGame({ letterIds, embedded = false, onFinish }: Props) {
  const [phase, setPhase] = useState<Phase>(embedded ? "countdown" : "start");
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(letterIds[0]); // randomised when the race starts
  const [wrongId, setWrongId] = useState<string | null>(null);
  const [rightId, setRightId] = useState<string | null>(null);
  const [tries, setTries] = useState(1);

  const trackRef = useRef<HTMLDivElement>(null);
  const meRef = useRef<HTMLDivElement>(null);
  const rivalRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<HTMLDivElement>(null);
  const flameRef = useRef<HTMLSpanElement>(null);
  const sim = useRef({ me: 0, rival: 0, v: IDLE_SPEED, brakeUntil: 0, last: 0, start: 0 });
  const stats = useRef({ right: 0, wrong: 0 });
  const bag = useRef<string[]>([]);
  const timers = useRef<number[]>([]);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const rivalSeconds = RIVAL_SECONDS + (tries - 1) * RIVAL_RETRY_BONUS;

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // Next picture: a shuffled bag of the letters, never the same one twice in a row.
  const pickNext = useCallback(
    (prev: string) => {
      if (bag.current.length === 0) {
        const b = [...letterIds];
        for (let i = b.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [b[i], b[j]] = [b[j], b[i]];
        }
        if (b[0] === prev && b.length > 1) [b[0], b[1]] = [b[1], b[0]];
        bag.current = b;
      }
      return bag.current.shift()!;
    },
    [letterIds]
  );

  // Draw cars + road at their current positions.
  const draw = useCallback(() => {
    const t = trackRef.current;
    if (!t) return;
    const s = sim.current;
    const carW = meRef.current?.offsetWidth ?? 80;
    const span = t.clientWidth - carW - 18; // finish flag strip on the right
    if (meRef.current) meRef.current.style.transform = `translateX(${Math.min(1, s.me) * span}px)`;
    if (rivalRef.current) rivalRef.current.style.transform = `translateX(${Math.min(1, s.rival) * span}px)`;
    if (roadRef.current) roadRef.current.style.backgroundPositionX = `${-s.me * 1600}px`;
    if (flameRef.current) flameRef.current.style.opacity = s.v > IDLE_SPEED * 3 ? "1" : "0";
  }, []);

  const reset = useCallback(() => {
    sim.current = { me: 0, rival: 0, v: IDLE_SPEED, brakeUntil: 0, last: 0, start: 0 };
    stats.current = { right: 0, wrong: 0 };
    draw();
  }, [draw]);

  // ---- countdown → race ---------------------------------------------------
  useEffect(() => {
    if (phase !== "countdown") return;
    reset();
    setCount(0);
    bag.current = [];
    const first = pickNext("");
    setTarget(first);
    sayPicture(first);
    let i = 0;
    const tick = window.setInterval(() => {
      i += 1;
      if (i < COUNTDOWN.length) setCount(i);
      else {
        window.clearInterval(tick);
        setPhase("racing");
      }
    }, 800);
    return () => window.clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ---- the race loop -------------------------------------------------------
  useEffect(() => {
    if (phase !== "racing") return;
    let raf = 0;
    const s = sim.current;
    s.last = performance.now();
    s.start = s.last;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - s.last) / 1000);
      s.last = now;
      if (now < s.brakeUntil) s.v = 0;
      else s.v = IDLE_SPEED + (Math.max(IDLE_SPEED, s.v) - IDLE_SPEED) * Math.exp(-dt / COAST_TAU);
      s.me += s.v * dt;
      s.rival += dt / rivalSeconds;
      draw();
      if (s.me >= 1 || s.rival >= 1) {
        const won = s.me >= 1;
        track("race_end", {
          won,
          right: stats.current.right,
          wrong: stats.current.wrong,
          seconds: Math.round((now - s.start) / 1000),
          try_number: tries,
        });
        if (won) {
          unlockAudio();
          playWinSound();
          setPhase("won");
          if (embedded) later(() => onFinish?.({ clean: tries === 1 }), 1800);
        } else {
          playLoseSound();
          setPhase("lost");
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Keep the cars in place if the screen is turned / resized.
  useEffect(() => {
    window.addEventListener("resize", draw);
    draw();
    return () => window.removeEventListener("resize", draw);
  }, [draw]);

  const tap = (id: string) => {
    if (phaseRef.current !== "racing" || rightId) return;
    unlockAudio();
    const s = sim.current;
    if (id === target) {
      stats.current.right += 1;
      s.brakeUntil = 0;
      s.v = Math.min(MAX_SPEED, Math.max(s.v, IDLE_SPEED) + BOOST);
      setRightId(id);
      speakLetterName(id);
      const next = pickNext(target);
      later(() => {
        setRightId(null);
        setTarget(next);
        sayPicture(next);
      }, 650);
    } else {
      stats.current.wrong += 1;
      s.v = 0;
      s.brakeUntil = performance.now() + BRAKE_SECONDS * 1000;
      playWrongSound();
      setWrongId(id);
      later(() => setWrongId(null), 450);
    }
  };

  const again = () => {
    stopWinLoseSounds();
    unlockAudio();
    setTries((n) => (phase === "lost" ? n + 1 : 1));
    setPhase("countdown");
  };

  return (
    <div className={`raceApp${embedded ? " raceApp--adv" : ""}`}>
      {/* the picture to name, and a सुनो button to hear it again */}
      <div className="raceTop">
        <button type="button" className="racePic" onClick={() => sayPicture(target)} aria-label="सुनो">
          <LetterPic letterId={target} size={84} className="racePicEmoji" />
        </button>
        <button type="button" className="soundBtn raceSound" onClick={() => sayPicture(target)}>
          🔊 सुनो
        </button>
      </div>

      {/* the road: rival on top, you below, flag on the right */}
      <div className="raceTrack" ref={trackRef}>
        <div className="raceRoad" ref={roadRef} />
        <div className="raceFinish" />
        <div className="raceLane raceLane--rival">
          <div className="raceCar" ref={rivalRef}>
            <Car color="#3a7bd5" roof="#cfe6ff" />
          </div>
        </div>
        <div className="raceLane raceLane--me">
          <div className="raceCar" ref={meRef}>
            <span className="raceFlame" ref={flameRef}>💨</span>
            <Car color="#ff5a36" roof="#ffe3c2" />
            <span className="raceMeTag">तुम</span>
          </div>
        </div>
        {phase === "countdown" && <div className="raceCount" key={count}>{COUNTDOWN[count]}</div>}
      </div>

      {/* the same letters, always */}
      <div className="raceKeys">
        {letterIds.map((id) => (
          <button
            key={id}
            type="button"
            className={`raceKey${wrongId === id ? " wrong" : ""}${rightId === id ? " right" : ""}`}
            onPointerDown={(e) => {
              e.preventDefault();
              tap(id);
            }}
          >
            {getLetter(id).char}
          </button>
        ))}
      </div>

      {phase === "start" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">🏎️</div>
            <div className="overlayTitle">अक्षर रेस!</div>
            <p style={{ fontSize: 18, color: "#0a3d57", margin: "4px 0 18px" }}>
              सही अक्षर दबाओ, अपनी गाड़ी तेज़ चलाओ
            </p>
            <button
              type="button"
              className="bigButton"
              onClick={() => {
                unlockAudio();
                setPhase("countdown");
              }}
            >
              ▶ खेलो
            </button>
          </div>
        </div>
      )}

      {phase === "lost" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">🚙💨</div>
            <div className="overlayTitle">फिर कोशिश करो</div>
            <button type="button" className="bigButton blue" onClick={again}>
              🔁 दोबारा
            </button>
          </div>
        </div>
      )}

      {phase === "won" && (
        <div className="overlay">
          <div className="overlayCard">
            <div className="overlayEmoji">🏆</div>
            <div className="overlayTitle">तुम जीत गए!</div>
            {!embedded && (
              <>
                <div style={{ marginTop: 14 }}>
                  <PadhaipalButton onClick={() => stopWinLoseSounds()}>वापस WhatsApp खोलें</PadhaipalButton>
                </div>
                <button type="button" className="bigButton blue" style={{ marginTop: 12 }} onClick={again}>
                  🔁 फिर से
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
