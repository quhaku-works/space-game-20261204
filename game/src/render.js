import { CHART } from './config.js';
import { laneWindowState } from './lanes.js';
import { mulberry32 } from './random.js';
import { flightSpeed } from './ship.js';
import { nextThreat, threatDistance } from './threats.js';

export const PALETTE = {
  ink: '#0b1119', panel: '#101b25', line: '#2b414d', white: '#eeeee3',
  muted: '#9db2bb', teal: '#73e2c0', amber: '#ffbe6b', red: '#ff8980',
  open: '#5ad6af', closing: '#ffc376', closed: '#a35458'
};

export function label(ctx, value, x, y, size = 12, color = PALETTE.white, options = {}) {
  const family = options.face === 'display' ? 'Georgia, serif' : options.face === 'sans' ? 'system-ui, sans-serif' : 'monospace';
  ctx.font = (options.weight || 400) + ' ' + size + 'px ' + family;
  ctx.textAlign = options.align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function line(ctx, x, y, toX, toY, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

export function ring(ctx, x, y, radius, color, width = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function disc(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function diamond(ctx, x, y, size, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size, y);
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.35;
  ctx.stroke();
}

function canvasOf(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function makeNebula() {
  const canvas = canvasOf(640, 400);
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(640, 400);
  const random = mulberry32(341);
  for (let y = 0; y < 400; y++) {
    for (let x = 0; x < 640; x++) {
      const ribbon = y - 290 + x * 0.27 + 36 * Math.sin(x / 87);
      const ridge = Math.exp(-((ribbon / 75) ** 2));
      const wisps = 0.43 + 0.21 * Math.sin(y * 0.095 + 3 * Math.sin(x / 44)) +
        0.19 * Math.cos((x + y) / 21) + 0.12 * Math.sin((2 * x - y) / 19);
      const cloud = ridge * wisps;
      const grain = random() * 5;
      const index = (y * 640 + x) * 4;
      pixels.data[index] = 5 + cloud * (x > 360 ? 32 : 16) + grain;
      pixels.data[index + 1] = 10 + cloud * 43 + grain;
      pixels.data[index + 2] = 19 + cloud * 47 + grain;
      pixels.data[index + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  for (let index = 0; index < 730; index++) {
    const x = random() * 640;
    const y = random() * 400;
    const bright = random();
    disc(ctx, x, y, bright > 0.98 ? 1.35 : 0.25 + bright * 0.42, 'rgba(196,221,230,' + (0.12 + bright * bright * 0.62) + ')');
    if (bright > 0.99) line(ctx, x - 3, y, x + 3, y, '#a1c2cf77', 0.6);
  }
  return canvas;
}

const planetCache = new Map();
let nebula;

export function drawStarField(ctx, x, y, width, height) {
  nebula ??= makeNebula();
  ctx.drawImage(nebula, x, y, width, height);
}

function makePlanet(color, gas) {
  const diameter = 384;
  const canvas = canvasOf(diameter, diameter);
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(diameter, diameter);
  const random = mulberry32(895);
  const rgb = [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
  for (let y = 0; y < diameter; y++) {
    for (let x = 0; x < diameter; x++) {
      const nx = (x + 0.5) / (diameter / 2) - 1;
      const ny = (y + 0.5) / (diameter / 2) - 1;
      const rr = nx * nx + ny * ny;
      if (rr >= 1) continue;
      const nz = Math.sqrt(1 - rr);
      const light = Math.max(0, -0.64 * nx - 0.39 * ny + 0.45 * nz);
      const latitude = ny + nx * 0.23 + 0.031 * Math.sin(nx * 10 + nz * 5);
      const turbulence = Math.sin(nx * 19 + ny * 27 + Math.sin(nz * 14)) * Math.cos(ny * 25 - nz * 9);
      const bands = Math.sin(latitude * 69 + turbulence * 0.55) * 0.12 +
        Math.sin(latitude * 23 + nz * 0.5) * 0.22 + Math.sin(latitude * 131) * 0.05;
      const surface = gas ? bands : turbulence * 0.15 + Math.cos(nx * 37 + ny * 14) * 0.08;
      const rim = Math.max(0, 1 - nz * 4) * Math.min(1, light * 2);
      const grain = random() * 8;
      const offset = (y * diameter + x) * 4;
      for (let c = 0; c < 3; c++) {
        image.data[offset + c] = 4 + rgb[c] * (0.025 + light * (0.84 + surface)) + rim * 57 + grain;
      }
      image.data[offset + 3] = Math.min(255, (1 - rr) * 24000);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function drawPlanet(ctx, x, y, radius, color, gas = false, rings = false) {
  const cacheKey = color + gas;
  if (!planetCache.has(cacheKey)) planetCache.set(cacheKey, makePlanet(color, gas));
  if (rings) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.24);
    for (let band = 0; band < 10; band++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * (1.30 + 0.048 * band), radius * (0.26 + 0.009 * band), 0, 0, Math.PI * 2);
      ctx.strokeStyle = band % 3 ? '#d2b79738' : '#d6b88c70';
      ctx.lineWidth = Math.max(0.7, radius * 0.019);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.drawImage(planetCache.get(cacheKey), x - radius, y - radius, radius * 2, radius * 2);
  if (rings) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.24);
    for (let band = 0; band < 10; band++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * (1.30 + 0.048 * band), radius * (0.26 + 0.009 * band), 0, 0, Math.PI);
      ctx.strokeStyle = band % 3 ? '#d2b79755' : '#d6b88c91';
      ctx.lineWidth = Math.max(0.7, radius * 0.019);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawKestrel(ctx, x, y, angle, thrust, time, scale = 1, shielded = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  if (thrust) {
    const flare = 24 + 12 * thrust + 6 * Math.sin(time * 22);
    const exhaust = ctx.createLinearGradient(-flare - 15, 0, -10, 0);
    exhaust.addColorStop(0, '#ff945500');
    exhaust.addColorStop(0.72, '#ffab638c');
    exhaust.addColorStop(1, '#fff1b8');
    for (const engine of [-5, 5]) {
      ctx.beginPath();
      ctx.moveTo(-12, engine - 2.1);
      ctx.lineTo(-flare - 15, engine);
      ctx.lineTo(-12, engine + 2.1);
      ctx.fillStyle = exhaust;
      ctx.fill();
    }
    for (let index = 0; index < 7; index++) {
      const phase = (index / 7 + time * 2) % 1;
      disc(ctx, -16 - phase * 63, (index % 2 ? 1 : -1) * (5 + phase * 7), 1.2 - phase, '#ffc376');
    }
  }
  if (shielded) ring(ctx, 0, 0, 26, '#75efd3b0', 1.6);
  ctx.beginPath();
  for (const [index, [px, py]] of [[23, 0], [3, 6], [-11, 15], [-17, 14], [-13, 5], [-20, 0], [-13, -5], [-17, -14], [-11, -15], [3, -6]].entries()) {
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#e7e4ce';
  ctx.fill();
  ctx.strokeStyle = '#344b54';
  ctx.lineWidth = 1;
  ctx.stroke();
  line(ctx, -10, 0, 16, 0, '#314c58', 3);
  line(ctx, 2, 0, 11, 0, '#9bffe0', 2);
  line(ctx, -15, 12, -8, 9, '#d8955c', 1.7);
  line(ctx, -15, -12, -8, -9, '#d8955c', 1.7);
  ctx.restore();
}

export function systemProjection(system, point) {
  return { x: 473 + (point.x - system.x) * 4.05, y: 437 + (point.y - system.y) * 4.05 };
}

export function chartToSystem(system, x, y) {
  const dx = (x - 473) / 4.05;
  const dy = (y - 437) / 4.05;
  const scale = Math.min(1, 60 / Math.max(1, Math.hypot(dx, dy)));
  return { x: system.x + dx * scale, y: system.y + dy * scale };
}

function chartGrid(ctx, coordinates = true) {
  for (let x = 33; x < 920; x += 44) line(ctx, x, 154, x, 710, '#87aeba16');
  for (let y = 166; y < 710; y += 44) line(ctx, 18, y, 920, y, '#87aeba16');
  if (coordinates) {
    for (let x = 44; x < 920; x += 88) label(ctx, String(x - 44).padStart(3, '0'), x, 696, 10, '#adbfbd80');
  }
}

function drawAlignmentLane(ctx, run, lane) {
  const active = lane === run.lane;
  const state = laneWindowState(lane, run.time, lane.length / flightSpeed(run));
  const color = PALETTE[state];
  ctx.setLineDash(active ? [] : state === 'closed' ? [2, 6] : [7, 4]);
  if (active) line(ctx, lane.a.x, lane.a.y, lane.b.x, lane.b.y, color + '42', 9);
  line(ctx, lane.a.x, lane.a.y, lane.b.x, lane.b.y, active ? color : color + '84', active ? 2.5 : 1.2);
  ctx.setLineDash([]);
}

function drawRelay(ctx, x, y, size, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x - size / 2, y - size / 2, size, size);
  line(ctx, x - size, y, x + size, y, color, 1.4);
  line(ctx, x, y - size, x, y + size, color, 1.4);
}

function drawSectorMap(ctx, run) {
  drawPlanet(ctx, 725, 480, 172, '#bf885e', true, true);
  drawPlanet(ctx, 211, 484, 82, '#629597', false);
  ctx.fillStyle = '#09131b54';
  ctx.fillRect(18, 154, 902, 556);
  chartGrid(ctx, false);
  for (const lane of run.map.lanes) drawAlignmentLane(ctx, run, lane);
  for (const system of run.map.systems) {
    const selected = system === run.system || system === run.lane.a || system === run.lane.b;
    const color = selected ? (system === run.system ? PALETTE.teal : PALETTE.amber) : '#afc7c9';
    if (selected) ring(ctx, system.x, system.y, 13, color + '99');
    if (selected) drawRelay(ctx, system.x, system.y, 8, color);
    else disc(ctx, system.x, system.y, run.visited.has(system.id) ? 4 : 2.8, color + 'bf');
    const shift = system.y > 632 ? -11 : selected ? 27 : 15;
    const align = system.x < 42 ? 'left' : 'center';
    label(ctx, system.name.toUpperCase(), system.x, system.y + shift, selected ? 14 : 10,
      selected ? color : '#bfd0d1b5', { align, weight: selected ? 700 : 400 });
  }
  label(ctx, 'THE VEIL', 36, 184, 12, PALETTE.teal, { weight: 700 });
  label(ctx, 'HALCYON REACH', 378, 184, 12, PALETTE.muted);
  label(ctx, 'CINDER SHELF', 690, 184, 12, PALETTE.muted);
  ctx.fillStyle = '#0a141deb';
  ctx.fillRect(19, 680, 900, 29);
  line(ctx, 19, 680, 919, 680, PALETTE.line);
  label(ctx, 'VESPER DEEP', 36, 699, 12, PALETTE.muted);
  label(ctx, 'PALE MERIDIAN', 177, 699, 12, PALETTE.muted);
  label(ctx, 'THE FAR SHORE', 326, 699, 12, PALETTE.muted);
  for (const [status, x] of [['open', 555], ['closing', 660], ['closed', 785]]) {
    line(ctx, x, 695, x + 21, 695, PALETTE[status], 2);
    label(ctx, status.toUpperCase(), x + 29, 699, 11, PALETTE[status]);
  }
}

const regionalStarlight = ['#cb7545', '#9a7293', '#a5aa8a', '#547faa'];

function drawLocalWorlds(ctx, run) {
  const center = systemProjection(run.system, run.system);
  if (run.system.region >= 2) {
    const color = regionalStarlight[run.system.region - 2];
    const x = center.x + 120;
    const y = center.y - 52;
    const light = ctx.createRadialGradient(x, y, 0, x, y, 480);
    light.addColorStop(0, color + '63');
    light.addColorStop(0.47, color + '30');
    light.addColorStop(1, color + '00');
    ctx.fillStyle = light;
    ctx.fillRect(CHART.x, CHART.y, CHART.width, CHART.height);
  }
  for (const radius of [52, 105, 158, 210, 254]) {
    ring(ctx, center.x, center.y, radius, '#85c7cb31');
  }
  line(ctx, 85, center.y, 860, center.y, '#91bac541');
  line(ctx, center.x, 195, center.x, 681, '#91bac541');
  for (const [index, world] of run.system.worlds.entries()) {
    const point = systemProjection(run.system, world);
    if (index === 0) {
      drawRelay(ctx, point.x, point.y, 13, PALETTE.teal);
      label(ctx, 'RELAY STATION', point.x - 19, point.y + 4, 11, PALETTE.teal, { align: 'right', weight: 700 });
      continue;
    }
    drawPlanet(ctx, point.x, point.y, [0, 64, 39, 27, 33][index], world.color, world.gas ?? index === 1, world.rings ?? index === 1);
    label(ctx, (world.caption ?? world.kind).toUpperCase(), point.x, point.y + [0, 79, 53, 40, 46][index], 11,
      world.friendly ? PALETTE.teal : PALETTE.muted, { align: 'center', weight: 700 });
  }
}

function activeDiscovery(run) {
  const flash = run.discoveryFlash;
  return flash && flash.system === run.system.id && run.time - flash.at < 3.5 ? flash : null;
}

export function signalCallouts(run) {
  const stack = { left: 0, right: 0 };
  const discovery = activeDiscovery(run);
  return run.system.anomalies.filter(signal =>
    run.revealed.has(signal.id) && !(discovery && run.surveyed.has(signal.id))
  ).map(anomaly => {
    const point = systemProjection(run.system, anomaly);
    const right = point.x > 473;
    const top = discovery && !right ? 345 : 262;
    return { anomaly, point, right, left: right ? 709 : 36, top: top + stack[right ? 'right' : 'left']++ * 70 };
  });
}

function drawScannedSignals(ctx, run) {
  const { ship, pulse, system } = run;
  if (pulse) {
    const origin = systemProjection(system, pulse);
    const radius = Math.max(2, (run.time - pulse.at) * 267.3);
    ctx.fillStyle = '#55dec014';
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ring(ctx, origin.x, origin.y, radius, '#7bffe0ba', 2);
    ring(ctx, origin.x, origin.y, Math.max(1, radius - 11), '#7bffe040');
  }
  for (const { anomaly, point, right, left, top } of signalCallouts(run)) {
    const surveyed = run.surveyed.has(anomaly.id);
    const color = surveyed ? PALETTE.muted : PALETTE.teal;
    diamond(ctx, point.x, point.y, 8, color);
    line(ctx, point.x, point.y, right ? left : left + 192, top + 22, color + 'a0');
    ctx.fillStyle = '#0a171eed';
    ctx.fillRect(left, top, 192, 43);
    line(ctx, left, top, left + 192, top, color + '95');
    label(ctx, anomaly.name, left + 8, top + 17, 13, color, { weight: 700 });
    const distance = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y) / 15;
    label(ctx, surveyed ? 'SURVEYED' : distance.toFixed(1) + ' AU  /  +' + anomaly.value + ' DATA', left + 8, top + 34, 11, PALETTE.white);
  }
}

function drawDiscoveryBurst(ctx, run, flash, shipPoint) {
  const { x, y } = systemProjection(run.system, flash);
  const age = run.time - flash.at;
  const radius = 22 + age * 77;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (3.5 - age) / 0.75);

  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius + 29);
  glow.addColorStop(0, '#ffd1808c');
  glow.addColorStop(0.3, '#f4aa4e40');
  glow.addColorStop(1, '#f4aa4e00');
  disc(ctx, x, y, radius + 29, glow);
  ring(ctx, x, y, radius, '#f9be7780', 1.3);
  ring(ctx, x, y, radius * 0.72, '#ffd089db', 2);
  ring(ctx, x, y, radius * 0.40, '#ffde9e9c', 1.2);

  const dx = shipPoint.x - x;
  const dy = shipPoint.y - y;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * 0.5 + dy * 0.32, y + dy * 0.5 - dx * 0.32, shipPoint.x, shipPoint.y);
  ctx.strokeStyle = '#ffcf85';
  ctx.lineWidth = 1.85;
  ctx.stroke();
  diamond(ctx, x, y, 8, '#fff0b8');
  disc(ctx, x, y, 2.5, '#fff0b8');
  ctx.restore();
}

function drawThrustWake(ctx, ship, point) {
  const length = 56 + ship.thrust * 58;
  const lateral = ship.vy * Math.cos(ship.angle) - ship.vx * Math.sin(ship.angle);
  const bend = -Math.sign(lateral || 1) * (11 + Math.min(22, Math.abs(lateral) * 2));
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(ship.angle);
  const trail = ctx.createLinearGradient(-length, 0, -17, 0);
  trail.addColorStop(0, '#e8975500');
  trail.addColorStop(0.42, '#e89755a0');
  trail.addColorStop(1, '#fff0bb');
  ctx.beginPath();
  ctx.moveTo(-length, bend);
  ctx.quadraticCurveTo(-64, bend * 0.16, -17, 0);
  ctx.strokeStyle = trail;
  ctx.lineWidth = 2.35;
  ctx.stroke();
  ctx.restore();
}

function drawDiscoveryCard(ctx, run, flash) {
  const x = 36;
  const y = 215;
  const w = 300;
  const h = 112;
  ctx.fillStyle = '#101920f5';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#806348';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  line(ctx, x, y + 0.5, x + w, y + 0.5, PALETTE.amber);
  const region = run.map.regions[run.system.region].toUpperCase();
  const prefix = run.system.name + ' ';
  const name = flash.name.startsWith(prefix) ? flash.name.slice(prefix.length) : flash.name;
  label(ctx, 'DISCOVERY LANDED  /  ' + region, x + 14, y + 26, 12, PALETTE.amber, { weight: 700 });
  label(ctx, name.toUpperCase(), x + 14, y + 58, 24, PALETTE.white, { weight: 700 });
  line(ctx, x + 14, y + 69.5, x + w - 14, y + 69.5, '#80634885');
  ctx.font = '700 18px monospace';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('+' + flash.value + ' DATA   ·   ' + flash.benefit, x + 14, y + 96, w - 28);
}

function drawBerthServices(ctx, run) {
  ctx.fillStyle = '#0b1923ee';
  ctx.fillRect(36, 250, 204, 113);
  line(ctx, 36, 250, 240, 250, PALETTE.teal);
  label(ctx, 'BERTH SERVICES', 49, 275, 13, PALETTE.teal, { weight: 700 });
  label(ctx, 'Fuel and oxygen topped up', 49, 300, 11);
  label(ctx, run.resources.delivered + ' DATA transmitted', 49, 319, 11);
  label(ctx, 'E  UNDOCK', 49, 346, 11, PALETTE.amber, { weight: 700 });
}

function drawThreatMarker(ctx, run, point) {
  const threat = nextThreat(run);
  const distance = threatDistance(threat, run.time);
  const radius = Math.min(164, 76 + distance * 13);
  const x = Math.max(100, Math.min(790, point.x + Math.cos(threat.angle) * radius));
  const y = Math.max(220, Math.min(614, point.y + Math.sin(threat.angle) * radius));
  ctx.setLineDash([3, 6]);
  line(ctx, point.x, point.y, x, y, '#ff898070');
  ctx.setLineDash([]);
  ring(ctx, x, y, 19, '#ff898062');
  diamond(ctx, x, y, 10, PALETTE.red);
  ctx.fillStyle = '#251d25ef';
  ctx.fillRect(x + 18, y - 12, 127, 22);
  label(ctx, threat.name.toUpperCase(), x + 22, y + 4, 12, PALETTE.red, { weight: 700 });
}

export function drawNavigationMap(ctx, run) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(CHART.x, CHART.y, CHART.width, CHART.height);
  ctx.clip();
  drawStarField(ctx, CHART.x, CHART.y, CHART.width, CHART.height);
  const local = run.view === 'system' && !run.ship.transit;
  if (local) {
    chartGrid(ctx);
    drawLocalWorlds(ctx, run);
    if (run.ship.docked?.kind === 'station') drawBerthServices(ctx, run);
    label(ctx, run.system.name.toUpperCase() + ' SYSTEM  /  5 WORLDS', 36, 185, 14, PALETTE.teal, { weight: 700 });
  } else {
    drawSectorMap(ctx, run);
  }
  const point = local ? systemProjection(run.system, run.ship) : run.ship;
  const discovery = local && activeDiscovery(run);
  drawThreatMarker(ctx, run, point);
  if (local && !run.ship.docked) drawScannedSignals(ctx, run);
  if (local && run.ship.target) {
    const target = systemProjection(run.system, run.ship.target);
    ctx.setLineDash([3, 6]);
    line(ctx, point.x, point.y, target.x, target.y, '#8ff3d095');
    ctx.setLineDash([]);
    diamond(ctx, target.x, target.y, 7, PALETTE.teal);
  }
  if (discovery) {
    drawDiscoveryBurst(ctx, run, discovery, point);
    if (!run.ship.docked && run.ship.thrust > 0) drawThrustWake(ctx, run.ship, point);
  }
  ring(ctx, point.x, point.y, 32, '#f1e6c275');
  drawKestrel(ctx, point.x, point.y, run.ship.angle, run.ship.thrust, run.time, 1.02, run.ship.shieldUntil > run.time);
  const shipLabelX = Math.min(740, Math.max(35, point.x + 37));
  const shipLabelY = Math.min(650, Math.max(208, point.y + 28));
  ctx.fillStyle = '#0a161eec';
  ctx.fillRect(shipLabelX - 7, shipLabelY - 16, 137, 39);
  label(ctx, 'SSV KESTREL', shipLabelX, shipLabelY, 13, PALETTE.white, { weight: 700 });
  label(ctx, run.ship.docked ? 'DOCKED' : run.ship.stranded ? 'DRIFTING' : run.ship.transit ? 'IN TRANSIT' : 'LOCAL FLIGHT',
    shipLabelX, shipLabelY + 16, 11, run.ship.stranded ? PALETTE.red : PALETTE.amber);
  if (discovery) drawDiscoveryCard(ctx, run, discovery);
  ctx.restore();
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(CHART.x + 0.5, CHART.y + 0.5, CHART.width - 1, CHART.height - 1);
}
