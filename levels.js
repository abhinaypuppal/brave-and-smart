"use strict";

const TILE = 20;
const COLS = 40;
const ROWS = 16;
const WORLD_WIDTH = COLS * TILE;
const WORLD_HEIGHT = ROWS * TILE;

const rewards = {
  blaster: {
    name: "Rune Blaster",
    description: "Fire magic bolts to banish monsters. Hold Fire to keep shooting.",
  },
  ward: {
    name: "Ward Charm",
    description: "A magic shield that absorbs the next two hits.",
  },
};

const levels = [
  {
    name: "The Wildwood",
    theme: "forest",
    color: { floor: "#203d2d", light: "#294834", detail: "#426249", wall: "#112b24", face: "#224538", rim: "#3f6850", bright: "#9beaaf", hazard: "#d5a56b" },
    start: [3, 8],
    exit: [37, 8],
    runes: [[12, 3], [21, 13], [36, 3]],
    chests: [[5, 5, "blaster"], [20, 7, "ward"]],
    walls: [[8, 0, 2, 5], [8, 10, 2, 6], [16, 4, 2, 8], [24, 0, 2, 6], [24, 10, 2, 6], [32, 4, 2, 8], [12, 7, 2, 2], [28, 10, 2, 2]],
    hazards: [],
    monsters: [
      [11, 5, "slime"], [13, 11, "slime"], [20, 4, "slime"], [21, 11, "bat"],
      [26, 7, "bat"], [30, 13, "slime"], [35, 5, "slime"], [35, 10, "bat"],
    ],
    math: ["+", "−"],
  },
  {
    name: "Crystal Caverns",
    theme: "cavern",
    color: { floor: "#2b2b48", light: "#343453", detail: "#625079", wall: "#211d38", face: "#3d3354", rim: "#635880", bright: "#c6a5ff", hazard: "#d293ff" },
    start: [3, 8],
    exit: [38, 8],
    runes: [[11, 13], [18, 2], [33, 12]],
    chests: [[4, 11, "blaster"], [24, 11, "ward"]],
    walls: [[7, 0, 2, 7], [7, 12, 2, 4], [14, 4, 2, 8], [21, 0, 2, 5], [21, 10, 2, 6], [29, 3, 2, 10], [35, 0, 2, 6], [35, 10, 2, 6], [25, 6, 2, 2]],
    hazards: [[10, 6, 3, 1], [17, 7, 2, 2], [23, 8, 3, 1], [28, 13, 4, 1], [33, 6, 2, 2]],
    monsters: [
      [10, 9, "bat"], [13, 13, "slime"], [16, 2, "bat"], [18, 10, "guard"],
      [27, 11, "bat"], [32, 11, "guard"], [34, 4, "bat"], [38, 6, "slime"],
    ],
    math: ["×", "÷"],
  },
  {
    name: "The Ember Keep",
    theme: "keep",
    color: { floor: "#442c2b", light: "#4d3430", detail: "#794839", wall: "#321e25", face: "#512f31", rim: "#754946", bright: "#ffb581", hazard: "#ffab62" },
    start: [3, 8],
    exit: [38, 8],
    runes: [[11, 2], [22, 12], [34, 3]],
    chests: [[4, 5, "blaster"], [19, 6, "ward"]],
    walls: [[7, 0, 2, 5], [7, 10, 2, 6], [14, 3, 2, 10], [21, 0, 2, 4], [21, 8, 2, 3], [21, 14, 2, 2], [28, 3, 2, 11], [35, 0, 2, 3], [35, 7, 2, 9], [10, 8, 2, 2], [24, 5, 2, 2], [32, 8, 2, 2]],
    hazards: [[10, 4, 3, 1], [13, 13, 4, 1], [17, 9, 2, 2], [20, 5, 3, 1], [24, 12, 3, 2], [29, 1, 3, 1], [32, 4, 3, 1]],
    monsters: [
      [10, 5, "guard"], [12, 3, "bat"], [13, 12, "bat"], [18, 13, "slime"],
      [19, 5, "guard"], [23, 11, "bat"], [26, 9, "guard"], [31, 4, "bat"],
      [34, 5, "guard"], [37, 4, "bat"], [38, 11, "slime"],
    ],
    math: ["+", "−", "×", "÷"],
  },
];

const monsterTypes = {
  slime: { speed: 49, range: 123, hp: 1, radius: 8 },
  bat: { speed: 68, range: 145, hp: 1, radius: 7 },
  guard: { speed: 69, range: 166, hp: 2, radius: 9 },
};

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makeQuestion(operators) {
  const operator = operators[randomInt(0, operators.length - 1)];
  let left = randomInt(3, 12);
  let right = randomInt(2, 9);
  let correct;
  let hint;
  let explanation;
  switch (operator) {
    case "+":
      correct = left + right;
      hint = `Start at ${left} and count up ${right}.`;
      explanation = `${left} plus ${right} equals ${correct}.`;
      break;
    case "−":
      left += right;
      correct = left - right;
      hint = `Start at ${left} and count back ${right}.`;
      explanation = `${left} minus ${right} equals ${correct}.`;
      break;
    case "×":
      left = randomInt(2, 8);
      correct = left * right;
      hint = `Think of ${left} groups of ${right}.`;
      explanation = `${left} groups of ${right} make ${correct}.`;
      break;
    case "÷":
      correct = randomInt(2, 8);
      left = correct * right;
      hint = `What number times ${right} equals ${left}?`;
      explanation = `${left} split into ${right} equal groups gives ${correct} in each group.`;
      break;
  }
  const options = new Set([correct]);
  while (options.size < 4) {
    const choice = correct + randomInt(-4, 5);
    if (choice >= 0) options.add(choice);
  }
  const answers = [...options];
  for (let index = answers.length - 1; index > 0; index--) {
    const swap = randomInt(0, index);
    [answers[index], answers[swap]] = [answers[swap], answers[index]];
  }
  return { text: `${left} ${operator} ${right} = ?`, correct, answers, hint, explanation };
}
