import { CYCLE, DAYLIGHT, DRAIN, LIGHT, PLAYER, WOLF } from './config.js';
import { clamp, distance, anglePoint } from './random.js';
import { clampToLand } from './world.js';

function particle(state, x, y, color, count = 5) {
  for (let index = 0; index < count; index += 1) {
    const angle = state.random() * Math.PI * 2;
    state.particles.push({ x, y, vx: Math.cos(angle) * (25 + state.random() * 55), vy: Math.sin(angle) * (25 + state.random() * 55) - 20, life: 0.45 + state.random() * 0.5, max: 0.9, color, size: 2 + state.random() * 3 });
  }
}

export function spawnPickupParticles(state, x, y, color, count = 8) {
  particle(state, x, y, color, count);
}

export function createGameState(world, random) {
  return {
    world,
    random,
    worldTime: 10,
    day: 1,
    screen: 'title',
    help: false,
    message: 'Relight the beacon before the tide takes the isle.',
    messageTimer: 0,
    player: { x: 1240, y: 930, radius: PLAYER.radius, health: 100, hunger: 100, facing: 0, walk: 0, inventory: { wood: 0, stone: 0, berries: 0, rawFish: 0, cookedFish: 0, lantern: false } },
    wolves: [],
    structures: { campfires: [], shelters: [] },
    particles: [],
    fishing: 0,
    actionFx: null,
    spawnedNight: 0,
    spawnTarget: 0,
    spawnClock: 0,
    finalDawn: null,
    damageFlash: 0,
    shake: 0,
    stats: { gathered: 0, wolvesDriven: 0, catches: 0 },
  };
}

function nightNumber(worldTime) {
  return Math.floor(worldTime / CYCLE) + 1;
}

function spawnWolf(state) {
  const angle = state.random() * Math.PI * 2;
  const entry = clampToLand(state.world, anglePoint(state.player, angle, 610), 18);
  state.wolves.push({ x: entry.x, y: entry.y, radius: 18, health: WOLF.health, biteClock: 0.3, pulse: state.random() * Math.PI * 2, hitFlash: 0 });
  particle(state, entry.x, entry.y, '#d97d66', 4);
}

function updateSpawns(state, dt, isNight) {
  if (!isNight) {
    state.spawnedNight = 0;
    state.spawnClock = 0;
    return;
  }
  const currentNight = nightNumber(state.worldTime);
  if (state.spawnedNight !== currentNight) {
    state.spawnedNight = currentNight;
    state.spawnTarget = Math.min(WOLF.maxAlive, currentNight * WOLF.spawnPerNight);
    state.spawnClock = 1.5;
  }
  state.spawnClock -= dt;
  if (state.spawnClock <= 0 && state.wolves.length < state.spawnTarget) {
    spawnWolf(state);
    state.spawnClock = WOLF.spawnDelay + state.random() * WOLF.spawnDelayRange;
  }
}

export function updateEntities(state, input, dt, context) {
  const phase = state.worldTime % CYCLE;
  const isNight = phase >= DAYLIGHT;
  state.worldTime += dt;
  state.day = Math.floor(state.worldTime / CYCLE) + 1;
  updateSpawns(state, dt, isNight);
  const directionX = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
  const directionY = (input.held('down') ? 1 : 0) - (input.held('up') ? 1 : 0);
  const magnitude = Math.hypot(directionX, directionY) || 1;
  const sprinting = input.held('sprint') && (directionX !== 0 || directionY !== 0);
  const speed = PLAYER.speed * (sprinting ? PLAYER.sprint : 1);
  const next = { x: state.player.x + directionX / magnitude * speed * dt, y: state.player.y + directionY / magnitude * speed * dt };
  const safe = clampToLand(state.world, next, state.player.radius);
  if (directionX || directionY) {
    state.player.facing = Math.atan2(directionY, directionX);
    state.player.walk += dt * (sprinting ? 14 : 9);
    if (Math.floor(state.player.walk * 5) !== Math.floor((state.player.walk - dt * (sprinting ? 14 : 9)) * 5)) context.footstep();
  }
  state.player.x = safe.x;
  state.player.y = safe.y;
  state.player.hunger = clamp(state.player.hunger - dt * (DRAIN.hunger + (sprinting ? DRAIN.sprintHunger : 0)), 0, 100);
  if (state.player.hunger <= 0) state.player.health = clamp(state.player.health - DRAIN.starvation * dt, 0, 100);
  const warm = context.warmth(state.player);
  if (warm || context.sheltered(state.player)) state.player.health = clamp(state.player.health + dt * 2.6, 0, 100);
  else if (isNight && !context.lightAt(state.player)) state.player.health = clamp(state.player.health - DRAIN.cold * dt, 0, 100);
  for (const wolf of state.wolves) {
    wolf.biteClock -= dt;
    wolf.hitFlash = Math.max(0, wolf.hitFlash - dt);
    const dx = state.player.x - wolf.x;
    const dy = state.player.y - wolf.y;
    const wolfDistance = Math.hypot(dx, dy);
    if (wolfDistance > WOLF.biteRange) {
      wolf.x += dx / Math.max(wolfDistance, 1) * WOLF.speed * dt;
      wolf.y += dy / Math.max(wolfDistance, 1) * WOLF.speed * dt;
      const safeWolf = clampToLand(state.world, wolf, wolf.radius);
      wolf.x = safeWolf.x;
      wolf.y = safeWolf.y;
    } else if (wolf.biteClock <= 0) {
      wolf.biteClock = WOLF.biteCooldown;
      state.player.health = clamp(state.player.health - 12, 0, 100);
      state.damageFlash = 0.6;
      state.shake = 0.45;
      state.message = 'A wolf bites. Break toward the firelight.';
      state.messageTimer = 1.5;
      particle(state, state.player.x, state.player.y, '#f06a62', 8);
      context.growl();
    }
  }
  state.wolves = state.wolves.filter((wolf) => wolf.health > 0);
  for (const item of state.particles) {
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.vy += 45 * dt;
    item.life -= dt;
  }
  state.particles = state.particles.filter((item) => item.life > 0);
  state.damageFlash = Math.max(0, state.damageFlash - dt);
  state.shake = Math.max(0, state.shake - dt);
  if (state.messageTimer > 0) state.messageTimer -= dt;
  if (state.actionFx) {
    state.actionFx.life -= dt;
    if (state.actionFx.life <= 0) state.actionFx = null;
  }
  if (state.fishing > 0) {
    state.fishing -= dt;
    if (state.fishing <= 0) {
      state.player.inventory.rawFish += 1;
      state.stats.catches += 1;
      state.stats.gathered += 1;
      state.message = 'A silver flash in the tide. Raw fish +1';
      state.messageTimer = 2.4;
      particle(state, state.player.x, state.player.y, '#a8e8df', 12);
      context.pickup();
    }
  }
}

export function attackNearestWolf(state, point, context) {
  let best = null;
  for (const wolf of state.wolves) {
    const distanceToWolf = distance(point, wolf);
    if (distanceToWolf < 145 && (!best || distanceToWolf < best.distance)) best = { wolf, distance: distanceToWolf };
  }
  if (!best) return false;
  best.wolf.health -= 1;
  best.wolf.hitFlash = 0.2;
  state.actionFx = { x: best.wolf.x, y: best.wolf.y, kind: 'strike', life: 0.35 };
  particle(state, best.wolf.x, best.wolf.y, '#f4bf62', 9);
  context.chop();
  if (best.wolf.health <= 0) {
    state.stats.wolvesDriven += 1;
    state.message = 'Wolf driven back into the dark.';
    state.messageTimer = 2;
  }
  return true;
}

export function eat(state, context) {
  const inventory = state.player.inventory;
  if (inventory.cookedFish > 0) {
    inventory.cookedFish -= 1;
    state.player.hunger = clamp(state.player.hunger + 45, 0, 100);
    state.message = 'Cooked fish warms your belly. Hunger +45';
  } else if (inventory.berries > 0) {
    inventory.berries -= 1;
    state.player.hunger = clamp(state.player.hunger + 25, 0, 100);
    state.message = 'Sweet island berries. Hunger +25';
  } else if (inventory.rawFish > 0) {
    inventory.rawFish -= 1;
    state.player.hunger = clamp(state.player.hunger + 15, 0, 100);
    state.message = 'Raw fish restores a little strength. Hunger +15';
  } else {
    state.message = 'Nothing edible in your pack.';
    state.messageTimer = 2;
    return false;
  }
  state.messageTimer = 2;
  context.pickup();
  return true;
}
