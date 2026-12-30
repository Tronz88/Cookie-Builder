// The cookie a build is for, and its icon.
// Same rule as the file names in img/cookies/NAMES.txt
const cookieSlug = (name) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bcookie\b/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Icon path inside img/, like cookie_soulstones/soulstone_cloud_haetae
// Awakened cookies, the ones with a (title), use soulprism instead.
function cookieIcon(name) {
  const base = name.replace(/\s*\(.*\)/, "");
  const stone = base === name ? "soulstone" : "soulprism";
  return `cookie_soulstones/${stone}_${cookieSlug(base).replaceAll("-", "_")}`;
}

const initials = (slug) =>
  slug.split(/[-_]/).slice(0, 2).map((word) => word[0].toUpperCase()).join("");

// A picture, or the name's initials when there is no picture
function iconFace(slug, src) {
  const face = document.createElement("span");
  face.className = "face";
  if (!slug) return face;
  face.textContent = initials(slug);
  const picture = new Image();
  picture.alt = "";
  picture.onload = () => face.replaceChildren(picture);
  picture.src = src;
  return face;
}

const cookieFace = (name) => iconFace(cookieSlug(name || ""), `img/${cookieIcon(name || "")}.png`);

// File names in img/treasures/: "Great Sage's Gem" -> great_sages_gem.png
const treasureSlug = (name) =>
  name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const treasureFace = (name) => iconFace(treasureSlug(name), `img/treasures/${treasureSlug(name)}.png`);

function drawCookie() {
  byId("cookie").value = state.cookie;
  byId("cookieface").replaceChildren(cookieFace(state.cookie));
}

function chooseCookie(typed) {
  const text = typed.trim();
  // any capitals, with or without accents or the word "cookie"
  const name = COOKIES.find((known) => cookieSlug(known) === cookieSlug(text)) ?? text;
  if (name === state.cookie) return; // same cookie, keep the gear as it is
  // don't let the next save overwrite the other cookie's build
  if (state.cookie && state.cookie !== name) state.current = "";
  state.cookie = name;
  const info = state.cookieInfo?.[name] ?? COOKIE_INFO[name];
  if (!info) return;
  [state.bis.type, state.bis.el] = info;
}

byId("cookies").append(...COOKIES.map((name) => new Option(name)));
