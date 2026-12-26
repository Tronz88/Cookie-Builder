// All numbers are percentages. Keep quotes, commas and brackets as they are.

/* ---- TOPPING SUBSTAT RANGES: [lowest, highest] ---- SAFE TO EDIT */
const TOPPING_RANGES = {
  // regular Epic
  ATK: [1, 3],
  DEF: [1, 3],
  HP: [1, 3],
  "ATK SPD": [1, 3],
  "CRIT%": [1, 3],
  Cooldown: [1, 2],
  "DMG Resist": [1, 6],
  "CRIT Resist": [3, 4],
  "Amplify Buff": [1, 2],
  "Debuff Resist": [1, 2],
};
const RESONANT_RANGES = {
  // Resonant (only the stats listed here can be picked)
  ATK: [2, 3],
  "ATK SPD": [2, 3],
  "CRIT%": [2, 3],
  Cooldown: [1.5, 2],
  "DMG Resist": [4.5, 6],
  "CRIT Resist": [3.5, 4],
};
