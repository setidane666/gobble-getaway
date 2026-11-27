// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. Screens: title, play, paused, over
// (caught or escaped). ?seed=N fixes the run. ?shot=start|play|end|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_STAGE } from './world.js';
import { ACTION_CONFIRM, ACTION_JUMP, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private windows */ }
}

function runShot(name) {
  const scene = stageShot(name, world);
  window.__shotResult = { screen: scene.screen, score: Math.floor(scene.best), distance: Math.floor(world.state.distance), lives: world.state.lives, escaped: world.state.escaped, reason: world.state.reason, stage: world.state.stage, lastHit: world.state.lastHit, hits: world.state.hits || 0 };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, Math.floor(scene.best));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  function announce(message) { status.textContent = message; }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock(); audio.gobble();
    announce('Playing. 5 lives. Reach the forest gate at 1000 metres.');
  }
  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) { best = Math.floor(world.state.score); saveBest(best); }
    if (world.state.escaped) { audio.win(); announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`); }
    else { audio.lose(); announce(`Caught for dinner. Score ${Math.floor(world.state.score)}. Best ${best}.`); }
  }

  function step(jumpPressed) {
    if (screen === SCREEN_TITLE) { world.step(STEP, { dir: 0, jump: false, hide: false }, true); return; }
    const events = world.step(STEP, { dir: input.direction(), jump: jumpPressed, hide: input.hiding() }, false);
    if (events & EVENT_HIT) { audio.hit(); announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`); }
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_STAGE) { audio.stage(); announce(`Stage: ${['Farmyard', 'Barn', 'Kitchen', 'Forest Gate'][world.state.stage]}.`); }
    if (events & EVENT_ESCAPED) endGame();
    else if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      let jumpQueued = Boolean(actions & ACTION_JUMP);
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) { step(jumpQueued); jumpQueued = false; accumulator -= STEP; }
    } else accumulator = 0;
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });
  announce('Gobble Getaway. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
