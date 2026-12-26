// Taps, sliders and startup.
const TABS = ["Toppings", "Tarts", "Beascuits"];
const emptySub = () => ({ s: "", v: 0 });
const copyOf = (object) => ({ ...object });

// Fills in anything an older saved build might be missing
function repairBuild() {
  const bis = state.bis;
  bis.type ??= "charge";
  bis.el ??= bis.subs.some((sub) => sub.s === "Element DMG") ? "Fire" : "";
  if (!bis.el) {
    bis.subs
      .filter((sub) => sub.s === "Element DMG")
      .forEach((sub) => Object.assign(sub, emptySub()));
  }
  while (bis.subs.length < 4) bis.subs.push(emptySub());
  if (!TABS[state.tab]) state.tab = 0;
  if (!state.tops[state.sel]) state.sel = 0;
}

function drawUndo() {
  byId("toast").innerHTML = undo
    ? '<span></span><button id="undobtn">Undo</button><button id="dismiss" aria-label="Dismiss">✕</button>'
    : "";
  if (undo) byId("toast").firstChild.textContent = undo.message;
}

// Redraw the whole page, then save
function render() {
  repairBuild();
  byId("tabs").innerHTML = TABS.map(
    (name, i) =>
      `<button role="tab" id="tab${i}" data-tab="${i}" aria-selected="${state.tab === i}">${name}</button>`,
  ).join("");
  byId("view").innerHTML = [toppingsTab, tartTab, beascuitTab][state.tab]();
  drawBuild();
  drawGoalsAndSaves();
  drawUndo();
  save();
}

// Finds the substat a control belongs to
function findSub(key) {
  const [kind, first, second] = key.split("-");
  return kind === "t" ? state.tops[first].subs[second] : state.bis.subs[first];
}

function rangesFor(key) {
  if (key.startsWith("b")) return BEASCUIT_RANGES;
  return state.tops[key.split("-")[1]].res ? RESONANT_RANGES : TOPPING_RANGES;
}

// While dragging a slider or typing a goal
document.addEventListener("input", (event) => {
  const input = event.target;
  if (input.type === "range") {
    const key = input.dataset.key;
    const value = +input.value;
    const target = key === "tart" ? state.tart : findSub(key);
    target.v = value;
    const output = byId(key + "-out");
    output.textContent = percent(value);
    if (key.startsWith("b")) output.className = rollColor(target.s, value);
  } else if (input.dataset.goal) {
    state.goals[input.dataset.goal] = input.value === "" ? undefined : +input.value;
  } else {
    return;
  }
  drawBuild();
  save();
});

// Dropdowns and the Resonant checkbox
document.addEventListener("change", (event) => {
  const input = event.target;
  const top = state.tops[state.sel];
  if (input.id === "res") {
    top.res = input.checked;
    const ranges = top.res ? RESONANT_RANGES : TOPPING_RANGES;
    for (const sub of top.subs) {
      if (!ranges[sub.s]) Object.assign(sub, emptySub());
      else sub.v = Math.min(ranges[sub.s][1], Math.max(ranges[sub.s][0], sub.v));
    }
  } else if (input.id === "cmp") compareName = input.value;
  else if (input.id === "lv") state.bis.lv = input.value;
  else if (input.id === "btype") state.bis.type = input.value;
  else if (input.id === "bel") state.bis.el = input.value;
  else if (input.tagName === "SELECT") {
    const sub = findSub(input.dataset.key);
    sub.s = input.value;
    sub.v = input.value ? rangesFor(input.dataset.key)[input.value][1] : 0;
  } else return;
  render();
});

function saveBuild() {
  const names = Object.keys(state.saved);
  const name = byId("name").value.trim() || "Build " + (names.length + 1);
  undo =
    name in state.saved
      ? { message: `Replaced "${name}"`, saved: copyOf(state.saved) }
      : null;
  state.saved[name] = JSON.stringify([state.tops, state.tart, state.bis, state.goals]);
}

function deleteBuild(name) {
  undo = { message: `Deleted "${name}"`, saved: copyOf(state.saved) };
  delete state.saved[name];
}

// Every button and star slot
document.addEventListener("click", (event) => {
  const button = event.target.closest("button, [data-slot]");
  if (!button) return;
  const data = button.dataset;
  const names = Object.keys(state.saved);

  if (data.step) {
    const input = button.parentNode.querySelector("input");
    input.value = (+input.value + data.step * 0.1).toFixed(1);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }

  if (data.tab) state.tab = +data.tab;
  else if (data.slot) {
    state.tab = 0;
    state.sel = +data.slot;
  } else if (data.pick === "topping") state.tops[state.sel].t = data.type;
  else if (data.pick === "tart") {
    state.tart.t = data.type;
    if (data.type) state.tart.v = TOPPINGS[data.type].tartRoll[1];
  } else if (button.id === "copy") {
    const type = state.tops[state.sel].t;
    state.tops.forEach((top) => (top.t = type));
  } else if (button.id === "savebtn") saveBuild();
  else if (data.delete) deleteBuild(names[data.delete]);
  else if (data.load) {
    [state.tops, state.tart, state.bis, state.goals] = JSON.parse(
      state.saved[names[data.load]],
    );
  } else if (button.id === "undobtn") {
    state.saved = undo.saved;
    undo = null;
  } else if (button.id === "dismiss") undo = null;
  render();
});

// Enter or Space on a focused star slot
document.addEventListener("keydown", (event) => {
  const slot = event.target.closest?.("g[data-slot]");
  if (!slot || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  slot.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  document.querySelector(`g[data-slot="${state.sel}"]`)?.focus();
});

render();
