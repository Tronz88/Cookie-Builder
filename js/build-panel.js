// Left side of the Build screen: the star, totals, sets and goals.

// Corners of the five slots, as x,y pairs on a picture 1000 wide
const EMPTY_SLOTS = [
  [500, 77, 630, 286, 498, 474, 369, 282],
  [897, 355, 737, 558, 522, 489, 644, 303],
  [750, 833, 511, 727, 509, 511, 727, 576],
  [244, 833, 267, 573, 491, 510, 489, 749],
  [103, 355, 353, 300, 473, 489, 248, 556],
];
const TART_SLOTS = [
  [497, 72, 636, 295, 494, 490, 359, 290],
  [922, 368, 757, 582, 522, 504, 657, 315],
  [768, 878, 512, 750, 510, 535, 737, 605],
  [222, 870, 250, 608, 482, 536, 481, 770],
  [72, 375, 325, 318, 470, 510, 252, 578],
];

// Stretches and turns the 150x221 topping picture so it fits slot p
function warpMatrix(p) {
  const centerX = (p[0] + p[2] + p[4] + p[6]) / 4;
  const centerY = (p[1] + p[3] + p[5] + p[7]) / 4;
  const a = ((p[2] - p[6]) / 150) * 1.02;
  const b = ((p[3] - p[7]) / 150) * 1.02;
  const c = ((p[4] - p[0]) / 221) * 1.02;
  const d = ((p[5] - p[1]) / 221) * 1.02;
  return [a, b, c, d, centerX - a * 75 - c * 110.5, centerY - b * 75 - d * 110.5];
}

// Where each topping sits on a tart. Turned and resized, never warped.
const TART_SPOTS = [[496,285,1,1.92],[719,442,73,1.92],[633,704,145,1.92],[356,705,215,1.92],[267,442,287,1.92]]; // x, y, turn, size
function slotMatrix(p) {
  const i = TART_SLOTS.indexOf(p);
  if (i < 0) return warpMatrix(p); // the star without a tart
  const [x, y, turn, size] = TART_SPOTS[i];
  const cos = Math.cos((turn * Math.PI) / 180) * size;
  const sin = Math.sin((turn * Math.PI) / 180) * size;
  return [cos, sin, -sin, cos, x - cos * 75 + sin * 110.5, y - sin * 75 - cos * 110.5];
}

// The clickable outline: the middle of each side of the placed picture
function tartCorners(p) {
  const [a, b, c, d, x, y] = slotMatrix(p);
  return [[75, 0], [150, 110.5], [75, 221], [0, 110.5]]
    .flatMap(([u, v]) => [a * u + c * v + x, b * u + d * v + y]);
}

// One clickable slot on the star
function slotShape(top, index) {
  const p = state.tart.t ? tartCorners(TART_SLOTS[index]) : EMPTY_SLOTS[index];
  const points = [0, 2, 4, 6].map((i) => p[i] + "," + p[i + 1]).join(" ");
  const centerX = (p[0] + p[2] + p[4] + p[6]) / 4;
  const centerY = (p[1] + p[3] + p[5] + p[7]) / 4;

  let inside = `<text x="${centerX}" y="${centerY + 12}">Empty</text>`;
  if (top.t) {
    const [a, b, c, d, x, y] = slotMatrix((state.tart.t ? TART_SLOTS : EMPTY_SLOTS)[index]);
    inside = `<image href="img/gear/${top.t}.webp" width="150" height="221"
      preserveAspectRatio="none" transform="matrix(${a} ${b} ${c} ${d} ${x} ${y})"/>`;
  }

  const selected = state.tab === 0 && state.sel === index;
  const label = top.t ? TOPPINGS[top.t].name : "empty";
  return `<g class="slot" data-slot="${index}" role="button" tabindex="0"
    aria-pressed="${selected}" aria-label="Topping slot ${index + 1}: ${label}">
    ${inside}<polygon points="${points}"/></g>`;
}

function drawStar() {
  const tart = state.tart.t;
  const picture = tart ? "tart-" + tart : "star";
  const height = tart ? 1034 : 1022;
  byId("star").innerHTML = `
    <img src="img/gear/${picture}.webp" alt="" style="aspect-ratio: 1000 / ${height}">
    <svg viewBox="0 0 1000 ${height}">${state.tops.map(slotShape).join("")}</svg>`;
}

function statRow(stat, total) {
  const goal = new StatGoal(state, stat);
  let note = "";
  if (goal.isSet) {
    const { met, text } = goal.check(total[stat]);
    note = `<small class="${met ? "met" : "miss"}">${met ? "Goal Met" : text}</small>`;
  }
  const value = total[stat] ? percent(total[stat]) : "—";
  return `<div class="stat"><span>${statName(stat)}</span><b>${value}${note}</b></div>`;
}

function drawTotals() {
  const total = totals(state);
  const column = (stats) =>
    `<div>${stats.map((stat) => statRow(stat, total)).join("")}</div>`;
  byId("effect").innerHTML = column(LEFT_STATS) + column(RIGHT_STATS);

  // the goals bar at the top
  byId("bar").innerHTML = STATS.map((stat) => {
    const goal = new StatGoal(state, stat);
    if (!goal.isSet) return "";
    const { met, text } = goal.check(total[stat]);
    return `<span class="${met ? "met" : "miss"}">${statName(stat)}: ${text}</span>`;
  }).join("");
}

function drawSets() {
  const cards = Object.entries(countPieces(state))
    .filter(([, count]) => count > 1)
    .map(
      ([type, count]) => `<div>${shortName(type)}: ${setSize(count)}-Piece Set Effect
      <b>${TOPPINGS[type].stat} ${setBonus(type, count)}%</b></div>`,
    );
  byId("sets").innerHTML = cards.join("") || '<div class="dim">No Set Effect Yet</div>';
}

// How the build on screen differs from a saved one
function compareRows(other) {
  const before = totals(other);
  const after = totals(state);
  const rows = STATS.filter((stat) => Math.abs(after[stat] - before[stat]) > ROUNDING_SLACK).map((stat) => {
    const change = after[stat] - before[stat];
    const sign = change > 0 ? "+" : "−";
    return `<div class="stat"><span>${statName(stat)}</span>
      <b class="${change > 0 ? "met" : "miss"}">${percent(before[stat])} → ${percent(after[stat])}
      (${sign}${percent(Math.abs(change))})</b></div>`;
  });
  let html = rows.join("") || '<div class="dim">Same Totals</div>';
  if (other.bis.el && state.bis.el && other.bis.el !== state.bis.el) {
    html += '<div class="dim">The two builds use different elements.</div>';
  }
  return html;
}

// Everything that changes while a slider moves
function drawBuild() {
  drawStar();
  drawTotals();
  drawSets();
  drawHeader();
}

function goalsPanel() {
  const chosen = STATS.filter((stat) => state.goals[stat] != null);
  const rows = chosen.map((stat) => {
    const i = STATS.indexOf(stat);
    return `<div class="goal"><label for="g-${i}">${statName(stat)}</label>
      <input type="number" min="0" step="0.1" id="g-${i}" data-goal="${stat}"
        value="${state.goals[stat]}" placeholder="Min"><span>%</span>
      <input type="number" min="0" step="0.1" data-maxgoal="${stat}" aria-label="${statName(stat)} maximum"
        value="${state.maxGoals[stat] ?? ""}" placeholder="Max"><span>%</span>
      <button data-removegoal="${stat}" aria-label="Remove ${statName(stat)} goal">✕</button></div>`;
  });
  const others = STATS.filter((stat) => !chosen.includes(stat));
  return `${rows.join("")}
    <select id="addgoal" aria-label="Add a stat goal">
      <option value="">+ Add a Stat</option>
      ${others.map((stat) => `<option value="${stat}">${statName(stat)}</option>`).join("")}
    </select>`;
}
