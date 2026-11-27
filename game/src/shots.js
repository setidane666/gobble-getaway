// Screenshot scenes behind ?shot=start|play|end|escaped. Each plays the real rules
// forward from a fresh world for a fixed time, steered by an autopilot, so the frame is
// what a short game really looks like and the same seed always gives the same frame.
// The play / escaped pilots look ahead and jump, dodge and hide; the end pilot is
// careless, so it is caught — as a hurried player is.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_HAY, KIND_BUSH, KIND_CORN, KIND_KNIFE, KIND_OVEN, KIND_PUMPKIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const LIMIT_SECONDS = 400;

export function nearestHazard(state) {
  let best = null;
  for (const e of state.entities) {
    if (!e.active) continue;
    if (e.kind !== KIND_OVEN && e.kind !== KIND_PUMPKIN) continue;
    const gap = e.x - (state.player.x + state.player.width);
    if (gap > -20 && gap < 400 && (best === null || gap < best.gap)) best = { gap, kind: e.kind };
  }
  return best;
}
function nearestCover(state) {
  for (const e of state.entities) {
    if (!e.active || (e.kind !== KIND_HAY && e.kind !== KIND_BUSH)) continue;
    if (Math.abs((e.x + e.width / 2) - (state.player.x + state.player.width / 2)) < 90) return e;
  }
  return null;
}
function nearestCorn(state) {
  let best = null;
  for (const p of state.pickups) {
    if (!p.active || p.kind !== KIND_CORN) continue;
    if (p.x > state.player.x && (best === null || p.x < best.x)) best = p;
  }
  return best;
}
export function knifeAbove(state) {
  // The knife that will reach the turkey's height soonest, roughly overhead.
  let best = null, bestTime = Infinity;
  for (const e of state.entities) {
    if (!e.active || e.kind !== KIND_KNIFE) continue;
    const dy = state.player.y - e.y;
    if (dy <= 0) continue;
    const time = dy / e.speed;
    if (time < 1.5 && Math.abs(e.x - state.player.x) < 180 && time < bestTime) { best = e; bestTime = time; }
  }
  return best;
}

// A knife already low and right on top of the turkey — jumping into it is fatal.
function knifeImminent(state) {
  const centre = state.player.x + state.player.width / 2;
  for (const e of state.entities) {
    if (!e.active || e.kind !== KIND_KNIFE) continue;
    if (Math.abs((e.x + e.width / 2) - centre) < 100 && e.y > state.player.y - 220) return true;
  }
  return false;
}

// Any falling knife that will reach the turkey's height within ~1.4 s and whose
// landing spot is near the turkey's centre — earlier knives are not worth fleeing.
function knifeThreat(state) {
  const centre = state.player.x + state.player.width / 2;
  for (const e of state.entities) {
    if (!e.active || e.kind !== KIND_KNIFE) continue;
    const dy = state.player.y - e.y;
    if (dy <= 0) continue;
    if (dy / e.speed > 1.4) continue;
    if (Math.abs((e.x + e.width / 2) - centre) < 170 && e.y < FIELD.groundY) return e;
  }
  return null;
}

// Of the three ways to move, the one that keeps the turkey furthest from every
// falling knife's landing spot 0.6 s ahead.
function knifeSafeDir(state) {
  let bestDir = 0, bestScore = -Infinity;
  for (const dir of [-1, 0, 1]) {
    const cx = state.player.x + state.player.width / 2 + dir * PLAYER.speed * 0.6;
    let score = dir === 0 ? -5 : 0;
    for (const e of state.entities) {
      if (!e.active || e.kind !== KIND_KNIFE) continue;
      score += Math.min(Math.abs((e.x + e.width / 2) - cx), 200);
    }
    if (score > bestScore) { bestScore = score; bestDir = dir; }
  }
  return bestDir;
}

// Smart pilot: timed jumps (late, so the turkey is still high when the hazard
// passes under it), retreat left from ground hazards while there is room, sidestep
// falling knives — never jump into one — and hide only when nothing threatens.
export function smartPilot(state) {
  const input = { dir: 0, jump: false, hide: false };
  const farmerGap = state.player.x - state.farmer.x;
  const cover = nearestCover(state);
  const knife = knifeThreat(state);
  const hazard = nearestHazard(state);
  // Timed jump: only when the hazard is close and no knife is already on top.
  if (hazard && hazard.gap < 140 && !knifeImminent(state) && state.player.onGround) { input.jump = true; return input; }
  // Mid-jump with a ground hazard still close: keep moving right so it passes
  // under the turkey quickly — sidestepping left only stretches its transit.
  if (!state.player.onGround && hazard && hazard.gap < 250) { input.dir = 1; return input; }
  if (knife) { input.dir = knifeSafeDir(state); return input; }
  if (!state.player.onGround) { input.dir = 1; return input; }
  if (farmerGap < 220 && cover) { input.hide = true; return input; }
  const corn = nearestCorn(state);
  if (corn) {
    const centre = state.player.x + state.player.width / 2;
    if (corn.x + 13 > centre + 10) input.dir = 1;
    else if (corn.x + 13 < centre - 10) input.dir = -1;
  } else {
    // No corn to chase: hold the middle of the field, with room to dodge either way.
    const centre = state.player.x + state.player.width / 2;
    if (centre < 480) input.dir = 1;
    else if (centre > 640) input.dir = -1;
  }
  // Fleeing the farmer: run right only while there is room; pinned at the right
  // edge the turkey just runs into the next hazard.
  if (farmerGap < 110 && state.player.x < 620) input.dir = 1;
  return input;
}
// Careless pilot: runs right, never jumps, never hides.
function carelessPilot() { return { dir: 1, jump: false, hide: false }; }

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escaped') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { dir: 0, jump: false, hide: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.step(STEP, smartPilot(world.state), false) & EVENT_OVER) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const pilot = name === 'end' ? carelessPilot : smartPilot;
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, pilot(world.state), false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
