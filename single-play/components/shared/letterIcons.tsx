// Hand-drawn pictures for letters whose word has no good emoji (or whose emoji
// reads as something else — 🫘 looks like rajma, not imli). All in a 0..100 box.

type P = { size?: number };

// इ — इमली: curved, knobbly brown tamarind pods, one broken open to show the
// sticky dark pulp and seeds.
export function ImliIcon({ size = 78 }: P) {
  // a pod = beads along a curve
  const pod = (pts: [number, number, number][], fill: string, edge: string) => (
    <g>
      {pts.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.82} fill={fill} stroke={edge} strokeWidth="2" />
      ))}
      {pts.map(([x, y, r], i) => (
        <ellipse key={`h${i}`} cx={x - r * 0.3} cy={y - r * 0.35} rx={r * 0.35} ry={r * 0.18} fill="#fff" opacity="0.18" />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {/* back pod */}
      {pod([[16, 30, 9], [28, 26, 10], [41, 25, 10], [54, 27, 10], [66, 32, 9], [76, 39, 8]], "#9c6a3a", "#6b4120")}
      <path d="M8 31 Q 4 28 3 23" stroke="#6b4120" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* front pod */}
      {pod([[18, 58, 10], [31, 55, 11], [45, 55, 11], [58, 58, 10.5]], "#b07a44", "#6b4120")}
      <path d="M9 60 Q 5 58 3 53" stroke="#6b4120" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* broken end: shell rim + pulp + seeds */}
      <ellipse cx="70" cy="64" rx="13" ry="11" fill="#b07a44" stroke="#6b4120" strokeWidth="2" />
      <ellipse cx="72" cy="65" rx="10" ry="8.5" fill="#6e3414" />
      <path d="M64 61 Q 72 58 80 63 M65 68 Q 72 71 79 67" stroke="#a5552a" strokeWidth="1.4" fill="none" />
      <ellipse cx="69" cy="64" rx="3.2" ry="2.4" fill="#3b1a08" />
      <ellipse cx="76" cy="66" rx="3.2" ry="2.4" fill="#3b1a08" />
      {/* a loose piece of pulp with a seed */}
      <path d="M78 82 C 84 76 94 78 94 85 C 94 92 82 93 78 88 Z" fill="#6e3414" />
      <ellipse cx="87" cy="85" rx="3.4" ry="2.5" fill="#3b1a08" />
    </svg>
  );
}

// ओ — ओखली: a stone mortar (waisted, wider at the base) with a long wooden
// मूसल (pestle) standing in it.
export function OkhliIcon({ size = 78 }: P) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {/* ground shadow */}
      <ellipse cx="46" cy="93" rx="34" ry="5" fill="#00000022" />
      {/* musal: long wooden pole, metal ring at the bottom end */}
      <g transform="rotate(18 62 40)">
        <rect x="56" y="2" width="11" height="66" rx="5.5" fill="#b9793f" stroke="#7a4a20" strokeWidth="2" />
        <rect x="58" y="6" width="3" height="56" rx="1.5" fill="#fff" opacity="0.25" />
        <rect x="55" y="58" width="13" height="7" rx="2" fill="#9aa0a6" stroke="#5f656b" strokeWidth="1.5" />
      </g>
      {/* mortar body: rim, waist, wide foot */}
      <path d="M18 50 L74 50 C 72 60 64 64 64 70 C 64 76 76 80 76 90 L16 90 C 16 80 28 76 28 70 C 28 64 20 60 18 50 Z" fill="#8d8a86" stroke="#55524e" strokeWidth="2" />
      {/* carved bands */}
      <path d="M27 66 L65 66 M24 80 L68 80" stroke="#6c6965" strokeWidth="2.5" />
      {/* bowl opening with grain inside */}
      <ellipse cx="46" cy="50" rx="28" ry="7" fill="#5c5955" stroke="#55524e" strokeWidth="2" />
      <ellipse cx="46" cy="51" rx="22" ry="4.5" fill="#e9d29a" />
      <circle cx="38" cy="50" r="1.4" fill="#c8a85e" />
      <circle cx="50" cy="52" r="1.4" fill="#c8a85e" />
      <circle cx="56" cy="50" r="1.4" fill="#c8a85e" />
      {/* stone highlight */}
      <path d="M24 56 C 26 60 30 63 31 68" stroke="#fff" strokeWidth="2.5" opacity="0.3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// औ — औरत: an Indian woman — saree with a gold border over one shoulder,
// hair in a bun with a centre parting, bindi, earrings and a nose stud.
export function AuratIcon({ size = 78 }: P) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {/* bun */}
      <circle cx="50" cy="15" r="11" fill="#1d1412" />
      <path d="M41 12 Q 50 6 59 12" stroke="#f2c14e" strokeWidth="2" fill="none" />
      {/* neck */}
      <rect x="43" y="52" width="14" height="14" fill="#b97a4c" />
      {/* blouse + saree body */}
      <path d="M14 100 C 14 78 28 66 50 66 C 72 66 86 78 86 100 Z" fill="#d81b60" />
      {/* pallu over the left shoulder, with gold border */}
      <path d="M58 66 C 72 68 84 78 86 100 L64 100 C 62 86 56 74 44 67 Z" fill="#f57c00" />
      <path d="M44 67 C 56 74 62 86 64 100" stroke="#ffd54f" strokeWidth="4" fill="none" />
      <path d="M58 66 C 72 68 84 78 86 100" stroke="#ffd54f" strokeWidth="3" fill="none" />
      {/* face */}
      <ellipse cx="50" cy="38" rx="17" ry="20" fill="#c68a5a" />
      {/* hair: centre parting, framing the face */}
      <path d="M33 38 C 31 20 41 14 50 14 C 59 14 69 20 67 38 C 65 30 60 24 50 22.5 C 40 24 35 30 33 38 Z" fill="#1d1412" />
      <path d="M50 14.5 L50 23" stroke="#c0392b" strokeWidth="1.6" />
      {/* eyes, brows */}
      <ellipse cx="43" cy="39" rx="2.2" ry="2.6" fill="#1d1412" />
      <ellipse cx="57" cy="39" rx="2.2" ry="2.6" fill="#1d1412" />
      <path d="M39 34 Q 43 32 46 34 M54 34 Q 57 32 61 34" stroke="#1d1412" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* bindi */}
      <circle cx="50" cy="31" r="2.3" fill="#e53935" />
      {/* nose + stud */}
      <path d="M50 40 Q 48 46 50.5 47" stroke="#9b6338" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <circle cx="47.6" cy="46" r="1.2" fill="#ffd54f" />
      {/* smile */}
      <path d="M44.5 51 Q 50 55 55.5 51" stroke="#8e3b2f" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* earrings */}
      <circle cx="33.5" cy="45" r="2.6" fill="#ffd54f" />
      <circle cx="66.5" cy="45" r="2.6" fill="#ffd54f" />
    </svg>
  );
}

// ज — जलेबी: bright orange, glossy, looping coils of jalebi, dripping syrup.
export function JalebiIcon({ size = 78 }: P) {
  // a jalebi coil: spiral that ends in a loop out to the side
  const coil =
    "M50 50 C 50 45 57 45 57 51 C 57 58 46 60 43 52 C 39 42 52 35 60 41 C 70 48 64 64 50 65 C 34 66 28 50 34 40 C 40 30 56 27 66 33";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      {/* plate */}
      <ellipse cx="50" cy="80" rx="44" ry="10" fill="#e0e0e0" />
      <ellipse cx="50" cy="78" rx="38" ry="7" fill="#f5f5f5" />
      <g transform="translate(0 4)">
        <path d={coil} stroke="#c25b00" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={coil} stroke="#ff9f1c" strokeWidth="7.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d={coil} stroke="#ffd27a" strokeWidth="2" fill="none" strokeLinecap="round" strokeDasharray="5 7" />
        {/* outer loop */}
        <path d="M66 33 C 78 40 80 58 70 68 C 62 76 74 82 80 72" stroke="#c25b00" strokeWidth="11" fill="none" strokeLinecap="round" />
        <path d="M66 33 C 78 40 80 58 70 68 C 62 76 74 82 80 72" stroke="#ff9f1c" strokeWidth="7.5" fill="none" strokeLinecap="round" />
        <path d="M66 33 C 78 40 80 58 70 68" stroke="#ffd27a" strokeWidth="2" fill="none" strokeLinecap="round" strokeDasharray="5 7" />
      </g>
      {/* syrup drips */}
      <path d="M36 70 Q 36 76 38 76 Q 40 76 40 70 Z" fill="#ffb347" opacity="0.9" />
      <path d="M58 72 Q 58 78 60 78 Q 62 78 62 72 Z" fill="#ffb347" opacity="0.9" />
    </svg>
  );
}

// थ — थर्मस: a tall vacuum flask with its cup-lid on top (no handle, so it
// doesn't read as a mug).
export function ThermosIcon({ size = 78 }: P) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <ellipse cx="50" cy="95" rx="22" ry="3.5" fill="#00000022" />
      {/* body */}
      <rect x="30" y="26" width="40" height="68" rx="9" fill="#1e88e5" stroke="#0d47a1" strokeWidth="2" />
      {/* steel bands */}
      <rect x="30" y="30" width="40" height="7" fill="#cfd8dc" />
      <rect x="30" y="82" width="40" height="7" fill="#cfd8dc" />
      {/* flower decoration */}
      <circle cx="50" cy="58" r="9" fill="#fff" opacity="0.92" />
      <circle cx="50" cy="58" r="3.5" fill="#ffca28" />
      {/* shine */}
      <rect x="35" y="40" width="5" height="38" rx="2.5" fill="#fff" opacity="0.3" />
      {/* cup-lid */}
      <path d="M33 26 L35 10 C 35 7 65 7 65 10 L67 26 Z" fill="#b0bec5" stroke="#607d8b" strokeWidth="2" />
      <rect x="36" y="13" width="28" height="3" fill="#90a4ae" />
    </svg>
  );
}

// ष — षट्कोण: a hexagon (six sides, six corners), with its corners marked.
export function ShatkonIcon({ size = 78 }: P) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return [50 + 40 * Math.cos(a), 50 + 40 * Math.sin(a)] as const;
  });
  const d = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <polygon points={d} fill="#42a5f5" stroke="#1565c0" strokeWidth="5" strokeLinejoin="round" />
      <polygon
        points={pts.map(([x, y]) => `${(50 + (x - 50) * 0.62).toFixed(1)},${(50 + (y - 50) * 0.62).toFixed(1)}`).join(" ")}
        fill="#90caf9"
      />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4.5" fill="#ffca28" stroke="#1565c0" strokeWidth="1.5" />
      ))}
    </svg>
  );
}
