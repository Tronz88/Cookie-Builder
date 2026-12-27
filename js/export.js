// "Export image": draws the build on a canvas and saves it as a PNG.
const EXPORT_WIDTH = 720;
let exportUrl = "";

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

// Draws everything from top to bottom and returns the height used
function paintExport(ctx, pictures) {
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue("--" + name).trim();
  const width = EXPORT_WIDTH;
  const edge = 28;
  const inner = width - edge * 2;
  const total = totals(state);
  let y = edge;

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
  for (const line of wrap(state.name.trim() || "Untitled build", inner, 30)) {
    text(line, edge, y, 30);
    y += 38;
  }
  if (state.note.trim()) {
    const lines = wrap(state.note.trim(), inner - 28, 17);
    y += 6;
    box(edge, y, inner, lines.length * 24 + 20, color("box"));
    lines.forEach((line, i) => text(line, edge + 14, y + 12 + i * 24, 17));
    y += lines.length * 24 + 20;
  }
  y += 18;

  // recommended stats: only the target, without met or missed
  const goals = STATS.filter((stat) => +state.goals[stat] > 0);
  if (goals.length) {
    heading("Recommended");
    for (const stat of goals) {
      text(statName(stat), edge, y, 18, color("dim"));
      text(percent(+state.goals[stat]), width - edge, y, 18, color("text"), "right");
      rowLine(edge, y + 26, inner);
      y += 32;
    }
    y += 14;
  }

  // the star with its toppings
  const tart = state.tart.t;
  const starWidth = 420;
  const scale = starWidth / 1000;
  const starHeight = (tart ? 1034 : 1022) * scale;
  const starX = (width - starWidth) / 2;
  ctx.drawImage(pictures[tart ? "tart-" + tart : "star"], starX, y, starWidth, starHeight);
  state.tops.forEach((top, index) => {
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
    const label = `${shortName(tart)} tart: ${TOPPINGS[tart].stat} ${percent(state.tart.v)}`;
    text(label, width / 2, y, 18, color("text"), "center");
    y += 32;
  }

  // totals in two columns
  const column = (inner - 30) / 2;
  box(edge, y, inner, LEFT_STATS.length * 32 + 16, color("box"));
  [LEFT_STATS, RIGHT_STATS].forEach((stats, side) => {
    const x = edge + 10 + side * (column + 10);
    stats.forEach((stat, i) => {
      const top = y + 14 + i * 32;
      text(statName(stat), x, top, 17, color("dim"));
      // recommended stats: orange when below the number, green when met
      const below = +state.goals[stat] - total[stat] > 0.049;
      const value = total[stat] || below ? percent(total[stat]) : "—";
      text(value, x + column, top, 17, color(below ? "warn" : +state.goals[stat] > 0 ? "good" : "text"), "right");
      rowLine(x, top + 24, column);
    });
  });
  y += LEFT_STATS.length * 32 + 30;

  // set effects
  for (const [type, count] of Object.entries(countPieces(state))) {
    if (count < 2) continue;
    text(`${shortName(type)}: ${setSize(count)}-piece set effect`, edge, y, 17, color("dim"));
    text(`${TOPPINGS[type].stat} ${setBonus(type, count)}%`, width - edge, y, 17, color("good"), "right");
    y += 28;
  }

  // beascuit
  const bis = state.bis;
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
      text(statName(sub.s), edge + 14, y + 9, 18);
      text(percent(sub.v), width - edge - 14, y + 9, 18, rollColors[rollColor(sub.s, sub.v)], "right");
      y += 42;
    }
  }

  y += 14;
  text("Fan-made. Game art © Devsisters.", width / 2, y, 13, color("dim"), "center");
  return y + 20 + edge;
}

async function exportImage() {
  const used = [
    state.tart.t ? "tart-" + state.tart.t : "star",
    "bis-" + state.bis.type,
    ...state.tops.filter((top) => top.t).map((top) => top.t),
  ];
  const pictures = await loadPictures([...new Set(used)]);

  // first pass only measures the height, second pass draws
  const canvas = document.createElement("canvas");
  canvas.width = EXPORT_WIDTH;
  canvas.height = 10;
  const height = Math.ceil(paintExport(canvas.getContext("2d"), pictures));
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--panel").trim();
  ctx.fillRect(0, 0, EXPORT_WIDTH, height);
  paintExport(ctx, pictures);

  exportUrl = canvas.toDataURL("image/png");
  byId("export-picture").src = exportUrl;
  byId("export-hint").textContent = "You can also right-click or long-press the image to save it.";
  byId("export").showModal();
}

async function downloadImage() {
  const safeName = state.name.trim().replace(/[^\p{L}\p{N} _-]/gu, "");
  const filename = (safeName || "cookie build") + ".png";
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