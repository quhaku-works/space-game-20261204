import { createFlightAudio } from './audio.js';
import { SEED } from './config.js';
import { advanceContracts } from './contracts.js';
import { drawDebrief, drawFlightHud, drawPauseScreen, drawTitleScreen } from './hud.js';
import { connectFlightControls } from './input.js';
import { chartToSystem, drawNavigationMap, signalCallouts } from './render.js';
import { consumeLifeSupport, initialResources, resupplyAtWorld } from './resources.js';
import { collectSurveySignal, revealAnomalies, scanPulse } from './scan.js';
import { createKestrel, engageSilentRunning, jettisonCargoToOutrun, plotLaneCourse, raiseShield, thrustAndDrift } from './ship.js';
import { composeScreenshotScene } from './shots.js';
import { generateStarMap, oppositeSystem } from './starmap.js';
import { deployThreats, resolveApproachingThreats } from './threats.js';

const canvas = document.querySelector('#flight');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = params.has('seed') && Number.isFinite(Number(params.get('seed'))) ? Number(params.get('seed')) : SEED;
const shot = ['cover', 'scan', 'contracts', 'title'].includes(params.get('shot')) ? params.get('shot') : null;
const sound = createFlightAudio();
let muted = false;
let run;

export function createExpedition(mode) {
  const map = generateStarMap(seed);
  const system = map.systems[0];
  const expedition = {
    mode, map, system, lane: system.lanes[0], ship: createKestrel(system),
    time: 0, distance: 0, view: 'chart', result: '', message: '',
    resources: initialResources(), threats: deployThreats(), contractPage: null,
    visited: new Set([0]), regions: new Set([map.regions[0]]), landed: new Set(), completed: new Set(),
    log: [], revealed: new Set(), surveyed: new Set(), pulse: null, scanReady: 0,
    hitAt: -10, paused: false,
    audio: sound.play,
    notice(message) { expedition.message = message; },
    arrive(destination) {
      expedition.system = destination;
      expedition.visited.add(destination.id);
      expedition.regions.add(map.regions[destination.region]);
      expedition.pulse = null;
      expedition.notice(destination.name + ' reached  /  E to dock or SPACE to scan');
    }
  };
  expedition.notice('MORROW RELAY  /  SPACE to scan the local system or click a linked star');
  return expedition;
}

function dockOrSurvey() {
  if (run.ship.transit) return;
  if (collectSurveySignal(run)) return;
  const ship = run.ship;
  if (ship.docked) {
    ship.docked = null;
    run.notice('Undocked  /  plot your next course');
    return;
  }
  const world = run.system.worlds.find(item => Math.hypot(item.x - ship.x, item.y - ship.y) <= 10);
  if (!world) {
    run.notice('Approach within 0.9 AU of a signal or 0.6 AU of a world');
    return;
  }
  Object.assign(ship, { docked: world, x: world.x, y: world.y, vx: 0, vy: 0, thrust: 0, target: null });
  run.view = 'system';
  run.landed.add(world.id);
  run.notice(world.name + '  /  ' + resupplyAtWorld(run, world));
  run.audio('discovery');
}

function handleFlightKey(key) {
  sound.unlock();
  if (key === 'm') {
    muted = sound.toggle();
    return;
  }
  if (shot) return;
  if (run.mode === 'title' && (key === 'enter' || key === 'space')) {
    run = createExpedition('play');
    run.audio('launch');
    return;
  }
  if (key === 'r') {
    run = createExpedition('play');
    return;
  }
  if (run.mode !== 'play') return;
  if (key === 'p') run.paused = !run.paused;
  if (run.paused) return;
  if (key === 'tab' && !run.ship.transit) run.view = run.view === 'system' ? 'chart' : 'system';
  if (key === 'space' || key === 's') scanPulse(run);
  if (key === 'e') dockOrSurvey();
  if (key === 'f') raiseShield(run);
  if (key === 'z') jettisonCargoToOutrun(run);
  if (key === 'x') engageSilentRunning(run);
  if (key === 'c') run.contractPage = run.contractPage === null ? 0 : run.contractPage === 2 ? null : run.contractPage + 1;
}

function handleCourseClick(x, y) {
  sound.unlock();
  if (shot) return;
  if (run.mode === 'title') {
    if (x >= 56 && x <= 301 && y >= 512 && y <= 563) handleFlightKey('enter');
    return;
  }
  if (run.mode !== 'play' || run.paused || run.ship.transit) return;
  if (x < 18 || x > 920 || y < 154 || y > 710) return;
  if (run.view === 'chart') {
    const destination = run.map.systems.find(system => Math.hypot(system.x - x, system.y - y) < 28);
    if (!destination) return;
    if (destination === run.system) {
      run.view = 'system';
      return;
    }
    const lane = run.system.lanes.find(candidate => oppositeSystem(candidate, run.system) === destination);
    if (!lane) return run.notice('Choose a system connected to your current star');
    run.lane = lane;
    plotLaneCourse(run, lane);
    return;
  }
  const signal = !run.ship.docked && signalCallouts(run).find(({ point, left, top }) => {
    return Math.hypot(point.x - x, point.y - y) < 18 || (x >= left && x <= left + 192 && y >= top && y <= top + 43);
  });
  run.ship.target = signal ? signal.anomaly : chartToSystem(run.system, x, y);
  run.ship.docked = null;
}

export function updateExpedition(dt, keys) {
  run.time += dt;
  thrustAndDrift(run, keys, dt);
  revealAnomalies(run);
  consumeLifeSupport(run, dt);
  resolveApproachingThreats(run);
  advanceContracts(run);
  if (run.completed.size === 12) run.result = 'Expedition complete';
  else if (!run.resources.oxygen) run.result = 'Oxygen depleted';
  else if (!run.resources.hull) run.result = 'Hull breached';
  else if (!run.resources.fuel && run.ship.transit) run.result = 'Fuel depleted in transit';
  if (run.result) run.mode = 'gameover';
}

function paintExpedition() {
  ctx.fillStyle = '#0b1119';
  ctx.fillRect(0, 0, 1280, 800);
  if (run.mode === 'title') return drawTitleScreen(ctx);
  drawNavigationMap(ctx, run);
  drawFlightHud(ctx, run, muted);
  if (run.time - run.hitAt < 0.35) {
    ctx.strokeStyle = '#ff806a88';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 1274, 794);
  }
  if (run.paused) drawPauseScreen(ctx);
  if (run.mode === 'gameover') drawDebrief(ctx, run);
}

run = createExpedition('title');
const keys = connectFlightControls(canvas, handleFlightKey, handleCourseClick);
if (shot) {
  composeScreenshotScene(run, shot);
  paintExpedition();
} else {
  let previous = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    if (run.mode === 'play' && !run.paused) updateExpedition(dt, keys);
    paintExpedition();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
