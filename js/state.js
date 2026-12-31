// The build on screen, your saved builds and teams, and saving them in this browser.
// Short names inside a build: t = topping type, s = stat, v = value,
// res = Resonant, lv = beascuit level, el = element.
// state.builds = { id: { name, cookie, note, tops, tart, bis, goals, maxGoals } }
// state.teams  = [{ id, name, mode, slots: [build id or null, x5] }]
// A team only points at builds, so one build can be in many teams.
const STORAGE_KEY = "crk-builder-v2";
const OLD_KEY = "crk-builder-v1"; // read once, never changed, so it stays as a backup
const TEAM_SIZE = 5;

let state = {
  screen: "build", tab: 0, sel: 0, ...structuredClone(STARTING_BUILD),
  note: "", cookie: "", current: "", builds: {}, order: [], teams: [],
  teamMode: GAME_MODES[0], openCookie: null,
  backupHiddenAt: 0, // when the backup bar was last closed or used
  backedUp: "", // fingerprint of what the last backup held
};
let compareId = ""; // saved build being compared with the one on screen
let openPanel = ""; // "goals", "name", "slot", "share", "notice" or "" for none
let notice = ""; // the words in the notice pop-up
let sharing = null; // what the Share pop-up is for: { title, image, file }

// Fills in anything an older build might be missing
function repair(build) {
  const bis = build.bis;
  bis.type ??= "charge";
  bis.el ??= bis.subs.some((sub) => sub.s === "Element DMG") ? "Fire" : "";
  if (!bis.el) {
    bis.subs.filter((sub) => sub.s === "Element DMG").forEach((sub) => Object.assign(sub, { s: "", v: 0 }));
  }
  while (bis.subs.length < 4) bis.subs.push({ s: "", v: 0 });
  build.maxGoals ??= {};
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
// saved builds need the same fill-ins, or they look changed when opened
Object.values(state.builds).forEach(repair);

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
const BUILD_PARTS = ["tops", "tart", "bis", "goals", "maxGoals", "note", "cookie"];
const partsOf = (build) => structuredClone(Object.fromEntries(BUILD_PARTS.map((key) => [key, build[key]])));
const isChanged = () => {
  const saved = state.builds[state.current];
  return !saved || JSON.stringify(partsOf(saved)) !== JSON.stringify(partsOf(state));
};
const buildsFor = (cookie) => state.order.filter((id) => state.builds[id].cookie === cookie);
// "Arena (2)" -> "Arena"
const baseName = (name) => name.replace(/ \(\d+\)$/, "");
// The name itself, or the first "Name (2)", "Name (3)"... that isn't taken
function freeName(name, taken) {
  let free = name;
  for (let i = 2; taken.includes(free); i++) free = `${baseName(name).slice(0, 34)} (${i})`;
  return free;
}
const newId = (letter) => letter + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const cookieLabel = (cookie) => cookie || "No Cookie";
