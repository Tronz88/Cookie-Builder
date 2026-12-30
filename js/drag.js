// Reorder substats: drag the ⠿ handle, or focus it and press the arrow keys.
// Uses pointer events, so it works with a mouse and with a finger.
let drag = null;

const subList = (key) => (key.startsWith("t") ? state.tops[state.sel].subs : state.bis.subs);
const rowNumber = (key) => +key.split("-").pop();

function moveSub(key, to) {
  const list = subList(key);
  const from = rowNumber(key);
  if (to === from || to < 0 || to >= list.length) return;
  list.splice(to, 0, ...list.splice(from, 1));
  store.forget();
  render();
  // keep focus on the row that moved
  const moved = key.replace(/\d+$/, to);
  document.querySelector(`[data-grip="${moved}"]`)?.focus();
}

document.addEventListener("pointerdown", (event) => {
  const grip = event.target.closest("[data-grip]");
  if (!grip || event.button !== 0) return;
  event.preventDefault();
  grip.setPointerCapture(event.pointerId);
  const row = grip.closest(".roll");
  drag = { row, key: grip.dataset.grip, startY: event.pageY, target: null };
  row.classList.add("dragging");
});

document.addEventListener("pointermove", (event) => {
  if (!drag) return;
  drag.row.style.transform = `translateY(${event.pageY - drag.startY}px)`;
  const rows = [...document.querySelectorAll("#view .roll[data-row]")];
  const target = rows.find((row) => {
    const box = row.getBoundingClientRect();
    return row !== drag.row && event.clientY >= box.top && event.clientY <= box.bottom;
  });
  rows.forEach((row) => row.classList.toggle("drop", row === target));
  drag.target = target ? rowNumber(target.dataset.row) : null;
});

function endDrag(event) {
  if (!drag) return;
  const { row, key, target } = drag;
  drag = null;
  row.classList.remove("dragging");
  row.style.transform = "";
  document.querySelectorAll(".roll.drop").forEach((other) => other.classList.remove("drop"));
  if (event.type === "pointerup" && target !== null) moveSub(key, target);
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

document.addEventListener("keydown", (event) => {
  const grip = event.target.closest?.("[data-grip]");
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!grip || !step) return;
  event.preventDefault();
  moveSub(grip.dataset.grip, rowNumber(grip.dataset.grip) + step);
});
