// Toppings and tarts. All numbers are percentages.
// main = main stat at +12
// setBonus = bonus for 2, 3, 5 and 6 matching pieces
// tartRoll = lowest and highest tart roll
// Don't rename the short key (rasp, choc...). The pictures use it.
const TOPPINGS = {
  rasp: {
    name: "Searing Raspberry",
    stat: "ATK",
    main: 9,
    setBonus: [4, 8, 10, 12],
    tartRoll: [7.2, 12],
  },
  choc: {
    name: "Swift Chocolate",
    stat: "Cooldown",
    main: 3,
    setBonus: [2, 4, 5, 6],
    tartRoll: [3, 5],
  },
  almo: {
    name: "Solid Almond",
    stat: "DMG Resist",
    main: 4.1,
    setBonus: [3, 7, 8, 10],
    tartRoll: [6, 10],
  },
  appl: {
    name: "Juicy Apple Jelly",
    stat: "CRIT%",
    main: 9,
    setBonus: [4, 6, 8, 10],
    tartRoll: [6.6, 11],
  },
  pean: {
    name: "Healthy Peanut",
    stat: "HP",
    main: 9,
    setBonus: [4, 10, 12, 15],
    tartRoll: [7.8, 13],
  },
  waln: {
    name: "Hard Walnut",
    stat: "DEF",
    main: 9,
    setBonus: [10, 13, 20, 25],
    tartRoll: [12, 20],
  },
  cara: {
    name: "Bouncy Caramel",
    stat: "ATK SPD",
    main: 4.1,
    setBonus: [7, 8, 10, 12],
    tartRoll: [5.4, 9],
  },
  haze: {
    name: "Hearty Hazelnut",
    stat: "CRIT Resist",
    main: 4.5,
    setBonus: [20, 25, 30, 35],
    tartRoll: [9, 15],
  },
  cand: {
    name: "Sweet Candy",
    stat: "Amplify Buff",
    main: 3,
    setBonus: [9, 10, 11, 12],
    tartRoll: [6, 10],
  },
  kiwi: {
    name: "Fresh Kiwi",
    stat: "Debuff Resist",
    main: 3,
    setBonus: [10, 11, 12, 13],
    tartRoll: [6, 10],
  },
};
