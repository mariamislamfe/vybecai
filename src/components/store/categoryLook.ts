/* Each category's bag colours. The owner can pick any bag colour per category in the dashboard;
 * without one, the category gets its VYBECAI default (pinks, sand, olive, ink), and new categories cycle
 * through those. `cord` is the colour of the bag's ribbon handles, `text` the print on the bag. */
export type CategoryLook = { bg: string; text: string; soft: string; cord: string };

const INK = "#24220f";
const LOOKS: Record<string, CategoryLook> = {
  perfumes: { bg: "#fbe1ed", text: INK, soft: "#f3c4da", cord: "#e0479a" },
  streetwear: { bg: "#f0e5db", text: INK, soft: "#e2d2c3", cord: INK },
  gymwear: { bg: INK, text: "#ffffff", soft: "#3a3720", cord: "#f675b4" },
  supplements: { bg: "#dedbc4", text: INK, soft: "#cbc7a8", cord: INK },
};
const CYCLE = Object.values(LOOKS);

/** Quick picks in the dashboard: the brand palette. */
export const BAG_SWATCHES = ["#fbe1ed", "#f675b4", "#f0e5db", "#dedbc4", "#474329", INK, "#ffffff"];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** WCAG relative luminance, 0 (black) … 1 (white). */
function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const mix = (a: string, b: string, t: number) =>
  "#" + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");

/** A whole bag look from one colour: print in ink or white (whichever reads better), pink handles. */
export function lookFromColor(bg: string): CategoryLook {
  const preset = CYCLE.find((l) => l.bg === bg);
  if (preset) return preset;
  const dark = luminance(bg) < 0.28;
  return { bg, text: dark ? "#ffffff" : INK, soft: mix(bg, dark ? "#ffffff" : INK, 0.1), cord: dark ? "#f675b4" : "#e0479a" };
}

/** The default bag colour for a category with none picked. */
export function defaultBagColor(slug: string, i: number) {
  return (LOOKS[slug] ?? CYCLE[i % CYCLE.length]).bg;
}

export function lookFor(slug: string, i: number, color?: string | null): CategoryLook {
  return color ? lookFromColor(color) : (LOOKS[slug] ?? CYCLE[i % CYCLE.length]);
}
