// Changes to your builds that Undo cares about. Each action sets up its own Undo,
// and only this class can touch the Undo memory.
class BuildStore {
  #data;
  #undo = null; // what the Undo message would bring back

  constructor(data) {
    this.#data = data;
  }

  // the Undo message, or "" when there is nothing to undo
  get message() {
    return this.#undo?.message ?? "";
  }

  undo() {
    if (this.#undo) Object.assign(this.#data, this.#undo.before);
    this.#undo = null;
  }

  // call after a change that Undo shouldn't wipe out
  forget() {
    this.#undo = null;
  }

  // Saves the build on screen, over the current one or as a new one
  save(name, asNew) {
    const data = this.#data;
    let id = asNew ? "" : data.current;
    this.#undo = id ? this.#snapshot(`Saved over "${data.builds[id].name}"`) : null;
    if (!id) {
      id = newId("b");
      data.order.push(id);
    }
    data.builds[id] = { name: name || data.builds[id]?.name || "Build", ...partsOf(data) };
    data.current = id;
    this.#remember(id);
    if (data.cookie) {
      data.cookieInfo = { ...data.cookieInfo, [data.cookie]: [data.bis.type, data.bis.el] };
    }
  }

  // Adds what a share file holds. Never overwrites anything.
  // Returns false when you already had all of it.
  import({ type, builds, team, teams = team ? [team] : [] }) {
    const data = this.#data;
    const before = this.#snapshot("");
    let added = 0;
    const ids = builds.map((build) => {
      if (!build) return null; // skipped while reading a backup
      const same = this.#findSame(build);
      if (same) return same;
      const id = newId("b");
      const taken = buildsFor(build.cookie).map((other) => data.builds[other].name);
      data.builds[id] = { ...build, name: freeName(build.name, taken) };
      data.order.push(id);
      added++;
      return id;
    });
    const newTeams = teams.map((each) => this.#addTeam(each, ids)).filter(Boolean);
    if (!added && !newTeams.length) return false;

    const parts = [];
    if (added) parts.push(`${added} build${added > 1 ? "s" : ""}`);
    if (newTeams.length === 1) parts.push(`team "${newTeams[0].name || "Unnamed Team"}"`);
    else if (newTeams.length) parts.push(`${newTeams.length} teams`);
    this.#undo = { ...before, message: "Imported " + parts.join(" and ") };
    // show what arrived
    if (team) Object.assign(data, { screen: "teams", teamMode: team.mode });
    else if (type === "backup") Object.assign(data, { screen: "cookies", openCookie: null, backupHiddenAt: Date.now() });
    else Object.assign(data, { screen: "cookies", openCookie: builds[0].cookie });
    return true;
  }

  // Puts a saved build on the Build screen
  open(id) {
    const data = this.#data;
    this.#undo = isChanged() ? this.#snapshot(`Opened "${data.builds[id].name}"`) : null;
    Object.assign(data, partsOf(data.builds[id]), { current: id, screen: "build" });
    this.#remember(id);
  }

  delete(id) {
    const data = this.#data;
    const teams = data.teams.map((team) => new Team(team)).filter((team) => team.has(id));
    const used = teams.length;
    const note = used ? ` and removed it from ${used} team${used > 1 ? "s" : ""}` : "";
    this.#undo = this.#snapshot(`Deleted "${data.builds[id].name}"${note}`);
    delete data.builds[id];
    data.order = data.order.filter((other) => other !== id);
    teams.forEach((team) => team.removeBuild(id));
    if (data.current === id) data.current = "";
  }

  // Puts a fresh build on the Build screen, for this cookie if given
  startNew(cookie) {
    const data = this.#data;
    this.#undo = isChanged() ? this.#snapshot("Started a new build") : null;
    Object.assign(data, structuredClone(STARTING_BUILD), { current: "", cookie: "", note: "" });
    repair(data);
    if (cookie) chooseCookie(cookie);
    data.screen = "build";
  }

  // Choosing a cookie on the Build screen opens its saved build, if it has one
  switchCookie(typed) {
    const data = this.#data;
    const before = this.#snapshot("");
    const unsaved = isChanged();
    chooseCookie(typed);
    const cookie = data.cookie;
    if (cookie === before.before.cookie) return;
    this.#undo = null;
    const ids = cookie ? buildsFor(cookie) : [];
    if (!ids.length) return;
    const last = data.lastBuild?.[cookie];
    const id = ids.includes(last) ? last : ids.at(-1);
    this.open(id);
    this.#undo = null;
    if (!unsaved) return;
    // Undo brings the gear back, now under the newly chosen cookie
    Object.assign(before.before, { cookie, current: "" });
    this.#undo = { ...before, message: `Opened "${data.builds[id].name}". Undo keeps your unsaved gear instead` };
  }

  deleteTeam(team) {
    this.#undo = this.#snapshot(`Deleted "${team.name || "Unnamed Team"}", builds kept`);
    this.#data.teams = this.#data.teams.filter((other) => other !== team);
  }

  removeFromTeam(team, slot) {
    this.#undo = this.#snapshot("Removed from team");
    new Team(team).remove(slot);
  }

  // A build you already have that matches, even if it was renamed to "Name (2)"
  #findSame(build) {
    const look = ({ name, ...parts }) => JSON.stringify([baseName(name), cleanBuild({ ...parts, name: "" })]);
    const wanted = look(build);
    return buildsFor(build.cookie).find((id) => {
      try {
        return look(this.#data.builds[id]) === wanted;
      } catch (error) {
        return false; // an unusual save just doesn't match
      }
    });
  }

  // Returns the new team, or null when the same one is already there
  #addTeam({ name, mode, slots, leader, treasures }, ids) {
    const data = this.#data;
    const filled = slots.map((slot) => (slot === null ? null : ids[slot]));
    const inMode = data.teams.filter((team) => team.mode === mode);
    const exists = inMode.some(
      (team) => baseName(team.name) === baseName(name) && team.slots.join() === filled.join()
        && new Team(team).leader(data.builds) === leader
        && new Team(team).treasures.filter(Boolean).join() === treasures.filter(Boolean).join(),
    );
    if (exists) return null;
    const team = { id: newId("t"), name: freeName(name, inMode.map((other) => other.name)), mode, slots: filled, leader, treasures };
    data.teams.push(team);
    return team;
  }

  // Everything Undo needs to put back
  #snapshot(message) {
    const keys = [...BUILD_PARTS, "current", "builds", "order", "teams"];
    return { message, before: structuredClone(Object.fromEntries(keys.map((key) => [key, this.#data[key]]))) };
  }

  // So picking a cookie brings back the build you last used for it
  #remember(id) {
    const data = this.#data;
    data.lastBuild = { ...data.lastBuild, [data.builds[id].cookie]: id };
  }
}

const store = new BuildStore(state);
