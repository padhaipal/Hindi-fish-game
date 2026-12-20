"use client";
// ---------------------------------------------------------------------------
// STARTER — end screen: the video, then a big button back to the bot. The
// button pre-fills a WhatsApp message carrying the level code.
// ---------------------------------------------------------------------------
import { useEffect, useRef, useState } from "react";
import { BOT_MESSAGE, BOT_URL, END_VIDEO_FALLBACK, END_VIDEO_SRC } from "@/lib/starter/config";
import { sayInstruction, stopVoice } from "@/lib/starter/voice";

export default function StarterEnd({ code }: { code: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState(END_VIDEO_SRC);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const href = `${BOT_URL}?text=${encodeURIComponent(BOT_MESSAGE.replace("{code}", code))}`;

  useEffect(() => {
    stopVoice();
    videoRef.current?.play().catch(() => {
      /* autoplay blocked: the ▶ overlay starts it */
    });
  }, [src]);

  const onEnded = () => {
    setEnded(true);
    sayInstruction("back");
  };

  return (
    <main className="app stApp">
      <div className="overlay">
        <div className="videoCard">
          <div className="endVideoWrap" onClick={() => videoRef.current?.play().catch(() => {})}>
            <video
              ref={videoRef}
              className="endVideo"
              src={src}
              playsInline
              autoPlay
              preload="auto"
              onPlay={() => setStarted(true)}
              onEnded={onEnded}
              onError={() => (src !== END_VIDEO_FALLBACK ? setSrc(END_VIDEO_FALLBACK) : onEnded())}
            />
            {!started && <span className="letterVideoPlay">▶</span>}
          </div>
          <a className={`bigButton stBackBtn ${ended ? "stPulse" : ""}`} href={href}>
            PadhaiPal पर वापस जाओ ➜
          </a>
        </div>
      </div>
    </main>
  );
}
