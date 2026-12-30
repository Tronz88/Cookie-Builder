// All the math.
const LEFT_STATS = [
  "ATK",
  "HP",
  "CRIT%",
  "DMG Resist",
  "Amplify Buff",
  "DMG Resist Bypass",
];
const RIGHT_STATS = [
  "DEF",
  "ATK SPD",
  "Cooldown",
  "CRIT Resist",
  "Debuff Resist",
  "Element DMG",
];
const STATS = [...LEFT_STATS, ...RIGHT_STATS];

// Differences this small come from decimal rounding, so they don't count
const ROUNDING_SLACK = 0.049;

// The optional minimum and maximum a build wants for one stat. 0 means not set.
class StatGoal {
  constructor(build, stat) {
    this.min = +build.goals[stat] || 0;
    this.max = +build.maxGoals?.[stat] || 0;
  }

  get isSet() {
    return this.min > 0 || this.max > 0;
  }

  // "12%", "Max 15%" or "12% to 15%"
  get range() {
    if (!this.max) return percent(this.min);
    return this.min ? `${percent(this.min)} to ${percent(this.max)}` : "Max " + percent(this.max);
  }

  // met says if the value is fine, text says why in a few words
  check(value) {
    if (this.max && this.min > this.max) return { met: false, text: "Max is below Min" };
    if (this.min - value > ROUNDING_SLACK) return { met: false, text: "Need " + percent(this.min - value) };
    if (this.max && value - this.max > ROUNDING_SLACK) return { met: false, text: "Over by " + percent(value - this.max) };
    return { met: true, text: "Met" };
  }
}

// How many pieces of each type, counting the tart
function countPieces(build) {
  const counts = {};
  for (const type of [...build.tops.map((top) => top.t), build.tart.t]) {
    if (type) counts[type] = (counts[type] || 0) + 1;
  }
  return counts;
}

// The set size reached (6, 5, 3, 2 or 0)
const setSize = (count) => [6, 5, 3, 2].find((size) => count >= size) || 0;

function setBonus(type, count) {
  const index = [2, 3, 5, 6].indexOf(setSize(count));
  return index < 0 ? 0 : TOPPINGS[type].setBonus[index];
}

function totals(build) {
  const total = {};
  STATS.forEach((stat) => (total[stat] = 0));

  const gear = [
    ...build.tops.map((top) => new Topping(top)),
    new Tart(build.tart),
    new Beascuit(build.bis),
  ];
  gear.forEach((piece) => piece.addStatsTo(total));

  // set bonuses come from matching pieces, not from any one piece
  for (const [type, count] of Object.entries(countPieces(build))) {
    total[TOPPINGS[type].stat] += setBonus(type, count);
  }
  return total;
}
