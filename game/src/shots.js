import { CYCLE, DAYLIGHT } from './config.js';

function findResource(game, kind) {
  const group = kind === 'tree' ? game.world.trees : kind === 'rock' ? game.world.rocks : kind === 'bush' ? game.world.bushes : game.world.pools;
  return group.find((item) => item.active) ?? group[0];
}

function campfire(game, x, y, lit = true) {
  game.structures.campfires.push({ x, y, lit, flicker: 2.4 });
}

export function stageShot(name, game) {
  game.screen = 'playing';
  game.messageTimer = 5;
  if (name === 'dawn') {
    game.worldTime = 12;
    game.player.x = 1580;
    game.player.y = 468;
    game.player.health = 96;
    game.player.hunger = 88;
    game.message = 'DAWN / north cliff in sight — the beacon waits.';
  } else if (name === 'gather') {
    const tree = findResource(game, 'tree');
    game.worldTime = 52;
    game.player.x = tree.x + 76;
    game.player.y = tree.y + 32;
    game.player.health = 87;
    game.player.hunger = 69;
    game.player.inventory.wood = 9;
    game.player.inventory.stone = 6;
    game.player.inventory.berries = 4;
    game.player.inventory.rawFish = 1;
    campfire(game, game.player.x - 38, game.player.y + 42, true);
    game.message = 'MIDDAY / pine resin, stone, and a warm fire.';
  } else if (name === 'night') {
    game.worldTime = DAYLIGHT + 24;
    game.player.x = 1230;
    game.player.y = 920;
    game.player.health = 62;
    game.player.hunger = 57;
    game.player.inventory.wood = 12;
    game.player.inventory.stone = 8;
    game.player.inventory.berries = 2;
    game.player.inventory.lantern = true;
    campfire(game, game.player.x, game.player.y + 28, true);
    game.wolves = [
      { x: game.player.x + 300, y: game.player.y - 22, radius: 18, health: 3, biteClock: 1, pulse: 0.4, hitFlash: 0 },
      { x: game.player.x - 290, y: game.player.y + 60, radius: 18, health: 3, biteClock: 1, pulse: 1.8, hitFlash: 0 },
      { x: game.player.x + 72, y: game.player.y - 290, radius: 18, health: 3, biteClock: 1, pulse: 3, hitFlash: 0 },
    ];
    game.message = 'NIGHT / three pairs of eyes beyond the firelight.';
  } else if (name === 'beacon') {
    game.worldTime = CYCLE + 6;
    game.player.x = 1660;
    game.player.y = 485;
    game.player.health = 100;
    game.player.hunger = 78;
    game.player.inventory.wood = 7;
    game.player.inventory.stone = 4;
    game.player.inventory.lantern = true;
    game.world.beacon.repaired = true;
    game.world.beacon.lit = true;
    game.finalDawn = CYCLE;
    game.stats.gathered = 47;
    game.stats.wolvesDriven = 3;
    game.stats.catches = 2;
    game.message = 'BEACON LIT / the tide turns gold at dawn.';
    game.messageTimer = 6;
    game.screen = 'victory';
  }
  game.day = Math.floor(game.worldTime / CYCLE) + 1;
  return game.screen;
}
