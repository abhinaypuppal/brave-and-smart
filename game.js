"use strict";

const byId = (id) => document.getElementById(id);
const menu = byId("menu");
const game = byId("game");
const canvas = byId("world");
const ctx = canvas.getContext("2d");
const dialog = byId("dialog");
const dialogBody = byId("dialog-body");
const joystick = byId("joystick");
const fireButton = byId("fire-button");
const prompt = byId("interact-prompt");
const keys = new Set();
const stick = { x: 0, y: 0, pointer: null };

let state = null;
let dialogKind = "";
let dialogTrigger = null;
let mathChest = null;
let firingPointer = null;
let audioContext;
let soundEnabled = readSetting("brave-smart-sound") === "on";
let progress = Number(readSetting("brave-smart-progress")) || 0;
progress = Math.min(levels.length, Math.max(0, Math.floor(progress)));

function readSetting(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function saveSetting(key, value) {
  try { localStorage.setItem(key, String(value)); } catch { /* The current session still works. */ }
}

function playSound(name) {
  if (!soundEnabled) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audioContext ||= new Audio();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  const notes = {
    start: [392, 523, 659],
    collect: [622, 831, 1047],
    reward: [523, 659, 784, 1047],
    fire: [410, 290],
    dash: [198, 298],
    hit: [196, 131],
    banish: [495, 659],
    clear: [523, 659, 784, 1047, 1318],
  }[name];
  const now = audioContext.currentTime;
  for (const [index, frequency] of notes.entries()) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = now + index * .065;
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(name === "fire" ? .023 : .052, start + .012);
    gain.gain.exponentialRampToValueAtTime(.001, start + .12);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(start + .13);
  }
}

function updateSoundButton() {
  const button = byId("sound-button");
  button.setAttribute("aria-pressed", String(soundEnabled));
  button.title = soundEnabled ? "Turn sound off" : "Turn sound on";
  button.querySelector("span").textContent = soundEnabled ? "Sound on" : "Sound off";
  drawIcon(button.querySelector("canvas"), soundEnabled ? "sound" : "muted");
}

function renderMenu() {
  byId("clear-count").textContent = `${progress} / ${levels.length} cleared`;
  byId("start-label").textContent = ["Start adventure", "Continue adventure", "Play again"][progress === 0 ? 0 : progress === levels.length ? 2 : 1];
  document.querySelectorAll(".progress-runes i").forEach((rune, index) => {
    rune.classList.toggle("completed", index < progress);
  });
  for (const card of document.querySelectorAll(".level-card")) {
    const index = Number(card.dataset.level);
    const locked = index > progress;
    card.disabled = locked;
    card.classList.toggle("is-next", index === progress);
    card.title = locked ? `Clear ${levels[index - 1].name} to unlock` : index < progress ? "Level cleared. Play again" : "Play this level";
    const status = card.querySelector(".level-status");
    status.innerHTML = locked ? '<i class="lock-icon"></i>' : index < progress ? "✓" : "→";
  }
}

function point(column, row) {
  return { x: column * TILE + TILE / 2, y: row * TILE + TILE / 2 };
}

function tileIndex(x, y) {
  return Math.floor(y / TILE) * COLS + Math.floor(x / TILE);
}

function makeState(index) {
  const level = levels[index];
  const solid = new Uint8Array(COLS * ROWS);
  const hazards = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLS; column++) {
      if (row === 0 || row === ROWS - 1 || column === 0 || column === COLS - 1) solid[row * COLS + column] = 1;
    }
  }
  for (const [x, y, width, height] of level.walls) {
    for (let row = y; row < y + height; row++) solid.fill(1, row * COLS + x, row * COLS + x + width);
  }
  const hazardsByTile = new Map();
  for (const [index, [x, y, width, height]] of level.hazards.entries()) {
    for (let row = y; row < y + height; row++) {
      for (let column = x; column < x + width; column++) {
        const tile = { column, row, phase: index * .48 };
        if (solid[row * COLS + column]) continue;
        hazards.push(tile);
        hazardsByTile.set(row * COLS + column, tile);
      }
    }
  }
  return {
    index, level, solid, hazards, hazardsByTile, terrain: makeTerrain(level, solid),
    time: 0,
    hero: { ...point(...level.start), radius: 6, hp: 3, dx: 1, dy: 0, safe: 0, dashTime: 0, dashCooldown: 0, shotCooldown: 0, bob: 0 },
    exit: point(...level.exit),
    runes: level.runes.map(([x, y]) => ({ ...point(x, y), collected: false })),
    chests: level.chests.map(([x, y, reward]) => ({ ...point(x, y), reward, open: false, question: makeQuestion(level.math) })),
    enemies: level.monsters.map(([x, y, type], index) => ({
      ...point(x, y), home: point(x, y), type, ...monsterTypes[type], offset: index * 2, waypoint: null,
    })),
    bolts: [], particles: [], collected: 0, solved: 0, banished: 0,
    blaster: false, ward: 0, nearby: null, toastUntil: 0,
    flow: new Int16Array(COLS * ROWS), heroTile: -1, ended: false,
  };
}

function startLevel(index) {
  if (index > progress || !levels[index]) return;
  dismissDialog(false);
  resetInput();
  state = makeState(index);
  menu.hidden = true;
  game.hidden = false;
  byId("current-stage").textContent = `Level ${String(index + 1).padStart(2, "0")} / ${String(levels.length).padStart(2, "0")}`;
  byId("current-level").textContent = state.level.name;
  resizeWorld();
  refreshHud();
  refreshPrompt();
  toast(index === 0 ? "Find runestones. Solve a chest riddle to arm up." : "Watch for spikes and use Dash to slip past monsters.", 3.5);
  playSound("start");
  canvas.focus({ preventScroll: true });
}

function showMenu() {
  dismissDialog(false);
  resetInput();
  state = null;
  game.hidden = true;
  menu.hidden = false;
  renderMenu();
  byId("start-button").focus({ preventScroll: true });
}

function resizeWorld() {
  const box = canvas.getBoundingClientRect();
  if (!state || !box.height) return;
  canvas.width = Math.round(WORLD_HEIGHT * box.width / box.height);
  canvas.height = WORLD_HEIGHT;
  ctx.imageSmoothingEnabled = false;
  drawWorld(ctx, state);
}

function refreshHud() {
  const { hero, collected, runes, blaster, ward } = state;
  const health = byId("health");
  health.setAttribute("aria-label", `${hero.hp} of 3 health`);
  [...health.children].forEach((heart, index) => {
    drawIcon(heart, "heart", index >= hero.hp ? spriteColors.heartEmpty : spriteColors.heart);
  });
  byId("rune-total").textContent = `${collected} / ${runes.length}`;
  const gear = byId("gear-status");
  gear.classList.toggle("has-gear", blaster || ward > 0);
  drawIcon(gear.querySelector("canvas"), !blaster && ward ? "ward" : "blaster");
  gear.querySelector("span").textContent = blaster ? (ward ? `Blaster · ${ward} ward` : "Blaster") : (ward ? `Ward ×${ward}` : "No gear");
  byId("objective").textContent = collected === runes.length ? "Portal open. Reach the exit!" : `Collect ${runes.length} runestones and reach the portal.`;
  fireButton.disabled = !blaster;
}

function toast(message, duration = 2.2) {
  byId("toast").hidden = false;
  byId("toast").textContent = message;
  state.toastUntil = state.time + duration;
}

function resetInput() {
  keys.clear();
  firingPointer = null;
  releaseStick();
}

function showDialog(kind, html) {
  if (!dialog.open) dialogTrigger = document.activeElement;
  resetInput();
  dialogKind = kind;
  dialogBody.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  (dialogBody.querySelector("[autofocus]") || dialogBody.querySelector("button"))?.focus();
}

function dismissDialog(restoreFocus = true) {
  if (!dialog.open) return;
  const resumePlay = state && ["math", "pause", "leave"].includes(dialogKind);
  dialog.close();
  dialogKind = "";
  mathChest = null;
  if (restoreFocus) {
    const fallback = state ? canvas : byId("start-button");
    const target = !resumePlay && dialogTrigger?.getClientRects().length ? dialogTrigger : fallback;
    target.focus({ preventScroll: true });
  }
  dialogTrigger = null;
}

function openHelp() {
  showDialog("help", `
    <h2 id="dialog-title">How to play</h2>
    <p>Collect all three runestones in each level, then reach the portal.</p>
    <dl class="help-list">
      <div><dt>Move</dt><dd>WASD, arrow keys, or the on-screen joystick</dd></div>
      <div><dt>Dash</dt><dd>Shift or Dash to slip past danger</dd></div>
      <div><dt>Open a chest</dt><dd>Press E or tap the prompt nearby</dd></div>
      <div><dt>Fire</dt><dd>Hold Space or Fire with the Rune Blaster</dd></div>
    </dl>
    <p>Solve a chest’s math riddle to unlock gear. You can also dodge the monsters and clear every level without answering.</p>
    <div class="dialog-actions"><button class="primary" data-action="resume" autofocus>Got it</button></div>
  `);
}

function pauseGame() {
  if (!state || state.ended || dialog.open) return;
  showDialog("pause", `
    <h2 id="dialog-title">Adventure paused</h2>
    <p>Your progress in ${state.level.name} is on hold.</p>
    <div class="dialog-actions">
      <button class="secondary" data-action="menu">Adventure map</button>
      <button class="secondary" data-action="retry">Restart level</button>
      <button class="primary" data-action="resume" autofocus>Resume</button>
    </div>
  `);
}

function confirmLeave() {
  if (!state || state.ended) {
    showMenu();
    return;
  }
  showDialog("leave", `
    <h2 id="dialog-title">Return to the map?</h2>
    <p>This level will start over when you come back. Cleared levels stay unlocked.</p>
    <div class="dialog-actions">
      <button class="secondary" data-action="resume" autofocus>Keep playing</button>
      <button class="primary" data-action="menu">Adventure map</button>
    </div>
  `);
}

function interact() {
  if (!state || dialog.open || state.ended || !state.nearby) return;
  const chest = state.nearby;
  mathChest = chest;
  const reward = rewards[chest.reward];
  showDialog("math", `
    <p class="eyebrow">Math chest</p>
    <div class="dialog-reward">
      <canvas width="16" height="16" aria-hidden="true"></canvas>
      <h2 id="dialog-title">${reward.name}</h2>
    </div>
    <p>${reward.description}</p>
    <div class="equation" aria-label="Solve ${chest.question.text}">${chest.question.text}</div>
    <div class="answers">${chest.question.answers.map((number, index) =>
      `<button class="answer" data-answer="${number}" aria-keyshortcuts="${index + 1}">${number}</button>`
    ).join("")}</div>
    <p class="feedback" id="math-feedback" role="status"></p>
    <div class="dialog-actions"><button class="secondary" data-action="resume">Skip for now</button></div>
  `);
  drawIcon(dialogBody.querySelector("canvas"), chest.reward);
}

function answerQuestion(button) {
  if (!mathChest || mathChest.open || button.disabled) return;
  const chest = mathChest;
  const feedback = byId("math-feedback");
  if (Number(button.dataset.answer) !== chest.question.correct) {
    button.classList.add("wrong");
    button.disabled = true;
    feedback.textContent = `Try again. ${chest.question.hint}`;
    dialogBody.querySelector(".answer:enabled")?.focus();
    return;
  }
  chest.open = true;
  state.solved++;
  if (chest.reward === "blaster") state.blaster = true;
  else state.ward = 2;
  button.classList.add("correct");
  for (const answer of dialogBody.querySelectorAll(".answer")) answer.disabled = true;
  feedback.textContent = `Correct! ${chest.question.explanation}`;
  const continueButton = dialogBody.querySelector("[data-action='resume']");
  continueButton.className = "primary";
  continueButton.textContent = "Continue adventure";
  continueButton.focus();
  refreshHud();
  refreshPrompt();
  toast(`${rewards[chest.reward].name} equipped!`);
  playSound("reward");
}

function finish(success) {
  state.ended = true;
  if (success) {
    progress = Math.max(progress, state.index + 1);
    saveSetting("brave-smart-progress", progress);
    playSound("clear");
  }
  const hasNext = success && state.index + 1 < levels.length;
  const title = !success ? "Out of hearts" : hasNext ? "Level cleared!" : "Adventure complete!";
  const detail = !success ? `Try ${state.level.name} again.`
    : state.solved === 0 ? "You reached the portal without solving a riddle."
    : `You found all three runestones in ${state.level.name}.`;
  showDialog("result", `
    <p class="eyebrow">${state.level.name}</p>
    <h2 id="dialog-title">${title}</h2>
    <p>${detail}</p>
    <div class="stats">
      <div><strong>${state.collected} / ${state.runes.length}</strong><span>Runestones</span></div>
      <div><strong>${state.solved}</strong><span>Riddles solved</span></div>
      <div><strong>${state.banished}</strong><span>Monsters banished</span></div>
    </div>
    <div class="dialog-actions">
      <button class="${success && !hasNext ? "primary" : "secondary"}" data-action="menu">Adventure map</button>
      ${hasNext ? '<button class="primary" data-action="next" autofocus>Next level →</button>' : ""}
      ${!success ? '<button class="primary" data-action="retry" autofocus>Try again</button>' : ""}
    </div>
  `);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function blocked(x, y, radius = 0) {
  const left = Math.floor((x - radius) / TILE);
  const right = Math.floor((x + radius) / TILE);
  const top = Math.floor((y - radius) / TILE);
  const bottom = Math.floor((y + radius) / TILE);
  if (left < 0 || right >= COLS || top < 0 || bottom >= ROWS) return true;
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) if (state.solid[row * COLS + col]) return true;
  }
  return false;
}

function move(entity, dx, dy) {
  if (!blocked(entity.x + dx, entity.y, entity.radius)) entity.x += dx;
  if (!blocked(entity.x, entity.y + dy, entity.radius)) entity.y += dy;
}

function clearLine(a, b, radius = 0) {
  const steps = Math.ceil(distance(a, b) / 8);
  for (let i = 1; i < steps; i++) {
    const amount = i / steps;
    if (blocked(a.x + (b.x - a.x) * amount, a.y + (b.y - a.y) * amount, radius)) return false;
  }
  return true;
}

const neighbors = [-1, 1, -COLS, COLS];

function updateFlow() {
  const index = tileIndex(state.hero.x, state.hero.y);
  if (index === state.heroTile) return;
  state.heroTile = index;
  state.flow.fill(-1);
  state.flow[index] = 0;
  const queue = [index];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const offset of neighbors) {
      const candidate = cell + offset;
      if (state.solid[candidate] || state.flow[candidate] !== -1) continue;
      state.flow[candidate] = state.flow[cell] + 1;
      queue.push(candidate);
    }
  }
}

function navigationTarget(enemy) {
  const hero = state.hero;
  if (clearLine(enemy, hero, enemy.radius)) {
    enemy.waypoint = null;
    return hero;
  }
  if (enemy.waypoint && distance(enemy, enemy.waypoint) > 2) return enemy.waypoint;
  const cell = tileIndex(enemy.x, enemy.y);
  let next = cell;
  for (const offset of neighbors) {
    const candidate = cell + offset;
    if (state.flow[candidate] >= 0 && state.flow[candidate] < state.flow[next]) next = candidate;
  }
  enemy.waypoint = point(next % COLS, Math.floor(next / COLS));
  return enemy.waypoint;
}

function advanceEnemy(enemy, dt) {
  const hero = state.hero;
  const pathLength = state.flow[tileIndex(enemy.x, enemy.y)];
  const nearby = distance(hero, enemy) < enemy.range && pathLength >= 0 && pathLength * TILE < enemy.range * 1.35;
  const homeDistance = distance(enemy, enemy.home);
  const target = nearby ? navigationTarget(enemy) : clearLine(enemy, enemy.home, enemy.radius) ? enemy.home : null;
  if (!target || (!nearby && homeDistance < 2)) return;
  const total = distance(enemy, target);
  if (total <= .01) return;
  const speed = Math.min(total, dt * enemy.speed * (nearby ? 1 : .44));
  move(enemy, (target.x - enemy.x) / total * speed, (target.y - enemy.y) / total * speed);
}

function burst(x, y, color, amount = 10) {
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomInt(16, 54);
    state.particles.push({ x, y, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed, color, life: .32 + Math.random() * .42 });
  }
}

function hurt() {
  const hero = state.hero;
  if (hero.safe > 0 || hero.dashTime > 0) return false;
  hero.safe = 1.15;
  if (state.ward > 0) {
    state.ward--;
    burst(hero.x, hero.y, "#ffdc8a");
    toast("Ward absorbed a hit.");
  } else {
    hero.hp--;
    burst(hero.x, hero.y, "#f98b82");
  }
  playSound("hit");
  refreshHud();
  if (hero.hp === 0) finish(false);
  return true;
}

function inputDirection() {
  const x = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")) + stick.x;
  const y = Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) + stick.y;
  const length = Math.hypot(x, y);
  const scale = Math.max(1, length);
  return { x: x / scale, y: y / scale, length };
}

function dash() {
  if (!state || state.ended || dialog.open || state.hero.dashCooldown > 0) return;
  const hero = state.hero;
  const direction = inputDirection();
  if (direction.length > .05) {
    hero.dx = direction.x / Math.min(1, direction.length);
    hero.dy = direction.y / Math.min(1, direction.length);
  }
  hero.dashTime = .24;
  hero.dashCooldown = 1.55;
  burst(hero.x, hero.y, "#a3e8b3", 6);
  playSound("dash");
}

function fire() {
  if (!state?.blaster || state.ended || dialog.open || state.hero.shotCooldown > 0) return;
  const hero = state.hero;
  let target;
  let closest = 166;
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    const range = distance(hero, enemy);
    if (range < closest && clearLine(hero, enemy)) {
      closest = range;
      target = enemy;
    }
  }
  const dx = target && closest > .1 ? (target.x - hero.x) / closest : hero.dx;
  const dy = target && closest > .1 ? (target.y - hero.y) / closest : hero.dy;
  state.bolts.push({ x: hero.x, y: hero.y, dx, dy, life: .74 });
  hero.shotCooldown = .32;
  playSound("fire");
}

function advanceBolts(dt) {
  for (const bolt of state.bolts) {
    bolt.life -= dt;
    if (bolt.life <= 0) continue;
    bolt.x += bolt.dx * dt * 242;
    bolt.y += bolt.dy * dt * 242;
    if (blocked(bolt.x, bolt.y)) {
      bolt.life = 0;
      continue;
    }
    const hit = state.enemies.find((enemy) => enemy.hp > 0 && distance(enemy, bolt) < enemy.radius + 3);
    if (!hit) continue;
    hit.hp--;
    bolt.life = 0;
    burst(hit.x, hit.y, hit.hp === 0 ? state.level.color.bright : "#ffc998");
    if (hit.hp === 0) {
      state.banished++;
      playSound("banish");
    }
  }
  state.bolts = state.bolts.filter((bolt) => bolt.life > 0);
}

function refreshPrompt() {
  const nearby = state.chests.find((chest) => !chest.open && distance(state.hero, chest) < 23) || null;
  if (nearby === state.nearby && prompt.hidden === !nearby) return;
  state.nearby = nearby;
  prompt.hidden = !nearby;
  if (nearby) byId("interact-label").textContent = `Open ${rewards[nearby.reward].name} chest`;
}

function advance(dt) {
  const { hero, exit, runes } = state;
  state.time += dt;
  hero.dashTime = Math.max(0, hero.dashTime - dt);
  hero.dashCooldown = Math.max(0, hero.dashCooldown - dt);
  hero.safe = Math.max(0, hero.safe - dt);
  hero.shotCooldown = Math.max(0, hero.shotCooldown - dt);
  const direction = inputDirection();
  if (hero.dashTime > 0) {
    move(hero, hero.dx * 242 * dt, hero.dy * 242 * dt);
    hero.bob = -1;
  } else {
    if (direction.length > .05) {
      hero.dx = direction.x / Math.min(1, direction.length);
      hero.dy = direction.y / Math.min(1, direction.length);
      move(hero, direction.x * 88 * dt, direction.y * 88 * dt);
    }
    hero.bob = direction.length > .05 ? Math.round(Math.sin(state.time * 19)) : 0;
  }
  if (keys.has(" ") || firingPointer !== null) fire();
  advanceBolts(dt);
  updateFlow();
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    advanceEnemy(enemy, dt);
    if (distance(hero, enemy) < hero.radius + enemy.radius - 2) hurt();
    if (state.ended) return;
  }
  const hazard = state.hazardsByTile.get(state.heroTile);
  if (hazard && hazardActive(hazard, state.time)) hurt();
  if (state.ended) return;
  for (const rune of runes) {
    if (rune.collected || distance(hero, rune) > 13) continue;
    rune.collected = true;
    state.collected++;
    burst(rune.x, rune.y, "#ffdc8a", 15);
    refreshHud();
    playSound("collect");
    toast(state.collected === runes.length ? "Portal open! Head for the exit." : `Runestone found · ${state.collected} / ${runes.length}`);
  }
  if (distance(hero, exit) < 17) {
    if (state.collected === runes.length) {
      finish(true);
      return;
    }
    if (state.toastUntil <= state.time) toast("Find all three runestones to open the portal.");
  }
  refreshPrompt();
  for (const particle of state.particles) {
    particle.x += particle.dx * dt;
    particle.y += particle.dy * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  byId("toast").hidden = state.time >= state.toastUntil;
  byId("dash-fill").style.width = `${100 * (1 - hero.dashCooldown / 1.55)}%`;
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(.033, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  if (state && !dialog.open && !state.ended && !document.hidden) {
    advance(dt);
    drawWorld(ctx, state);
  }
  requestAnimationFrame(frame);
}

function updateStick(event) {
  const bounds = joystick.getBoundingClientRect();
  const x = event.clientX - bounds.left - bounds.width / 2;
  const y = event.clientY - bounds.top - bounds.height / 2;
  const reach = 21;
  const divisor = Math.max(reach, Math.hypot(x, y));
  stick.x = x / divisor;
  stick.y = y / divisor;
  joystick.style.setProperty("--stick-x", `${stick.x * reach}px`);
  joystick.style.setProperty("--stick-y", `${stick.y * reach}px`);
}

function releaseStick() {
  stick.pointer = null;
  stick.x = 0;
  stick.y = 0;
  joystick.style.removeProperty("--stick-x");
  joystick.style.removeProperty("--stick-y");
}

joystick.addEventListener("pointerdown", (event) => {
  if (!state || dialog.open || stick.pointer !== null || event.button !== 0) return;
  stick.pointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  updateStick(event);
});
joystick.addEventListener("pointermove", (event) => {
  if (event.pointerId === stick.pointer) updateStick(event);
});
for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
  joystick.addEventListener(eventName, (event) => {
    if (event.pointerId === stick.pointer) releaseStick();
  });
  fireButton.addEventListener(eventName, (event) => {
    if (event.pointerId === firingPointer) firingPointer = null;
  });
}
fireButton.addEventListener("pointerdown", (event) => {
  if (firingPointer !== null || event.button !== 0) return;
  firingPointer = event.pointerId;
  fireButton.setPointerCapture(event.pointerId);
  fire();
});
fireButton.addEventListener("click", (event) => {
  if (event.detail === 0) fire();
});
byId("dash-button").addEventListener("click", dash);
prompt.addEventListener("click", interact);

const movementKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.key.toLowerCase();
  if (dialog.open) {
    if (dialogKind === "math" && /^[1-4]$/.test(key)) {
      event.preventDefault();
      answerQuestion(dialogBody.querySelectorAll(".answer")[Number(key) - 1]);
    }
    return;
  }
  if (!state) {
    if (key === "enter" && event.target === document.body) byId("start-button").click();
    return;
  }
  if (key === " " && event.target.closest?.("button")) return;
  if (movementKeys.has(key) || key === " ") {
    event.preventDefault();
    keys.add(key);
  }
  if (event.repeat) return;
  if (key === "shift") dash();
  if (key === "e") interact();
  if (key === "escape") pauseGame();
});
document.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", resetInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetInput();
});
window.addEventListener("resize", resizeWorld);

byId("sound-button").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  saveSetting("brave-smart-sound", soundEnabled ? "on" : "off");
  updateSoundButton();
  if (soundEnabled) playSound("start");
});
byId("help-button").addEventListener("click", openHelp);
byId("home-button").addEventListener("click", confirmLeave);
byId("pause-button").addEventListener("click", pauseGame);
byId("start-button").addEventListener("click", () => startLevel(progress === levels.length ? 0 : progress));
byId("level-grid").addEventListener("click", (event) => {
  const card = event.target.closest("[data-level]");
  if (card && !card.disabled) startLevel(Number(card.dataset.level));
});
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (dialogKind === "result") showMenu();
  else dismissDialog();
});
dialogBody.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.hasAttribute("data-answer")) answerQuestion(button);
  if (button.dataset.action === "resume") dismissDialog();
  if (button.dataset.action === "menu") showMenu();
  if (button.dataset.action === "retry") startLevel(state.index);
  if (button.dataset.action === "next") startLevel(state.index + 1);
});

for (let i = 0; i < 3; i++) {
  const heart = document.createElement("canvas");
  heart.width = heart.height = 16;
  heart.setAttribute("aria-hidden", "true");
  heart.dataset.icon = "heart";
  byId("health").append(heart);
}
for (const icon of document.querySelectorAll("[data-icon]")) drawIcon(icon, icon.dataset.icon);
drawTitle("title-brave", "BRAVE", "#f5f3df", "#3b5c47");
drawTitle("title-smart", "& SMART", "#a6efb3", "#3c7753");
updateSoundButton();
renderMenu();
requestAnimationFrame(frame);
