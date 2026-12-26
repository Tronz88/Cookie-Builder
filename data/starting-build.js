// All numbers are percentages. Keep quotes, commas and brackets as they are.

/* ---- THE BUILD SHOWN ON FIRST VISIT ---- SAFE TO EDIT
   e("stat", value) is one substat. The page remembers your last build,
   so changes here only show after you clear the site data. */
const e = (s, v) => ({ s, v });
const none = () => e("", 0);
const mk = (t, a) => ({
  t,
  res: false,
  subs: [...a, none(), none(), none()].slice(0, 3),
});
const STARTING_BUILD = {
  tops: [
    mk("rasp", [e("ATK", 2.5), e("Cooldown", 1.8)]),
    mk("rasp", [e("ATK", 2)]),
    mk("rasp", [e("CRIT%", 2.4)]),
    mk("choc", [e("ATK", 3)]),
    mk("choc", [e("Cooldown", 1.5)]),
  ],
  tart: { t: "rasp", v: 9.6 },
  bis: { lv: "30", subs: [e("ATK", 4.5), e("Cooldown", 3.5), e("Element DMG", 9)] },
  goals: { ATK: 60, Cooldown: 12 },
};
