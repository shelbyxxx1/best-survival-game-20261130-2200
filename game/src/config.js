export const VIEW = Object.freeze({ width: 1280, height: 800 });
export const WORLD = Object.freeze({ width: 2400, height: 1600 });
export const DAYLIGHT = 100;
export const NIGHT = 70;
export const CYCLE = DAYLIGHT + NIGHT;
export const STEP = 1 / 60;
export const PLAYER = Object.freeze({ speed: 190, sprint: 1.55, radius: 16 });
export const WOLF = Object.freeze({ speed: 72, biteRange: 34, biteCooldown: 1.25, health: 3, spawnPerNight: 1, maxAlive: 5, spawnDelay: 11, spawnDelayRange: 8 });
export const DRAIN = Object.freeze({ hunger: 0.72, sprintHunger: 1.05, starvation: 5.5, cold: 2.4 });
export const COSTS = Object.freeze({
  campfire: Object.freeze({ wood: 5, stone: 3 }),
  shelter: Object.freeze({ wood: 8, stone: 4 }),
  lantern: Object.freeze({ wood: 2, stone: 1 }),
  beacon: Object.freeze({ wood: 10, stone: 5 }),
  cook: Object.freeze({ rawFish: 1 }),
});
export const RESOURCE_VALUES = Object.freeze({ wood: 2, stone: 2, berries: 3 });
export const LIGHT = Object.freeze({ player: 220, fire: 255, beacon: 410 });
export const COLORS = Object.freeze({
  sea: '#092b36',
  seaDeep: '#061c29',
  sand: '#d3b67a',
  sandLight: '#e5ca91',
  grass: '#3c8064',
  grassDark: '#245849',
  pine: '#123f3a',
  pineLight: '#286250',
  rock: '#667d7d',
  ink: '#071d27',
  cream: '#e9f1d0',
  gold: '#f4bf62',
  ember: '#f47b4f',
  danger: '#f06a62',
});
