"use client";

// ---------------------------------------------------------------------------
// FREE-WRITE STEP — the concluding stop in the letter adventure.
// ---------------------------------------------------------------------------
// A blank slate: the child writes the letter freely, from memory, with NO guide
// and NO enforced stroke order — the old Lekhan writing exercise. The Slate
// judges by coverage/accuracy of the letter shape (see components/lekhan/Slate).
// After a while a gentle "आगे बढ़ें" appears in case a young child is stuck.
// ---------------------------------------------------------------------------

import { useCallback, useEffect, useRef, useState } from "react";
import Slate from "@/components/lekhan/Slate";
import { getLetter } from "@/lib/letters";
import { playBingSound, unlockAudio } from "@/lib/audio";
import { speakLetterWord } from "@/lib/letterVoice";
import LetterPic from "@/components/shared/LetterPic";

const SKIP_AFTER_MS = 20000;

interface Props {
  letterId: string;
  onDone: () => void;
}

export default function FreeWriteStep({ letterId, onDone }: Props) {
  const letter = getLetter(letterId);
  const [size, setSize] = useState(300);
  const [showSkip, setShowSkip] = useState(false);
  // After the first wrong attempt, the slate judges the next ones more loosely.
  const [lenient, setLenient] = useState(false);
  const onReject = useCallback(() => setLenient(true), []);
  const doneRef = useRef(false);
  const introRef = useRef(false);

  useEffect(() => {
    // Short landscape screens put the prompt beside the slate (see .advTrace in
    // globals.css), so the slate can use nearly the full height there.
    const f = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const short = h <= 520 && w > h;
      setSize(Math.max(140, short ? Math.min(h - 60, w * 0.55, 340) : Math.min(w - 40, 340, h - 280)));
    };
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);

  useEffect(() => {
    if (introRef.current) return;
    introRef.current = true;
    unlockAudio();
    const t = window.setTimeout(() => speakLetterWord(letterId), 350);
    const s = window.setTimeout(() => setShowSkip(true), SKIP_AFTER_MS);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(s);
    };
  }, [letterId]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    playBingSound();
    window.setTimeout(() => onDone(), 700);
  }, [onDone]);

  return (
    <div className="advTrace">
      <div className="advSide">
      <div className="advPrompt">
        <div className="advPromptPic">
          <LetterPic letterId={letterId} size={62} style={{ fontSize: 56 }} />
        </div>
        <span className="advPromptChar">{letter.char}</span>
        <button
          type="button"
          className="soundBtn soundBtn--compact"
          onClick={() => {
            unlockAudio();
            speakLetterWord(letterId);
          }}
          aria-label="सुनो"
        >
          🔊 सुनो
        </button>
      </div>
      <p className="advHint">अब खुद “{letter.char}” लिखो ✏️</p>
      {showSkip && (
        <button type="button" className="lekhanSkip" onClick={finish}>
          आगे बढ़ें →
        </button>
      )}
      </div>
      <div className="advTraceSlate">
        <Slate key={letterId} text={letter.char} showGuide={false} width={size} height={size} lenient={lenient} onReject={onReject} onComplete={finish} />
      </div>
    </div>
  );
}
