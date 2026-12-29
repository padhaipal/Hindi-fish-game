// A woven floor rug — the picture for the word "rug". No emoji is a rug, and the
// one used before (🧶) is a ball of wool. Lying flat with fringes at both ends.
export default function RugIcon({ size = 84 }: { size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ display: "block" }}>
      {/* fringes along the near and far ends */}
      <path d="M27 27 V19 M36 27 V19 M45 27 V19 M55 27 V19 M64 27 V19 M73 27 V19" stroke="#b9770e" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 78 L6 88 M22 78 L21 88 M36 78 V88 M50 78 V88 M64 78 V88 M78 78 L79 88 M92 78 L94 88" stroke="#b9770e" strokeWidth="3.5" strokeLinecap="round" />
      {/* rug lying on the floor: narrower at the far end */}
      <path d="M22 26 L78 26 L96 78 L4 78 Z" fill="#c0392b" stroke="#7b241c" strokeWidth="3" strokeLinejoin="round" />
      {/* border band and centre pattern */}
      <path d="M28 33 L72 33 L85 71 L15 71 Z" fill="none" stroke="#f8c471" strokeWidth="4" strokeLinejoin="round" />
      <path d="M50 39 L66 52 L50 66 L34 52 Z" fill="#f8c471" />
      <path d="M50 45 L58 52 L50 60 L42 52 Z" fill="#1f618d" />
    </svg>
  );
}
