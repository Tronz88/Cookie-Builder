// Right side: the Toppings, Tarts and Beascuits tabs.
function option(value, label, selected, disabled) {
  return `<option value="${value}" ${value === selected ? "selected" : ""}
    ${disabled ? "disabled" : ""}>${label}</option>`;
}

const icon = (type) => (type ? `<img class="icon" src="img/${type}.webp" alt="">` : "");

// A slider with − and + buttons
function slider(id, key, range, value, label) {
  return `<div class="step">
    <button data-step="-1" aria-label="Lower by 0.1">−</button>
    <input type="range" id="${id}" data-key="${key}" min="${range[0]}" max="${range[1]}"
      step="0.1" value="${value}" aria-label="${label}">
    <button data-step="1" aria-label="Raise by 0.1">+</button></div>`;
}

// Grid of topping pictures
function picker(kind, selected) {
  const buttons = ["", ...Object.keys(TOPPINGS)].map((type) => {
    const inside = type
      ? `${icon(type)}${shortName(type)}<small>${TOPPINGS[type].stat}</small>`
      : "Empty";
    return `<button data-pick="${kind}" data-type="${type}"
      aria-pressed="${type === selected}">${inside}</button>`;
  });
  return `<div class="pick">${buttons.join("")}</div>`;
}

// Beascuit number color, based on how high the roll is
function rollColor(stat, value) {
  const [low, high] = BEASCUIT_RANGES[stat];
  const position = (value - low) / (high - low);
  if (value >= high - 0.1 - 1e-9) return "c-orange"; // max, or 0.1 under it
  if (position >= COLOR_START.purple) return "c-purple";
  if (position >= COLOR_START.blue) return "c-blue";
  if (position >= COLOR_START.green) return "c-green";
  return "c-gray";
}

// One substat row. key is "t-slot-row" for toppings, "b-row" for beascuits
function substatRow(key, sub, ranges, taken) {
  const range = ranges[sub.s];
  const options = Object.entries(ranges).map(([stat, [low, high]]) =>
    option(stat, `${statName(stat)} (${low}–${high}%)`, sub.s, taken.includes(stat)),
  );
  const color = key.startsWith("b") && range ? rollColor(sub.s, sub.v) : "";

  return `<div class="roll" data-row="${key}"><div class="r1">
      <button class="grip" data-grip="${key}"
        aria-label="Move substat. Drag, or press the up and down arrows">⠿</button>
      <select data-key="${key}" aria-label="Substat">
        ${option("", "No Substat", sub.s)}${options.join("")}</select>
      ${range ? `<output id="${key}-out" class="${color}">${percent(sub.v)}</output>` : ""}
    </div>
    ${range ? slider(key + "-range", key, range, sub.v, statName(sub.s) + " roll") : ""}
  </div>`;
}

function toppingsTab() {
  const top = state.tops[state.sel];
  const ranges = top.res ? RESONANT_RANGES : TOPPING_RANGES;
  let html = `<div class="field">${icon(top.t)}<span>Slot ${state.sel + 1}</span>
    <label><input type="checkbox" id="res" ${top.res ? "checked" : ""}> Resonant</label></div>
    ${picker("topping", top.t)}`;
  if (!top.t) return html + '<p class="dim">Pick a topping type for this slot.</p>';

  html += `<div class="dim">Main stat: ${TOPPINGS[top.t].stat} +${TOPPINGS[top.t].main}%</div>`;
  top.subs.forEach((sub, row) => {
    const taken = top.subs.filter((other) => other !== sub).map((other) => other.s);
    html += substatRow(`t-${state.sel}-${row}`, sub, ranges, taken);
  });
  return (
    html +
    `<div class="field" style="margin: 10px 0 0">
    <button id="copy">Copy This Type to All 5 Slots</button></div>`
  );
}

function tartTab() {
  const { t: type, v: value } = state.tart;
  const html = `<div class="field">${icon(type)}<span>Epic Tart</span></div>
    ${picker("tart", type)}`;
  if (!type) return html + '<p class="dim">Pick a tart type.</p>';

  const [low, high] = TOPPINGS[type].tartRoll;
  return (
    html +
    `<div class="roll"><div class="r1">
    <span style="flex: 1">${TOPPINGS[type].stat} (${low}–${high}%)</span>
    <output id="tart-out">${percent(value)}</output></div>
    ${slider("tart-range", "tart", [low, high], value, "Tart roll")}</div>`
  );
}

function beascuitTab() {
  const { lv: level, type, el: element, subs } = state.bis;
  const types = BEASCUIT_TYPES.map((name) => option(name.toLowerCase(), `${name} (${BEASCUIT_FLAVORS[name.toLowerCase()]})`, type));
  const elements = ELEMENTS.map((name) => option(name, name, element));
  const levels = [
    ["none", "No Beascuit"],
    ["20", "Level 20"],
    ["30", "Level 30"],
  ].map(([value, label]) => option(value, label, level));

  const html = `
    <div class="field"><label for="btype">Type</label>
      <select id="btype">${types.join("")}</select></div>
    <div class="field"><label for="bel">Element</label>
      <select id="bel">${option("", "None", element)}${elements.join("")}</select></div>
    <div class="field"><label for="lv">Level</label>
      <select id="lv">${levels.join("")}</select></div>`;
  if (level === "none") {
    return (
      html +
      `<div class="mains"><span></span>
      <img src="img/bis-base.webp" alt=""><span></span></div>`
    );
  }

  // Element DMG only appears once an element is chosen
  const ranges = { ...BEASCUIT_RANGES };
  if (!element) delete ranges["Element DMG"];

  const [atk, hp] = BEASCUIT_LEVELS[level];
  const art = element ? `bis-${type}-${element.toLowerCase()}` : `bis-${type}`;
  const tint = ELEMENT_INFO[element]?.[1] ?? "";
  return (
    html +
    `
    <div class="mains"><div>ATK<b>${atk}%</b></div>
      <img src="img/${art}.webp" alt=""
        onerror="this.onerror=null;this.src='img/bis-${type}.webp'"><div>HP<b>${hp}%</b></div></div>
    <div class="bname" style="color: ${tint}">${beascuitName(type, element)}</div>
    ${subs.map((sub, row) => substatRow(`b-${row}`, sub, ranges, [])).join("")}`
  );
}
