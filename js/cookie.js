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

// The soulstone, or the cookie's initials when there is no picture
function cookieFace(name) {
  const face = document.createElement("span");
  face.className = "face";
  const slug = cookieSlug(name || "");
  if (!slug) return face;
  face.textContent = slug.split("-").slice(0, 2).map((word) => word[0].toUpperCase()).join("");
  const picture = new Image();
  picture.alt = "";
  picture.onload = () => face.replaceChildren(picture);
  picture.src = `img/${cookieIcon(name)}.png`;
  return face;
}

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
