/* Each category's colours in the VYBECAI palette (pinks, sand, olive, ink). New categories cycle through them.
 * `cord` is the colour of the bag's ribbon handles. */
export type CategoryLook = { bg: string; text: string; soft: string; cord: string };

const LOOKS: Record<string, CategoryLook> = {
  perfumes: { bg: "#fbe1ed", text: "#24220f", soft: "#f3c4da", cord: "#e0479a" },
  streetwear: { bg: "#f0e5db", text: "#24220f", soft: "#e2d2c3", cord: "#24220f" },
  gymwear: { bg: "#24220f", text: "#ffffff", soft: "#3a3720", cord: "#f675b4" },
  supplements: { bg: "#dedbc4", text: "#24220f", soft: "#cbc7a8", cord: "#24220f" },
};
const CYCLE = Object.values(LOOKS);

export function lookFor(slug: string, i: number): CategoryLook {
  return LOOKS[slug] ?? CYCLE[i % CYCLE.length];
}
