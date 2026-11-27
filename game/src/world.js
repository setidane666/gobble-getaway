// The game's rules and state — no drawing, no browser in it. The turkey runs right
// through three stages (Farmyard -> Barn -> Kitchen) toward the forest gate at 1000 m.
// The farmer chases when he spots the turkey, searches when he loses it, and corners
// it when suspicion is high. Hiding behind hay or bushes drops suspicion. Knives fall,
// ovens and pumpkins block the ground, corn / pie / feathers are worth grabbing.
// step() advances one fixed step and returns what happened as bit flags.
import { COVER, ESCAPE_DISTANCE, FARMER, FIELD, KNIFE, LIVES, OVEN, PICKUP, PLAYER, POOL_SIZE, PUMPKIN, RUN, STAGES } from './config.js';

export const KIND_KNIFE = 0;
export const KIND_OVEN = 1;
export const KIND_PUMPKIN = 2;
export const KIND_HAY = 3;
export const KIND_BUSH = 4;
export const KIND_CORN = 5;
export const KIND_PIE = 6;
export const KIND_FEATHER = 7;

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = { x: 320, y: FIELD.groundY - PLAYER.height, width: PLAYER.width, height: PLAYER.height, vy: 0, onGround: true, hiding: false, invulnerable: 0, boost: 0, runCycle: 0 };
  const farmer = { x: FARMER.startX, y: FIELD.groundY - FARMER.height, width: FARMER.width, height: FARMER.height, suspicion: 0, mode: 'patrol', searchTimer: 0 };
  const entities = [];
  const pickups = [];
  for (let i = 0; i < POOL_SIZE; i += 1) entities.push({ active: false, kind: KIND_KNIFE, x: 0, y: 0, width: 0, height: 0, speed: 0 });
  for (let i = 0; i < 24; i += 1) pickups.push({ active: false, kind: KIND_CORN, x: 0, y: 0, width: 26, height: 26, speed: 0 });
  const state = {
    player, farmer, entities, pickups, score: 0, distance: 0, lives: LIVES,
    stage: 0, elapsed: 0, escaped: false, over: false, reason: '',
    knifeTimer: 1, ovenTimer: 2.5, pumpkinTimer: 2, coverTimer: 1.2,
    cornTimer: 0.8, pieTimer: 6, featherTimer: 10, scroll: 0,
  };

  function reset() {
    player.x = 320; player.y = FIELD.groundY - player.height; player.vy = 0; player.onGround = true;
    player.hiding = false; player.invulnerable = 0; player.boost = 0; player.runCycle = 0;
    farmer.x = FARMER.startX; farmer.suspicion = 0; farmer.mode = 'patrol'; farmer.searchTimer = 0;
    for (const e of entities) e.active = false;
    for (const p of pickups) p.active = false;
    state.score = 0; state.distance = 0; state.lives = LIVES; state.stage = 0; state.elapsed = 0;
    state.escaped = false; state.over = false; state.reason = '';
    state.knifeTimer = 1; state.ovenTimer = 2.5; state.pumpkinTimer = 2; state.coverTimer = 1.2;
    state.cornTimer = 0.8; state.pieTimer = 6; state.featherTimer = 10; state.scroll = 0;
  }

  function free(pool) { for (const e of pool) if (!e.active) return e; return null; }

  function spawn(kind, x, y, w, h, speed) {
    const e = free(entities);
    if (!e) return;
    e.active = true; e.kind = kind; e.x = x; e.y = y; e.width = w; e.height = h; e.speed = speed;
  }
  function spawnPickup(kind, x, y) {
    const p = free(pickups);
    if (!p) return;
    p.active = true; p.kind = kind; p.x = x; p.y = y;
    p.width = kind === KIND_PIE ? 34 : 26; p.height = p.width;
  }

  function stageOf(distance) {
    for (let i = 0; i < STAGES.length; i += 1) if (distance < STAGES[i].until) return i;
    return STAGES.length - 1;
  }

  function nearCover() {
    for (const e of entities) {
      if (!e.active || (e.kind !== KIND_HAY && e.kind !== KIND_BUSH)) continue;
      if (Math.abs((e.x + e.width / 2) - (player.x + player.width / 2)) < 70) return e;
    }
    return null;
  }

  function hitPlayer(cause) {
    if (player.invulnerable > 0 || state.over) return 0;
    state.lastHit = cause || 'unknown';
    state.hits = (state.hits || 0) + 1;
    state.lives -= 1;
    player.invulnerable = PLAYER.invulnerable;
    farmer.x = Math.max(FARMER.startX, player.x - FARMER.knockBack);
    farmer.suspicion = 20;
    farmer.mode = 'search'; farmer.searchTimer = 3;
    if (state.lives <= 0) { state.over = true; state.reason = 'caught'; return EVENT_HIT | EVENT_OVER; }
    return EVENT_HIT;
  }

  // One fixed step. input: {dir, jump, hide}. harmless: title backdrop — world scrolls,
  // nothing hurts the turkey and nothing scores.
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    const stage = stageOf(state.distance);
    if (stage !== state.stage) { state.stage = stage; if (!harmless) events |= EVENT_STAGE; }
    const speed = (RUN.baseSpeed + RUN.speedPerStage * state.stage) * (player.boost > 0 ? 1.4 : 1);
    state.scroll = speed;
    if (!harmless) state.distance += speed * dt * RUN.metresPerPixel;
    player.runCycle += dt * (player.onGround ? speed / 28 : 0);
    if (player.boost > 0) player.boost = Math.max(0, player.boost - dt);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // Player movement and jumping.
    player.x = Math.min(PLAYER.maxX, Math.max(PLAYER.minX, player.x + input.dir * PLAYER.speed * dt));
    if (input.jump && player.onGround && !harmless) { player.vy = -PLAYER.jumpSpeed; player.onGround = false; }
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - player.height) { player.y = FIELD.groundY - player.height; player.vy = 0; player.onGround = true; }
    const cover = nearCover();
    player.hiding = Boolean(input.hide && cover && player.onGround);

    // Farmer AI: patrol -> chase when suspicion is high, search when the trail goes cold.
    const visible = !player.hiding;
    if (visible) farmer.suspicion = Math.min(100, farmer.suspicion + (player.x > 500 ? 9 : 5) * dt);
    else farmer.suspicion = Math.max(0, farmer.suspicion - 50 * dt);
    if (farmer.searchTimer > 0) farmer.searchTimer -= dt;
    if (farmer.suspicion >= 70) farmer.mode = 'chase';
    else if (farmer.searchTimer > 0 || farmer.suspicion < 25) farmer.mode = farmer.searchTimer > 0 ? 'search' : 'patrol';
    else farmer.mode = 'corner';
    if (farmer.mode === 'chase') farmer.x += FARMER.chase * dt;
    else if (farmer.mode === 'corner') farmer.x += (FARMER.chase * 0.6) * dt;
    else if (farmer.mode === 'search') farmer.x -= FARMER.fallBehind * 0.4 * dt;
    else farmer.x += FARMER.creep * dt;
    farmer.x = Math.max(0, farmer.x);
    // He only grabs the turkey when he is in full chase (suspicion >= 70). While he
    // patrols, searches or corners, he closes in but does not catch — keeping suspicion
    // low by hiding is the counterplay.
    if (!harmless && farmer.mode === 'chase' && overlaps(farmer, player)) events |= hitPlayer('farmer');

    // Spawning, ahead of the player, drifting left with the scroll.
    const ahead = FIELD.width + 60;
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      // Fair warning: knives fall ahead of the turkey, never right on top of it.
      const kx = Math.min(FIELD.width - KNIFE.width - 20, Math.max(60, player.x + 260 + random() * 500));
      spawn(KIND_KNIFE, kx, -KNIFE.height, KNIFE.width, KNIFE.height, KNIFE.fallSpeed + state.stage * 40);
      state.knifeTimer = Math.max(KNIFE.minInterval, KNIFE.interval * Math.pow(KNIFE.intervalScale, state.stage)) * (0.7 + random() * 0.6);
    }
    state.pumpkinTimer -= dt;
    if (state.pumpkinTimer <= 0) {
      spawn(KIND_PUMPKIN, ahead, FIELD.groundY - PUMPKIN.height, PUMPKIN.width, PUMPKIN.height, PUMPKIN.speed);
      state.pumpkinTimer = PUMPKIN.interval * (0.8 + random() * 0.7);
    }
    if (state.stage >= 2) {
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0) {
        spawn(KIND_OVEN, ahead, FIELD.groundY - OVEN.height, OVEN.width, OVEN.height, 0);
        state.ovenTimer = OVEN.interval * (0.8 + random() * 0.6);
      }
    }
    state.coverTimer -= dt;
    if (state.coverTimer <= 0) {
      const kind = random() < 0.55 ? KIND_HAY : KIND_BUSH;
      spawn(kind, ahead, FIELD.groundY - COVER.height, COVER.width, COVER.height, 0);
      state.coverTimer = COVER.interval * (0.8 + random() * 0.5);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnPickup(KIND_CORN, 500 + random() * 600, FIELD.groundY - 120 - random() * 180);
      state.cornTimer = PICKUP.cornInterval * (0.7 + random() * 0.6);
    }
    state.pieTimer -= dt;
    if (state.pieTimer <= 0) { spawnPickup(KIND_PIE, 600 + random() * 500, FIELD.groundY - 150); state.pieTimer = PICKUP.pieInterval; }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) { spawnPickup(KIND_FEATHER, 600 + random() * 500, FIELD.groundY - 200); state.featherTimer = PICKUP.featherInterval; }

    // Move entities and pickups left with the scroll; knives also fall.
    for (const e of entities) {
      if (!e.active) continue;
      e.x -= speed * dt;
      if (e.kind === KIND_KNIFE) e.y += e.speed * dt;
      else if (e.kind === KIND_PUMPKIN) e.x -= 60 * dt;
      if (e.x < -160 || e.y > FIELD.groundY + 40) { e.active = false; continue; }
      if (harmless) continue;
      if (e.kind === KIND_HAY || e.kind === KIND_BUSH) continue;
      if (overlaps(e, player)) {
        e.active = false;
        events |= hitPlayer(e.kind === KIND_KNIFE ? 'knife' : e.kind === KIND_OVEN ? 'oven' : 'pumpkin');
        if (state.over) break;
      }
    }
    for (const p of pickups) {
      if (!p.active) continue;
      p.x -= speed * dt;
      if (p.x < -60) { p.active = false; continue; }
      if (!harmless && overlaps(p, player)) {
        p.active = false;
        if (p.kind === KIND_CORN) state.score += PICKUP.corn;
        else if (p.kind === KIND_PIE) { state.score += PICKUP.pie; state.lives = Math.min(LIVES, state.lives + 1); }
        else { player.boost = PICKUP.boostSeconds; state.score += 5; }
        events |= EVENT_PICKUP;
      }
    }
    if (!harmless) state.score += speed * dt * RUN.metresPerPixel * 0.5;
    if (!harmless && state.distance >= ESCAPE_DISTANCE && !state.over) {
      state.escaped = true; state.over = true; state.reason = 'escaped';
      state.stage = stageOf(state.distance);
      events |= EVENT_ESCAPED | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, stageOf };
}
