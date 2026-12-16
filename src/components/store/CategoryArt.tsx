/*
 * Flat illustrations for the categories, drawn in the VYBECAI palette (pinks, sand, olive, mocha, ink).
 * One object per category, no background: the rack prints it on a card, the bags pull it out.
 * Unknown categories (added later from the dashboard) get their initial on a round tag.
 */

const INK = "#24220f";
const MOCHA = "#474329";
const DARK = "#2e2a16";
const OLIVE = "#8f8a5c";
const PINK = "#f675b4";
const PINK_SOFT = "#f9a3cb";
const PINK_DEEP = "#e0479a";
const SAND = "#f0e5db";

export type CategoryLook = { bg: string; text: string; soft: string };

const LOOKS: Record<string, CategoryLook> = {
  perfumes: { bg: "#fbe1ed", text: INK, soft: "#f3c4da" },
  streetwear: { bg: SAND, text: INK, soft: "#e2d2c3" },
  gymwear: { bg: INK, text: "#ffffff", soft: "#3a3720" },
  supplements: { bg: "#dedbc4", text: INK, soft: "#cbc7a8" },
};
const CYCLE = Object.values(LOOKS);

export function lookFor(slug: string, i: number): CategoryLook {
  return LOOKS[slug] ?? CYCLE[i % CYCLE.length];
}

/* the brand's four-point star */
function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r / 10})`}
      d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z"
      fill={fill}
    />
  );
}

function Perfume() {
  return (
    <>
      <g className="art-mist" fill={PINK_SOFT}>
        <circle cx="88" cy="22" r="3.2" />
        <circle cx="97" cy="14" r="2.4" />
        <circle cx="99" cy="27" r="2" />
        <circle cx="106" cy="20" r="1.6" />
      </g>
      <rect x="46" y="12" width="28" height="30" rx="3" fill={MOCHA} />
      <rect x="51" y="16" width="4" height="22" rx="2" fill="#fff" opacity=".18" />
      <rect x="52" y="41" width="16" height="12" fill={INK} />
      <rect x="20" y="51" width="80" height="99" rx="13" fill={PINK_SOFT} />
      <rect x="28" y="78" width="64" height="64" rx="7" fill={PINK} />
      <rect x="20" y="51" width="80" height="99" rx="13" fill="none" stroke={INK} strokeWidth="3" />
      <rect x="29" y="60" width="6" height="44" rx="3" fill="#fff" opacity=".6" />
      <rect x="38" y="98" width="44" height="24" rx="2" fill="#fff" />
      <Star x={60} y={110} r={6} fill={INK} />
    </>
  );
}

function Hoodie() {
  return (
    <>
      <path d="M38 40C34 8 86 8 82 40Z" fill={DARK} />
      <path d="M44 33 28 40 11 112l13 5 8-41v66h56V76l8 41 13-5-17-72-16-7Z" fill={MOCHA} />
      <path d="M47 35c2-13 24-13 26 0-6 8-20 8-26 0Z" fill="#15130a" />
      <rect x="32" y="133" width="56" height="9" fill={DARK} />
      <path d="m11 112 13 5 1.6-7.8-12.4-4.6Zm98 0-13 5-1.6-7.8 12.4-4.6Z" fill={DARK} />
      <path d="M45 104h30l6 22H39Z" fill={DARK} opacity=".55" />
      <path d="M55 41v22m10-22v22" stroke={SAND} strokeWidth="2" strokeLinecap="round" />
      <circle cx="55" cy="65" r="2.2" fill={SAND} />
      <circle cx="65" cy="65" r="2.2" fill={SAND} />
      <Star x={60} y={86} r={8} fill={PINK} />
    </>
  );
}

function Kettlebell() {
  return (
    <>
      <path d="M27 84C22 30 98 30 93 84" fill="none" stroke={PINK} strokeWidth="13" strokeLinecap="round" />
      <path d="M41 84C41 56 79 56 79 84" fill="none" stroke={PINK_DEEP} strokeWidth="3" opacity=".35" />
      <path d="M60 64c27 0 45 20 45 44 0 16-7 29-17 37H32c-10-8-17-21-17-37 0-24 18-44 45-44Z" fill={PINK} />
      <rect x="30" y="143" width="60" height="8" rx="3" fill={PINK_DEEP} />
      <path d="M25 104a36 36 0 0 1 20-28" stroke="#fff" strokeOpacity=".6" strokeWidth="5" fill="none" strokeLinecap="round" />
      <Star x={60} y={112} r={9} fill={INK} />
      <Star x={104} y={40} r={7} fill={PINK_SOFT} />
    </>
  );
}

function Shaker() {
  return (
    <>
      <rect x="65" y="16" width="14" height="14" rx="3" fill={PINK} />
      <rect x="33" y="28" width="54" height="22" rx="4" fill={INK} />
      <path d="M36 50h48l-4 96c0 3-2 4-5 4H45c-3 0-5-1-5-4Z" fill="#fff" />
      <path d="M37.8 92h44.4L80 146c0 3-2 4-5 4H45c-3 0-5-1-5-4Z" fill={OLIVE} />
      <path d="M36 50h48l-4 96c0 3-2 4-5 4H45c-3 0-5-1-5-4Z" fill="none" stroke={INK} strokeWidth="3" />
      <path d="M68 62h9M70 72h7M68 82h9" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <rect x="40" y="108" width="40" height="18" rx="2" fill={PINK} />
      <Star x={60} y={117} r={5.5} fill="#fff" />
    </>
  );
}

function Initial({ name }: { name: string }) {
  return (
    <>
      <circle cx="60" cy="88" r="46" fill={PINK} />
      <text x="60" y="106" textAnchor="middle" fontSize="54" fontFamily="var(--font-display)" fill={INK}>
        {name.slice(0, 1).toUpperCase()}
      </text>
      <Star x={98} y={40} r={8} fill={OLIVE} />
    </>
  );
}

const ART: Record<string, () => React.ReactElement> = {
  perfumes: Perfume,
  streetwear: Hoodie,
  gymwear: Kettlebell,
  supplements: Shaker,
};

export default function CategoryArt({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const Art = ART[slug];
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden="true" focusable="false">
      {Art ? <Art /> : <Initial name={name} />}
    </svg>
  );
}
