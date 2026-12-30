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

  addStatsTo(total) {
    for (const [stat, value] of this.stats()) {
      if (stat) total[stat] += +value;
    }
  }
}

class Topping extends GearPiece {
  stats() {
    const { t: type, subs } = this.data;
    if (!type) return [];
    const { stat, main } = TOPPINGS[type];
    return [[stat, main], ...subs.map((sub) => [sub.s, sub.v])];
  }
}

class Tart extends GearPiece {
  stats() {
    const { t: type, v: value } = this.data;
    return type ? [[TOPPINGS[type].stat, value]] : [];
  }
}

class Beascuit extends GearPiece {
  stats() {
    const { lv: level, subs } = this.data;
    if (level === "none") return [];
    const [atk, hp] = BEASCUIT_LEVELS[level];
    return [["ATK", atk], ["HP", hp], ...subs.map((sub) => [sub.s, sub.v])];
  }
}
