// The three kinds of gear. Each one answers stats() in its own way,
// and they all share addStatsTo().
class GearPiece {
  constructor(data) {
    this.data = data; // the saved data for this piece
  }

  // a list of [stat, value] pairs, filled in by each kind
  stats() {
    return [];
  }

  // the color of a substat's number; most gear has none
  colorFor() {
    return "";
  }

  // a checked copy of the data, used when importing a file
  clean() {
    return {};
  }

  // Keeps only stats this piece can have, padded to a fixed number of rows
  cleanSubs(rows) {
    const { subs } = this.data;
    need(Array.isArray(subs) && subs.length <= rows);
    return Array.from({ length: rows }, (_, i) => {
      const { s = "", v = 0 } = subs[i] ?? {};
      if (s === "") return { s: "", v: 0 };
      need(Object.hasOwn(this.ranges, s) && Number.isFinite(v));
      return { s, v };
    });
  }

  addStatsTo(total) {
    for (const [stat, value] of this.stats()) {
      if (stat) total[stat] += +value;
    }
  }
}

class Topping extends GearPiece {
  // which substats it can have, and their [lowest, highest]
  get ranges() {
    return this.data.res ? RESONANT_RANGES : TOPPING_RANGES;
  }

  // Switching Resonant drops stats that aren't allowed and fits the rest into range
  setResonant(on) {
    this.data.res = on;
    for (const sub of this.data.subs) {
      const range = this.ranges[sub.s];
      if (!range) Object.assign(sub, { s: "", v: 0 });
      else sub.v = Math.min(range[1], Math.max(range[0], sub.v));
    }
  }

  clean() {
    const { t, res = false } = this.data;
    need((t === "" || Object.hasOwn(TOPPINGS, t)) && typeof res === "boolean");
    return { t, res, subs: this.cleanSubs(3) };
  }

  stats() {
    const { t: type, subs } = this.data;
    if (!type) return [];
    const { stat, main } = TOPPINGS[type];
    return [[stat, main], ...subs.map((sub) => [sub.s, sub.v])];
  }
}

class Tart extends GearPiece {
  clean() {
    const { t, v = 0 } = this.data;
    need((t === "" || Object.hasOwn(TOPPINGS, t)) && Number.isFinite(v));
    return { t, v };
  }

  stats() {
    const { t: type, v: value } = this.data;
    return type ? [[TOPPINGS[type].stat, value]] : [];
  }
}

class Beascuit extends GearPiece {
  get ranges() {
    const ranges = { ...BEASCUIT_RANGES };
    if (!this.data.el) delete ranges["Element DMG"]; // needs an element first
    return ranges;
  }

  colorFor(stat, value) {
    return rollColor(stat, value);
  }

  clean() {
    const { lv, type, el } = this.data;
    need(Object.hasOwn(BEASCUIT_LEVELS, lv) && BEASCUIT_TYPES.some((name) => name.toLowerCase() === type));
    need(el === "" || ELEMENTS.includes(el));
    return { lv: String(lv), type, el, subs: this.cleanSubs(4) };
  }

  stats() {
    const { lv: level, subs } = this.data;
    if (level === "none") return [];
    const [atk, hp] = BEASCUIT_LEVELS[level];
    return [["ATK", atk], ["HP", hp], ...subs.map((sub) => [sub.s, sub.v])];
  }
}
