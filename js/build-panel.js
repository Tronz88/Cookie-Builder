// Left side: the star, totals, goals, saved builds and compare.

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
function slotMatrix(p) {
  const centerX = (p[0] + p[2] + p[4] + p[6]) / 4;
  const centerY = (p[1] + p[3] + p[5] + p[7]) / 4;
  const a = ((p[2] - p[6]) / 150) * 1.02;
  const b = ((p[3] - p[7]) / 150) * 1.02;
  const c = ((p[4] - p[0]) / 221) * 1.02;
  const d = ((p[5] - p[1]) / 221) * 1.02;
  return [a, b, c, d, centerX - a * 75 - c * 110.5, centerY - b * 75 - d * 110.5];
}

// One clickable slot on the star
function slotShape(top, index) {
  const p = (state.tart.t ? TART_SLOTS : EMPTY_SLOTS)[index];
  const points = [0, 2, 4, 6].map((i) => p[i] + "," + p[i + 1]).join(" ");
  const centerX = (p[0] + p[2] + p[4] + p[6]) / 4;
  const centerY = (p[1] + p[3] + p[5] + p[7]) / 4;

  let inside = `<text x="${centerX}" y="${centerY + 12}">Empty</text>`;
  if (top.t) {
    const [a, b, c, d, x, y] = slotMatrix(p);
    inside = `<image href="img/${top.t}.webp" width="150" height="221"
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
    <img src="img/${picture}.webp" alt="" style="aspect-ratio: 1000 / ${height}">
    <svg viewBox="0 0 1000 ${height}">${state.tops.map(slotShape).join("")}</svg>`;
}

function statRow(stat, total) {
  const goal = +state.goals[stat];
  const missing = goal - total[stat];
  let note = "";
  if (goal > 0) {
    note =
      missing > 0.049
        ? `<small class="miss">need ${percent(missing)}</small>`
        : `<small class="met">goal met</small>`;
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
  byId("bar").innerHTML = STATS.filter((stat) => +state.goals[stat] > 0)
    .map((stat) => {
      const missing = state.goals[stat] - total[stat];
      const short = missing > 0.049;
      const text = short ? "need " + percent(missing) : "met";
      return `<span class="${short ? "miss" : "met"}">${statName(stat)}: ${text}</span>`;
    })
    .join("");
}

function drawSets() {
  const cards = Object.entries(countPieces(state))
    .filter(([, count]) => count > 1)
    .map(
      ([type, count]) => `<div>${shortName(type)}: ${setSize(count)}-piece set effect
      <b>${TOPPINGS[type].stat} ${setBonus(type, count)}%</b></div>`,
    );
  byId("sets").innerHTML = cards.join("") || '<div class="dim">No set effect yet</div>';
}

function drawCompare() {
  const box = byId("diff");
  if (!box) return;
  if (!Object.hasOwn(state.saved, compareName)) {
    box.innerHTML = "";
    return;
  }
  const [tops, tart, bis] = JSON.parse(state.saved[compareName]);
  const before = totals({ tops, tart, bis });
  const after = totals(state);

  const rows = STATS.filter((stat) => Math.abs(after[stat] - before[stat]) > 0.049).map(
    (stat) => {
      const change = after[stat] - before[stat];
      const sign = change > 0 ? "+" : "−";
      return `<div class="stat"><span>${statName(stat)}</span>
      <b class="${change > 0 ? "met" : "miss"}">${percent(before[stat])} → ${percent(after[stat])}
      (${sign}${percent(Math.abs(change))})</b></div>`;
    },
  );
  box.innerHTML = rows.join("") || '<div class="dim">Same totals</div>';
  if (bis.el && state.bis.el && bis.el !== state.bis.el) {
    box.innerHTML += '<div class="dim">The two builds use different elements.</div>';
  }
}

// Everything that changes while a slider moves
function drawBuild() {
  drawStar();
  drawTotals();
  drawSets();
  drawCompare();
}

function goalsPanel() {
  const chosen = STATS.filter((stat) => state.goals[stat] != null);
  const rows = chosen.map((stat) => {
    const i = STATS.indexOf(stat);
    return `<div class="goal"><label for="g-${i}">${statName(stat)}</label>
      <input type="number" min="0" step="0.1" id="g-${i}" data-goal="${stat}"
        value="${state.goals[stat]}" placeholder="0"><span>%</span>
      <button data-removegoal="${stat}" aria-label="Remove ${statName(stat)} goal">✕</button></div>`;
  });
  const others = STATS.filter((stat) => !chosen.includes(stat));
  return `${rows.join("")}
    <select id="addgoal" aria-label="Add a stat goal">
      <option value="">+ Add a stat</option>
      ${others.map((stat) => `<option value="${stat}">${statName(stat)}</option>`).join("")}
    </select>`;
}

function buildsPanel(names) {
  const saves = names.map(
    (name, i) => `
    <div class="card"><b data-name="${i}"></b>
    <button data-load="${i}">Load</button>
    <button data-delete="${i}" aria-label="Delete">✕</button></div>`,
  );
  const compare = `
    <div class="line"><label for="cmp">Compare with</label>
    <select id="cmp" style="flex: 1"></select></div><div id="diff"></div>`;
  return `<input id="name" placeholder="Build name" aria-label="Build name">
    <textarea id="note" rows="2" maxlength="500"
      placeholder="Note (optional)" aria-label="Build note"></textarea>
    <button id="savebtn" class="primary">Save build</button>
    ${saves.join("")}${names.length ? compare : ""}`;
}

function drawGoalsAndSaves() {
  const names = Object.keys(state.saved);
  const tabs = [
    ["goals", "Goals"],
    ["builds", names.length ? `My builds (${names.length})` : "My builds"],
    ["export", "Export"],
  ].map(
    ([id, label]) =>
      `<button class="tool-${id}" data-panel="${id}" aria-expanded="${openPanel === id}">${label}</button>`,
  );
  let body = "";
  if (openPanel === "goals") body = goalsPanel();
  if (openPanel === "builds") body = buildsPanel(names);
  if (openPanel === "export") body = exportPanel();

  byId("extra").innerHTML = `<div class="tools">${tabs.join("")}</div>`;

  // the chosen panel shows in a pop-up window
  const dialog = byId("panel");
  byId("panel-title").textContent = { goals: "Stat goals", builds: "My builds", export: "Export" }[openPanel] ?? "";
  byId("panel-body").innerHTML = body ? `<div class="drawer tool-${openPanel}">${body}</div>` : "";
  if (body && !dialog.open) dialog.showModal();
  if (!body && dialog.open) dialog.close();

  if (openPanel === "export") fillExportPanel(names);
  if (openPanel !== "builds") return;

  // Names and notes are typed by the user, so set them as text, never as HTML
  byId("name").value = state.name;
  byId("note").value = state.note;
  names.forEach((name, i) => (document.querySelector(`[data-name="${i}"]`).textContent = name));
  if (names.length) {
    byId("cmp").add(new Option("Nothing", ""));
    names.forEach((name) => byId("cmp").add(new Option(name, name)));
    byId("cmp").value = names.includes(compareName) ? compareName : "";
    drawCompare();
  }
}
