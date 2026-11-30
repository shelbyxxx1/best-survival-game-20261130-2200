import { COLORS, CYCLE, DAYLIGHT, LIGHT, NIGHT, VIEW } from './config.js';
import { clamp, distance } from './random.js';

const TAU = Math.PI * 2;

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.roundRect(x, y, width, height, r);
}

function text(context, value, x, y, size, color = COLORS.cream, align = 'left', weight = 500) {
  context.font = `${weight} ${size}px system-ui, sans-serif`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillText(value, x, y);
}

function alphaColor(color, alpha) {
  const value = color.replace('#', '');
  return `rgba(${parseInt(value.slice(0, 2), 16)},${parseInt(value.slice(2, 4), 16)},${parseInt(value.slice(4, 6), 16)},${alpha})`;
}

function path(context, points, close = true) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) context.lineTo(points[index].x, points[index].y);
  if (close) context.closePath();
}

function worldToScreen(point, camera) {
  return { x: point.x - camera.x, y: point.y - camera.y };
}

function drawPines(context, camera, time) {
  const far = [
    { x: 55, y: 200, scale: 0.75 }, { x: 110, y: 195, scale: 0.92 }, { x: 174, y: 208, scale: 0.62 },
    { x: 262, y: 182, scale: 0.82 }, { x: 345, y: 205, scale: 0.7 }, { x: 1120, y: 120, scale: 0.8 },
    { x: 1210, y: 137, scale: 0.72 }, { x: 1305, y: 126, scale: 0.9 }, { x: 2230, y: 207, scale: 0.8 },
  ];
  context.save();
  context.globalAlpha = 0.72;
  for (const tree of far) {
    const x = tree.x - camera.x * 0.32;
    const y = tree.y - camera.y * 0.18;
    context.fillStyle = '#123940';
    context.beginPath();
    context.moveTo(x, y - 130 * tree.scale);
    context.lineTo(x - 48 * tree.scale, y + 24 * tree.scale);
    context.lineTo(x + 50 * tree.scale, y + 24 * tree.scale);
    context.closePath();
    context.fill();
  }
  context.globalAlpha = 0.22;
  context.fillStyle = '#a5e0c4';
  for (let index = 0; index < 9; index += 1) {
    const x = (index * 163 + time * 10) % 1500 - 100;
    context.fillRect(x, 206 + Math.sin(time * 0.4 + index) * 4, 2, 72);
  }
  context.restore();
}

function drawSea(context, time) {
  const gradient = context.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, '#0a3440');
  gradient.addColorStop(1, COLORS.seaDeep);
  context.fillStyle = gradient;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.save();
  context.globalAlpha = 0.28;
  context.strokeStyle = '#3c8b8c';
  context.lineWidth = 2;
  for (let row = 0; row < 28; row += 1) {
    const y = row * 34 + 18;
    context.beginPath();
    for (let x = -20; x <= VIEW.width + 30; x += 32) {
      const wave = Math.sin(x * 0.028 + row * 1.7 + time * 0.85) * 5;
      if (x === -20) context.moveTo(x, y + wave); else context.lineTo(x, y + wave);
    }
    context.stroke();
  }
  context.restore();
}

function drawWorld(context, game, camera, time) {
  const world = game.world;
  drawSea(context, time);
  drawPines(context, camera, time);
  const boundary = world.boundary.map((point) => worldToScreen(point, camera));
  path(context, boundary);
  context.fillStyle = COLORS.sand;
  context.fill();
  context.strokeStyle = '#e8d39b';
  context.lineWidth = 6;
  context.stroke();
  context.save();
  context.globalAlpha = 0.35;
  context.strokeStyle = '#f7e4b2';
  context.lineWidth = 2;
  for (let index = 0; index < boundary.length; index += 3) {
    const point = boundary[index];
    const next = boundary[(index + 1) % boundary.length];
    const tangentX = next.x - point.x;
    const tangentY = next.y - point.y;
    const length = Math.hypot(tangentX, tangentY) || 1;
    const shimmer = 0.18 + (Math.sin(time * 2.4 + index * 1.7) + 1) * 0.2;
    context.globalAlpha = shimmer;
    context.beginPath();
    context.moveTo(point.x * 0.94 + 640 * 0.06 - tangentX / length * 7, point.y * 0.92 + 400 * 0.08 - tangentY / length * 7);
    context.lineTo(point.x * 0.94 + 640 * 0.06 + tangentX / length * 7, point.y * 0.92 + 400 * 0.08 + tangentY / length * 7);
    context.stroke();
  }
  context.restore();
  const inner = world.innerBoundary.map((point) => worldToScreen(point, camera));
  path(context, inner);
  context.fillStyle = COLORS.grass;
  context.fill();
  context.save();
  context.globalAlpha = 0.28;
  context.strokeStyle = COLORS.grassDark;
  context.lineWidth = 4;
  for (let index = 0; index < 120; index += 1) {
    const x = 210 + (index * 71) % 1980;
    const y = 250 + (index * 97) % 1100;
    const point = worldToScreen({ x, y }, camera);
    context.beginPath();
    context.moveTo(point.x, point.y + 4);
    context.lineTo(point.x + Math.sin(index) * 4, point.y - 7);
    context.stroke();
  }
  context.restore();
  for (const cliff of world.cliffs) {
    const point = worldToScreen(cliff, camera);
    const silhouette = [
      [0, 0.82], [0.045, 0.59], [0.13, 0.67], [0.24, 0.28], [0.34, 0.44],
      [0.44, 0.10], [0.56, 0.20], [0.68, 0.02], [0.78, 0.24], [0.92, 0.12],
      [1, 0.38], [1, 1], [0, 1],
    ].map(([x, y]) => ({ x: point.x + x * cliff.width, y: point.y + y * cliff.height }));
    context.save();
    path(context, silhouette);
    context.clip();
    const rock = context.createLinearGradient(0, point.y, 0, point.y + cliff.height);
    rock.addColorStop(0, '#a0a08a');
    rock.addColorStop(0.48, '#7b8378');
    rock.addColorStop(1, '#536b67');
    context.fillStyle = rock;
    context.fillRect(point.x, point.y, cliff.width, cliff.height);
    context.strokeStyle = 'rgba(43,73,67,0.5)';
    context.lineWidth = 3;
    for (let row = 0; row < 5; row += 1) {
      const y = point.y + 27 + row * 29;
      context.beginPath();
      context.moveTo(point.x + 12 + row % 2 * 31, y);
      for (let column = 0; column < 7; column += 1) context.lineTo(point.x + column * 69 + 18, y + Math.sin(column * 2.3 + row) * 5);
      context.stroke();
    }
    context.restore();
  }
  drawLighthouse(context, world, camera, time);
  for (const reed of world.reeds) {
    const point = worldToScreen(reed, camera);
    if (point.x < -20 || point.x > VIEW.width + 20 || point.y < -20 || point.y > VIEW.height + 20) continue;
    context.strokeStyle = alphaColor('#d9c779', 0.58);
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(point.x, point.y + 8);
    context.lineTo(point.x + Math.sin(time * 1.5 + reed.phase) * 5, point.y - 10);
    context.stroke();
  }
  for (const item of world.trees) if (item.active) drawTree(context, item, camera, time);
  for (const item of world.rocks) if (item.active) drawRock(context, item, camera);
  for (const item of world.bushes) if (item.active) drawBush(context, item, camera, time);
  for (const item of world.pools) if (item.active) drawPool(context, item, camera, time);
  for (const fire of game.structures.campfires) drawCampfire(context, fire, camera, time);
  for (const shelter of game.structures.shelters) drawShelter(context, shelter, camera);
}

function drawTree(context, item, camera, time) {
  const point = worldToScreen(item, camera);
  const sway = Math.sin(time * 1.2 + item.pulse) * 2;
  context.fillStyle = '#704b35';
  context.fillRect(point.x - 7, point.y + 10, 14, 30);
  context.fillStyle = COLORS.pine;
  for (let index = 0; index < 3; index += 1) {
    context.beginPath();
    context.moveTo(point.x + sway, point.y - 42 + index * 20);
    context.lineTo(point.x - 32 + index * 4, point.y + 20 + index * 15);
    context.lineTo(point.x + 33 - index * 4, point.y + 20 + index * 15);
    context.closePath();
    context.fill();
  }
  context.fillStyle = COLORS.pineLight;
  context.beginPath();
  context.moveTo(point.x - 3 + sway, point.y - 37);
  context.lineTo(point.x - 17, point.y + 9);
  context.lineTo(point.x + 3, point.y + 9);
  context.closePath();
  context.fill();
}

function drawRock(context, item, camera) {
  const point = worldToScreen(item, camera);
  context.fillStyle = '#4e696b';
  context.beginPath();
  context.moveTo(point.x - 25, point.y + 15);
  context.lineTo(point.x - 17, point.y - 14);
  context.lineTo(point.x + 6, point.y - 24);
  context.lineTo(point.x + 27, point.y - 4);
  context.lineTo(point.x + 20, point.y + 20);
  context.closePath();
  context.fill();
  context.fillStyle = '#8ba29a';
  context.fillRect(point.x - 11, point.y - 12, 16, 6);
}

function drawBush(context, item, camera, time) {
  const point = worldToScreen(item, camera);
  context.fillStyle = '#204b42';
  context.beginPath();
  context.arc(point.x - 13, point.y + 2, 18, 0, TAU);
  context.arc(point.x + 10, point.y - 2, 19, 0, TAU);
  context.fill();
  context.fillStyle = '#bf7771';
  for (const [x, y] of [[-12, -7], [3, -13], [13, -3], [-3, 5]]) {
    context.beginPath();
    context.arc(point.x + x + Math.sin(time + item.pulse) * 0.5, point.y + y, 2.8, 0, TAU);
    context.fill();
  }
  context.fillStyle = 'rgba(255,220,170,0.65)';
  context.beginPath();
  context.arc(point.x - 12, point.y - 8, 1.2, 0, TAU);
  context.arc(point.x + 3, point.y - 14, 1.2, 0, TAU);
  context.fill();
}

function drawPool(context, item, camera, time) {
  const point = worldToScreen(item, camera);
  context.fillStyle = '#1e7478';
  context.beginPath();
  context.ellipse(point.x, point.y, 44, 25, -0.1, 0, TAU);
  context.fill();
  context.strokeStyle = '#85c7bc';
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(point.x + Math.sin(time) * 4, point.y, 20, 9, 0, 0, TAU);
  context.stroke();
}

function drawLighthouse(context, world, camera, time) {
  const base = worldToScreen({ x: world.lighthouse.x, y: world.lighthouse.y + 55 }, camera);
  context.fillStyle = '#c7d6c2';
  context.fillRect(base.x - 25, base.y - 110, 50, 110);
  context.fillStyle = '#c95355';
  context.fillRect(base.x - 25, base.y - 72, 50, 12);
  context.fillRect(base.x - 25, base.y - 26, 50, 12);
  context.fillStyle = '#f2d692';
  context.beginPath();
  context.arc(base.x, base.y - 113, 27, Math.PI, 0);
  context.fill();
  context.fillStyle = '#405b5b';
  context.fillRect(base.x - 31, base.y - 121, 62, 9);
  if (world.beacon.lit) {
    context.save();
    context.globalAlpha = 0.26 + Math.sin(time * 4) * 0.03;
    context.fillStyle = '#fff2ae';
    context.beginPath();
    context.moveTo(base.x, base.y - 113);
    context.lineTo(base.x - 470, base.y - 178);
    context.lineTo(base.x + 520, base.y - 80);
    context.lineTo(base.x + 520, base.y + 90);
    context.lineTo(base.x - 470, base.y + 15);
    context.closePath();
    context.fill();
    context.restore();
    context.fillStyle = '#fff3ae';
    context.beginPath();
    context.arc(base.x, base.y - 113, 13 + Math.sin(time * 6) * 2, 0, TAU);
    context.fill();
  } else {
    context.fillStyle = '#5b6c68';
    context.beginPath();
    context.arc(base.x, base.y - 113, 9, 0, TAU);
    context.fill();
  }
}

function drawCampfire(context, fire, camera, time) {
  const point = worldToScreen(fire, camera);
  context.fillStyle = '#5c4235';
  for (let index = 0; index < 6; index += 1) {
    context.save();
    context.translate(point.x, point.y + 15);
    context.rotate(index * 0.52);
    context.fillRect(-23, -4, 46, 8);
    context.restore();
  }
  if (!fire.lit) return;
  const pulse = 1 + Math.sin(time * 9 + fire.flicker) * 0.1;
  context.fillStyle = '#f09a4a';
  context.beginPath();
  context.moveTo(point.x, point.y - 38 * pulse);
  context.quadraticCurveTo(point.x - 23, point.y - 11, point.x, point.y + 10);
  context.quadraticCurveTo(point.x + 23, point.y - 11, point.x, point.y - 38 * pulse);
  context.fill();
  context.fillStyle = '#ffe39a';
  context.beginPath();
  context.moveTo(point.x, point.y - 26 * pulse);
  context.quadraticCurveTo(point.x - 10, point.y - 7, point.x, point.y + 5);
  context.quadraticCurveTo(point.x + 11, point.y - 7, point.x, point.y - 26 * pulse);
  context.fill();
  for (let index = 0; index < 4; index += 1) {
    const phase = time * 1.7 + fire.flicker + index * 1.9;
    const rise = (time * 11 + index * 7) % 26;
    context.globalAlpha = 0.3 + Math.sin(phase) * 0.2;
    context.fillStyle = index % 2 ? '#ffd782' : '#f58d54';
    context.beginPath();
    context.arc(point.x + Math.sin(phase) * (8 + index), point.y - 31 - rise, 1.5 + (index % 2) * 0.6, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawShelter(context, shelter, camera) {
  const point = worldToScreen(shelter, camera);
  context.fillStyle = '#6a4c3a';
  context.beginPath();
  context.moveTo(point.x - 43, point.y + 24);
  context.lineTo(point.x, point.y - 30);
  context.lineTo(point.x + 43, point.y + 24);
  context.closePath();
  context.fill();
  context.fillStyle = '#b38a54';
  context.beginPath();
  context.moveTo(point.x - 32, point.y + 16);
  context.lineTo(point.x, point.y - 20);
  context.lineTo(point.x + 32, point.y + 16);
  context.closePath();
  context.fill();
  context.fillStyle = '#172f35';
  context.fillRect(point.x - 9, point.y + 4, 18, 20);
}

function drawFog(context, time) {
  context.save();
  context.globalAlpha = 0.12;
  context.fillStyle = '#c5e3d4';
  for (let index = 0; index < 8; index += 1) {
    const x = ((index * 260 + time * 18) % 1700) - 200;
    const y = 120 + index * 79;
    context.beginPath();
    context.ellipse(x, y, 180, 22, 0.1, 0, TAU);
    context.fill();
  }
  context.restore();
}

function drawWolf(context, wolf, camera, time, isNight) {
  const point = worldToScreen(wolf, camera);
  const pulse = 1 + Math.sin(time * 3 + wolf.pulse) * 0.06;
  context.fillStyle = wolf.hitFlash > 0 ? '#f2be72' : '#523c43';
  context.beginPath();
  context.ellipse(point.x, point.y + 4, 23 * pulse, 14, 0, 0, TAU);
  context.fill();
  context.beginPath();
  context.moveTo(point.x - 19, point.y - 5);
  context.lineTo(point.x - 19, point.y - 25);
  context.lineTo(point.x - 8, point.y - 14);
  context.moveTo(point.x + 19, point.y - 5);
  context.lineTo(point.x + 19, point.y - 25);
  context.lineTo(point.x + 8, point.y - 14);
  context.fill();
  context.fillStyle = isNight ? '#ffca66' : '#f0e19b';
  context.beginPath();
  context.arc(point.x - 8, point.y - 5, 4, 0, TAU);
  context.arc(point.x + 8, point.y - 5, 4, 0, TAU);
  context.fill();
  context.fillStyle = '#352a35';
  context.beginPath();
  context.arc(point.x - 8, point.y - 5, 1.5, 0, TAU);
  context.arc(point.x + 8, point.y - 5, 1.5, 0, TAU);
  context.fill();
}

function drawPlayer(context, player, camera) {
  const point = worldToScreen(player, camera);
  context.fillStyle = '#102f38';
  context.beginPath();
  context.ellipse(point.x, point.y + 15, 22, 9, 0, 0, TAU);
  context.fill();
  context.fillStyle = '#d26951';
  context.beginPath();
  context.arc(point.x, point.y - 2, 13, 0, TAU);
  context.fill();
  context.fillStyle = '#e6b76a';
  context.beginPath();
  context.arc(point.x + Math.cos(player.facing) * 5, point.y - 7 + Math.sin(player.facing) * 4, 9, 0, TAU);
  context.fill();
  context.fillStyle = '#244957';
  context.beginPath();
  context.moveTo(point.x - 19, point.y + 13);
  context.lineTo(point.x, point.y - 10);
  context.lineTo(point.x + 19, point.y + 13);
  context.closePath();
  context.fill();
  if (player.inventory.lantern) {
    context.strokeStyle = '#ffdf86';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(point.x + 19, point.y + 5, 6, 0, TAU);
    context.stroke();
  }
}

function drawParticles(context, game, camera) {
  for (const particle of game.particles) {
    const point = worldToScreen(particle, camera);
    context.globalAlpha = clamp(particle.life / particle.max, 0, 1);
    context.fillStyle = particle.color;
    context.fillRect(point.x, point.y, particle.size, particle.size);
  }
  context.globalAlpha = 1;
}

function drawNight(context, game, camera, isNight, phase) {
  if (!isNight) return;
  const darkness = clamp((phase - DAYLIGHT) / NIGHT, 0.48, 0.78);
  context.fillStyle = `rgba(3, 12, 29, ${darkness})`;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.save();
  context.globalCompositeOperation = 'screen';
  for (const star of game.world.stars) {
    const alpha = 0.55 + Math.sin(phase * 0.12 + star.phase) * 0.3;
    context.fillStyle = `rgba(232,241,222,${alpha})`;
    context.beginPath();
    context.arc(star.x * VIEW.width, star.y * VIEW.height, star.radius, 0, TAU);
    context.fill();
  }
  const glow = (origin, radius, color) => {
    const point = worldToScreen(origin, camera);
    const gradient = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
    gradient.addColorStop(0, `${color}0.34)`);
    gradient.addColorStop(0.34, `${color}0.18)`);
    gradient.addColorStop(0.72, `${color}0.06)`);
    gradient.addColorStop(1, `${color}0)`);
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, TAU);
    context.fill();
  };
  if (game.player.inventory.lantern) glow(game.player, LIGHT.player, 'rgba(245,187,94,');
  else glow(game.player, 165, 'rgba(154,204,216,');
  for (const fire of game.structures.campfires) if (fire.lit) glow(fire, LIGHT.fire, 'rgba(255,157,69,');
  if (game.world.beacon.lit) glow(game.world.beacon, LIGHT.beacon, 'rgba(255,219,135,');
  context.restore();
}

function drawRain(context, time) {
  context.save();
  context.strokeStyle = 'rgba(164,208,209,0.2)';
  context.lineWidth = 2;
  for (let index = 0; index < 95; index += 1) {
    const x = (index * 97 + time * 260) % 1380 - 50;
    const y = (index * 43 + time * 320) % 880 - 60;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x - 10, y + 24);
    context.stroke();
  }
  context.restore();
  const haze = context.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 200, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.78);
  haze.addColorStop(0, 'rgba(30,53,63,0.025)');
  haze.addColorStop(1, 'rgba(30,53,63,0.36)');
  context.fillStyle = haze;
  context.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawDial(context, game, phase, isNight) {
  const centerX = 1120;
  const centerY = 72;
  context.fillStyle = 'rgba(4,20,29,0.76)';
  roundedRect(context, 1025, 22, 215, 88, 18);
  context.fill();
  context.strokeStyle = 'rgba(199,226,196,0.25)';
  context.stroke();
  context.strokeStyle = '#8fd2ba';
  context.lineWidth = 4;
  context.beginPath();
  context.arc(centerX, centerY, 29, -Math.PI / 2, phase / CYCLE * TAU - Math.PI / 2);
  context.stroke();
  context.fillStyle = isNight ? '#c9d6ef' : '#f8cc6c';
  context.beginPath();
  context.arc(centerX + Math.cos(phase / CYCLE * TAU - Math.PI / 2) * 29, centerY + Math.sin(phase / CYCLE * TAU - Math.PI / 2) * 29, 7, 0, TAU);
  context.fill();
  text(context, isNight ? 'NIGHT WATCH' : 'DAY WATCH', 1164, 50, 11, '#9dc8bb', 'center', 700);
  text(context, `DAY ${game.day}`, 1164, 75, 22, COLORS.cream, 'center', 800);
  text(context, isNight ? 'wolves are near' : 'tide is falling', 1164, 96, 10, isNight ? COLORS.danger : COLORS.gold, 'center', 600);
}

function drawBar(context, label, value, x, y, color) {
  text(context, label, x, y - 11, 11, '#b9d7c9', 'left', 700);
  context.fillStyle = 'rgba(3,19,25,0.75)';
  roundedRect(context, x, y, 185, 12, 6);
  context.fill();
  context.fillStyle = color;
  roundedRect(context, x, y, 185 * value / 100, 12, 6);
  context.fill();
  text(context, `${Math.ceil(value)}`, x + 193, y + 6, 11, COLORS.cream, 'left', 700);
}

function drawHud(context, game, phase, isNight) {
  context.fillStyle = 'rgba(4,20,29,0.8)';
  roundedRect(context, 22, 20, 282, 142, 18);
  context.fill();
  text(context, 'TIDEKEEPER', 42, 46, 22, COLORS.cream, 'left', 800);
  text(context, 'drowned isle / north sea', 42, 67, 10, '#8db7ab', 'left', 600);
  drawBar(context, 'HEALTH', game.player.health, 42, 91, '#dc6a63');
  drawBar(context, 'HUNGER', game.player.hunger, 42, 124, '#e1b35d');
  drawDial(context, game, phase, isNight);
  context.fillStyle = 'rgba(4,20,29,0.74)';
  roundedRect(context, 22, 694, 500, 82, 16);
  context.fill();
  text(context, 'PACK', 42, 718, 11, '#9dc8bb', 'left', 700);
  const inventory = game.player.inventory;
  text(context, `WOOD ${inventory.wood}`, 42, 745, 14, COLORS.cream, 'left', 700);
  text(context, `STONE ${inventory.stone}`, 143, 745, 14, COLORS.cream, 'left', 700);
  text(context, `BERRIES ${inventory.berries}`, 245, 745, 14, '#f39779', 'left', 700);
  text(context, `FISH ${inventory.rawFish + inventory.cookedFish}`, 376, 745, 14, '#91d8d2', 'left', 700);
  text(context, inventory.lantern ? '✦ LANTERN' : '— no lantern', 42, 766, 11, inventory.lantern ? COLORS.gold : '#70968f', 'left', 600);
  context.fillStyle = 'rgba(4,20,29,0.75)';
  roundedRect(context, 650, 674, 590, 104, 16);
  context.fill();
  text(context, '1  FIRE', 674, 694, 10, COLORS.gold, 'left', 800);
  text(context, '2  SHELTER', 792, 694, 10, COLORS.gold, 'left', 800);
  text(context, '3  LANTERN', 918, 694, 10, COLORS.gold, 'left', 800);
  text(context, '4  COOK', 1050, 694, 10, COLORS.gold, 'left', 800);
  text(context, '5 wood  ·  3 stone', 674, 715, 9, '#9dc8bb', 'left', 550);
  text(context, '8 wood  ·  4 stone', 792, 715, 9, '#9dc8bb', 'left', 550);
  text(context, '2 wood  ·  1 stone', 918, 715, 9, '#9dc8bb', 'left', 550);
  text(context, '1 raw fish', 1050, 715, 9, '#9dc8bb', 'left', 550);
  text(context, 'E  interact   Q  eat   SHIFT  sprint   P  pause   M  mute', 674, 750, 10, '#9dc8bb', 'left', 600);
  text(context, 'cook: stand beside a lit fire', 674, 767, 9, '#739b90', 'left', 550);
}

function drawMessage(context, game) {
  if (game.messageTimer <= 0) return;
  context.fillStyle = 'rgba(7,29,39,0.84)';
  roundedRect(context, 342, 34, 610, 46, 18);
  context.fill();
  text(context, game.message, 647, 57, 14, COLORS.cream, 'center', 650);
}

function drawHelp(context) {
  context.fillStyle = 'rgba(4,17,25,0.88)';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.fillStyle = '#dbeccf';
  roundedRect(context, 230, 126, 820, 548, 24);
  context.fill();
  text(context, 'FIELD NOTES', 640, 178, 32, COLORS.ink, 'center', 850);
  text(context, 'Survive the tide. Repair the beacon. See dawn.', 640, 214, 15, '#52756b', 'center', 550);
  const lines = [
    ['MOVE', 'WASD / ARROWS', 'Explore the island and its shore.'],
    ['GATHER', 'CLICK', 'Click a nearby pine, rock, bush, or tide pool.'],
    ['MAKE', '1 2 3 4', 'Build fire, shelter, lantern, or cook beside fire.'],
    ['SURVIVE', 'SHIFT / Q', 'Sprint carefully. Eat the best food in your pack.'],
    ['NIGHT', 'E / CLICK', 'Light fires, sleep in shelter, fight wolves in range.'],
    ['BEACON', 'E', 'Carry a lantern to the north cliff and relight it.'],
  ];
  lines.forEach((line, index) => {
    const y = 280 + index * 52;
    text(context, line[0], 310, y, 13, '#bb704e', 'left', 800);
    text(context, line[1], 455, y, 13, COLORS.ink, 'left', 800);
    text(context, line[2], 620, y, 13, '#52756b', 'left', 500);
  });
  text(context, 'H  close field notes', 640, 620, 13, '#52756b', 'center', 650);
}

function drawOverlay(context, title, subtitle, game, victory) {
  context.fillStyle = 'rgba(3,14,23,0.77)';
  context.fillRect(0, 0, VIEW.width, VIEW.height);
  context.fillStyle = victory ? '#f4bf62' : '#e4d8b4';
  text(context, title, 640, 255, 58, victory ? '#ffe69c' : '#f2d9bb', 'center', 900);
  text(context, subtitle, 640, 316, 18, '#b5d4c3', 'center', 550);
  context.fillStyle = 'rgba(218,236,207,0.1)';
  roundedRect(context, 380, 362, 520, 164, 20);
  context.fill();
  text(context, `DAY ${Math.max(1, game.day)}   GATHERED ${game.stats.gathered}   WOLVES ${game.stats.wolvesDriven}`, 640, 402, 13, COLORS.cream, 'center', 700);
  text(context, `WOOD ${game.player.inventory.wood}   STONE ${game.player.inventory.stone}   FISH ${game.stats.catches}`, 640, 438, 14, '#bbd8c3', 'center', 600);
  text(context, 'R  return to the tide', 640, 483, 13, COLORS.gold, 'center', 800);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  function draw(game, screen = 'playing', now = 0) {
    const phase = game.worldTime % CYCLE;
    const isNight = phase >= DAYLIGHT;
    const center = { x: game.player.x, y: game.player.y };
    let camera = { x: center.x - VIEW.width / 2, y: center.y - VIEW.height / 2 };
    camera.x = clamp(camera.x, 0, game.world.width - VIEW.width);
    camera.y = clamp(camera.y, 0, game.world.height - VIEW.height);
    if (game.shake > 0) {
      camera.x += Math.sin(now * 80) * game.shake * 10;
      camera.y += Math.cos(now * 91) * game.shake * 7;
    }
    drawWorld(context, game, camera, now);
    for (const wolf of game.wolves) drawWolf(context, wolf, camera, now, isNight);
    drawPlayer(context, game.player, camera);
    drawParticles(context, game, camera);
    drawNight(context, game, camera, isNight, phase);
    if (game.day >= 3 && !game.world.beacon.lit && !isNight && phase > 28 && phase < 56) drawRain(context, now);
    if (screen === 'title') {
      drawTitle(context);
      if (game.help) drawHelp(context);
    }
    else if (screen === 'paused') {
      drawPause(context);
      if (game.help) drawHelp(context);
    }
    else {
      drawHud(context, game, phase, isNight);
      drawMessage(context, game);
      if (game.help) drawHelp(context);
      if (screen === 'gameover') drawOverlay(context, 'THE TIDE TAKES YOU', 'The island keeps its secrets.', game, false);
      if (screen === 'victory') {
        drawOverlay(context, 'BEACON OF DAWN', 'The north star answers. You held the island.', game, true);
        drawVictoryRays(game, camera, now);
      }
    }
    if (game.damageFlash > 0) {
      context.fillStyle = `rgba(190,26,38,${game.damageFlash * 0.24})`;
      context.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }
  function drawTitle(context) {
    const gradient = context.createLinearGradient(0, 0, 0, VIEW.height);
    gradient.addColorStop(0, '#0a3441');
    gradient.addColorStop(0.55, '#0c4a51');
    gradient.addColorStop(1, '#071d27');
    context.fillStyle = gradient;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    context.fillStyle = 'rgba(236,209,143,0.13)';
    context.beginPath();
    context.arc(950, 190, 120, 0, TAU);
    context.fill();
    context.fillStyle = '#f5d17f';
    context.beginPath();
    context.arc(950, 190, 44, 0, TAU);
    context.fill();
    context.fillStyle = '#082936';
    context.beginPath();
    context.moveTo(0, 630);
    context.quadraticCurveTo(280, 570, 550, 655);
    context.quadraticCurveTo(850, 730, 1280, 620);
    context.lineTo(1280, 800);
    context.lineTo(0, 800);
    context.closePath();
    context.fill();
    text(context, 'TIDEKEEPER', 84, 190, 76, '#e9f1d0', 'left', 900);
    text(context, 'A SURVIVAL TALE ON A DROWNED ISLE', 90, 252, 16, '#9ed3be', 'left', 750);
    context.fillStyle = 'rgba(4,20,29,0.67)';
    roundedRect(context, 90, 338, 505, 205, 22);
    context.fill();
    text(context, 'THE LIGHTHOUSE HAS GONE DARK.', 120, 378, 18, '#f2d9ae', 'left', 800);
    text(context, 'Gather. Make shelter. Survive the wolves.', 120, 413, 14, '#b7d5c3', 'left', 550);
    text(context, 'Carry a lantern to the north cliff.', 120, 438, 14, '#b7d5c3', 'left', 550);
    text(context, 'Press E at the beacon — then hold until dawn.', 120, 463, 14, '#b7d5c3', 'left', 550);
    text(context, 'ENTER  begin the watch', 120, 512, 15, '#f4bf62', 'left', 800);
    text(context, 'WASD  move    CLICK  gather / strike    H  help', 640, 716, 13, '#8ebbad', 'center', 600);
    text(context, 'seeded tide / no two shores feel quite the same', 640, 750, 11, '#5d9489', 'center', 500);
  }
  function drawPause(context) {
    context.fillStyle = 'rgba(3,14,23,0.76)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    text(context, 'WATCH PAUSED', 640, 325, 42, '#e9f1d0', 'center', 850);
    text(context, 'P  resume    M  mute    H  field notes', 640, 385, 15, '#9dc8bb', 'center', 600);
  }
  function drawVictoryRays(game, camera, time) {
    const origin = worldToScreen(game.world.beacon, camera);
    context.save();
    context.globalCompositeOperation = 'screen';
    const beams = [
      { endX: origin.x + 690, top: -98, bottom: 105 },
      { endX: origin.x - 485, top: -58, bottom: 80 },
    ];
    for (const beam of beams) {
      const gradient = context.createLinearGradient(origin.x, origin.y, beam.endX, origin.y);
      gradient.addColorStop(0, `rgba(255,230,161,${0.45 + Math.sin(time * 3) * 0.04})`);
      gradient.addColorStop(0.55, 'rgba(255,224,151,0.16)');
      gradient.addColorStop(1, 'rgba(255,224,151,0.02)');
      context.fillStyle = gradient;
      context.beginPath();
      context.moveTo(origin.x, origin.y);
      context.lineTo(beam.endX, origin.y + beam.top);
      context.lineTo(beam.endX, origin.y + beam.bottom);
      context.closePath();
      context.fill();
    }
    context.restore();
  }
  return { draw };
}
