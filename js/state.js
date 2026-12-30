// The build on screen, your saved builds and teams, and saving them in this browser.
// Short names inside a build: t = topping type, s = stat, v = value,
// res = Resonant, lv = beascuit level, el = element.
// state.builds = { id: { name, cookie, note, tops, tart, bis, goals } }
// state.teams  = [{ id, name, mode, slots: [build id or null, x5] }]
// A team only points at builds, so one build can be in many teams.
const STORAGE_KEY = "crk-builder-v2";
const OLD_KEY = "crk-builder-v1"; // read once, never changed, so it stays as a backup
const TEAM_SIZE = 5;

let state = {
  screen: "build", tab: 0, sel: 0, ...structuredClone(STARTING_BUILD),
  note: "", cookie: "", current: "", builds: {}, order: [], teams: [],
  teamMode: GAME_MODES[0], openCookie: null,
};
let undo = null; // what the Undo message would bring back
let compareId = ""; // saved build being compared with the one on screen
let openPanel = ""; // "goals", "name", "slot" or "" for none

// Fills in anything an older build might be missing
function repair(build) {
  const bis = build.bis;
  bis.type ??= "charge";
  bis.el ??= bis.subs.some((sub) => sub.s === "Element DMG") ? "Fire" : "";
  if (!bis.el) {
    bis.subs.filter((sub) => sub.s === "Element DMG").forEach((sub) => Object.assign(sub, { s: "", v: 0 }));
  }
  while (bis.subs.length < 4) bis.subs.push({ s: "", v: 0 });
  build.note ??= "";
  build.cookie ??= "";
  return build;
}

// Turns saves from the old version into builds and teams
function upgrade(old) {
  const { saved = {}, order = [], groups = [], groupOf = {}, name, team, exportTeam, exportMode, modeFilter, ...rest } = old;
  const names = [...order.filter((n) => n in saved), ...Object.keys(saved).filter((n) => !order.includes(n))];
  const ids = new Map(names.map((n, i) => [n, "b" + (i + 1)]));
  const builds = {};
  for (const n of names) {
    const [tops, tart, bis, goals, note = "", cookie = ""] = JSON.parse(saved[n]);
    builds[ids.get(n)] = repair({ name: n, cookie, note, tops, tart, bis, goals });
  }
  const teams = groups.map((group) => {
    const members = names.filter((n) => groupOf[n] === group.id).map((n) => ids.get(n));
    return {
      id: group.id,
      name: group.name,
      mode: group.mode ?? "",
      slots: Array.from({ length: TEAM_SIZE }, (_, i) => members[i] ?? null),
    };
  });
  return { ...rest, builds, order: [...ids.values()], teams, current: ids.get(name) ?? "" };
}

try {
  const now = localStorage.getItem(STORAGE_KEY);
  if (now) Object.assign(state, JSON.parse(now));
  else {
    const old = localStorage.getItem(OLD_KEY);
    if (old) Object.assign(state, upgrade(JSON.parse(old)));
  }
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

// Uses the element of the build on screen, unless you give another one
function statName(stat, element = state.bis.el) {
  return stat === "Element DMG" && element ? element + " DMG" : stat;
}

// Builds and teams
const BUILD_PARTS = ["tops", "tart", "bis", "goals", "note", "cookie"];
const partsOf = (build) => structuredClone(Object.fromEntries(BUILD_PARTS.map((key) => [key, build[key]])));
const isChanged = () => {
  const saved = state.builds[state.current];
  return !saved || JSON.stringify(partsOf(saved)) !== JSON.stringify(partsOf(state));
};
const buildsFor = (cookie) => state.order.filter((id) => state.builds[id].cookie === cookie);
const newId = (letter) => letter + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const cookieLabel = (cookie) => cookie || "No Cookie";

// Everything Undo needs to put back
const snapshot = (message) => ({
  message,
  before: structuredClone(
    Object.fromEntries(
      [...BUILD_PARTS, "current", "builds", "order", "teams"].map((key) => [key, state[key]]),
    ),
  ),
});

function saveBuild(name, asNew) {
  let id = asNew ? "" : state.current;
  undo = id ? snapshot(`Saved over "${state.builds[id].name}"`) : null;
  if (!id) {
    id = newId("b");
    state.order.push(id);
  }
  state.builds[id] = { name: name || state.builds[id]?.name || "Build", ...partsOf(state) };
  state.current = id;
  rememberBuild(id);
  if (state.cookie) {
    state.cookieInfo = { ...state.cookieInfo, [state.cookie]: [state.bis.type, state.bis.el] };
  }
}

function openBuild(id) {
  undo = isChanged() ? snapshot(`Opened "${state.builds[id].name}"`) : null;
  Object.assign(state, partsOf(state.builds[id]), { current: id, screen: "build" });
  rememberBuild(id);
}

// So picking a cookie brings back the build you last used for it
function rememberBuild(id) {
  state.lastBuild = { ...state.lastBuild, [state.builds[id].cookie]: id };
}

// Choosing a cookie on the Build screen opens its saved build, if it has one
function switchCookie(typed) {
  const before = snapshot("");
  const unsaved = isChanged();
  chooseCookie(typed);
  const cookie = state.cookie;
  if (cookie === before.before.cookie) return;
  undo = null;
  const ids = cookie ? buildsFor(cookie) : [];
  if (!ids.length) return;
  const last = state.lastBuild?.[cookie];
  const id = ids.includes(last) ? last : ids.at(-1);
  openBuild(id);
  undo = null;
  if (!unsaved) return;
  // Undo brings the gear back, now under the newly chosen cookie
  Object.assign(before.before, { cookie, current: "" });
  undo = { ...before, message: `Opened "${state.builds[id].name}". Undo keeps your unsaved gear instead` };
}

function deleteBuild(id) {
  const used = state.teams.filter((team) => team.slots.includes(id)).length;
  const teams = used ? ` and removed it from ${used} team${used > 1 ? "s" : ""}` : "";
  undo = snapshot(`Deleted "${state.builds[id].name}"${teams}`);
  delete state.builds[id];
  state.order = state.order.filter((other) => other !== id);
  state.teams.forEach((team) => (team.slots = team.slots.map((slot) => (slot === id ? null : slot))));
  if (state.current === id) state.current = "";
}
