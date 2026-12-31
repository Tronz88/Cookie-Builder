// Taps, sliders and startup.
// Every tab has a name and a render() that returns its HTML
const TABS = [
  { name: "Toppings", render: toppingsTab },
  { name: "Tarts", render: tartTab },
  { name: "Beascuits", render: beascuitTab },
];

function drawUndo() {
  // the message has to sit inside an open pop-up, or it can't be tapped
  (openPanel ? byId("panel") : document.querySelector("main")).append(byId("toast"));
  byId("toast").innerHTML = store.message
    ? '<span></span><button id="undobtn">Undo</button><button id="dismiss" aria-label="Dismiss">✕</button>'
    : "";
  if (store.message) byId("toast").firstChild.textContent = store.message;
}

// A newer edit retires the Undo message, so Undo can't wipe that edit
function forgetUndo() {
  if (!store.message) return;
  store.forget();
  drawUndo();
}

// Redraw the whole page, then save
function render() {
  if (!TABS[state.tab]) state.tab = 0;
  if (!state.tops[state.sel]) state.sel = 0;
  repair(state);
  drawBackupBar();
  drawScreens();
  byId("tabs").innerHTML = TABS.map(
    ({ name }, i) =>
      `<button role="tab" id="tab${i}" data-tab="${i}" aria-selected="${state.tab === i}">${name}</button>`,
  ).join("");
  byId("view").innerHTML = TABS[state.tab].render();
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

// Which piece of gear a control belongs to
function pieceFor(key) {
  return key.startsWith("b")
    ? new Beascuit(state.bis)
    : new Topping(state.tops[key.split("-")[1]]);
}

// While dragging a slider or typing a goal
document.addEventListener("input", (event) => {
  const input = event.target;
  if (input.type === "range" || input.id === "note" || input.dataset.goal || input.dataset.maxgoal) forgetUndo();
  if (input.type === "range") {
    const key = input.dataset.key;
    const value = +input.value;
    const target = key === "tart" ? state.tart : findSub(key);
    target.v = value;
    const output = byId(key + "-out");
    output.textContent = percent(value);
    if (key !== "tart") output.className = pieceFor(key).colorFor(target.s, value);
  } else if (input.id === "note") {
    state.note = input.value;
    drawHeader();
    save();
    return;
  } else if (input.dataset.goal) {
    state.goals[input.dataset.goal] = input.value === "" ? "" : +input.value;
  } else if (input.dataset.maxgoal) {
    // an empty box removes the maximum, so an untouched build stays "Saved"
    if (input.value === "") delete state.maxGoals[input.dataset.maxgoal];
    else state.maxGoals[input.dataset.maxgoal] = +input.value;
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
    new Topping(top).setResonant(input.checked);
  } else if (input.id === "addgoal") {
    state.goals[input.value] = "";
    render();
    byId("g-" + STATS.indexOf(input.value)).focus();
    return;
  }
  else if (input.id === "cookie") store.switchCookie(input.value);
  else if (input.id === "lv") state.bis.lv = input.value;
  else if (input.id === "btype") state.bis.type = input.value;
  else if (input.id === "bel") state.bis.el = input.value;
  else if (input.tagName === "SELECT") {
    const sub = findSub(input.dataset.key);
    sub.s = input.value;
    sub.v = input.value ? pieceFor(input.dataset.key).ranges[input.value][1] : 0;
  } else return;
  render();
});

// What each button on the Build screen does, found by its id or its data- name.
// Return false when the page doesn't need to be redrawn.
const CLICKS = {
  exportbtn: () => {
    exportImage();
    return false;
  },
  download: () => {
    downloadImage();
    return false;
  },
  close: ({ close }) => {
    if (close !== "export") return void (openPanel = "");
    byId("export").close(); // doesn't change the build
    return false;
  },
  // the - and + buttons beside a slider
  step: ({ step }, button) => {
    const input = button.parentNode.querySelector("input");
    input.value = (+input.value + step * 0.1).toFixed(1);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return false;
  },
  panel: ({ panel }) => {
    openPanel = panel;
  },
  tab: ({ tab }) => {
    state.tab = +tab;
  },
  slot: ({ slot }) => {
    state.tab = 0;
    state.sel = +slot;
  },
  pick: ({ pick, type }) => {
    store.forget();
    if (pick === "topping") state.tops[state.sel].t = type;
    else {
      state.tart.t = type;
      if (type) state.tart.v = TOPPINGS[type].tartRoll[1];
    }
  },
  removegoal: ({ removegoal }) => {
    store.forget();
    delete state.goals[removegoal];
    delete state.maxGoals[removegoal];
  },
  copy: () => {
    store.forget();
    const type = state.tops[state.sel].t;
    state.tops.forEach((top) => (top.t = type));
  },
  undobtn: () => store.undo(),
  dismiss: () => store.forget(),
};

// Buttons made in js/screens.js have their own onclick, so they are skipped here.
// Dragging the grip is handled in js/drag.js.
document.addEventListener("click", (event) => {
  const button = event.target.closest("button, [data-slot]");
  if (!button || button.onclick || button.form) return;
  const name = Object.hasOwn(CLICKS, button.id)
    ? button.id
    : Object.keys(CLICKS).find((key) => key in button.dataset);
  if (!name) return;
  if (CLICKS[name](button.dataset, button) !== false) render();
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
