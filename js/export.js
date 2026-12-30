// "Export image", for one cookie or a team: draws builds on a canvas, saves a PNG.
const EXPORT_WIDTH = 720;
let exportUrl = "";
let exportName = "";

// The build on screen
const currentBuild = () => ({ ...state, name: state.builds[state.current]?.name ?? "" });

// Loads pictures from img/. Soulstones and treasures are .png, gear is .webp.
// Not every cookie or element has one, so a missing picture is just left out.
// The page must be served from a website, or the browser blocks saving the image.
function loadPictures(names) {
  return Promise.all(
    names.map(
      (name) =>
        new Promise((resolve) => {
          const picture = new Image();
          picture.onload = () => resolve([name, picture]);
          picture.onerror = () => resolve([name, undefined]);
          const isPng = /^(cookie_soulstones|treasures)\//.test(name);
          picture.src = isPng ? `img/${name}.png` : `img/gear/${name}.webp`;
        }),
    ),
  ).then(Object.fromEntries);
}

// splits long text into lines that fit
function wrapText(ctx, words, maxWidth, size) {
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
  const label = (stat) => statName(stat, build.bis.el);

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
  const wrap = (words, maxWidth, size) => wrapText(ctx, words, maxWidth, size);
  const heading = (words) => {
    text(words, edge, y, 20, color("gold"));
    y += 32;
  };
  const rowLine = (x, top, w) => {
    ctx.fillStyle = color("line");
    ctx.fillRect(x, top, w, 1);
  };

  // name and note
  const face = pictures[cookieIcon(build.cookie ?? "")];
  const titleX = face ? edge + 84 : edge;
  const titleTop = y;
  if (face) ctx.drawImage(face, edge, y, 72, (72 * face.height) / face.width);
  for (const line of wrap(build.cookie || build.name || "Untitled Build", width - edge - titleX, 30)) {
    text(line, titleX, y, 30);
    y += 38;
  }
  if (build.cookie && build.name) {
    text(build.name, titleX, y, 18, color("dim"));
    y += 28;
  }
  if (face) y = Math.max(y, titleTop + (72 * face.height) / face.width);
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
  const goals = STATS.filter((stat) => new StatGoal(build, stat).isSet);
  if (goals.length) {
    heading("Recommended");
    for (const stat of goals) {
      text(label(stat), edge, y, 18, color("dim"));
      text(new StatGoal(build, stat).range, width - edge, y, 18, color("text"), "right");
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
      // recommended stats: orange when outside the range, green when met
      const goal = new StatGoal(build, stat);
      const missed = goal.isSet && !goal.check(total[stat]).met;
      const value = total[stat] || missed ? percent(total[stat]) : "—";
      text(value, x + column, top, 17, color(missed ? "warn" : goal.isSet ? "good" : "text"), "right");
      rowLine(x, top + 24, column);
    });
  });
  y += LEFT_STATS.length * 32 + 30;

  // set effects
  for (const [type, count] of Object.entries(countPieces(build))) {
    if (count < 2) continue;
    text(`${shortName(type)}: ${setSize(count)}-Piece Set Effect`, edge, y, 17, color("dim"));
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
    const picture =
      pictures[`bis-${bis.type}-${bis.el.toLowerCase()}`] ?? pictures["bis-" + bis.type];
    const pictureHeight = (110 * picture.height) / picture.width;
    ctx.drawImage(picture, edge, y, 110, pictureHeight);
    const x = edge + 130;
    wrap(beascuitName(bis.type, bis.el), inner - 130, 20).forEach((line, i) => text(line, x, y + 16 + i * 26, 20));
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

const EXTRAS_HEIGHT = 190;

// One row under a team: the leader, then the treasures, as icons with names
function paintExtras(ctx, pictures, extras, width, top, color) {
  const column = Math.min(200, (width - 56) / extras.length);
  const start = (width - column * extras.length) / 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  extras.forEach(({ title, name, picture, isLeader }, i) => {
    const center = start + column * (i + 0.5);
    const write = (words, y, size, fill) => {
      ctx.font = `700 ${size}px system-ui, sans-serif`;
      ctx.fillStyle = fill;
      ctx.fillText(words, center, y);
    };
    write(title, top, 15, color(isLeader ? "gold" : "dim"));
    ctx.fillStyle = color("box");
    ctx.beginPath();
    ctx.roundRect(center - 42, top + 24, 84, 84, 14);
    ctx.fill();
    const image = pictures[picture];
    if (image) {
      // fit inside the box without stretching
      const scale = 76 / Math.max(image.width, image.height);
      const [w, h] = [image.width * scale, image.height * scale];
      ctx.drawImage(image, center - w / 2, top + 66 - h / 2, w, h);
    } else write(initials(cookieSlug(name)), top + 54, 24, color("dim"));
    wrapText(ctx, name, column - 12, 15).forEach((line, row) => write(line, top + 116 + row * 19, 15, color("text")));
  });
}

// Draws the builds side by side and shows the result
// extras are the team leader and treasures, drawn under the builds
async function showExport(builds, filename, extras = []) {
  const used = builds.flatMap((build) => [
    build.tart.t ? "tart-" + build.tart.t : "star",
    "bis-" + build.bis.type,
    `bis-${build.bis.type}-${build.bis.el.toLowerCase()}`,
    cookieIcon(build.cookie ?? ""),
    ...build.tops.filter((top) => top.t).map((top) => top.t),
  ]);
  used.push(...extras.map((extra) => extra.picture));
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
  const total = height + (extras.length ? EXTRAS_HEIGHT : 0);
  canvas.height = total;
  const css = getComputedStyle(document.documentElement);
  ctx.fillStyle = css.getPropertyValue("--panel").trim();
  ctx.fillRect(0, 0, canvas.width, total);
  ctx.fillStyle = css.getPropertyValue("--edge").trim();
  for (let i = 1; i < builds.length; i++) ctx.fillRect(i * EXPORT_WIDTH - 1, 20, 2, height - 40);
  paintAll();

  const color = (name) => css.getPropertyValue("--" + name).trim();
  if (extras.length) paintExtras(ctx, pictures, extras, canvas.width, height, color);

  exportName = filename;
  exportUrl = canvas.toDataURL("image/png");
  byId("export-picture").src = exportUrl;
  byId("export-hint").textContent = "You can also right-click or long-press the image to save it.";
  byId("export").style.width = builds.length > 1 ? "96vw" : "";
  byId("export").showModal();
}

const safeFile = (text) => text.replace(/[^\p{L}\p{N} _-]/gu, "").trim();

function exportImage() {
  return showExport([currentBuild()], safeFile(state.cookie) || "cookie build");
}

// A saved build, as it was saved
function exportBuild(id) {
  const build = state.builds[id];
  return showExport([{ ...build }], safeFile(`${build.cookie} ${build.name}`) || "cookie build");
}

function exportTeam(team) {
  const builds = team.slots.filter(Boolean).map((id) => ({ ...state.builds[id] }));
  const rules = new Team(team);
  const leader = rules.leader(state.builds);
  const extras = [
    ...(leader ? [{ title: "Team Leader", name: leader, picture: cookieIcon(leader), isLeader: true }] : []),
    ...rules.treasures.filter(Boolean).map((name) =>
      ({ title: "Treasure", name, picture: "treasures/" + treasureSlug(name) })),
  ];
  if (builds.length) return showExport(builds, safeFile(team.name) || "cookie team", extras);
}

// Downloads whatever is at url. Used for images and share files.
async function saveFile(filename, url) {
  // inside a Claude artifact, saving goes through Claude
  const downloads = await window.claude?.use?.("downloads");
  if (downloads) {
    const data = await (await fetch(url)).blob();
    await downloads.save({ filename, data });
    return;
  }
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
}

async function downloadImage() {
  try {
    await saveFile(exportName + ".png", exportUrl);
  } catch (error) {
    byId("export-hint").textContent = "Couldn't download. Right-click or long-press the image to save it.";
  }
}
