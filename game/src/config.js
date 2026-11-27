// Gobble Getaway — tuning, palette and stages in one place.
// Playfield is a fixed 1280x720 logical area; the renderer scales it to the window.
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const STEP = 1 / 60;
export const ESCAPE_DISTANCE = 1000; // metres of running to reach the forest gate

export const PLAYER = {
  width: 64, height: 56, speed: 420, jumpSpeed: 780, gravity: 2600,
  invulnerable: 2.5, minX: 90, maxX: 980,
};
export const FARMER = {
  width: 58, height: 96, startX: 30, catchGap: 46,
  creep: 8, chase: 64, fallBehind: 70, knockBack: 320,
};
export const LIVES = 5;
export const RUN = { baseSpeed: 250, speedPerStage: 26, boostSpeed: 110, metresPerPixel: 1 / 15 };

export const KNIFE = {
  width: 22, height: 64, fallSpeed: 220, speedPerLevel: 12, speedJitter: 40,
  interval: 3.4, intervalScale: 0.93, minInterval: 1.4, points: 0,
};
export const OVEN = { width: 96, height: 84, interval: 4.5 };
export const PUMPKIN = { width: 52, height: 46, speed: 260, interval: 4.5 };
export const COVER = { width: 110, height: 70, interval: 4.2 }; // hay bales and bushes to hide behind
export const PICKUP = { corn: 10, pie: 25, cornInterval: 1.7, pieInterval: 9, featherInterval: 14, boostSeconds: 4 };

export const STAGES = [
  { name: 'Farmyard', until: 350, sky: ['#f7b267', '#e07a4e'], ground: '#7a4a26' },
  { name: 'Barn', until: 700, sky: ['#e8833a', '#a34a28'], ground: '#5d3a1e' },
  { name: 'Kitchen', until: 1000, sky: ['#c96f2e', '#7e2f1d'], ground: '#4a2c1c' },
  { name: 'Forest Gate', until: Infinity, sky: ['#7fb069', '#3e6b34'], ground: '#2f4a24' },
];
export const LEVEL_SECONDS = 20;

export const POOL_SIZE = 72;

export const PALETTE = {
  backdrop: '#241708', panel: '#2e1d0e', text: '#fff3d6', muted: '#e8c88f',
  accent: '#f2c94c', danger: '#e5534b', turkey: '#8a5230', turkeyDark: '#6b3d20',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e', '#f2c94c'],
  head: '#f4e6c8', wattle: '#e5534b', beak: '#f2a33c',
  farmerHat: '#5d3a1e', farmerShirt: '#b8452e', farmerOveralls: '#3a5a8c', farmerSkin: '#e8b98a',
  knife: '#d7dde6', handle: '#4a2c1c', corn: '#f2c94c', pie: '#e88a4a',
  oven: '#3d3d46', ovenFire: '#ff7a1a', pumpkin: '#e8762a', hay: '#d9a441', bush: '#4e7a33',
};
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'gobble-getaway.best';
