// The current build, and saving it in this browser.
// Short names inside a build: t = topping type, s = stat, v = value,
// res = Resonant, lv = beascuit level, el = element.
const STORAGE_KEY = "crk-builder-v1";

let state = { tab: 0, sel: 0, ...STARTING_BUILD, name: "", note: "", saved: {} };
let undo = null; // what the Undo message would bring back
let compareName = ""; // saved build being compared
let goalsOpen = false;
let savesOpen = false; // the other two dropdowns
let exportOpen = false;

try {
  Object.assign(state, JSON.parse(localStorage.getItem(STORAGE_KEY)));
} catch (error) {
  // Nothing usable saved yet, so keep the starting build.
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    // Saving is blocked in this browser.
  }
}

// Small helpers used everywhere
const byId = (id) => document.getElementById(id);
const percent = (number) => +number.toFixed(1) + "%";
const shortName = (key) => TOPPINGS[key].name.split(" ").slice(1).join(" ");

function statName(stat) {
  const element = state.bis.el;
  return stat === "Element DMG" && element ? element + " DMG" : stat;
}
