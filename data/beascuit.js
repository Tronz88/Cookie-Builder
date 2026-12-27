// All numbers are percentages. Keep quotes, commas and brackets as they are.

/* ---- LEGENDARY BEASCUIT ---- SAFE TO EDIT */
const BEASCUIT_RANGES = {
  // substat ranges: [lowest, highest]
  ATK: [3, 7.5],
  DEF: [5, 7.5],
  HP: [3, 15],
  "ATK SPD": [3, 10],
  "CRIT%": [3, 7],
  "DMG Resist": [5, 10],
  "CRIT Resist": [4, 10],
  Cooldown: [2, 6],
  "Amplify Buff": [2, 5],
  "Debuff Resist": [2, 5],
  "DMG Resist Bypass": [5, 15],
  "Element DMG": [8, 15],
};
const BEASCUIT_LEVELS = {
  // main stats per level: [ATK, HP]. Leave "none" alone.
  none: [0, 0],
  20: [20, 25],
  30: [30, 35],
};
/* Where each color starts, as a position in the range (0 = lowest, 1 = max).
   0.25 means a quarter of the way up. Orange is always the exact max. */
const COLOR_START = { green: 0.25, blue: 0.5, purple: 0.9 };

/* In-game names: "Legendary <prefix> <flavor> Beascuit".
   The flavor comes from the cookie type, the prefix from the element. */
const BEASCUIT_FLAVORS = {
  ambush: "Crispy",
  defense: "Hard",
  charge: "Chewy",
  ranged: "Light",
  bomber: "Spicy",
  magic: "Zesty",
  support: "Hearty",
  healing: "Sweet",
};

/* element: [name prefix, color on screen]. You can add or remove elements. */
const ELEMENT_INFO = {
  Light: ["Gleaming", "#ffe27a"],
  Poison: ["Poisonous", "#a6e04c"],
  Fire: ["Burning", "#ff7a4d"],
  Water: ["Surging", "#4fa8ff"],
  Earth: ["Earthen", "#c99a62"],
  Ice: ["Frozen", "#9fe6ff"],
  Electricity: ["Thunderous", "#c9a2ff"],
  Darkness: ["Dark", "#9d7bd8"],
  Wind: ["Wuthering", "#7fe3c0"],
  Steel: ["Steelen", "#c3ccd9"],
  Grass: ["Verdant", "#6fd46f"],
  Chaos: ["Chaotic", "#ff6fae"],
};
const ELEMENTS = Object.keys(ELEMENT_INFO);

function beascuitName(type, element) {
  const prefix = element ? ELEMENT_INFO[element]?.[0] || element : "";
  return ["Legendary", prefix, BEASCUIT_FLAVORS[type], "Beascuit"].filter(Boolean).join(" ");
}

/* A new type also needs a picture: img/bis-<name in lowercase>.webp
   Element art is optional: img/bis-<type>-<element>.webp, like bis-ranged-light.webp */
const BEASCUIT_TYPES = [
  "Ambush",
  "Defense",
  "Charge",
  "Ranged",
  "Bomber",
  "Magic",
  "Support",
  "Healing",
];
