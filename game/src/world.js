import { WORLD } from './config.js';
import { clamp, distance, integer, range } from './random.js';

function polygon(random, center, radiusX, radiusY, count, wobble) {
  const points = [];
  for (let index = 0; index < count; index += 1) {
    const angle = index / count * Math.PI * 2;
    const radius = 1 + range(random, -wobble, wobble);
    points.push({ x: center.x + Math.cos(angle) * radiusX * radius, y: center.y + Math.sin(angle) * radiusY * radius });
  }
  return points;
}

function insideEllipse(point, margin = 0) {
  const dx = (point.x - 1200) / (935 - margin);
  const dy = (point.y - 800) / (590 - margin);
  return dx * dx + dy * dy < 1;
}

function place(random, list, kind, amount, margin = 70) {
  let attempts = 0;
  while (list.length < amount && attempts < amount * 80) {
    attempts += 1;
    const point = { x: range(random, 360, 2040), y: range(random, 310, 1300) };
    if (!insideEllipse(point, margin)) continue;
    if (point.x > 1560 && point.x < 2150 && point.y > 230 && point.y < 500) continue;
    if (list.some((item) => distance(item, point) < (kind === 'tree' ? 90 : 70))) continue;
    list.push({ ...point, kind, active: true, pulse: random() * Math.PI * 2, respawn: 0 });
  }
}

export function createWorld(random) {
  const boundary = polygon(random, { x: 1200, y: 800 }, 960, 610, 48, 0.08);
  const innerBoundary = boundary.map((point) => ({ x: 1200 + (point.x - 1200) * 0.94, y: 800 + (point.y - 800) * 0.91 }));
  const world = {
    width: WORLD.width,
    height: WORLD.height,
    boundary,
    innerBoundary,
    trees: [],
    rocks: [],
    bushes: [],
    pools: [],
    reeds: [],
    stars: [],
    lighthouse: { x: 1780, y: 305 },
    beacon: { x: 1780, y: 285, repaired: false, lit: false },
    cliffs: [
      { x: 1640, y: 300, width: 430, height: 170 },
      { x: 410, y: 1160, width: 260, height: 110 },
    ],
  };
  place(random, world.trees, 'tree', 54, 80);
  place(random, world.rocks, 'rock', 28, 75);
  place(random, world.bushes, 'bush', 22, 65);
  place(random, world.pools, 'pool', 7, 130);
  for (let index = 0; index < 46; index += 1) {
    world.reeds.push({ x: range(random, 290, 2110), y: range(random, 260, 1360), phase: random() * Math.PI * 2 });
  }
  for (let index = 0; index < 90; index += 1) {
    world.stars.push({ x: random(), y: random() * 0.66, radius: range(random, 0.7, 2.2), phase: random() * Math.PI * 2 });
  }
  return world;
}

export function isLand(world, point, margin = 0) {
  return insideEllipse(point, margin) && point.x > 180 && point.x < world.width - 180 && point.y > 160 && point.y < world.height - 120;
}

export function clampToLand(world, point, radius) {
  if (isLand(world, point, radius)) return point;
  const angle = Math.atan2(point.y - 800, point.x - 1200);
  return {
    x: clamp(1200 + Math.cos(angle) * (900 - radius), 200 + radius, world.width - 200 - radius),
    y: clamp(800 + Math.sin(angle) * (555 - radius), 190 + radius, world.height - 140 - radius),
  };
}

export function nearestResource(world, point, maxDistance = Infinity) {
  let best = null;
  for (const group of [['tree', world.trees], ['rock', world.rocks], ['bush', world.bushes], ['pool', world.pools]]) {
    for (const item of group[1]) {
      if (!item.active) continue;
      const distanceToItem = distance(item, point);
      if (distanceToItem <= maxDistance && (!best || distanceToItem < best.distance)) best = { kind: group[0], item, distance: distanceToItem };
    }
  }
  return best;
}

export function tickResources(world, dt) {
  for (const group of [world.trees, world.rocks, world.bushes, world.pools]) {
    for (const item of group) {
      if (!item.active && item.respawn > 0) {
        item.respawn -= dt;
        if (item.respawn <= 0) item.active = true;
      }
    }
  }
}

export function resourceCooldown(item) {
  item.active = false;
  item.respawn = 45;
}

export function isNearBeacon(world, point) {
  return distance(world.beacon, point) < 90;
}
