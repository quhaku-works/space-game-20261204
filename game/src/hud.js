import { CONTRACTS } from './config.js';
import { contractProgress, visibleContracts } from './contracts.js';
import { clockLabel, laneWindowState, routeForecast, tierLabel } from './lanes.js';
import { diamond, disc, drawKestrel, drawPlanet, drawStarField, label, line, PALETTE, ring } from './render.js';
import { nextThreat, threatDistance } from './threats.js';

const { white, muted, teal, amber, red, panel, line: rule } = PALETTE;

function slab(ctx, x, y, width, height, fill = panel) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = rule;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

function key(ctx, value, x, y, width = 23) {
  ctx.fillStyle = '#233341';
  ctx.fillRect(x, y, width, 19);
  label(ctx, value, x + width / 2, y + 13, 11, white, { align: 'center', weight: 700 });
}

function meter(ctx, x, title, value, fraction, color) {
  label(ctx, title, x, 90, 12, muted, { weight: 700 });
  label(ctx, value, x, 119, 26, white, { weight: 700 });
  ctx.fillStyle = '#253743';
  ctx.fillRect(x, 131, 105, 3);
  ctx.fillStyle = color;
  ctx.fillRect(x, 131, 105 * Math.max(0, Math.min(1, fraction)), 3);
  for (let tick = 1; tick < 7; tick++) line(ctx, x + tick * 15, 130, x + tick * 15, 135, '#101b25');
}

function drawVitalsAndWindow(ctx, run) {
  slab(ctx, 18, 68, 902, 75);
  const res = run.resources;
  meter(ctx, 32, 'FUEL', Math.ceil(res.fuel) + '%', res.fuel / 100, amber);
  meter(ctx, 155, 'OXYGEN', clockLabel(res.oxygen), res.oxygen / 175, res.oxygen < 35 ? red : teal);
  meter(ctx, 278, 'HULL', Math.ceil(res.hull) + '%', res.hull / 100, res.hull < 35 ? red : '#b2c8ce');
  meter(ctx, 401, 'DATA', String(res.cargo) + ' D', res.cargo / 80, teal);
  line(ctx, 523, 78, 523, 133, rule);
  const progress = run.ship.transit ? run.ship.transit.progress : 0;
  const forecast = routeForecast(run, run.lane, progress);
  const state = laneWindowState(run.lane, run.time, forecast.crossNormal);
  const color = PALETTE[state];
  const { from, to } = run.ship.transit || { from: run.system, to: forecast.destination };
  const willDrift = forecast.open && forecast.crossNormal > forecast.windowSec;
  label(ctx, 'NEXT WINDOW', 540, 91, 13, color, { weight: 700 });
  label(ctx, (forecast.open ? 'CLOSES' : 'OPENS') + ' ' + clockLabel(forecast.windowSec), 540, 121, 23,
    willDrift ? red : white, { weight: 700 });
  label(ctx, from.name + ' → ' + to.name, 900, 89, 12, muted, { align: 'right' });
  const right = { align: 'right', weight: 700 };
  const crossing = clockLabel(forecast.crossNormal);
  if (!forecast.open) {
    label(ctx, 'SEALED  ·  OPENS ' + clockLabel(forecast.windowSec), 900, 110, 12, amber, right);
    label(ctx, '−' + Math.ceil(forecast.windowSec) + 's O₂ · CROSS ' + crossing, 900, 130, 12, white, right);
  } else if (willDrift) {
    const clears = forecast.crossBoost <= forecast.windowSec;
    label(ctx, crossing + ' TO CROSS → −' + forecast.driftO2 + 's O₂', 900, 110, 12, red, right);
    label(ctx, 'Z BOOST ' + clockLabel(forecast.crossBoost) + ' (−8 D) · ' + (clears ? 'CLEARS' : 'STILL SHORT'),
      900, 130, 12, clears ? teal : amber, right);
  } else {
    label(ctx, 'CROSS ' + crossing + '  ·  −' + forecast.fuelCost + '% FUEL', 900, 110, 12, white, right);
    label(ctx, 'REWARD ' + tierLabel(forecast.targetTier) + ' DATA', 900, 130, 12, teal, right);
  }
}

function drawThreatWatch(ctx, run) {
  slab(ctx, 932, 68, 330, 288);
  label(ctx, 'THREAT WATCH', 946, 93, 15, white, { weight: 700 });
  const next = nextThreat(run);
  label(ctx, 'NEXT ' + clockLabel(next.arrival - run.time), 1248, 93, 14, red, { align: 'right', weight: 700 });
  const ordered = [...run.threats].sort((a, b) => a.arrival - b.arrival);
  for (const [index, threat] of ordered.entries()) {
    const y = 107 + index * 60;
    if (index === 0) {
      ctx.fillStyle = '#38252b';
      ctx.fillRect(941, y, 312, 57);
    }
    line(ctx, 946, y, 1248, y, index === 0 ? '#996260' : rule);
    diamond(ctx, 953, y + 15, 4.5, index === 0 ? red : muted);
    label(ctx, threat.name.toUpperCase(), 965, y + 20, 13, index === 0 ? red : white, { weight: 700 });
    label(ctx, threatDistance(threat, run.time).toFixed(1) + ' AU', 1248, y + 20, 12, white, { align: 'right' });
    label(ctx, threat.kind, 947, y + 37, 10, muted);
    label(ctx, 'ARRIVES ' + clockLabel(threat.arrival - run.time), 1248, y + 37, 11, index === 0 ? red : muted, { align: 'right' });
    label(ctx, 'COUNTER  ' + threat.counter, 947, y + 52, 11, white);
  }
}

function drawContractChecklist(ctx, run) {
  slab(ctx, 932, 365, 330, 152);
  label(ctx, 'SURVEY CONTRACTS', 946, 389, 15, white, { weight: 700 });
  label(ctx, run.completed.size + '/' + CONTRACTS.length + ' PAID', 1248, 389, 11, teal, { align: 'right', weight: 700 });
  for (const [index, [title, field, target]] of visibleContracts(run).entries()) {
    const y = 412 + index * 24;
    const current = Math.min(target, contractProgress(run, field));
    const done = run.completed.has(title);
    ctx.strokeStyle = done ? teal : rule;
    ctx.strokeRect(946.5, y - 8.5, 9, 9);
    if (done) {
      line(ctx, 948, y - 4, 950, y - 1, teal);
      line(ctx, 950, y - 1, 955, y - 7, teal);
    }
    label(ctx, title, 963, y, 12, done ? teal : white);
    label(ctx, current + '/' + target, 1248, y, 12, current ? teal : muted, { align: 'right', weight: 700 });
    if (index < 3) line(ctx, 946, y + 8, 1248, y + 8, rule);
  }
  label(ctx, 'C  ' + (run.contractPage === null ? 'BROWSE ALL' : 'PAGE ' + (run.contractPage + 1) + '/3'), 1248, 506, 10, muted, { align: 'right' });
}

function drawDiscoveryLog(ctx, run) {
  slab(ctx, 932, 526, 330, 184);
  label(ctx, 'DISCOVERY LOG', 946, 550, 15, white, { weight: 700 });
  label(ctx, run.surveyed.size + ' RECORDED', 1248, 550, 11, teal, { align: 'right' });
  if (!run.log.length) {
    label(ctx, 'No surveys recorded', 946, 587, 14, muted);
    label(ctx, 'SPACE to find a signal', 946, 610, 12, white);
  }
  for (const [index, anomaly] of run.log.slice(0, 4).entries()) {
    const y = 573 + index * 36;
    line(ctx, 946, y - 13, 1248, y - 13, rule);
    label(ctx, anomaly.name, 946, y, 13, white, { weight: 700 });
    label(ctx, '+' + anomaly.value + ' D', 1248, y, 12, teal, { align: 'right', weight: 700 });
    label(ctx, anomaly.detail, 946, y + 15, 11, muted);
  }
}

function drawCountermeasurePanel(ctx, run) {
  slab(ctx, 932, 719, 330, 65);
  key(ctx, 'Z', 944, 728);
  label(ctx, 'JETTISON CARGO', 974, 742, 11, run.ship.boostUntil > run.time ? teal : amber, { weight: 700 });
  label(ctx, '−8 D/CR  +60% speed', 944, 766, 10, muted);
  line(ctx, 1089, 727, 1089, 775, rule);
  key(ctx, 'X', 1101, 728);
  label(ctx, 'SILENT RUNNING', 1131, 742, 11, run.ship.silent ? teal : white, { weight: 700 });
  label(ctx, '−56% speed  less fuel', 1101, 766, 10, muted);
}

export function drawFlightHud(ctx, run, mutedAudio) {
  label(ctx, 'WINDOWDRIFT', 20, 39, 26, white, { face: 'display', weight: 700 });
  line(ctx, 267, 17, 267, 49, rule);
  label(ctx, 'SSV KESTREL  /  FLIGHT CONSOLE', 283, 36, 13, teal, { weight: 700 });
  label(ctx, '48 SYSTEMS  /  240 WORLDS  /  120 ANOMALIES  /  12 CONTRACTS', 1262, 36, 12, muted, { align: 'right' });
  drawVitalsAndWindow(ctx, run);
  drawThreatWatch(ctx, run);
  drawContractChecklist(ctx, run);
  drawDiscoveryLog(ctx, run);
  drawCountermeasurePanel(ctx, run);
  slab(ctx, 18, 719, 902, 65);
  label(ctx, run.message, 32, 741, 13, teal, { weight: 700 });
  label(ctx, run.resources.credits + ' CR', 906, 741, 13, amber, { align: 'right', weight: 700 });
  label(ctx, 'TAB Chart/System   CLICK Course   WASD/↑↓←→ Thrust   SPACE Scan   E Survey/Dock   F Shield   P Pause   M ' +
    (mutedAudio ? 'Unmute' : 'Mute'), 32, 766, 12, muted);
}

export function drawTitleScreen(ctx) {
  drawStarField(ctx, 0, 0, 1280, 800);
  const fade = ctx.createLinearGradient(0, 0, 890, 0);
  fade.addColorStop(0, '#090f19');
  fade.addColorStop(0.68, '#090f19c9');
  fade.addColorStop(1, '#090f1900');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 1280, 800);
  drawPlanet(ctx, 1025, 373, 243, '#d2996b', true, true);
  drawPlanet(ctx, 1120, 129, 45, '#78b4b1');
  ctx.setLineDash([7, 9]);
  line(ctx, 753, 572, 1217, 214, '#ffc37696', 1.5);
  ctx.setLineDash([]);
  diamond(ctx, 753, 572, 10, amber);
  diamond(ctx, 1217, 214, 10, amber);
  ring(ctx, 935, 430, 61, '#f0e8d188');
  drawKestrel(ctx, 935, 430, -0.66, 1, 2.2, 2.05);
  label(ctx, 'SSV KESTREL', 946, 511, 14, white, { weight: 700 });
  label(ctx, 'EXPLORATION FLIGHT  /  THE VEIL', 56, 108, 15, teal, { weight: 700 });
  line(ctx, 56, 128, 680, 128, '#73949c71');
  label(ctx, 'WINDOW', 47, 243, 109, white, { face: 'display', weight: 700 });
  label(ctx, 'DRIFT', 47, 341, 109, amber, { face: 'display', weight: 700 });
  label(ctx, 'Cross while the planets align.', 56, 400, 25, white, { face: 'sans', weight: 650 });
  label(ctx, 'Miss the window and drift, burning fuel and oxygen.', 56, 432, 17, white, { face: 'sans' });
  label(ctx, '48 SYSTEMS  •  240 WORLDS  •  120 ANOMALIES  •  12 CONTRACTS', 56, 479, 15, teal, { weight: 700 });
  ctx.fillStyle = '#ffbe6b';
  ctx.fillRect(56, 512, 245, 51);
  label(ctx, 'ENTER  /  LAUNCH', 178, 544, 17, '#15202a', { align: 'center', weight: 700 });
  const controls = [
    ['WASD / ARROWS', 'Thrust'], ['CLICK', 'Plot course'], ['SPACE / S', 'Scan'],
    ['E', 'Survey / dock'], ['TAB / C', 'Chart / contracts'], ['F', 'Shield'],
    ['Z / X', 'Jettison / silent'], ['P / M / R', 'Pause / mute / reset']
  ];
  line(ctx, 56, 603, 1219, 603, '#73949c71');
  for (const [index, [control, action]] of controls.entries()) {
    const x = 56 + (index % 4) * 292;
    const y = 638 + Math.floor(index / 4) * 66;
    label(ctx, control, x, y, 13, amber, { weight: 700 });
    label(ctx, action, x, y + 22, 15, white, { face: 'sans' });
  }
  line(ctx, 56, 756, 1219, 756, '#73949c71');
}

export function drawDebrief(ctx, run) {
  ctx.fillStyle = '#050911ce';
  ctx.fillRect(0, 0, 1280, 800);
  slab(ctx, 332, 141, 616, 518, '#101a24');
  const complete = run.result === 'Expedition complete';
  const score = run.surveyed.size + run.completed.size * 4 + run.visited.size + run.resources.delivered / 12;
  const grade = complete || score >= 100 ? 'S' : score >= 55 ? 'A' : score >= 20 ? 'B' : 'C';
  label(ctx, 'FLIGHT DEBRIEF  /  SSV KESTREL', 363, 185, 14, teal, { weight: 700 });
  label(ctx, run.result, 360, 236, 35, white, { face: 'display', weight: 700 });
  label(ctx, grade, 900, 264, 79, amber, { face: 'display', weight: 700, align: 'right' });
  const stats = [
    ['Systems visited', run.visited.size + ' / 48'],
    ['Anomalies surveyed', run.surveyed.size + ' / 120'],
    ['Contracts completed', run.completed.size + ' / 12'],
    ['Data delivered', run.resources.delivered + ' DATA'],
    ['Distance travelled', (run.distance / 15).toFixed(1) + ' AU'],
    ['Fuel left', Math.ceil(run.resources.fuel) + '%']
  ];
  for (const [index, [name, value]] of stats.entries()) {
    const y = 308 + index * 43;
    line(ctx, 363, y - 20, 915, y - 20, rule);
    label(ctx, name, 363, y, 15, white);
    label(ctx, value, 915, y, 15, teal, { align: 'right', weight: 700 });
  }
  key(ctx, 'R', 363, 591);
  label(ctx, 'RESTART EXPEDITION', 397, 606, 13, amber, { weight: 700 });
}

export function drawPauseScreen(ctx) {
  slab(ctx, 455, 345, 370, 110, '#101a24');
  disc(ctx, 483, 379, 4, amber);
  label(ctx, 'FLIGHT PAUSED', 499, 385, 23, white, { weight: 700 });
  label(ctx, 'P  /  RESUME', 499, 422, 13, teal);
}
