/* Studio-style placeholder product shots, drawn as SVG and stored through the
   same WebP pipeline as real uploads. The admin replaces them with real photos. */

export type Shape =
  | "bottle"
  | "flacon"
  | "hoodie"
  | "tee"
  | "cargo"
  | "jacket"
  | "leggings"
  | "tank"
  | "tub"
  | "shaker"
  | "pouch";

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, k: number) {
  const pa = hexToRgb(a), pb = hexToRgb(b);
  const c = pa.map((v, i) => Math.round(v * (1 - k) + pb[i] * k));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function garment(shape: Shape, fill: string, dark: string, light: string) {
  switch (shape) {
    case "hoodie":
      return `
        <path d="M420 440 Q600 380 780 440 L930 525 Q985 552 992 610 L1030 1000 Q1033 1032 1000 1037 L930 1042 Q904 1042 899 1014 L880 770 L880 1125 Q880 1155 850 1155 L350 1155 Q320 1155 320 1125 L320 770 L301 1014 Q296 1042 270 1042 L200 1037 Q167 1032 170 1000 L208 610 Q215 552 270 525 Z" fill="${fill}"/>
        <path d="M470 445 Q600 290 730 445 Q712 540 600 560 Q488 540 470 445 Z" fill="${dark}"/>
        <path d="M505 450 Q600 360 695 450 Q680 515 600 528 Q520 515 505 450 Z" fill="${mix(dark, "#000000", 0.25)}"/>
        <path d="M560 540 L556 690 M640 540 L644 690" stroke="${light}" stroke-width="7" stroke-linecap="round"/>
        <path d="M455 905 L745 905 L775 1060 L425 1060 Z" fill="${dark}" opacity=".55"/>
        <rect x="320" y="1105" width="560" height="50" rx="10" fill="${dark}" opacity=".5"/>`;
    case "tee":
      return `
        <path d="M430 430 Q600 480 770 430 L965 512 L1035 710 L905 760 L872 660 L872 1150 Q872 1170 852 1170 L348 1170 Q328 1170 328 1150 L328 660 L295 760 L165 710 L235 512 Z" fill="${fill}"/>
        <path d="M515 432 Q600 500 685 432" fill="none" stroke="${dark}" stroke-width="16" stroke-linecap="round"/>
        <path d="M905 760 L872 660 M295 760 L328 660" stroke="${dark}" stroke-width="5" opacity=".4"/>`;
    case "cargo":
      return `
        <path d="M405 360 L795 360 L850 1190 Q851 1205 836 1205 L668 1205 Q655 1205 653 1192 L600 650 L547 1192 Q545 1205 532 1205 L364 1205 Q349 1205 350 1190 Z" fill="${fill}"/>
        <rect x="405" y="360" width="390" height="56" fill="${dark}"/>
        <rect x="380" y="720" width="120" height="150" rx="10" fill="${dark}" opacity=".55"/>
        <rect x="700" y="720" width="120" height="150" rx="10" fill="${dark}" opacity=".55"/>
        <path d="M600 420 L600 560" stroke="${dark}" stroke-width="6"/>`;
    case "jacket":
      return `
        <path d="M430 410 Q600 380 770 410 L935 505 Q985 535 992 590 L1030 1010 Q1033 1040 1000 1045 L930 1050 Q904 1050 899 1022 L878 760 L878 1140 Q878 1165 853 1165 L347 1165 Q322 1165 322 1140 L322 760 L301 1022 Q296 1050 270 1050 L200 1045 Q167 1040 170 1010 L208 590 Q215 535 265 505 Z" fill="${fill}"/>
        <path d="M470 400 L560 470 L600 430 L640 470 L730 400 L700 370 L600 400 L500 370 Z" fill="${dark}"/>
        <path d="M600 430 L600 1165" stroke="${dark}" stroke-width="8"/>
        <path d="M430 760 L540 760 M660 760 L770 760" stroke="${dark}" stroke-width="10" stroke-linecap="round"/>
        <rect x="322" y="1110" width="556" height="55" rx="8" fill="${dark}" opacity=".6"/>`;
    case "leggings":
      return `
        <path d="M440 360 L760 360 L800 1200 Q801 1214 787 1214 L665 1214 Q652 1214 651 1201 L600 640 L549 1201 Q548 1214 535 1214 L413 1214 Q399 1214 400 1200 Z" fill="${fill}"/>
        <rect x="440" y="360" width="320" height="80" rx="12" fill="${dark}"/>
        <path d="M470 600 Q520 900 470 1180 M730 600 Q680 900 730 1180" stroke="${light}" stroke-width="5" fill="none" opacity=".5"/>`;
    case "tank":
      return `
        <path d="M465 370 L530 370 Q600 470 670 370 L735 370 L765 560 Q800 605 800 670 L808 1120 Q808 1140 788 1140 L412 1140 Q392 1140 392 1120 L400 670 Q400 605 435 560 Z" fill="${fill}"/>
        <path d="M530 372 Q600 470 670 372" fill="none" stroke="${dark}" stroke-width="12"/>
        <rect x="392" y="1090" width="416" height="50" rx="8" fill="${dark}" opacity=".45"/>`;
    default:
      return "";
  }
}

function vessel(shape: Shape, fill: string, dark: string, light: string, label: string) {
  const t = esc(label);
  switch (shape) {
    case "bottle":
      return `
        <rect x="520" y="330" width="160" height="150" rx="16" fill="${dark}"/>
        <rect x="560" y="470" width="80" height="55" fill="${mix(dark, "#ffffff", 0.2)}"/>
        <rect x="395" y="515" width="410" height="600" rx="64" fill="${fill}" opacity=".92"/>
        <rect x="430" y="545" width="38" height="520" rx="19" fill="#ffffff" opacity=".28"/>
        <rect x="470" y="735" width="260" height="150" rx="6" fill="#ffffff" opacity=".92"/>
        <text x="600" y="805" text-anchor="middle" font-family="Georgia, serif" font-size="34" letter-spacing="4" fill="${dark}">${t}</text>
        <text x="600" y="850" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" letter-spacing="6" fill="${dark}" opacity=".7">EAU DE PARFUM</text>`;
    case "flacon":
      return `
        <rect x="545" y="350" width="110" height="190" rx="10" fill="${dark}"/>
        <path d="M600 540 L860 800 L600 1120 L340 800 Z" fill="${fill}" opacity=".9"/>
        <path d="M600 590 L410 800 L600 1060" fill="none" stroke="#ffffff" stroke-width="10" opacity=".3"/>
        <text x="600" y="815" text-anchor="middle" font-family="Georgia, serif" font-size="32" letter-spacing="4" fill="#ffffff">${t}</text>`;
    case "tub":
      return `
        <rect x="370" y="430" width="460" height="110" rx="20" fill="${dark}"/>
        <rect x="390" y="525" width="420" height="600" rx="40" fill="${fill}"/>
        <rect x="390" y="660" width="420" height="300" fill="#ffffff" opacity=".92"/>
        <text x="600" y="770" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="54" fill="${dark}">${t}</text>
        <text x="600" y="830" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" letter-spacing="8" fill="${dark}" opacity=".7">PERFORMANCE</text>
        <rect x="470" y="870" width="260" height="10" rx="5" fill="${light}"/>`;
    case "shaker":
      return `
        <rect x="490" y="330" width="220" height="120" rx="24" fill="${dark}"/>
        <rect x="570" y="300" width="60" height="50" rx="10" fill="${dark}"/>
        <path d="M470 450 L730 450 L700 1150 Q698 1170 678 1170 L522 1170 Q502 1170 500 1150 Z" fill="${fill}" opacity=".88"/>
        <path d="M505 520 L520 1120" stroke="#ffffff" stroke-width="14" stroke-linecap="round" opacity=".3"/>
        <text x="600" y="820" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="40" fill="#ffffff">${t}</text>`;
    case "pouch":
      return `
        <path d="M410 380 L790 380 L815 1130 Q815 1160 785 1160 L415 1160 Q385 1160 385 1130 Z" fill="${fill}"/>
        <rect x="410" y="380" width="380" height="60" fill="${dark}"/>
        <rect x="440" y="640" width="320" height="250" rx="12" fill="#ffffff" opacity=".92"/>
        <text x="600" y="760" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="46" fill="${dark}">${t}</text>`;
    default:
      return "";
  }
}

export function productSvg(opts: { shape: Shape; color: string; accent: string; label: string; w?: number; h?: number }) {
  const { shape, color, accent, label } = opts;
  const bgTop = mix(accent, "#ffffff", 0.93);
  const bgBot = mix(accent, "#ffffff", 0.84);
  const dark = mix(color, "#000000", 0.3);
  const light = mix(color, "#ffffff", 0.55);
  const body = garment(shape, color, dark, light) || vessel(shape, color, dark, light, label);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bgTop}"/><stop offset="1" stop-color="${bgBot}"/></linearGradient>
    <radialGradient id="sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="1500" fill="url(#bg)"/>
  <ellipse cx="600" cy="1235" rx="380" ry="46" fill="url(#sh)"/>
  ${body}
</svg>`;
}

export function logoSvg(name: string, accent: string) {
  const words = name.toUpperCase().split(" ");
  const lines = words.length > 2 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : words.length === 2 ? words : [name.toUpperCase()];
  const fs = lines.length === 1 ? 96 : 84;
  const y0 = 300 - ((lines.length - 1) * fs * 1.05) / 2 + fs * 0.35;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="${accent}"/>
  ${lines.map((l, i) => `<text x="300" y="${y0 + i * fs * 1.05}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${fs}" letter-spacing="2" fill="#ffffff">${esc(l)}</text>`).join("")}
</svg>`;
}

export function coverSvg(name: string, accent: string) {
  const a = mix(accent, "#000000", 0.15);
  const b = mix(accent, "#ffffff", 0.18);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="900" viewBox="0 0 2000 900">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>
  <rect width="2000" height="900" fill="url(#g)"/>
  <text x="1000" y="560" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="300" fill="#ffffff" opacity=".1" letter-spacing="10">${esc(name.toUpperCase())}</text>
</svg>`;
}
