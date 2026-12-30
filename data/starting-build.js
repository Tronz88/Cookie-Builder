const makeSubstat = (stat, value) => ({ s: stat, v: value });
const emptySubstat = () => makeSubstat("", 0);
const makeTopping = (type, substats) => ({
  t: type,
  res: false,
  subs: [...substats, emptySubstat(), emptySubstat(), emptySubstat()].slice(0, 3),
});
const STARTING_BUILD = {
  tops: [
    makeTopping("rasp", [makeSubstat("ATK", 2.5), makeSubstat("Cooldown", 1.8)]),
    makeTopping("rasp", [makeSubstat("ATK", 2)]),
    makeTopping("rasp", [makeSubstat("CRIT%", 2.4)]),
    makeTopping("choc", [makeSubstat("ATK", 3)]),
    makeTopping("choc", [makeSubstat("Cooldown", 1.5)]),
  ],
  tart: { t: "rasp", v: 9.6 },
  bis: { lv: "30", subs: [makeSubstat("ATK", 4.5), makeSubstat("Cooldown", 3.5), makeSubstat("Element DMG", 9)] },
  goals: { ATK: 60, Cooldown: 12 },
  maxGoals: {},
};
