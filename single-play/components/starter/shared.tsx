"use client";
// ---------------------------------------------------------------------------
// STARTER GAME — bits shared by every mini-game.
// ---------------------------------------------------------------------------
import { useEffect, useRef } from "react";
import { GUESS_MS, RoundRule } from "@/lib/starter/config";
import type { RoundSpec } from "@/lib/starter/engine";

export interface ItemResult {
  ok: boolean;
  ms: number;
}

export interface RoundOutcome {
  pass: boolean | null;
  correct: number;
  wrong: number;
  total: number;
  net?: number;
  guessy?: boolean;
  items: ItemResult[];
}

export interface GameProps {
  spec: RoundSpec;
  rule: RoundRule;
  learn: boolean; // beginner mode: the target is shown, nothing is timed hard
  onDone: (o: RoundOutcome) => void;
}

// Score an item-based round with the rule's pass mark.
export function scoreItems(items: ItemResult[], rule: RoundRule, scoredRound = true): RoundOutcome {
  const correct = items.filter((i) => i.ok).length;
  const wrong = items.length - correct;
  const fastWrong = items.filter((i) => !i.ok && i.ms < GUESS_MS).length;
  return {
    pass: scoredRound && rule.passItems > 0 ? correct >= rule.passItems : null,
    correct,
    wrong,
    total: items.length,
    guessy: fastWrong >= 2,
    items,
  };
}

export function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Content that hasn't been used yet this session (per pool name), so a child
// doesn't see the same sentence twice. Falls back to reuse once exhausted.
const used = new Map<string, Set<number>>();
export function takeFresh<T>(pool: string, xs: T[], n: number): T[] {
  const set = used.get(pool) ?? new Set<number>();
  used.set(pool, set);
  let idx = shuffle(xs.map((_, i) => i)).filter((i) => !set.has(i));
  if (idx.length < n) {
    set.clear();
    idx = shuffle(xs.map((_, i) => i));
  }
  const chosen = idx.slice(0, n);
  chosen.forEach((i) => set.add(i));
  return chosen.map((i) => xs[i]);
}

// A bar that drains over `ms`. Re-key it to restart. Turns orange then red.
export function TimerBar({ ms, paused }: { ms: number; paused?: boolean }) {
  if (!ms) return null;
  return (
    <div className="stTimer">
      <div className="stTimerFill" style={{ animationDuration: `${ms}ms`, animationPlayState: paused ? "paused" : "running" }} />
    </div>
  );
}

// Fires `onTimeout` once after `ms` unless cleared by changing `key`.
export function useTimeout(ms: number, active: boolean, onTimeout: () => void, key: unknown): void {
  const cb = useRef(onTimeout);
  cb.current = onTimeout;
  useEffect(() => {
    if (!active || !ms) return;
    const t = window.setTimeout(() => cb.current(), ms);
    return () => window.clearTimeout(t);
  }, [ms, active, key]);
}

// An emoji scene: "👦 🥭" side by side, "🐈^🌳" on top of, "🐈_🌳" under,
// "🐟+" big, "🐟-" small.
export function Scene({ s, size = 44 }: { s: string; size?: number }) {
  const one = (tok: string, k: number) => {
    let e = tok;
    let scale = 1;
    if (e.endsWith("+")) {
      scale = 1.5;
      e = e.slice(0, -1);
    } else if (e.endsWith("-")) {
      scale = 0.6;
      e = e.slice(0, -1);
    }
    return (
      <span key={k} className="stEmoji" style={{ fontSize: size * scale }}>
        {e}
      </span>
    );
  };
  return (
    <span className="stScene">
      {s.split(" ").map((tok, i) => {
        if (tok.includes("^")) {
          const [a, b] = tok.split("^");
          return (
            <span key={i} className="stStack">
              {one(a, 0)}
              <span className="stStackBase">{one(b, 1)}</span>
            </span>
          );
        }
        if (tok.includes("_")) {
          const [a, b] = tok.split("_");
          return (
            <span key={i} className="stStack">
              {one(b, 1)}
              {one(a, 0)}
            </span>
          );
        }
        return one(tok, i);
      })}
    </span>
  );
}

export function Speaker({ onClick }: { onClick: () => void }) {
  return (
    <button className="stSpeaker" onClick={onClick} aria-label="फिर से सुनो">
      🔊
    </button>
  );
}
