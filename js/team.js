// The rules for one team's slots.
// It works directly on the saved team data, so saving and Undo stay the same.
// slots = 5 places, each holding a build id or null.
class Team {
  #data;

  constructor(data) {
    this.#data = data;
  }

  // The cookies in this team that are allowed to lead it
  leaderChoices(builds) {
    return this.#data.slots
      .map((id) => builds[id]?.cookie)
      .filter((cookie) => TEAM_LEADERS.includes(cookie));
  }

  // The leader is saved as a cookie name, so it survives moving slots or
  // changing builds, and stops counting once that cookie leaves the team
  leader(builds) {
    const { leader } = this.#data;
    return this.leaderChoices(builds).includes(leader) ? leader : "";
  }

  setLeader(cookie) {
    this.#data.leader = cookie;
  }

  // Always 3 places, "" for an empty one. Older teams have none saved.
  get treasures() {
    return Array.from({ length: TREASURE_SLOTS }, (_, i) => this.#data.treasures?.[i] ?? "");
  }

  setTreasure(index, name) {
    const treasures = this.treasures;
    treasures[index] = name;
    this.#data.treasures = treasures;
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
