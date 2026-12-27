// Taps, sliders and startup.
const TABS = ["Toppings", "Tarts", "Beascuits"];
const emptySub = () => ({ s: "", v: 0 });

function drawUndo() {
  // the message has to sit inside an open pop-up, or it can't be tapped
  (openPanel ? byId("panel") : document.querySelector("main")).append(byId("toast"));
  byId("toast").innerHTML = undo
    ? '<span></span><button id="undobtn">Undo</button><button id="dismiss" aria-label="Dismiss">✕</button>'
    : "";
  if (undo) byId("toast").firstChild.textContent = undo.message;
}

// A newer edit retires the Undo message, so Undo can't wipe that edit
function forgetUndo() {
  if (!undo) return;
  undo = null;
  drawUndo();
}

// Redraw the whole page, then save
function render() {
  if (!TABS[state.tab]) state.tab = 0;
  if (!state.tops[state.sel]) state.sel = 0;
  repair(state);
  drawScreens();
  byId("tabs").innerHTML = TABS.map(
    (name, i) =>
      `<button role="tab" id="tab${i}" data-tab="${i}" aria-selected="${state.tab === i}">${name}</button>`,
  ).join("");
  byId("view").innerHTML = [toppingsTab, tartTab, beascuitTab][state.tab]();
  drawCookie();
  drawBuild();
  byId("note").value = state.note;
  byId("extra").innerHTML = `<div class="tools">
    <button data-panel="goals">Goals</button>
    <button id="exportbtn">Export Image</button></div>`;
  if (state.screen === "cookies") drawCookies();
  if (state.screen === "teams") drawTeams();
  drawPanel();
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
  if (input.type === "range" || input.id === "note" || input.dataset.goal) forgetUndo();
  if (input.type === "range") {
    const key = input.dataset.key;
    const value = +input.value;
    const target = key === "tart" ? state.tart : findSub(key);
    target.v = value;
    const output = byId(key + "-out");
    output.textContent = percent(value);
    if (key.startsWith("b")) output.className = rollColor(target.s, value);
  } else if (input.id === "note") {
    state.note = input.value;
    drawHeader();
    save();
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
  // switching cookie makes its own Undo message
  if (["res", "addgoal", "lv", "btype", "bel"].includes(input.id) || input.dataset.key) forgetUndo();
  if (input.id === "res") {
    top.res = input.checked;
    const ranges = top.res ? RESONANT_RANGES : TOPPING_RANGES;
    for (const sub of top.subs) {
      if (!ranges[sub.s]) Object.assign(sub, emptySub());
      else sub.v = Math.min(ranges[sub.s][1], Math.max(ranges[sub.s][0], sub.v));
    }
  } else if (input.id === "addgoal") {
    state.goals[input.value] = "";
    render();
    byId("g-" + STATS.indexOf(input.value)).focus();
    return;
  }
  else if (input.id === "cookie") switchCookie(input.value);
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

// Buttons on the Build screen. Buttons made in js/screens.js have their own onclick.
document.addEventListener("click", (event) => {
  const button = event.target.closest("button, [data-slot]");
  if (!button || button.onclick || button.form) return;
  const data = button.dataset;

  // the export window doesn't change the build, so no redraw
  if (button.id === "exportbtn") return exportImage();
  if (button.id === "download") return downloadImage();
  if (data.close === "export") return byId("export").close();

  if (data.step) {
    const input = button.parentNode.querySelector("input");
    input.value = (+input.value + data.step * 0.1).toFixed(1);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }

  if (data.grip) return; // dragging is handled in js/drag.js
  if (data.removegoal || data.pick || button.id === "copy") undo = null;
  if (data.panel) openPanel = data.panel;
  else if (data.close) openPanel = "";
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
  } else if (button.id === "undobtn") {
    Object.assign(state, undo.before);
    undo = null;
  } else if (button.id === "dismiss") undo = null;
  else return;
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
