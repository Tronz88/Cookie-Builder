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

/* You can add or remove elements. */
const ELEMENTS = [
  "Light",
  "Poison",
  "Fire",
  "Water",
  "Earth",
  "Ice",
  "Electricity",
  "Darkness",
  "Wind",
  "Steel",
  "Grass",
  "Chaos",
];

/* A new type also needs a picture: img/bis-<name in lowercase>.webp */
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
