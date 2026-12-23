"use strict";

const spriteArt = {
  crest: [".....llll.......", "...llmmmlll.....", "..lmmmmmmmml....", "..lmdmmmmdml....", "..lmdmlmmdml....", "..lmdlllldml....", "..lmdlllldml....", "..lmdmllmdml....", "...lmmlmmml.....", "...lmmgmmml.....", "....lmmmml......", ".....lmml.......", "......ll........"],
  forest: [".......l........", "......lll.......", "......lmm.......", ".....llmmm..l...", "....lllmmmm.lm..", ".....llmmm.llmm.", "...llllmmmmm.mm.", "..llllmmmmmmmmm.", "...llllmmmmmm...", "...lllmmmmmmmm..", "..llllmmmmmmmmm.", "......gg..gg....", "......gg..gg....", "....dddddddddd.."],
  cavern: ["........l.......", ".......lll......", "......lllm......", "......lllmm.....", "..l..llllmm.....", "..lm.llllmmm....", ".llmmllllmmm.l..", ".llmmllmmmmm.ll.", ".lmmmllmmmmm.lm.", "..mmllmmmmmmllm.", "..dmlmmmmmmllmm.", "...dmmmmmmllmm..", "....dddddddd...."],
  keep: [".......g........", ".......ggg......", "....m..g........", "...lmm.g...m....", "...lmmlm..lmm...", "..llmmmmmmmmm...", "..lmmmmmmmmmm...", "..lmdmmmmmdmm...", "..lmmmmmmmmmm...", "..lmmmmgmmmmm...", "..lmmmgdgmmmm...", "..lmmgdddmmmm...", "..ddddddddddd..."],
  muted: ["................", "................", "......l.........", ".....ll.........", "....lll.........", ".llllll.........", ".llllll..l..l...", ".llllll...ll....", ".llllll...ll....", ".llllll..l..l...", "....lll.........", ".....ll.........", "......l........."],
  sound: ["................", "................", "......l.........", ".....ll.....l...", "....lll......l..", ".llllll...l...l.", ".llllll....l..l.", ".llllll....l..l.", ".llllll....l..l.", ".llllll...l...l.", "....lll......l..", ".....ll.....l...", "......l........."],
  heart: ["................", "..lll....lll....", ".lmgml..lmmml...", ".lmmml.llmmml...", ".lmmmmmlmmmml...", ".lmmmmmmmmmml...", "..lmmmmmmmml....", "...lmmmmmml.....", "....lmmmml......", ".....lmml.......", "......ll........"],
  blaster: ["................", "...........l....", "...........l....", ".........llmll..", ".....lll...l....", "..ggglllmggl....", "..gllllmmmgl....", "..gggmmmmgg.....", "....gmg.........", "....gmgg........", "...gggg.........", "................"],
  ward: ["................", "...lllllllll....", "..lmmllllmmml...", "..lmmllllmmml...", "..lmlllmmllml...", "..lmlllmmllml...", "..lmmllllmmml...", "...lmllllmml....", "...lmmmmmml.....", "....lmmmml......", ".....lmml.......", "......ll........"],
  hero: ["....gggg....", "...gmmmmg...", "..gmmmmmgg..", "..gllllllg..", "..gldlldlg..", "...llllll...", "..rrrrrrrr..", ".ddmmrrmddl.", ".dmmmrmmdl..", ".ddmmmmmdd..", "..gg..gg....", "..gg..gg...."],
  slime: ["............", ".....lll....", "...llmmml...", "..lmmmmmml..", ".lmlmmmmml..", ".lmlmmmdmml.", ".lmmmmmdmml.", ".lmdmdmmmml.", ".lmmmmmmmml.", "..lllllll..."],
  bat: ["............", "l..........l", "ll..l..l..ll", "lmm.l..l.mml", "lmmmlmmlmmml", ".lmmmdmdmml.", "..lmmmmml...", "...llmll....", "....lll....."],
  guard: ["..l......l..", "..ll....ll..", "..llllllll..", ".llmmmmmmll.", ".lmglmlgmlm.", ".lmmmmmmlml.", ".lmmmmmmmll.", ".dllmmllldl.", ".dlmllmlddl.", "..ll..ll....", "..dl..ld...."],
};

const spriteColors = {
  crest: { l: "#a9efb5", m: "#3b7850", d: "#275239", g: "#e9cc86" },
  forest: { l: "#9bd99f", m: "#59a66b", g: "#dbb57b", d: "#386b4b" },
  cavern: { l: "#d7b8fa", m: "#906bbd", d: "#58416b" },
  keep: { l: "#efb682", m: "#be7854", g: "#f0cd87", d: "#66473d" },
  muted: { l: "#aec2b6" },
  sound: { l: "#a9efb5" },
  heart: { l: "#a64449", m: "#ee797b", g: "#ffd2bc" },
  heartEmpty: { l: "#5e5c56", m: "#273b32", g: "#273b32" },
  blaster: { l: "#c4ffd3", m: "#73d796", g: "#377252" },
  ward: { l: "#ffe3a0", m: "#b37d54" },
  hero: { g: "#282122", m: "#388e80", l: "#edc18c", d: "#214747", r: "#ea8c4b" },
  slime: { l: "#97e29e", m: "#4b9a67", d: "#21332a" },
  bat: { l: "#cb9aee", m: "#725396", d: "#f6d98e" },
  guard: { l: "#ef9978", m: "#975651", d: "#56333a", g: "#ffe090" },
};

const titleGlyphs = {
  B: ["111110", "110011", "110011", "111110", "110011", "110011", "111110"],
  R: ["111110", "110011", "110011", "111110", "110110", "110011", "110011"],
  A: ["011110", "110011", "110011", "111111", "110011", "110011", "110011"],
  V: ["110011", "110011", "110011", "110011", "110011", "011110", "001100"],
  E: ["111111", "110000", "110000", "111110", "110000", "110000", "111111"],
  "&": ["011100", "110110", "110100", "011011", "110110", "110011", "011101"],
  S: ["011111", "110000", "110000", "011110", "000011", "000011", "111110"],
  M: ["110011", "111111", "111111", "110011", "110011", "110011", "110011"],
  T: ["111111", "001100", "001100", "001100", "001100", "001100", "001100"],
};

function drawSprite(ctx, name, x, y, scale = 1, palette = spriteColors[name]) {
  spriteArt[name].forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      const color = palette[row[column]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + column * scale, y + rowIndex * scale, scale, scale);
    }
  });
}

function drawIcon(canvas, name, palette) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawSprite(ctx, name, 0, 1, 1, palette);
}

function drawTitle(id, label, color, shadow) {
  const ctx = document.getElementById(id).getContext("2d");
  for (const [offsetX, offsetY, paint] of [[1, 2, shadow], [0, 0, color]]) {
    let position = 0;
    ctx.fillStyle = paint;
    for (const letter of label) {
      titleGlyphs[letter]?.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === "1") ctx.fillRect(position + x + offsetX, y + offsetY, 1, 1);
        }
      });
      position += letter === " " ? 5 : 7;
    }
  }
}

function tileNoise(column, row) {
  return ((column * 113 + row * 197) ^ (column * row * 31)) % 101;
}

function makeTerrain(level, solid) {
  const terrain = document.createElement("canvas");
  terrain.width = WORLD_WIDTH;
  terrain.height = WORLD_HEIGHT;
  const ctx = terrain.getContext("2d");
  const colors = level.color;
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLS; column++) {
      const x = column * TILE;
      const y = row * TILE;
      const index = row * COLS + column;
      const noise = tileNoise(column, row);
      ctx.fillStyle = noise < 38 ? colors.light : colors.floor;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = colors.detail;
      ctx.globalAlpha = .38;
      ctx.fillRect(x + (noise % 10), y + (noise % 12), 3, 2);
      if (noise % 4 === 0) ctx.fillRect(x + 14, y + 15, 2, 2);
      ctx.globalAlpha = 1;
      if (!solid[index]) continue;
      const bottomEdge = row === ROWS - 1 || !solid[index + COLS];
      ctx.fillStyle = colors.wall;
      ctx.fillRect(x, y, TILE, TILE);
      if (level.theme === "forest") {
        ctx.fillStyle = colors.face;
        ctx.fillRect(x + 2, y + 2, 16, 12);
        ctx.fillRect(x + 5, y, 10, 16);
        ctx.fillStyle = colors.rim;
        ctx.fillRect(x + 4 + noise % 5, y + 2, 5, 2);
        ctx.fillRect(x + 3, y + 4, 2, 4);
      } else {
        ctx.fillStyle = colors.face;
        ctx.fillRect(x + 1, y + 1, 18, 15);
        ctx.fillStyle = colors.rim;
        ctx.fillRect(x + 1, y + 1, 17, 2);
        ctx.fillRect(x + 2 + noise % 8, y + 7, 6, 1);
      }
      if (bottomEdge) {
        ctx.fillStyle = "#0003";
        ctx.fillRect(x, y + 16, TILE, 4);
      }
    }
  }
  return terrain;
}

function drawGem(ctx, x, y, color, light = "#fff1bd") {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - 7, 4, 14);
  ctx.fillRect(x - 4, y - 5, 8, 10);
  ctx.fillRect(x - 6, y - 2, 12, 4);
  ctx.fillStyle = light;
  ctx.fillRect(x - 2, y - 5, 2, 6);
  ctx.fillRect(x - 4, y - 2, 2, 2);
}

function drawChest(ctx, chest) {
  const x = Math.round(chest.x);
  const y = Math.round(chest.y);
  ctx.fillStyle = "#131724";
  ctx.fillRect(x - 10, y - 7, 20, 15);
  ctx.fillStyle = chest.open ? "#60463a" : "#9b6342";
  ctx.fillRect(x - 8, y - 6, 16, 12);
  ctx.fillStyle = chest.open ? "#24252b" : "#d7a35b";
  ctx.fillRect(x - 8, y - 5, 16, 5);
  ctx.fillStyle = "#473630";
  ctx.fillRect(x - 8, y, 16, 2);
  if (!chest.open) {
    ctx.fillStyle = "#ffe39a";
    ctx.fillRect(x - 2, y - 1, 4, 5);
  }
}

function drawPortal(ctx, exit, open, color, time) {
  const x = Math.round(exit.x);
  const y = Math.round(exit.y);
  ctx.fillStyle = "#0e1818";
  ctx.fillRect(x - 15, y - 13, 30, 25);
  ctx.fillRect(x - 12, y - 18, 24, 7);
  ctx.fillRect(x - 7, y - 21, 14, 5);
  ctx.fillStyle = "#547064";
  ctx.fillRect(x - 13, y - 13, 5, 21);
  ctx.fillRect(x + 8, y - 13, 5, 21);
  ctx.fillRect(x - 10, y - 17, 20, 4);
  ctx.fillRect(x - 5, y - 19, 10, 3);
  ctx.fillStyle = open ? color : "#34433e";
  ctx.globalAlpha = open ? .55 + Math.sin(time * 6) * .16 : 1;
  ctx.fillRect(x - 7, y - 12, 14, 19);
  ctx.fillRect(x - 5, y - 15, 10, 3);
  ctx.globalAlpha = 1;
  if (open) drawGem(ctx, x, y - 3, color, "#ffffff");
  ctx.fillStyle = "#759082";
  ctx.fillRect(x - 16, y + 8, 32, 3);
}

function drawHazard(ctx, tile, time, color) {
  const active = hazardActive(tile, time);
  const x = tile.column * TILE;
  const y = tile.row * TILE;
  ctx.fillStyle = active ? color : "#191a27";
  ctx.globalAlpha = active ? .37 : .32;
  ctx.fillRect(x + 1, y + 1, 18, 18);
  ctx.globalAlpha = active ? .9 : .38;
  ctx.fillStyle = color;
  for (const [dx, dy] of [[4, 5], [13, 7], [8, 14]]) {
    ctx.fillRect(x + dx, y + dy, 2, active ? 5 : 2);
    if (active) ctx.fillRect(x + dx - 1, y + dy + 3, 4, 2);
  }
  ctx.globalAlpha = 1;
}

function hazardActive(tile, time) {
  return (time + tile.phase) % 2.6 > 1.48;
}

function drawWorld(ctx, state) {
  const { level, hero, time, terrain } = state;
  const moveX = Math.min(Math.max(0, Math.round(hero.x - ctx.canvas.width / 2)), Math.max(0, WORLD_WIDTH - ctx.canvas.width));
  const centerX = Math.max(0, Math.floor((ctx.canvas.width - WORLD_WIDTH) / 2));
  ctx.fillStyle = level.color.wall;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(centerX - moveX, 0);
  ctx.drawImage(terrain, 0, 0);
  for (const tile of state.hazards) drawHazard(ctx, tile, time, level.color.hazard);
  const gateOpen = state.collected === state.runes.length;
  drawPortal(ctx, state.exit, gateOpen, level.color.bright, time);
  for (const rune of state.runes) {
    if (rune.collected) continue;
    const bob = Math.round(Math.sin(time * 4 + rune.x) * 2);
    ctx.fillStyle = "#152922";
    ctx.fillRect(rune.x - 8, rune.y + 6, 16, 4);
    drawGem(ctx, rune.x, rune.y - 2 + bob, "#e6b95c");
  }
  for (const chest of state.chests) drawChest(ctx, chest);
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0) continue;
    const x = Math.round(enemy.x);
    const y = Math.round(enemy.y);
    ctx.fillStyle = "#0e171975";
    ctx.fillRect(x - 8, y + 5, 16, 5);
    const bob = Math.round(Math.sin(time * 9 + enemy.offset) * (enemy.type === "bat" ? 3 : 1));
    drawSprite(ctx, enemy.type, x - 12, y - 13 + bob, 2);
    if (enemy.type === "guard" && enemy.hp === 1) {
      ctx.fillStyle = "#ffd18c";
      ctx.fillRect(x - 3, y - 17, 6, 2);
    }
  }
  if (hero.dashTime > 0) {
    ctx.globalAlpha = .35;
    drawSprite(ctx, "hero", Math.round(hero.x - 12 - hero.dx * 10), Math.round(hero.y - 15 - hero.dy * 10), 2);
    ctx.globalAlpha = 1;
  }
  for (const bolt of state.bolts) {
    ctx.fillStyle = "#80d590";
    ctx.fillRect(Math.round(bolt.x - bolt.dx * 5) - 2, Math.round(bolt.y - bolt.dy * 5) - 2, 4, 4);
    ctx.fillStyle = "#e0ffd3";
    ctx.fillRect(Math.round(bolt.x) - 2, Math.round(bolt.y) - 2, 4, 4);
  }
  for (const particle of state.particles) {
    ctx.fillStyle = particle.color;
    ctx.globalAlpha = Math.min(1, particle.life * 4);
    ctx.fillRect(Math.round(particle.x), Math.round(particle.y), 2, 2);
  }
  ctx.globalAlpha = 1;
  const x = Math.round(hero.x);
  const y = Math.round(hero.y);
  ctx.fillStyle = "#0d1918a0";
  ctx.fillRect(x - 8, y + 5, 16, 5);
  if (hero.safe <= 0 || Math.floor(hero.safe * 12) % 2 === 0) {
    ctx.save();
    ctx.translate(x, y);
    if (hero.dx < -.05) ctx.scale(-1, 1);
    drawSprite(ctx, "hero", -12, -17 + hero.bob, 2);
    if (state.blaster) {
      ctx.fillStyle = "#8be9a3";
      ctx.fillRect(7, -3 + hero.bob, 7, 3);
      ctx.fillStyle = "#cfeb9d";
      ctx.fillRect(12, -4 + hero.bob, 3, 4);
    }
    ctx.restore();
  }
  if (state.startShieldRemaining > 0) {
    ctx.globalAlpha = .7 + Math.sin(time * 6) * .15;
    ctx.fillStyle = "#b6f4d6";
    ctx.fillRect(x - 9, y - 21, 18, 2);
    ctx.fillRect(x - 9, y + 10, 18, 2);
    for (const side of [-1, 1]) {
      ctx.fillRect(x + side * 12 - 1, y - 19, 2, 3);
      ctx.fillRect(x + side * 15 - 1, y - 16, 2, 22);
      ctx.fillRect(x + side * 12 - 1, y + 6, 2, 4);
    }
    ctx.globalAlpha = 1;
  } else if (state.ward > 0) {
    ctx.strokeStyle = "#e8c67180";
    ctx.strokeRect(x - 13.5, y - 18.5, 27, 28);
  }
  ctx.restore();
}
