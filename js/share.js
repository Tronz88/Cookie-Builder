// Sharing builds and teams as .json files.
// { app, version, type: "build" | "team" | "backup", builds: [...], team?, teams? }
// A backup holds every build and team.
// A team's slots are positions in builds, or null for an empty slot.
const SHARE_APP = "crk-builder";
const SHARE_VERSION = 1;
const SHARE_LIMIT = 200_000; // bytes, far more than a full team needs
const BACKUP_LIMIT = 10_000_000; // a backup can hold hundreds of builds

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// Stops the import when something in the file is off
function need(ok) {
  if (!ok) throw new Error("bad share file");
}

const cleanText = (value, max) => {
  need(typeof value === "string");
  return value.trim().slice(0, max);
};

// Goals keep the order of STATS, so two equal builds always look the same
function cleanGoals(goals = {}) {
  need(isObject(goals) && Object.keys(goals).every((stat) => STATS.includes(stat)));
  return Object.fromEntries(STATS.filter((stat) => stat in goals).map((stat) => {
    need(goals[stat] === "" || Number.isFinite(goals[stat]));
    return [stat, goals[stat]];
  }));
}

// A checked copy of one build. Files can be edited by anyone, and some of these
// values end up in HTML, so only known parts are copied over.
function cleanBuild(build) {
  need(isObject(build) && Array.isArray(build.tops) && build.tops.length === 5);
  const { tart, bis } = build;
  need(isObject(tart) && isObject(bis));
  const tops = build.tops.map((top) => new Topping(top).clean());
  return {
    name: cleanText(build.name, 40) || "Build",
    cookie: cleanText(build.cookie, 60),
    note: cleanText(build.note ?? "", 500),
    tops,
    tart: new Tart(tart).clean(),
    bis: new Beascuit(bis).clean(),
    goals: cleanGoals(build.goals),
    maxGoals: cleanGoals(build.maxGoals),
  };
}

function cleanTeam(team, builds) {
  need(isObject(team) && Array.isArray(team.slots) && team.slots.length === TEAM_SIZE);
  need(team.mode === "" || GAME_MODES.includes(team.mode));
  const used = team.slots.filter((slot) => slot !== null);
  need(used.every((slot) => Number.isInteger(slot) && builds[slot]));
  // a cookie can only be in a team once
  const cookies = used.map((slot) => builds[slot].cookie).filter(Boolean);
  need(new Set(cookies).size === cookies.length);
  // leader and treasures are optional, so older files still import
  const leader = team.leader ?? "";
  need(leader === "" || (TEAM_LEADERS.includes(leader) && cookies.includes(leader)));
  const treasures = team.treasures ?? [];
  need(Array.isArray(treasures) && treasures.length <= TREASURE_SLOTS);
  need(treasures.every((name) => name === "" || ALL_TREASURES.includes(name)));
  const picked = treasures.filter(Boolean);
  need(new Set(picked).size === picked.length);
  return { name: cleanText(team.name, 40), mode: team.mode, slots: [...team.slots], leader, treasures: [...treasures] };
}

// Turns the text of a file into { type, builds, team }, or throws
function readShareFile(text) {
  const file = JSON.parse(text);
  need(isObject(file) && file.app === SHARE_APP && file.version === SHARE_VERSION);
  if (file.type === "backup") return readBackup(file);
  need(text.length <= SHARE_LIMIT);
  need(file.type === "build" || file.type === "team");
  need(Array.isArray(file.builds) && file.builds.length >= 1 && file.builds.length <= TEAM_SIZE);
  const builds = file.builds.map(cleanBuild);
  return { type: file.type, builds, team: file.type === "team" ? cleanTeam(file.team, builds) : null };
}

// One odd build or team shouldn't block the rest of a backup, so it is skipped
function readBackup({ builds, teams }) {
  need(Array.isArray(builds) && Array.isArray(teams));
  let skipped = 0;
  const attempt = (read) => {
    try {
      return read();
    } catch (error) {
      skipped++;
      return null;
    }
  };
  // a bad build stays as null, so team slots still point to the right places
  const cleanBuilds = builds.map((build) => attempt(() => cleanBuild(build)));
  need(cleanBuilds.some(Boolean));
  const cleanTeams = teams.map((team) => attempt(() => {
    need(isObject(team) && Array.isArray(team.slots));
    const slots = team.slots.map((slot) => (cleanBuilds[slot] === null ? null : slot));
    return cleanTeam({ ...team, slots }, cleanBuilds);
  })).filter(Boolean);
  return { type: "backup", builds: cleanBuilds, teams: cleanTeams, skipped };
}

/* ---- Export ---- */
// Builds go out without your ids, under their saved names
const sharedBuild = (id) => ({ name: state.builds[id].name, ...partsOf(state.builds[id]) });

async function saveShareFile(words, contents) {
  const file = { app: SHARE_APP, version: SHARE_VERSION, ...contents };
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
  const filename = words.map((word) => cookieSlug(word)).filter(Boolean).join("-") + ".json";
  try {
    await saveFile(filename, url);
    return true;
  } catch (error) {
    showNotice("Couldn't download the file.");
    return false;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

function shareBuild(id) {
  const { cookie, name } = state.builds[id];
  saveShareFile(["build", cookie, name], { type: "build", builds: [sharedBuild(id)] });
}

// A team as written to a file. ids is the order of the builds in that file.
const sharedTeam = (team, ids) => ({
  name: team.name, mode: team.mode,
  leader: new Team(team).leader(state.builds), treasures: new Team(team).treasures,
  slots: team.slots.map((id) => (id ? ids.indexOf(id) : null)),
});

function shareTeam(team) {
  const ids = team.slots.filter(Boolean);
  saveShareFile(["team", team.name], {
    type: "team",
    team: sharedTeam(team, ids),
    builds: ids.map(sharedBuild),
  });
}

// Everything a backup holds
const backupContents = () => ({
  type: "backup",
  builds: state.order.map(sharedBuild),
  teams: state.teams.map((team) => sharedTeam(team, state.order)),
});

// A short stand-in for the contents, to tell whether they changed
const fingerprint = (contents) =>
  String([...JSON.stringify(contents)].reduce((hash, letter) => (Math.imul(hash, 31) + letter.charCodeAt(0)) | 0, 0));

async function backUp() {
  const today = new Date().toLocaleDateString("en-CA"); // 2026-01-31, in your time zone
  const contents = backupContents();
  if (!(await saveShareFile(["backup", today], contents))) return;
  Object.assign(state, { backupHiddenAt: Date.now(), backedUp: fingerprint(contents) });
  render();
}

/* ---- The Export pop-up ---- */
// A build and a team offer the same things, so one pop-up handles both
const buildShare = (id) => ({
  title: `Export ${state.builds[id].name}`,
  image: () => exportBuild(id),
  file: () => shareBuild(id),
});
const teamShare = (team) => ({
  title: `Export ${team.name || "Unnamed Team"}`,
  image: () => exportTeam(team),
  file: () => shareTeam(team),
});

function askShare(what) {
  sharing = what;
  openPanel = "share";
}

/* ---- Import ---- */
function showNotice(text) {
  notice = text;
  openPanel = "notice";
  render();
}

async function importFile(file) {
  let shared;
  try {
    need(file.size <= BACKUP_LIMIT);
    shared = readShareFile(await file.text());
  } catch (error) {
    showNotice("That file couldn't be imported. It isn't a valid build, team or backup file.");
    return;
  }
  const added = store.import(shared);
  if (shared.skipped) showNotice(`${shared.skipped} damaged item(s) in that backup were skipped.`);
  else if (added) render();
  else showNotice("You already have everything in that file.");
}

// Opens the device's file chooser
function chooseImport() {
  const input = make("input", { type: "file", accept: ".json,application/json" });
  input.onchange = () => input.files[0] && importFile(input.files[0]);
  input.click();
}
