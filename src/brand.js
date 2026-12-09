// Tapsakes "Voice Heart" brand mark: sound bars shaped into a heart.
export const BRAND = { burgundy: "#7B2D3B", gold: "#A87B3D", cream: "#F6EFE3", ink: "#2B2623", sage: "#5E7A66" };

const TOPS = [40, 26, 18, 16, 20, 30, 20, 16, 18, 26, 40];
const BARS = TOPS.map((t, i) => {
  const b = 60 + (5 - Math.abs(i - 5)) * 8, x = 60 - (11 * 6 + 10 * 3.6) / 2 + i * 9.6;
  return `<rect x="${x.toFixed(1)}" y="${t}" width="6" height="${b - t}" rx="3"/>`;
}).join("");

// The heart alone. viewBox is trimmed to the bars so it sits nicely next to text.
export const HEART = (size = 28, color = BRAND.burgundy, cls = "hm") =>
  `<svg class="${cls}" width="${size}" height="${Math.round(size * 0.92)}" viewBox="5 14 110 88" fill="${color}" aria-hidden="true">${BARS}</svg>`;

// The round sticker face: gold ring, cream center, heart, curved TAP TO HEAR.
let n = 0;
export const STICKER_FACE = (size = 64, cls = "stk") => {
  const id = `tth${n++}`;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 260 260" aria-hidden="true">
<circle cx="130" cy="130" r="129" fill="${BRAND.gold}"/><circle cx="130" cy="130" r="119" fill="${BRAND.cream}"/>
<svg x="46" y="22" width="168" height="168" viewBox="0 0 120 120" fill="${BRAND.burgundy}">${BARS}</svg>
<defs><path id="${id}" d="M 22 130 A 108 108 0 0 0 238 130"/></defs>
<text font-family="Mulish, Arial, sans-serif" font-size="32" font-weight="900" letter-spacing="1.5" fill="${BRAND.burgundy}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">TAP TO HEAR</textPath></text></svg>`;
};
