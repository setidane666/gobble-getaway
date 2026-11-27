// Drawing only: world state and screen in, pixels out. 1280x720 field scaled to fit
// the window. Autumn palette, stage backdrops (farmyard, barn, kitchen, forest gate),
// a hand-drawn turkey and farmer, HUD, and title / pause / end panels.
import { FIELD, FONT, LIVES, PALETTE, STAGES } from './config.js';
import { KIND_BUSH, KIND_CORN, KIND_FEATHER, KIND_HAY, KIND_KNIFE, KIND_OVEN, KIND_PIE, KIND_PUMPKIN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }
  function bar(x, y, w, h, frac, color, bg) {
    context.fillStyle = bg || '#00000088';
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  }

  function drawTurkey(p, hiding) {
    const cx = p.x + p.width / 2, base = p.y + p.height;
    const bob = p.onGround ? Math.sin(p.runCycle * 6) * 2 : 0;
    context.save();
    if (hiding) context.globalAlpha = 0.45;
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      context.fillStyle = PALETTE.tail[i];
      context.beginPath();
      context.arc(cx - 14, base - 22 + bob, 26 - i * 2, Math.PI * 1.05, Math.PI * 1.95);
      context.fill();
    }
    // Body, head, beak, wattle, legs.
    context.fillStyle = PALETTE.turkey;
    context.beginPath(); context.ellipse(cx + 6, base - 24 + bob, 26, 22, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.head;
    context.beginPath(); context.arc(cx + 26, base - 48 + bob, 11, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath(); context.moveTo(cx + 36, base - 50 + bob); context.lineTo(cx + 48, base - 46 + bob); context.lineTo(cx + 36, base - 42 + bob); context.closePath(); context.fill();
    context.fillStyle = PALETTE.wattle;
    context.fillRect(cx + 30, base - 40 + bob, 5, 10);
    context.fillStyle = '#222';
    context.beginPath(); context.arc(cx + 29, base - 51 + bob, 2, 0, Math.PI * 2); context.fill();
    context.strokeStyle = PALETTE.turkeyDark; context.lineWidth = 4;
    const step = Math.sin(p.runCycle * 6) * 7;
    context.beginPath(); context.moveTo(cx - 2, base - 6); context.lineTo(cx - 2 + step, base + 2); context.moveTo(cx + 14, base - 6); context.lineTo(cx + 14 - step, base + 2); context.stroke();
    context.restore();
  }

  function drawFarmer(f) {
    const cx = f.x + f.width / 2, base = f.y + f.height;
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(f.x + 8, base - 52, f.width - 16, 52);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(f.x + 4, base - 78, f.width - 8, 30);
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath(); context.arc(cx, base - 86, 13, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.fillRect(cx - 16, base - 102, 32, 8);
    context.fillRect(cx - 9, base - 116, 18, 16);
    // Arms reaching forward, eyes on the turkey.
    context.strokeStyle = PALETTE.farmerShirt; context.lineWidth = 7;
    context.beginPath(); context.moveTo(cx + 10, base - 66); context.lineTo(cx + 34, base - 48); context.stroke();
    context.fillStyle = '#222';
    context.beginPath(); context.arc(cx + 6, base - 88, 2, 0, Math.PI * 2); context.fill();
    const mark = f.mode === 'chase' ? '!' : f.mode === 'search' ? '?' : '';
    if (mark) text(mark, cx, base - 128, 34, PALETTE.danger, 'center');
  }

  function drawBackdrop(state) {
    const stage = STAGES[state.stage];
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, stage.sky[0]); grad.addColorStop(1, stage.sky[1]);
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun, clouds, distant hills.
    context.fillStyle = '#ffe9a8';
    context.beginPath(); context.arc(1120, 90, 44, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#ffffff55';
    for (const [cx, cy] of [[220, 110], [560, 70], [900, 140]]) {
      context.beginPath(); context.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2); context.fill();
    }
    context.fillStyle = '#00000022';
    context.beginPath(); context.ellipse(300, 620, 420, 90, 0, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.ellipse(980, 620, 460, 100, 0, 0, Math.PI * 2); context.fill();
    // Stage scenery.
    if (state.stage === 0) {
      context.strokeStyle = '#6b3d20'; context.lineWidth = 6;
      for (let x = 40; x < FIELD.width; x += 90) { context.beginPath(); context.moveTo(x, 560); context.lineTo(x, 620); context.stroke(); }
      context.beginPath(); context.moveTo(0, 575); context.lineTo(FIELD.width, 575); context.moveTo(0, 600); context.lineTo(FIELD.width, 600); context.stroke();
    } else if (state.stage === 1) {
      context.fillStyle = '#7e2f1d';
      context.fillRect(60, 380, 220, 240);
      context.beginPath(); context.moveTo(40, 380); context.lineTo(170, 300); context.lineTo(300, 380); context.closePath(); context.fill();
      context.fillStyle = '#3a2415'; context.fillRect(140, 500, 60, 120);
    } else if (state.stage === 2) {
      context.fillStyle = '#e8dcc0';
      for (let y = 120; y < 560; y += 56) for (let x = 0; x < FIELD.width; x += 56) { context.fillStyle = (x + y) % 112 === 0 ? '#e8dcc0' : '#d9c9a3'; context.fillRect(x, y, 54, 54); }
      context.fillStyle = '#8a5a2e'; context.fillRect(0, 520, FIELD.width, 26);
    } else {
      context.fillStyle = '#2f4a24';
      for (const x of [120, 300, 1080, 1200]) {
        context.fillRect(x, 420, 26, 200);
        context.beginPath(); context.arc(x + 13, 400, 60, 0, Math.PI * 2); context.fill();
      }
      text('FOREST GATE — FREEDOM', FIELD.width / 2, 120, 30, '#fff3d6', 'center');
    }
    context.fillStyle = stage.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = '#00000018';
    context.fillRect(0, FIELD.groundY, FIELD.width, 8);
  }

  function drawEntities(state) {
    for (const e of state.entities) {
      if (!e.active) continue;
      if (e.kind === KIND_KNIFE) {
        // Landing telegraph: a red shadow grows on the ground where it will land.
        context.fillStyle = '#e5534b55';
        const progress = Math.min(1, Math.max(0, (e.y + e.height) / FIELD.groundY));
        context.beginPath();
        context.ellipse(e.x + e.width / 2, FIELD.groundY + 6, 12 + progress * 22, 5 + progress * 4, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PALETTE.handle;
        context.fillRect(e.x + e.width * 0.4, e.y, e.width * 0.2, e.height * 0.35);
        context.fillStyle = PALETTE.knife;
        context.beginPath();
        context.moveTo(e.x, e.y + e.height * 0.35); context.lineTo(e.x + e.width, e.y + e.height * 0.35);
        context.lineTo(e.x + e.width / 2, e.y + e.height); context.closePath(); context.fill();
      } else if (e.kind === KIND_OVEN) {
        context.fillStyle = PALETTE.oven;
        context.fillRect(e.x, e.y, e.width, e.height);
        context.fillStyle = PALETTE.ovenFire;
        context.beginPath(); context.arc(e.x + e.width / 2, e.y + e.height - 12, 22 + Math.sin(state.elapsed * 9) * 5, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#111'; context.fillRect(e.x + 12, e.y + 10, e.width - 24, 18);
        text('OVEN', e.x + e.width / 2, e.y + 26, 14, '#fff', 'center');
      } else if (e.kind === KIND_PUMPKIN) {
        context.fillStyle = PALETTE.pumpkin;
        context.beginPath(); context.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, e.height / 2, 0, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#3d6b1e'; context.fillRect(e.x + e.width / 2 - 3, e.y - 8, 6, 12);
      } else if (e.kind === KIND_HAY) {
        context.fillStyle = PALETTE.hay;
        context.beginPath(); context.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 2, e.height / 2, 0, 0, Math.PI * 2); context.fill();
        context.strokeStyle = '#a8761e'; context.lineWidth = 3;
        context.beginPath(); context.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width / 3, e.height / 3, 0, 0, Math.PI * 2); context.stroke();
        text('HIDE', e.x + e.width / 2, e.y - 8, 14, '#fff3d6', 'center');
      } else if (e.kind === KIND_BUSH) {
        context.fillStyle = PALETTE.bush;
        context.beginPath(); context.arc(e.x + 28, e.y + 40, 30, 0, Math.PI * 2); context.arc(e.x + 70, e.y + 34, 34, 0, Math.PI * 2); context.arc(e.x + 92, e.y + 48, 24, 0, Math.PI * 2); context.fill();
        text('HIDE', e.x + e.width / 2, e.y - 8, 14, '#fff3d6', 'center');
      }
    }
    for (const p of state.pickups) {
      if (!p.active) continue;
      if (p.kind === KIND_CORN) {
        context.fillStyle = PALETTE.corn;
        context.beginPath(); context.ellipse(p.x + 13, p.y + 13, 9, 13, 0, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#3d6b1e'; context.fillRect(p.x + 10, p.y - 4, 6, 8);
      } else if (p.kind === KIND_PIE) {
        context.fillStyle = PALETTE.pie;
        context.beginPath(); context.moveTo(p.x, p.y + 26); context.lineTo(p.x + 34, p.y + 26); context.lineTo(p.x + 17, p.y); context.closePath(); context.fill();
      } else if (p.kind === KIND_FEATHER) {
        context.fillStyle = '#fff3d6';
        context.beginPath(); context.ellipse(p.x + 13, p.y + 13, 8, 16, 0.5, 0, Math.PI * 2); context.fill();
      }
    }
  }

  function drawHud(state) {
    context.fillStyle = '#00000055';
    context.fillRect(0, 0, FIELD.width, 64);
    text(`Score ${Math.floor(state.score)}`, 24, 42, 28, PALETTE.text);
    text(`${Math.floor(state.distance)} m / 1000 m`, FIELD.width / 2 - 60, 42, 28, PALETTE.text);
    text(STAGES[state.stage].name, 1030, 42, 24, PALETTE.accent, 'right');
    for (let i = 0; i < LIVES; i += 1) {
      context.fillStyle = i < state.lives ? PALETTE.wattle : '#ffffff33';
      context.beginPath(); context.arc(1050 + i * 30, 32, 10, 0, Math.PI * 2); context.fill();
    }
    // Farmer suspicion meter.
    text('Farmer', 24, 88, 16, PALETTE.text);
    bar(100, 76, 180, 12, state.farmer.suspicion / 100, state.farmer.suspicion >= 70 ? PALETTE.danger : PALETTE.accent);
    text(state.farmer.mode, 290, 88, 16, PALETTE.muted);
    if (state.player.boost > 0) text('FEATHER BOOST!', 1080, 88, 16, PALETTE.accent, 'right');
    // Distance progress to the forest gate.
    bar(24, FIELD.height - 18, FIELD.width - 48, 8, state.distance / 1000, PALETTE.accent);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2, y = (FIELD.height - height) / 2;
    context.fillStyle = '#00000088';
    context.fillRect(x - 12, y - 12, PANEL.width + 24, height + 24);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.accent, 'center');
  }

  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackdrop(state);
    drawEntities(state);
    drawFarmer(state.farmer);
    drawTurkey(state.player, state.player.hiding);
    if (screen === SCREEN_TITLE) {
      drawPanel('GOBBLE GETAWAY', [
        'A turkey escapes becoming Thanksgiving dinner.',
        'Outrun the farmer. Dodge knives, ovens and pumpkins.',
        'Hide in hay and bushes. Grab corn and pie. Reach the forest.',
        'Farmyard → Barn → Kitchen → Forest Gate (1000 m).',
        `Best ${best}`,
      ], 'Press Space or click to start');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', ['The farmer waits for no turkey — except now.'], 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      if (state.escaped) {
        drawPanel('ESCAPED!', [`Score ${Math.floor(state.score)}`, `Distance ${Math.floor(state.distance)} m — the forest gate!`, `Best ${best}`], 'Press Space or click to run again');
      } else {
        drawPanel('CAUGHT FOR DINNER', [`Score ${Math.floor(state.score)}`, `Distance ${Math.floor(state.distance)} m of 1000 m`, `Best ${best}`], 'Press Space or click to try again');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
