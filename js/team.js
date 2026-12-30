// The rules for one team's slots.
// It works directly on the saved team data, so saving and Undo stay the same.
// slots = 5 places, each holding a build id or null.
class Team {
  #data;

  constructor(data) {
    this.#data = data;
  }

  get count() {
    return this.#data.slots.filter(Boolean).length;
  }

  has(buildId) {
    return this.#data.slots.includes(buildId);
  }

  place(slot, buildId) {
    this.#data.slots[slot] = buildId;
  }

  remove(slot) {
    this.#data.slots[slot] = null;
  }

  // used when a build is deleted
  removeBuild(buildId) {
    this.#data.slots = this.#data.slots.map((id) => (id === buildId ? null : id));
  }

  swap(from, to) {
    const slots = this.#data.slots;
    [slots[from], slots[to]] = [slots[to], slots[from]];
  }

  // Cookies in the other slots, since a cookie can only be in a team once
  cookiesOutside(slot, builds) {
    return this.#data.slots.filter((id, i) => id && i !== slot).map((id) => builds[id].cookie);
  }
}
