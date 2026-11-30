import { CYCLE, DAYLIGHT, NIGHT, STEP, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { craft, interact, lightAt, warmthAt, shelterNear } from './crafting.js';
import { createGameState, attackNearestWolf, eat, spawnPickupParticles, updateEntities } from './entities.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { mulberry32, distance } from './random.js';
import { createWorld, nearestResource, resourceCooldown } from './world.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const requestedSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(requestedSeed) ? requestedSeed : Math.floor(Math.random() * 4294967296);
const random = mulberry32(seed);
const world = createWorld(random);
const game = createGameState(world, random);
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);
const shot = params.get('shot');
let screen = 'title';
let last = performance.now();
let accumulator = 0;
let elapsed = 0;
let waveClock = 0;

function context() {
  return {
    pickup: audio.pickup,
    chop: audio.chop,
    craft: audio.craft,
    growl: audio.growl,
    fire: audio.fire,
    footstep: audio.footstep,
    win: audio.win,
    lightAt: (point) => lightAt(game, world, point),
    warmth: (point) => warmthAt(game, point),
    sheltered: (point) => Boolean(shelterNear(game, point)),
  };
}

function announce(message) {
  status.textContent = message;
}

function resetGame() {
  game.worldTime = 10;
  game.day = 1;
  game.screen = 'playing';
  game.player.x = 1240;
  game.player.y = 930;
  game.player.facing = 0;
  game.player.walk = 0;
  game.player.health = 100;
  game.player.hunger = 100;
  waveClock = 0;
  game.player.inventory = { wood: 0, stone: 0, berries: 0, rawFish: 0, cookedFish: 0, lantern: false };
  game.wolves.length = 0;
  game.structures.campfires.length = 0;
  game.structures.shelters.length = 0;
  game.particles.length = 0;
  game.fishing = 0;
  game.actionFx = null;
  game.damageFlash = 0;
  game.shake = 0;
  game.spawnClock = 0;
  game.spawnTarget = 0;
  game.help = false;
  game.world.beacon.repaired = false;
  game.world.beacon.lit = false;
  for (const resource of [...world.trees, ...world.rocks, ...world.bushes, ...world.pools]) {
    resource.active = true;
    resource.respawn = 0;
  }
  game.finalDawn = null;
  game.spawnedNight = 0;
  game.message = 'Relight the beacon before the tide takes the isle.';
  game.messageTimer = 4;
  game.stats = { gathered: 0, wolvesDriven: 0, catches: 0 };
}

function cameraForPlayer() {
  return {
    x: Math.max(0, Math.min(world.width - VIEW.width, game.player.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(world.height - VIEW.height, game.player.y - VIEW.height / 2)),
  };
}

function screenToWorld(point) {
  const camera = cameraForPlayer();
  return { x: point.x + camera.x, y: point.y + camera.y };
}

function gatherAt(point) {
  let target = null;
  for (const wolf of game.wolves) {
    if (distance(game.player, wolf) < 155 && distance(point, wolf) < 90) {
      if (!target || distance(point, wolf) < target.distance) target = { kind: 'wolf', item: wolf, distance: distance(point, wolf) };
    }
  }
  if (target) {
    attackNearestWolf(game, point, context());
    return;
  }
  const nearby = nearestResource(world, game.player, 145);
  const clicked = nearestResource(world, point, 100);
  const resource = clicked && distance(game.player, clicked.item) < 170 ? clicked : nearby;
  if (!resource || resource.distance > 155) {
    game.message = 'Move closer to the island’s useful edges.';
    game.messageTimer = 1.4;
    return;
  }
  if (resource.kind === 'pool') {
    if (game.fishing > 0) return;
    game.fishing = 2.2;
    game.message = 'The tide pool ripples. Hold steady...';
    game.messageTimer = 2.4;
    audio.fire();
    return;
  }
  const amount = resource.kind === 'tree' ? 2 : resource.kind === 'rock' ? 2 : 3;
  const key = resource.kind === 'tree' ? 'wood' : resource.kind === 'rock' ? 'stone' : 'berries';
  game.player.inventory[key] += amount;
  game.stats.gathered += amount;
  resourceCooldown(resource.item);
  spawnPickupParticles(game, resource.item.x, resource.item.y, key === 'berries' ? '#d67b73' : key === 'wood' ? '#d7ad75' : '#a9d4ca', 10);
  game.actionFx = { x: resource.item.x, y: resource.item.y, kind: resource.kind, life: 0.5 };
  game.message = `${key.toUpperCase()} +${amount}`;
  game.messageTimer = 1.7;
  audio.pickup();
  audio.chop();
}

function processActions(actions) {
  if (actions.mute) announce(audio.toggleMute() ? 'Sound muted.' : 'Sound on.');
  if (actions.help) game.help = !game.help;
  if (screen === 'title') {
    if (game.help) return;
    if (actions.confirm) {
      resetGame();
      screen = 'playing';
      announce('Watch begun. Gather, craft, and find the beacon.');
    }
    return;
  }
  if (screen === 'gameover' || screen === 'victory') {
    if (actions.confirm || actions.restart) {
      resetGame();
      screen = 'playing';
    }
    return;
  }
  if (actions.pause && !game.help) screen = screen === 'paused' ? 'playing' : 'paused';
  if (screen === 'paused') return;
  if (game.help) return;
  if (actions.eat) eat(game, context());
  if (actions.interact) interact(game, context());
  if (actions.craft) craft(game, actions.craft, context());
  for (const click of input.consumeClicks()) {
    gatherAt(screenToWorld(click));
    announce(game.message);
  }
  if (actions.eat || actions.interact || actions.craft) announce(game.message);
}

function simulation(dt) {
  if (screen !== 'playing' || game.help) return;
  waveClock += dt;
  if (waveClock >= 8) {
    waveClock = 0;
    audio.wave();
  }
  const previousMessage = game.message;
  updateEntities(game, input, dt, context());
  if (game.message !== previousMessage) announce(game.message);
  if (game.player.health <= 0) {
    screen = 'gameover';
    audio.lose();
    announce('The tide takes you. Press R or Enter to return.');
  }
  if (game.finalDawn !== null && game.worldTime >= game.finalDawn && screen === 'playing') {
    screen = 'victory';
    audio.win();
    announce('Beacon of dawn. Press R or Enter to return.');
  }
}

function stage() {
  stageShot(shot, game);
  screen = game.screen;
  window.__shotReady = false;
  requestAnimationFrame(() => {
    renderer.draw(game, screen, elapsed);
    requestAnimationFrame(() => {
      renderer.draw(game, screen, elapsed + 0.1);
      window.__shotReady = true;
    });
  });
}

function loop(now) {
  const delta = Math.min(0.25, (now - last) / 1000);
  last = now;
  elapsed += delta;
  const actions = input.consumeActions();
  processActions(actions);
  accumulator += delta;
  while (accumulator >= STEP) {
    simulation(STEP);
    accumulator -= STEP;
  }
  renderer.draw(game, screen, elapsed);
  requestAnimationFrame(loop);
}

if (shot) stage();
else requestAnimationFrame(loop);
