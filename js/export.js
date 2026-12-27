// "Export image", for one cookie or a team: draws builds on a canvas, saves a PNG.
const EXPORT_WIDTH = 720;
const TEAM_SIZE = 5;
let exportUrl = "";
let exportName = "";

// The build on screen
const currentBuild = () => ({ ...state });

// A saved build, with anything older saves are missing
function savedBuild(name) {
  const [tops, tart, bis, goals, note = ""] = JSON.parse(state.saved[name]);
  bis.type ??= "charge";
  bis.el ??= bis.subs.some((sub) => sub.s === "Element DMG") ? "Fire" : "";
  return { name, note, tops, tart, bis, goals };
}

function loadPictures(names) {
  return Promise.all(
    names.map(
      (name) =>
        new Promise((resolve, reject) => {
          const picture = new Image();
          picture.onload = () => resolve([name, picture]);
          picture.onerror = () => reject(new Error("Missing picture: " + name));
          picture.src = IMAGE_DATA[name];
        }),
    ),
  ).then(Object.fromEntries);
}

// Draws one build from top to bottom and returns the height used.
// ends[] remembers where each section finishes, so columns can line up.
function paintExport(ctx, pictures, build, ends) {
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue("--" + name).trim();
  const width = EXPORT_WIDTH;
  const edge = 28;
  const inner = width - edge * 2;
  const total = totals(build);
  let y = edge;
  let section = 0;
  const lineUp = () => {
    ends[section] = Math.max(ends[section] ?? 0, y);
    y = ends[section++];
  };
  const label = (stat) =>
    stat === "Element DMG" && build.bis.el ? build.bis.el + " DMG" : stat;

  const text = (words, x, top, size = 18, fill = color("text"), align = "left") => {
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    ctx.fillText(words, x, top);
  };
  const box = (x, top, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, 14);
    ctx.fill();
  };
  // splits long text into lines that fit
  const wrap = (words, maxWidth, size) => {
    ctx.font = `700 ${size}px system-ui, sans-serif`;
    return words.split("\n").flatMap((paragraph) => {
      const lines = [""];
      for (const piece of paragraph.split(/(\s+)/)) {
        let line = lines[lines.length - 1] + piece;
        if (ctx.measureText(line).width <= maxWidth) lines[lines.length - 1] = line;
        else {
          line = piece.trimStart();
          lines.push("");
          for (const letter of line) {
            if (ctx.measureText(lines[lines.length - 1] + letter).width > maxWidth) lines.push("");
            lines[lines.length - 1] += letter;
          }
        }
      }
      return lines.filter((line, i) => line || i === 0);
    });
  };
  const heading = (words) => {
    text(words, edge, y, 20, color("gold"));
    y += 32;
  };
  const rowLine = (x, top, w) => {
    ctx.fillStyle = color("line");
    ctx.fillRect(x, top, w, 1);
  };

  // name and note
  for (const line of wrap(build.name.trim() || "Untitled build", inner, 30)) {
    text(line, edge, y, 30);
    y += 38;
  }
  lineUp();
  if (build.note.trim()) {
    const lines = wrap(build.note.trim(), inner - 28, 17);
    y += 6;
    box(edge, y, inner, lines.length * 24 + 20, color("box"));
    lines.forEach((line, i) => text(line, edge + 14, y + 12 + i * 24, 17));
    y += lines.length * 24 + 20;
  }
  y += 18;

  lineUp();

  // recommended stats: only the target, without met or missed
  const goals = STATS.filter((stat) => +build.goals[stat] > 0);
  if (goals.length) {
    heading("Recommended");
    for (const stat of goals) {
      text(label(stat), edge, y, 18, color("dim"));
      text(percent(+build.goals[stat]), width - edge, y, 18, color("text"), "right");
      rowLine(edge, y + 26, inner);
      y += 32;
    }
    y += 14;
  }

  lineUp();

  // the star with its toppings
  const tart = build.tart.t;
  const starWidth = 420;
  const scale = starWidth / 1000;
  const starHeight = (tart ? 1034 : 1022) * scale;
  const starX = (width - starWidth) / 2;
  ctx.drawImage(pictures[tart ? "tart-" + tart : "star"], starX, y, starWidth, starHeight);
  build.tops.forEach((top, index) => {
    if (!top.t) return;
    ctx.save();
    ctx.translate(starX, y);
    ctx.scale(scale, scale);
    ctx.transform(...slotMatrix((tart ? TART_SLOTS : EMPTY_SLOTS)[index]));
    ctx.drawImage(pictures[top.t], 0, 0, 150, 221);
    ctx.restore();
  });
  y += starHeight + 8;
  if (tart) {
    const label = `${shortName(tart)} tart: ${TOPPINGS[tart].stat} ${percent(build.tart.v)}`;
    text(label, width / 2, y, 18, color("text"), "center");
    y += 32;
  }

  lineUp();

  // totals in two columns
  const column = (inner - 30) / 2;
  box(edge, y, inner, LEFT_STATS.length * 32 + 16, color("box"));
  [LEFT_STATS, RIGHT_STATS].forEach((stats, side) => {
    const x = edge + 10 + side * (column + 10);
    stats.forEach((stat, i) => {
      const top = y + 14 + i * 32;
      text(label(stat), x, top, 17, color("dim"));
      // recommended stats: orange when below the number, green when met
      const below = +build.goals[stat] - total[stat] > 0.049;
      const value = total[stat] || below ? percent(total[stat]) : "—";
      text(value, x + column, top, 17, color(below ? "warn" : +build.goals[stat] > 0 ? "good" : "text"), "right");
      rowLine(x, top + 24, column);
    });
  });
  y += LEFT_STATS.length * 32 + 30;

  // set effects
  for (const [type, count] of Object.entries(countPieces(build))) {
    if (count < 2) continue;
    text(`${shortName(type)}: ${setSize(count)}-piece set effect`, edge, y, 17, color("dim"));
    text(`${TOPPINGS[type].stat} ${setBonus(type, count)}%`, width - edge, y, 17, color("good"), "right");
    y += 28;
  }

  lineUp();

  // beascuit
  const bis = build.bis;
  if (bis.lv !== "none") {
    y += 16;
    heading("Beascuit");
    const [atk, hp] = BEASCUIT_LEVELS[bis.lv];
    const picture = pictures["bis-" + bis.type];
    const pictureHeight = (110 * picture.height) / picture.width;
    ctx.drawImage(picture, edge, y, 110, pictureHeight);
    const title = bis.type[0].toUpperCase() + bis.type.slice(1);
    const x = edge + 130;
    wrap(`Legendary ${bis.el} ${title} Beascuit`, inner - 130, 20).forEach((line, i) => text(line, x, y + 16 + i * 26, 20));
    text(`Level ${bis.lv}   ATK ${atk}%   HP ${hp}%`, x, y + 70, 18, color("good"));
    y += Math.max(pictureHeight, 100) + 10;
    const rollColors = { "c-gray": "#fff", "c-green": "#7be36a", "c-blue": color("blue"), "c-purple": color("purple"), "c-orange": "#ffa63d" };
    for (const sub of bis.subs) {
      if (!sub.s) continue;
      box(edge, y, inner, 36, color("teal"));
      text(label(sub.s), edge + 14, y + 9, 18);
      text(percent(sub.v), width - edge - 14, y + 9, 18, rollColors[rollColor(sub.s, sub.v)], "right");
      y += 42;
    }
  }

  lineUp();
  y += 14;
  text("Fan-made. Game art © Devsisters.", width / 2, y, 13, color("dim"), "center");
  return y + 20 + edge;
}

// Draws the builds side by side and shows the result
async function showExport(builds, filename) {
  const used = builds.flatMap((build) => [
    build.tart.t ? "tart-" + build.tart.t : "star",
    "bis-" + build.bis.type,
    ...build.tops.filter((top) => top.t).map((top) => top.t),
  ]);
  const pictures = await loadPictures([...new Set(used)]);

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const ends = [];
  const paintAll = () =>
    builds.map((build, i) => {
      ctx.save();
      ctx.translate(i * EXPORT_WIDTH, 0);
      const height = paintExport(ctx, pictures, build, ends);
      ctx.restore();
      return height;
    });

  // first pass only measures, second pass draws
  canvas.width = EXPORT_WIDTH * builds.length;
  canvas.height = 10;
  paintAll();
  const height = Math.ceil(Math.max(...paintAll()));
  canvas.height = height;
  const css = getComputedStyle(document.documentElement);
  ctx.fillStyle = css.getPropertyValue("--panel").trim();
  ctx.fillRect(0, 0, canvas.width, height);
  ctx.fillStyle = css.getPropertyValue("--edge").trim();
  for (let i = 1; i < builds.length; i++) ctx.fillRect(i * EXPORT_WIDTH - 1, 20, 2, height - 40);
  paintAll();

  exportName = filename;
  exportUrl = canvas.toDataURL("image/png");
  byId("export-picture").src = exportUrl;
  byId("export-hint").textContent = "You can also right-click or long-press the image to save it.";
  byId("export").style.width = builds.length > 1 ? "96vw" : "";
  byId("export").showModal();
}

function exportImage() {
  const safeName = state.name.trim().replace(/[^\p{L}\p{N} _-]/gu, "");
  return showExport([currentBuild()], safeName || "cookie build");
}

// The Export panel: one cookie, or a team of saved builds
function exportPanel() {
  const team = state.exportMode === "team";
  const rows = Array.from(
    { length: TEAM_SIZE },
    (_, i) => `<div class="slotpick"><b>${i + 1}</b><select id="team-${i}" data-team="${i}"
      aria-label="Cookie ${i + 1}"></select></div>`,
  );
  const chosen = chosenTeam();
  const source = team && state.groups?.length
    ? '<select id="teamsource" aria-label="Which team"></select>'
    : "";
  const list = chosen ? '<div id="teamlist" class="dim"></div>' : rows.join("");
  return `<div class="switch" role="group" aria-label="What to export">
      <button class="one" data-mode="one" aria-pressed="${!team}">This cookie</button>
      <button class="team" data-mode="team" aria-pressed="${team}">Team</button>
    </div>
    ${source}
    ${team ? list : '<div class="dim">Exports the build on screen.</div>'}
    <button id="exportbtn" class="${team ? "team" : "one"}">Create image</button>`;
}

// Build names are typed by the user, so they are added as text
function fillExportPanel(names) {
  if (state.exportMode !== "team") return;
  state.team ??= [];
  const chosen = chosenTeam();
  const source = byId("teamsource");
  if (source) {
    source.add(new Option("Pick builds myself", ""));
    for (const group of state.groups) source.add(new Option(groupLabel(group), group.id));
    source.value = chosen?.id ?? "";
  }
  if (chosen) {
    byId("teamlist").textContent = pickedTeam().join(", ") || "This team has no builds yet.";
  }
  for (let i = 0; !chosen && i < TEAM_SIZE; i++) {
    const select = byId("team-" + i);
    select.add(new Option("Empty", ""));
    names.forEach((name) => select.add(new Option(name, name)));
    select.value = names.includes(state.team[i]) ? state.team[i] : "";
  }
  byId("exportbtn").disabled = !pickedTeam().length;
  if (!names.length) {
    byId("exportbtn").insertAdjacentHTML("beforebegin", '<div class="dim">Save a build in My builds first.</div>');
  }
}

// The saved team picked for export, if it still exists
const chosenTeam = () => state.groups?.find((group) => group.id === state.exportTeam);

const pickedTeam = () => {
  const chosen = chosenTeam();
  if (chosen) return membersOf(chosen.id);
  return (state.team ?? []).filter((name) => name && Object.hasOwn(state.saved, name));
};

function runExport() {
  if (state.exportMode !== "team") return exportImage();
  const names = pickedTeam();
  const chosen = chosenTeam();
  const filename = chosen?.name.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "cookie team";
  if (names.length) return showExport(names.map(savedBuild), filename);
}

async function downloadImage() {
  const filename = exportName + ".png";
  try {
    // inside a Claude artifact, saving goes through Claude
    const downloads = await window.claude?.use?.("downloads");
    if (downloads) {
      const data = await (await fetch(exportUrl)).blob();
      await downloads.save({ filename, data });
      return;
    }
    const link = document.createElement("a");
    link.href = exportUrl;
    link.download = filename;
    link.click();
  } catch (error) {
    byId("export-hint").textContent = "Couldn't download. Right-click or long-press the image to save it.";
  }
}
