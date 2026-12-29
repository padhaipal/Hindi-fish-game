// A water jug — the picture for the word "jug". There is no jug emoji, and the
// one used before (🥛) is a glass of milk. A spout and a big handle make it a jug.
export default function JugIcon({ size = 84 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ display: "block" }}>
      {/* handle */}
      <path d="M66 30 C 98 26, 98 74, 64 72" fill="none" stroke="#1565c0" strokeWidth="9" strokeLinecap="round" />
      {/* body: wide belly, narrower neck, pouring spout on the left */}
      <path d="M12 16 L70 16 L66 36 C 76 50, 76 74, 66 90 L28 90 C 16 74, 16 50, 27 36 Z" fill="#64b5f6" stroke="#1565c0" strokeWidth="4" strokeLinejoin="round" />
      {/* water showing at the top, and a wave band */}
      <path d="M21 20 L65 20 L63.5 27 L26 27 Z" fill="#e3f2fd" />
      <path d="M20 60 Q 28 53, 36 60 T 52 60 T 70 60" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
      {/* shine */}
      <path d="M31 42 Q 25 52, 26 66" fill="none" stroke="#ffffffaa" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
