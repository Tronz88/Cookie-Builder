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
  // the message has to sit inside an open pop-up, or it can't be tapped
  (openPanel ? byId("panel") : document.querySelector("main")).append(byId("toast"));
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
  } else if (input.id === "name" || input.id === "note") {
    state[input.id] = input.value;
    save();
    return;
  } else if (input.dataset.gname) {
    renameGroup(input.dataset.gname, input.value);
    return;
  } else if (input.dataset.goal) {
    state.goals[input.dataset.goal] = input.value === "" ? "" : +input.value;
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
  } else if (input.dataset.move) {
    const i = input.dataset.move;
    moveToGroup(buildOrder()[i], input.value);
    return;
  } else if (input.dataset.gname) return;
  else if (input.id === "cmp") compareName = input.value;
  else if (input.id === "addgoal") {
    state.goals[input.value] = "";
    render();
    byId("g-" + STATS.indexOf(input.value)).focus();
    return;
  }
  else if (input.id === "teamsource") state.exportTeam = input.value;
  else if (input.dataset.team) {
    state.team[input.dataset.team] = input.value;
  }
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
  const name = state.name.trim() || "Build " + (names.length + 1);
  undo =
    name in state.saved
      ? snapshot(`Replaced "${name}"`)
      : null;
  const build = [state.tops, state.tart, state.bis, state.goals, state.note];
  state.saved[name] = JSON.stringify(build);
  state.name = name;
}

function deleteBuild(name) {
  undo = snapshot(`Deleted "${name}"`);
  delete state.saved[name];
  delete state.groupOf[name];
}

// Every button and star slot
document.addEventListener("click", (event) => {
  const button = event.target.closest("button, [data-slot]");
  if (!button) return;
  const data = button.dataset;
  const names = buildOrder();

  // the export window doesn't change the build, so no redraw
  if (button.id === "exportbtn") return runExport();
  if (button.id === "download") return downloadImage();
  if (data.close === "export") return byId("export").close();

  if (data.step) {
    const input = button.parentNode.querySelector("input");
    input.value = (+input.value + data.step * 0.1).toFixed(1);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }

  if (data.grip || data.bgrip || data.ggrip) return; // dragging is handled in drag.js and groups.js
  if (data.panel) openPanel = data.panel;
  else if (data.close) openPanel = "";
  else if (data.mode) state.exportMode = data.mode;
  else if (data.removegoal) delete state.goals[data.removegoal];
  else if (data.tab) state.tab = +data.tab;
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
  else if (button.id === "addgroup") addGroup();
  else if (data.toggle) return toggleGroup(data.toggle);
  else if (data.delgroup) deleteGroup(data.delgroup);
  else if (data.delete) deleteBuild(names[data.delete]);
  else if (data.load) {
    const name = names[data.load];
    const [tops, tart, bis, goals, note = ""] = JSON.parse(state.saved[name]);
    Object.assign(state, { tops, tart, bis, goals, note, name });
    openPanel = ""; // close, so the loaded build is visible
  } else if (button.id === "undobtn") {
    restore(undo);
    undo = null;
  } else if (button.id === "dismiss") undo = null;
  render();
});

// The Esc key closes a pop-up without a click, so catch that too
byId("panel").addEventListener("close", () => {
  if (!openPanel) return;
  openPanel = "";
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
