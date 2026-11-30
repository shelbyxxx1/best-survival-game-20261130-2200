import { COSTS, LIGHT } from './config.js';
import { clamp, distance } from './random.js';
import { isNearBeacon } from './world.js';

export const RECIPES = Object.freeze([
  { key: '1', name: 'CAMPFIRE', cost: COSTS.campfire, hint: 'warmth + light' },
  { key: '2', name: 'SHELTER', cost: COSTS.shelter, hint: 'sleep + heal' },
  { key: '3', name: 'LANTERN', cost: COSTS.lantern, hint: 'portable light' },
  { key: '4', name: 'COOK FISH', cost: COSTS.cook, hint: 'near lit fire' },
]);

function costText(cost) {
  return Object.entries(cost).map(([key, value]) => `${value} ${key === 'rawFish' ? 'FISH' : key.toUpperCase()}`).join('  ');
}

function canPay(inventory, cost) {
  return Object.entries(cost).every(([key, value]) => (inventory[key] ?? 0) >= value);
}

function pay(inventory, cost) {
  for (const [key, value] of Object.entries(cost)) inventory[key] -= value;
}

export function describeRecipes(inventory) {
  return RECIPES.map((recipe) => `${recipe.key} ${recipe.name}  ${costText(recipe.cost)}`).join('   ');
}

export function fireNear(game, point, radius = 170) {
  return game.structures.campfires.find((fire) => fire.lit && distance(fire, point) < radius) ?? null;
}

export function shelterNear(game, point, radius = 80) {
  return game.structures.shelters.find((shelter) => distance(shelter, point) < radius) ?? null;
}

export function lightAt(game, world, point) {
  let radius = 0;
  if (game.player.inventory.lantern && distance(point, game.player) < LIGHT.player) radius = LIGHT.player;
  for (const fire of game.structures.campfires) if (fire.lit) radius = Math.max(radius, LIGHT.fire - distance(fire, point));
  if (world.beacon.lit) radius = Math.max(radius, LIGHT.beacon - distance(world.beacon, point));
  return radius > 0;
}

export function warmthAt(game, point) {
  return Boolean(fireNear(game, point, 150));
}

export function craft(game, key, context) {
  const recipe = RECIPES.find((item) => item.key === key);
  if (!recipe) return false;
  const inventory = game.player.inventory;
  if (key === '3' && inventory.lantern) {
    game.message = 'Lantern already packed and glowing.';
    game.messageTimer = 2;
    return false;
  }
  if (key === '4' && (!fireNear(game, game.player, 150) || inventory.rawFish < 1)) {
    game.message = inventory.rawFish < 1 ? 'Catch a fish first.' : 'Stand beside a lit campfire to cook.';
    game.messageTimer = 2;
    return false;
  }
  if (!canPay(inventory, recipe.cost)) {
    game.message = `Need ${costText(recipe.cost)}.`;
    game.messageTimer = 2;
    return false;
  }
  pay(inventory, recipe.cost);
  if (key === '1') game.structures.campfires.push({ x: game.player.x, y: game.player.y, lit: false, flicker: game.random() * 5 });
  if (key === '2') game.structures.shelters.push({ x: game.player.x, y: game.player.y });
  if (key === '3') inventory.lantern = true;
  if (key === '4') inventory.cookedFish += 1;
  game.actionFx = { x: game.player.x, y: game.player.y, kind: 'craft', life: 0.7 };
  game.message = key === '4' ? 'Fish cooked. Hunger +45 when eaten.' : `${recipe.name} ready. Press E to use it.`;
  game.messageTimer = 3;
  context.craft();
  return true;
}

export function interact(game, context) {
  const player = game.player;
  const shelter = shelterNear(game, player, 85);
  if (shelter && game.worldTime % 170 >= 100) {
    game.worldTime = (Math.floor(game.worldTime / 170) + 1) * 170 + 1;
    player.health = clamp(player.health + 30, 0, 100);
    player.hunger = clamp(player.hunger - 4, 0, 100);
    game.message = 'You sleep through the storm tide. Dawn arrives.';
    game.messageTimer = 3;
    context.fire();
    return 'sleep';
  }
  const fire = game.structures.campfires.find((item) => distance(item, player) < 75);
  if (fire) {
    if (!fire.lit) {
      fire.lit = true;
      game.message = 'The campfire catches. Warmth returns.';
      game.messageTimer = 2.5;
      context.fire();
      return 'light';
    }
    if (player.inventory.rawFish > 0) return craft(game, '4', context) ? 'cook' : 'none';
  }
  if (isNearBeacon(game.world, player)) {
    if (game.world.beacon.lit) {
      game.message = 'The beacon is already burning. Hold out until dawn.';
      game.messageTimer = 2;
      return 'beacon';
    }
    if (!player.inventory.lantern) game.message = 'The beacon needs a lantern to relight its heart.';
    else if (!canPay(player.inventory, COSTS.beacon)) game.message = `Beacon repair needs ${costText(COSTS.beacon)}.`;
    else {
      pay(player.inventory, COSTS.beacon);
      game.world.beacon.repaired = true;
      game.world.beacon.lit = true;
      game.finalDawn = (Math.floor(game.worldTime / 170) + 1) * 170;
      game.message = 'BEACON LIT. Survive this final night.';
      game.messageTimer = 4;
      context.win();
      return 'beacon';
    }
    game.messageTimer = 2.5;
    return 'beacon';
  }
  game.message = 'Nothing here answers the tide.';
  game.messageTimer = 1.5;
  return 'none';
}
