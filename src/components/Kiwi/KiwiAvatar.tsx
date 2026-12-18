import { useId } from "react";

export type KiwiMood = "calm" | "wave" | "happy" | "celebrate" | "think";

const CX = 100;
const CY = 112;
const SKIN_R = 71;

const SPINES = Array.from({ length: 26 }, (_, i) => {
  const a = (i * 2 * Math.PI) / 26;
  const o = a + (37.8 * Math.PI) / 180;
  const x1 = CX + SKIN_R * Math.cos(a);
  const y1 = CY + SKIN_R * Math.sin(a);
  return {
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: (x1 + 6.2 * Math.cos(o)).toFixed(1),
    y2: (y1 + 6.2 * Math.sin(o)).toFixed(1),
  };
});

const SEEDS = Array.from({ length: 16 }, (_, i) => {
  const deg = i * 22.5;
  const r = (deg * Math.PI) / 180;
  return {
    x: (CX + 45 * Math.sin(r)).toFixed(1),
    y: (CY - 45 * Math.cos(r)).toFixed(1),
    deg,
  };
});

const INK = "#2b2523";
const BROWN = "#8a6a3e";

function Arm({ d, hand }: { d: string; hand: [number, number] }) {
  return (
    <>
      <path d={d} stroke={BROWN} strokeWidth="11" fill="none" strokeLinecap="round" />
      <circle cx={hand[0]} cy={hand[1]} r="8" fill={BROWN} />
    </>
  );
}

function Arms({ mood }: { mood: KiwiMood }) {
  const left =
    mood === "celebrate" ? (
      <Arm d="M34,110 Q14,86 22,58" hand={[22, 54]} />
    ) : (
      <Arm d="M32,120 Q18,140 26,158" hand={[26, 160]} />
    );
  const right =
    mood === "celebrate" ? (
      <Arm d="M166,110 Q186,86 178,58" hand={[178, 54]} />
    ) : mood === "wave" ? (
      <>
        <Arm d="M168,112 Q188,94 184,66" hand={[184, 62]} />
        <path d="M190,48 q5,6 3,13 M194,36 q4,10 1,20" stroke="#c98884" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ) : mood === "think" ? null : (
      <Arm d="M168,120 Q182,140 174,158" hand={[174, 160]} />
    );
  return (
    <>
      {left}
      {right}
    </>
  );
}

function Face({ mood }: { mood: KiwiMood }) {
  const cheeks = (
    <>
      <ellipse cx="78" cy="126" rx="8" ry="5" fill="#dda9a7" opacity=".85" />
      <ellipse cx="122" cy="126" rx="8" ry="5" fill="#dda9a7" opacity=".85" />
    </>
  );
  const arcEyes = (
    <>
      <path d="M82,110 Q88,101 94,110" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M106,110 Q112,101 118,110" stroke={INK} strokeWidth="3.2" fill="none" strokeLinecap="round" />
    </>
  );
  const openMouth = (
    <>
      <path d="M88,122 Q100,140 112,122 Z" fill="#7a2e2a" />
      <path d="M93,131 Q100,136 107,131 Q100,128 93,131Z" fill="#e88b8b" />
    </>
  );

  if (mood === "calm") {
    return (
      <>
        {cheeks}
        {arcEyes}
        <path d="M90,124 Q100,134 110,124" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (mood === "celebrate") {
    return (
      <>
        {cheeks}
        {arcEyes}
        {openMouth}
      </>
    );
  }
  if (mood === "think") {
    return (
      <>
        {cheeks}
        <ellipse cx="88" cy="108" rx="5.5" ry="7.5" fill={INK} />
        <circle cx="89.5" cy="103.5" r="2.2" fill="#fff" />
        <ellipse cx="112" cy="108" rx="5.5" ry="7.5" fill={INK} />
        <circle cx="113.5" cy="103.5" r="2.2" fill="#fff" />
        <path d="M80,96 q7,-5 14,-2 M106,94 q7,-3 14,2" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M93,127 Q100,124 108,128" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    );
  }
  return (
    <>
      {cheeks}
      <ellipse cx="88" cy="108" rx="5.5" ry="7.5" fill={INK} />
      <circle cx="89.8" cy="105" r="2" fill="#fff" />
      <ellipse cx="112" cy="108" rx="5.5" ry="7.5" fill={INK} />
      <circle cx="113.8" cy="105" r="2" fill="#fff" />
      {openMouth}
    </>
  );
}

export default function KiwiAvatar({
  mood = "happy",
  size = 40,
  className,
}: {
  mood?: KiwiMood;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const skin = `kiwi-skin-${uid}`;
  const flesh = `kiwi-flesh-${uid}`;

  return (
    <svg
      width={size}
      height={Math.round((size * 220) / 200)}
      viewBox="0 0 200 220"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={skin} cx="40%" cy="35%" r="70%">
          <stop offset="0" stopColor="#c9a878" />
          <stop offset="1" stopColor={BROWN} />
        </radialGradient>
        <radialGradient id={flesh} cx="42%" cy="38%" r="65%">
          <stop offset="0" stopColor="#cdeec0" />
          <stop offset=".7" stopColor="#a6d895" />
          <stop offset="1" stopColor="#82bf6e" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="208" rx="48" ry="7" fill={INK} opacity=".12" />
      <rect x="76" y="176" width="16" height="28" rx="8" fill={BROWN} />
      <rect x="108" y="176" width="16" height="28" rx="8" fill={BROWN} />
      <ellipse cx="82" cy="204" rx="12" ry="6" fill="#7a5c33" />
      <ellipse cx="118" cy="204" rx="12" ry="6" fill="#7a5c33" />

      <Arms mood={mood} />

      <circle cx={CX} cy={CY} r="74" fill={`url(#${skin})`} />
      {SPINES.map((p, i) => (
        <line key={i} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} stroke="#7a5c33" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
      ))}
      <circle cx={CX} cy={CY} r="63" fill={`url(#${flesh})`} />
      {SEEDS.map((p) => (
        <ellipse key={p.deg} cx={p.x} cy={p.y} rx="2.4" ry="4.6" fill={INK} transform={`rotate(${p.deg} ${p.x} ${p.y})`} />
      ))}
      <circle cx={CX} cy="114" r="35" fill="#effae9" />
      <ellipse cx="76" cy="80" rx="16" ry="9" fill="#fff" opacity=".35" transform="rotate(-30 76 80)" />
      <path d="M100,40 Q98,28 104,20" stroke="#5f9a4a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M104,22 Q118,8 132,16 Q120,30 104,22Z" fill="#7cc062" />
      <path d="M104,22 Q118,16 128,17" stroke="#5f9a4a" strokeWidth="1.5" fill="none" />

      <Face mood={mood} />

      {mood === "celebrate" && (
        <g>
          <rect x="40" y="18" width="8" height="4" rx="2" fill="#dda9a7" transform="rotate(30 44 20)" />
          <rect x="150" y="14" width="8" height="4" rx="2" fill="#b5dda8" transform="rotate(-25 154 16)" />
          <circle cx="60" cy="34" r="3" fill="#a88b5e" />
          <circle cx="142" cy="34" r="3" fill="#c98884" />
          <rect x="12" y="40" width="8" height="4" rx="2" fill="#a88b5e" transform="rotate(-40 16 42)" />
          <rect x="182" y="36" width="8" height="4" rx="2" fill="#dda9a7" transform="rotate(50 186 38)" />
        </g>
      )}

      {mood === "think" && (
        <>
          <circle cx="150" cy="44" r="5" fill="#dda9a7" />
          <circle cx="164" cy="28" r="7" fill="#dda9a7" />
          <circle cx="182" cy="12" r="9" fill="#dda9a7" />
          <Arm d="M170,130 Q160,156 132,144" hand={[128, 141]} />
        </>
      )}
    </svg>
  );
}
