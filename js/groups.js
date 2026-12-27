// Arranging saved builds, and putting them in groups.
// state.order = build names in display order, state.groups = [{ id, name }],
// state.groupOf = which group id each build is in (none = not grouped).
const GROUP_SIZE = 5;

// The saved names in your order (new saves go to the end)
function buildOrder() {
  state.groups ??= [];
  state.groupOf ??= {};
  const has = (name) => Object.hasOwn(state.saved, name);
  state.order = (state.order ?? []).filter(has);
  state.order.push(...Object.keys(state.saved).filter((name) => !state.order.includes(name)));
  return state.order;
}

const groupId = (name) => (Object.hasOwn(state.groupOf, name) ? state.groupOf[name] : "");
const membersOf = (id) => buildOrder().filter((name) => groupId(name) === id);
<<<<<<< HEAD
const groupLabel = (group) => group.name.trim() || "Unnamed team";
=======
const groupLabel = (group) => group.name.trim() || "Unnamed group";
>>>>>>> 33f3f75f75764e98b8733d1e3353ca2d58138b0d
const hasRoom = (name, id) => !id || groupId(name) === id || membersOf(id).length < GROUP_SIZE;

// Everything Undo needs to put back
const snapshot = (message) => ({
  message,
  ...structuredClone({
    saved: state.saved,
    order: state.order,
    groups: state.groups,
    groupOf: state.groupOf,
  }),
});
function restore({ message, ...before }) {
  Object.assign(state, before);
}

function addGroup() {
  buildOrder();
  undo = null;
<<<<<<< HEAD
  state.groups.push({ id: "g" + Date.now(), name: "Team " + (state.groups.length + 1) });
=======
  state.groups.push({ id: "g" + Date.now(), name: "Group " + (state.groups.length + 1) });
>>>>>>> 33f3f75f75764e98b8733d1e3353ca2d58138b0d
}

function toggleGroup(id) {
  const group = state.groups.find((g) => g.id === id);
  group.collapsed = !group.collapsed;
  render();
  document.querySelector(`[data-toggle="${id}"]`)?.focus();
}

// Its builds are kept, just no longer grouped
function deleteGroup(id) {
  const group = state.groups.find((g) => g.id === id);
  undo = snapshot(`Removed "${groupLabel(group)}", builds kept`);
  membersOf(id).forEach((name) => delete state.groupOf[name]);
  state.groups = state.groups.filter((g) => g !== group);
}

function renameGroup(id, value) {
  const group = state.groups.find((g) => g.id === id);
  group.name = value;
  undo = null;
  // update the dropdowns without redrawing, so typing isn't interrupted
  document.querySelectorAll(`option[value="${id}"]`).forEach((o) => (o.textContent = groupLabel(group)));
  save();
}

// Moves a build to a group, next to another build if one is given
function placeBuild(name, id, beside, after) {
  if (!hasRoom(name, id)) return;
  undo = null;
  if (id) state.groupOf = { ...state.groupOf, [name]: id };
  else delete state.groupOf[name];
  const order = buildOrder().filter((other) => other !== name);
  const at = beside === undefined ? order.length : order.indexOf(beside) + (after ? 1 : 0);
  order.splice(at, 0, name);
  state.order = order;
  render();
  document.querySelector(`[data-bgrip="${state.order.indexOf(name)}"]`)?.focus();
}
const moveToGroup = (name, id) => placeBuild(name, id);

function groupedCards(names) {
  const card = (name) => {
    const i = names.indexOf(name);
    const move = state.groups.length ? `<select data-move="${i}"></select>` : "";
    return `<div class="card" data-card="${i}">
      <button class="grip" data-bgrip="${i}">⠿</button><b data-name="${i}"></b>
      <button data-load="${i}">Load</button>
      <button data-delete="${i}" aria-label="Delete">✕</button>${move}</div>`;
  };
  const groups = state.groups.map((group) => {
    const members = membersOf(group.id);
    const full = members.length >= GROUP_SIZE ? " full" : "";
    const open = !group.collapsed;
    return `<section class="group" data-drop="${group.id}">
      <div class="card"><button class="grip" data-ggrip="${group.id}">⠿</button><button data-toggle="${group.id}" aria-expanded="${open}"
<<<<<<< HEAD
        aria-label="${open ? "Minimize" : "Expand"} team">${open ? "▾" : "▸"}</button><input data-gname="${group.id}" maxlength="40" aria-label="Team name">
      <small class="dim">${members.length}/${GROUP_SIZE}${full}</small>
      <button data-delgroup="${group.id}" aria-label="Remove team, keep its builds">✕</button></div>
=======
        aria-label="${open ? "Minimize" : "Expand"} group">${open ? "▾" : "▸"}</button><input data-gname="${group.id}" maxlength="40" aria-label="Group name">
      <small class="dim">${members.length}/${GROUP_SIZE}${full}</small>
      <button data-delgroup="${group.id}" aria-label="Remove group, keep its builds">✕</button></div>
>>>>>>> 33f3f75f75764e98b8733d1e3353ca2d58138b0d
      <div class="members" ${open ? "" : "hidden"}>
      ${members.map(card).join("") || '<div class="dim">Drag a build here</div>'}</div></section>`;
  });
  const loose = membersOf("").map(card).join("");
  const rest = state.groups.length
<<<<<<< HEAD
    ? `<section class="group" data-drop=""><div class="dim">Not in a team</div>${loose}</section>`
    : loose;
  return `<button id="addgroup">+ New team</button>${groups.join("")}${rest}`;
=======
    ? `<section class="group" data-drop=""><div class="dim">Not in a group</div>${loose}</section>`
    : loose;
  return `<button id="addgroup">+ New group</button>${groups.join("")}${rest}`;
>>>>>>> 33f3f75f75764e98b8733d1e3353ca2d58138b0d
}

// Names are typed by the user, so set them as text, never as HTML
function fillGroups(names) {
  names.forEach((name, i) => {
    document.querySelector(`[data-name="${i}"]`).textContent = name;
    document.querySelector(`[data-bgrip="${i}"]`).setAttribute("aria-label", `Move ${name} (drag or arrow keys)`);
    const select = document.querySelector(`[data-move="${i}"]`);
    if (!select) return;
<<<<<<< HEAD
    select.setAttribute("aria-label", `Team for ${name}`);
    select.add(new Option("No team", ""));
=======
    select.setAttribute("aria-label", `Group for ${name}`);
    select.add(new Option("No group", ""));
>>>>>>> 33f3f75f75764e98b8733d1e3353ca2d58138b0d
    for (const group of state.groups) {
      const option = new Option(groupLabel(group), group.id);
      option.disabled = !hasRoom(name, group.id);
      select.add(option);
    }
    select.value = groupId(name);
  });
  state.groups.forEach((g) => {
    document.querySelector(`[data-gname="${g.id}"]`).value = g.name;
    document
      .querySelector(`[data-ggrip="${g.id}"]`)
      .setAttribute("aria-label", `Move ${groupLabel(g)} (drag or arrow keys)`);
  });
}

// Dragging a build by its ⠿ handle
let buildDrag = null;

document.addEventListener("pointerdown", (event) => {
  const grip = event.target.closest("[data-bgrip]");
  if (!grip || event.button !== 0) return;
  event.preventDefault();
  grip.setPointerCapture(event.pointerId);
  const card = grip.closest("[data-card]");
  buildDrag = { card, name: buildOrder()[grip.dataset.bgrip], startY: event.clientY, target: null };
  buildDrag.startScroll = byId("panel").scrollTop;
  card.classList.add("dragging");
});

document.addEventListener("pointermove", (event) => {
  if (!buildDrag) return;
  const { card, name } = buildDrag;
  const dialog = byId("panel");
  // scroll the window when dragging near its top or bottom
  const frame = dialog.getBoundingClientRect();
  if (event.clientY < frame.top + 50) dialog.scrollTop -= 12;
  if (event.clientY > frame.bottom - 50) dialog.scrollTop += 12;
  card.style.transform = `translateY(${event.clientY - buildDrag.startY + dialog.scrollTop - buildDrag.startScroll}px)`;

  const under = (element) => {
    const box = element.getBoundingClientRect();
    return element !== card && event.clientY >= box.top && event.clientY <= box.bottom;
  };
  const all = [...dialog.querySelectorAll("[data-card], [data-drop]")];
  let target = all.find((el) => el.dataset.card && under(el)) ?? all.find((el) => el.dataset.drop !== undefined && under(el));
  const id = target && (target.dataset.drop ?? groupId(buildOrder()[target.dataset.card]));
  if (target && !hasRoom(name, id)) target = undefined;
  all.forEach((el) => el.classList.toggle("drop", el === target));
  buildDrag.target = target ?? null;
});

function endBuildDrag(event) {
  if (!buildDrag) return;
  const { card, name, target } = buildDrag;
  buildDrag = null;
  card.classList.remove("dragging");
  card.style.transform = "";
  document.querySelectorAll("#panel .drop").forEach((el) => el.classList.remove("drop"));
  if (event.type !== "pointerup" || !target) return;
  if (target.dataset.card) {
    const other = buildOrder()[target.dataset.card];
    const after = buildOrder().indexOf(name) < buildOrder().indexOf(other);
    placeBuild(name, groupId(other), other, after);
  } else if (target.dataset.drop !== groupId(name)) {
    placeBuild(name, target.dataset.drop);
  }
}
document.addEventListener("pointerup", endBuildDrag);
document.addEventListener("pointercancel", endBuildDrag);

// Arrow keys move a build up or down inside its group
document.addEventListener("keydown", (event) => {
  const grip = event.target.closest?.("[data-bgrip]");
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!grip || !step) return;
  event.preventDefault();
  const name = buildOrder()[grip.dataset.bgrip];
  const members = membersOf(groupId(name));
  const other = members[members.indexOf(name) + step];
  if (other !== undefined) placeBuild(name, groupId(name), other, step > 0);
});

// Arranging the groups themselves
let groupDrag = null;

function moveGroup(id, to) {
  const from = state.groups.findIndex((g) => g.id === id);
  if (to === from || to < 0 || to >= state.groups.length) return;
  undo = null;
  state.groups.splice(to, 0, ...state.groups.splice(from, 1));
  render();
  document.querySelector(`[data-ggrip="${id}"]`)?.focus();
}

document.addEventListener("pointerdown", (event) => {
  const grip = event.target.closest("[data-ggrip]");
  if (!grip || event.button !== 0) return;
  event.preventDefault();
  grip.setPointerCapture(event.pointerId);
  const section = grip.closest(".group");
  const startScroll = byId("panel").scrollTop;
  groupDrag = { section, id: grip.dataset.ggrip, startY: event.clientY, startScroll, target: null };
  section.classList.add("dragging");
});

document.addEventListener("pointermove", (event) => {
  if (!groupDrag) return;
  const { section, startY, startScroll } = groupDrag;
  const dialog = byId("panel");
  const frame = dialog.getBoundingClientRect();
  if (event.clientY < frame.top + 50) dialog.scrollTop -= 12;
  if (event.clientY > frame.bottom - 50) dialog.scrollTop += 12;
  section.style.transform = `translateY(${event.clientY - startY + dialog.scrollTop - startScroll}px)`;

  const others = [...dialog.querySelectorAll(".group")].filter((el) => el.dataset.drop && el !== section);
  const target = others.find((el) => {
    const box = el.getBoundingClientRect();
    return event.clientY >= box.top && event.clientY <= box.bottom;
  });
  others.forEach((el) => el.classList.toggle("drop", el === target));
  groupDrag.target = target?.dataset.drop ?? null;
});

function endGroupDrag(event) {
  if (!groupDrag) return;
  const { section, id, target } = groupDrag;
  groupDrag = null;
  section.classList.remove("dragging");
  section.style.transform = "";
  document.querySelectorAll("#panel .drop").forEach((el) => el.classList.remove("drop"));
  if (event.type === "pointerup" && target) {
    moveGroup(id, state.groups.findIndex((g) => g.id === target));
  }
}
document.addEventListener("pointerup", endGroupDrag);
document.addEventListener("pointercancel", endGroupDrag);

document.addEventListener("keydown", (event) => {
  const grip = event.target.closest?.("[data-ggrip]");
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!grip || !step) return;
  event.preventDefault();
  const id = grip.dataset.ggrip;
  moveGroup(id, state.groups.findIndex((g) => g.id === id) + step);
});
