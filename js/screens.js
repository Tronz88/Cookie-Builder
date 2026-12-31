// The screen tabs, the Build header, My Cookies, Teams and the pop-ups.
// Everything you type is added as text, never as HTML.
const SCREENS = [["build", "Build"], ["cookies", "My Cookies"], ["teams", "Teams"]];
let nameFor = "new"; // what the name pop-up is for: "new" or a build id
let picking = null; // { team, slot, cookie, change }
let cookieSearch = ""; // what is typed in the My Cookies search box
let choosing = null; // what the icon picker is for: { title, names, value, taken, face, pick }

// Makes an element: make("button", { class: "x", onclick }, "Text")
function make(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on")) element[key] = value;
    else if (value !== false && value != null) element.setAttribute(key, value === true ? "" : value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== false));
  return element;
}
// A button that does something, then redraws
const action = (label, run, props = {}) =>
  make("button", { type: "button", ...props, onclick: () => { run(); render(); } }, label);

const empty = (words, label, run) =>
  make("div", { class: "empty" }, words, label ? action(label, run, { class: "primary" }) : null);

function drawScreens() {
  byId("screens").replaceChildren(
    ...SCREENS.map(([id, label]) =>
      action(label, () => { state.screen = id; state.openCookie = null; }, {
        "aria-current": state.screen === id ? "page" : false,
      }),
    ),
  );
  SCREENS.forEach(([id]) => (byId("screen-" + id).hidden = state.screen !== id));
}

/* ---- Backup bar ---- */
// Shows while there is something not backed up. Closing it or backing up hides
// it for BACKUP_QUIET, and it stays away until something changes after a backup.
const BACKUP_QUIET = 24 * 60 * 60 * 1000; // 1 day
function drawBackupBar() {
  const bar = byId("backupbar");
  bar.hidden = !state.order.length
    || Date.now() - state.backupHiddenAt < BACKUP_QUIET
    || state.backedUp === fingerprint(backupContents());
  if (bar.hidden) return bar.replaceChildren();
  bar.replaceChildren(
    make("p", {}, "Your builds are saved only in this browser. Clearing browsing data erases them."),
    action("Back Up Now", backUp),
    action("✕", () => (state.backupHiddenAt = Date.now()), { "aria-label": "Close backup reminder" }),
  );
}

/* ---- Build screen header ---- */
function askName(target) {
  nameFor = target;
  openPanel = "name";
}

function drawHeader() {
  const saved = state.builds[state.current];
  const status = !saved ? "Not Saved" : isChanged() ? "Unsaved Changes" : "Saved";
  const ids = state.cookie ? buildsFor(state.cookie) : [];
  const list = ids.length
    ? make("div", { class: "saves" },
        make("small", { class: "dim" }, "Saved Builds"),
        ids.map((id) =>
          action(state.builds[id].name, () => { if (id !== state.current) store.open(id); }, {
            "aria-pressed": String(id === state.current),
          })))
    : "";
  byId("buildhead").replaceChildren(
    make("div", { class: "title" },
      `${cookieLabel(state.cookie)} · ${saved ? saved.name : "New Build"}`,
      make("div", { class: status === "Saved" ? "met" : "miss" }, status),
    ),
    action("Save", () => (saved ? store.save() : askName("new")), { class: "primary" }),
    saved ? action("Save As New", () => askName("new")) : "",
    list,
  );
}

/* ---- Cookie tiles, used by My Cookies and the team pop-up ---- */
// Every cookie you have a saved build for, listed once, A to Z
const savedCookies = () => [...new Set(state.order.map((id) => state.builds[id].cookie))].sort();

// A square with the cookie's picture and name. Anything extra goes under the name.
function cookieTile(cookie, onTap, ...extra) {
  const tile = action("", onTap, { class: "tile" });
  tile.append(cookieFace(cookie || "?"), cookieLabel(cookie), ...extra);
  return tile;
}

const importButton = () => make("button", { type: "button", class: "wide import", onclick: chooseImport }, "Import File");

/* ---- My Cookies ---- */
// A search box and grid of cookie tiles. Typing only hides tiles,
// so the box keeps focus because nothing is redrawn.
function searchableGrid(cookies, toTile, {
  placeholder = "Search your cookies", text = cookieSearch, remember = (typed) => (cookieSearch = typed),
} = {}) {
  const tiles = cookies.map(toTile);
  const none = make("div", { class: "empty" }, "Nothing matches that name.");
  const input = make("input", {
    type: "search", class: "wide search", value: text,
    placeholder, "aria-label": placeholder,
  });
  const filter = () => {
    remember(input.value);
    // same rule as the cookie picker: capitals, accents and "cookie" don't matter
    const wanted = cookieSlug(input.value);
    tiles.forEach((tile, i) => (tile.hidden = !cookieSlug(cookieLabel(cookies[i])).includes(wanted)));
    none.hidden = tiles.some((tile) => !tile.hidden);
  };
  input.oninput = filter;
  filter();
  return [input, make("div", { class: "grid" }, tiles), none];
}

function drawCookies() {
  const box = byId("screen-cookies");
  if (state.openCookie !== null && !buildsFor(state.openCookie).length) state.openCookie = null;

  if (state.openCookie === null) {
    const cookies = savedCookies();
    const toTile = (cookie) => {
      const count = buildsFor(cookie).length;
      return cookieTile(cookie, () => (state.openCookie = cookie),
        make("small", { class: "dim" }, `${count} build${count > 1 ? "s" : ""}`));
    };
    box.replaceChildren(
      make("h2", { class: "screen-title" }, "My Cookies"),
      importButton(),
      cookies.length ? action("Back Up All", backUp, { class: "wide import" }) : "",
      ...(cookies.length
        ? searchableGrid(cookies, toTile)
        : [empty("No saved builds yet. Make one on the Build screen, then press Save.",
            "Go to Build", () => (state.screen = "build"))]),
    );
    return;
  }

  const cookie = state.openCookie;
  const items = buildsFor(cookie).map((id) => {
    const build = state.builds[id];
    const teams = state.teams.filter((team) => new Team(team).has(id)).map((team) => team.name || "Unnamed Team");
    const diff = make("div");
    if (compareId === id) {
      diff.innerHTML = '<div class="dim">From this saved build to the one on the Build screen:</div>' + compareRows(build);
    }
    return make("div", { class: "item" },
      make("b", {}, build.name),
      build.note ? make("div", { class: "dim" }, build.note) : "",
      make("div", { class: "dim" }, teams.length ? "In: " + teams.join(", ") : "Not in a team"),
      make("div", { class: "actions" },
        action("Open", () => store.open(id), { class: "primary" }),
        action("Compare", () => (compareId = compareId === id ? "" : id), { "aria-pressed": String(compareId === id) }),
        action("Rename", () => askName(id)),
        action("Export", () => askShare(buildShare(id))),
        action("Delete", () => store.delete(id), { class: "danger" }),
      ),
      diff,
    );
  });
  box.replaceChildren(
    make("div", { class: "head" },
      action("← Back", () => (state.openCookie = null)),
      cookieFace(cookie || "?"),
      make("h2", {}, cookieLabel(cookie)),
      action("+ New Build", () => store.startNew(cookie)),
    ),
    ...items,
  );
}

/* ---- Teams ---- */
function addTeam() {
  store.forget();
  const count = state.teams.filter((team) => team.mode === state.teamMode).length;
  state.teams.push({
    id: newId("t"), name: "Team " + (count + 1), mode: state.teamMode,
    slots: Array(TEAM_SIZE).fill(null),
  });
}

function pickSlot(team, slot) {
  picking = { team: team.id, slot, cookie: null, change: !team.slots[slot] };
  openPanel = "slot";
}

// Swaps a team with the one above or below it in the same mode
function moveTeam(team, step) {
  const shown = state.teams.filter((other) => other.mode === team.mode);
  const other = shown[shown.indexOf(team) + step];
  if (!other) return;
  store.forget();
  const a = state.teams.indexOf(team);
  const b = state.teams.indexOf(other);
  [state.teams[a], state.teams[b]] = [state.teams[b], state.teams[a]];
}

// The icons beside the game mode: the team leader, then the treasures
function teamIcons(team) {
  const rules = new Team(team);
  const icon = (label, face, choice) =>
    action("", () => {
      choosing = choice;
      openPanel = "choose";
    }, { class: face ? "icon" : "icon none", title: label, "aria-label": label });
  const withFace = (button, face) => (face && button.append(face), button);

  const choices = rules.leaderChoices(state.builds);
  const leader = rules.leader(state.builds);
  const leaderLabel = leader ? `${leader} is the team leader` : "Choose a team leader";
  const leaderFace = leader && cookieFace(leader);
  // hidden when no cookie in this team can lead
  const leaderIcon = choices.length
    ? withFace(icon(leaderLabel, leaderFace, {
        title: "Team Leader", names: choices, value: leader, taken: [], face: cookieFace,
        pick: (cookie) => rules.setLeader(cookie),
      }), leaderFace)
    : null;

  const chosen = rules.treasures;
  const treasureIcons = chosen.map((name, i) => {
    const face = name ? treasureFace(name) : "+";
    return withFace(icon(name || `Choose treasure ${i + 1}`, name, {
      title: `Treasure ${i + 1}`, names: ALL_TREASURES, value: name, taken: chosen, face: treasureFace,
      pick: (picked) => rules.setTreasure(i, picked),
    }), face);
  });
  return make("div", { class: "team-icons" }, leaderIcon, treasureIcons);
}

// The picker behind those icons. Leader and treasures only differ in what they pass in.
function choosePanel() {
  const { names, value, taken, face, pick } = choosing;
  const choose = (name) => () => {
    pick(name);
    store.forget();
    openPanel = "";
  };
  const toTile = (name) => {
    const tile = action("", choose(name), {
      class: "tile", "aria-pressed": String(name === value),
      disabled: name !== value && taken.includes(name), // no treasure twice
    });
    tile.append(face(name), name);
    return tile;
  };
  return make("div", {},
    value ? action("Remove", choose(""), { class: "wide danger" }) : null,
    searchableGrid(names, toTile, { placeholder: "Search", text: "", remember: () => {} }));
}

function teamCard(team, position, total) {
  const leader = new Team(team).leader(state.builds);
  const slots = team.slots.map((id, i) => {
    const build = state.builds[id];
    const tile = action("", () => pickSlot(team, i), {
      class: build ? (leader && build.cookie === leader ? "tile leader" : "tile") : "tile none",
      "aria-label": build ? `Slot ${i + 1}: ${cookieLabel(build.cookie)}, ${build.name}` : `Add a cookie to slot ${i + 1}`,
    });
    if (build) {
      tile.append(cookieFace(build.cookie || "?"), cookieLabel(build.cookie).replace(/ Cookie\b/, ""),
        make("small", { class: "dim" }, build.name));
    } else tile.append("+");
    return tile;
  });
  const name = make("input", { value: team.name, maxlength: 40, "aria-label": "Team name" });
  name.oninput = () => { team.name = name.value; store.forget(); save(); };
  const mode = make("select", { "aria-label": "Game mode" },
    ["", ...GAME_MODES].map((m) => make("option", { value: m, selected: m === team.mode }, m || "No Game Mode")));
  mode.onchange = () => { team.mode = state.teamMode = mode.value; store.forget(); render(); };
  const count = new Team(team).count;
  return make("div", { class: "item" },
    make("div", { class: "team-top" }, name, mode, teamIcons(team)),
    make("div", { class: "slots" }, slots),
    make("div", { class: "actions" },
      action("Export", () => askShare(teamShare(team)), { disabled: !count }),
      action("↑", () => moveTeam(team, -1), { disabled: position === 0, "aria-label": "Move team up" }),
      action("↓", () => moveTeam(team, 1), { disabled: position === total - 1, "aria-label": "Move team down" }),
      action("Delete Team", () => {
        store.deleteTeam(team);
      }, { class: "danger" }),
    ),
  );
}

function drawTeams() {
  const modes = [...GAME_MODES];
  if (state.teams.some((team) => !team.mode)) modes.push("");
  if (!modes.includes(state.teamMode)) state.teamMode = modes[0];
  const chips = modes.map((mode) => {
    const count = state.teams.filter((team) => team.mode === mode).length;
    return action(`${mode || "No Game Mode"}${count ? ` (${count})` : ""}`, () => (state.teamMode = mode),
      { "aria-pressed": String(mode === state.teamMode) });
  });
  const shown = state.teams.filter((team) => team.mode === state.teamMode);
  const label = state.teamMode || "this list";
  byId("screen-teams").replaceChildren(
    make("h2", { class: "screen-title" }, "Teams"),
    make("div", { class: "chips" }, chips),
    importButton(),
    ...(shown.length
      ? [...shown.map((team, i) => teamCard(team, i, shown.length)), action("+ New Team", addTeam, { class: "wide" })]
      : [empty(`No teams for ${label} yet.`, "+ New Team", addTeam)]),
  );
}

/* ---- Pop-ups ---- */
function namePanel() {
  const renaming = state.builds[nameFor];
  const cookie = renaming ? renaming.cookie : state.cookie;
  const suggestion = renaming?.name ?? "Build " + (buildsFor(cookie).length + 1);
  const input = make("input", { class: "wide", value: suggestion, maxlength: 40, "aria-label": "Build name" });
  const form = make("form", {},
    make("div", { class: "dim" }, `${cookieLabel(cookie)}. A short name works well, like Arena or MGEV.`),
    input,
    !renaming && !cookie ? make("div", { class: "miss" }, "Tip: choose a cookie first, so this is filed under it.") : "",
    make("button", { class: "primary wide" }, renaming ? "Rename" : "Save Build"),
  );
  form.onsubmit = (event) => {
    event.preventDefault();
    const name = input.value.trim() || suggestion;
    if (renaming) {
      renaming.name = name;
      store.forget();
    }
    else store.save(name, true);
    openPanel = "";
    render();
  };
  return form;
}

function slotPanel() {
  const team = state.teams.find((other) => other.id === picking.team);
  const { slot } = picking;
  const build = state.builds[team.slots[slot]];
  const rules = new Team(team);
  const done = () => (openPanel = "");

  if (build && !picking.change) {
    const swap = (to) => () => {
      store.forget();
      rules.swap(slot, to);
      done();
    };
    return make("div", {},
      make("div", { class: "item" }, make("b", {}, cookieLabel(build.cookie)), make("div", { class: "dim" }, build.name)),
      action("Open in Builder", () => { store.open(team.slots[slot]); done(); }, { class: "primary wide" }),
      action("Change Cookie or Build", () => (picking.change = true), { class: "wide" }),
      slot > 0 ? action("Move Left", swap(slot - 1), { class: "wide" }) : "",
      slot < TEAM_SIZE - 1 ? action("Move Right", swap(slot + 1), { class: "wide" }) : "",
      action("Remove From Team", () => { store.removeFromTeam(team, slot); done(); }, { class: "wide danger" }),
    );
  }

  const place = (id) => { store.forget(); rules.place(slot, id); done(); };
  if (picking.cookie === null) {
    const taken = rules.cookiesOutside(slot, state.builds);
    const cookies = savedCookies().filter((cookie) => !cookie || !taken.includes(cookie));
    if (!cookies.length) {
      return empty("No cookies to add. Save a build for another cookie first.", "Make a Build",
        () => { done(); store.startNew(""); });
    }
    const tiles = cookies.map((cookie) =>
      cookieTile(cookie, () => {
        const builds = buildsFor(cookie);
        if (builds.length === 1) place(builds[0]);
        else picking.cookie = cookie;
      }));
    return make("div", {}, make("div", { class: "dim" }, "Choose a cookie."), make("div", { class: "grid" }, tiles));
  }

  return make("div", {},
    action("← Back", () => (picking.cookie = null)),
    make("div", { class: "dim" }, `Which ${cookieLabel(picking.cookie)} build?`),
    buildsFor(picking.cookie).map((id) => action(state.builds[id].name, () => place(id), { class: "wide" })),
  );
}

// Every pop-up has a title() and a body(), so drawPanel treats them all the same
const PANELS = {
  goals: {
    title: () => "Stat Goals",
    body: () => {
      const box = make("div", { class: "drawer tool-goals" });
      box.innerHTML = goalsPanel();
      return box;
    },
  },
  name: {
    title: () => (state.builds[nameFor] ? "Rename Build" : "Save Build"),
    body: namePanel,
  },
  share: {
    title: () => sharing.title,
    body: () => {
      const choice = (label, run) => action(label, () => { openPanel = ""; run(); });
      return make("div", { class: "line" }, choice("Image", sharing.image), choice("JSON", sharing.file));
    },
  },
  notice: {
    title: () => "Import and Export",
    body: () => make("p", {}, notice),
  },
  choose: {
    title: () => choosing.title,
    body: choosePanel,
  },
  slot: {
    title: () => `Slot ${picking.slot + 1}`,
    body: slotPanel,
  },
};

function drawPanel() {
  const panel = PANELS[openPanel];
  byId("panel-title").textContent = panel ? panel.title() : "";
  byId("panel-body").replaceChildren(...(panel ? [panel.body()] : []));
  // a choice inside the pop-up may have just closed it
  const dialog = byId("panel");
  if (openPanel && !dialog.open) dialog.showModal();
  if (!openPanel && dialog.open) dialog.close();
}
