import { laneIsOpen } from './lanes.js';
import { spendFuel } from './resources.js';
import { oppositeSystem } from './starmap.js';

export function createKestrel(system) {
  return {
    x: system.x, y: system.y, vx: 0, vy: 0, angle: -0.45, thrust: 0,
    target: null, transit: null, docked: null, stranded: false,
    silent: false, boostUntil: 0, shieldUntil: 0, shieldReady: 0
  };
}

export function plotLaneCourse(run, lane) {
  if (run.ship.transit) return false;
  if (!laneIsOpen(lane, run.time)) {
    run.notice('Lane sealed. Watch for the next opening.');
    return false;
  }
  const ship = run.ship;
  ship.docked = null;
  ship.target = null;
  ship.transit = { lane, from: run.system, to: oppositeSystem(lane, run.system), progress: 0 };
  run.audio('launch');
  return true;
}

export function jettisonCargoToOutrun(run) {
  const { ship, resources } = run;
  if (ship.docked || ship.boostUntil > run.time) return;
  if (resources.cargo >= 8) resources.cargo -= 8;
  else if (resources.credits >= 8) resources.credits -= 8;
  else return run.notice('Jettison requires 8 DATA or credits');
  ship.silent = false;
  ship.boostUntil = run.time + 8;
  run.notice('Cargo away  /  +60% speed for 8s');
  run.audio('launch');
}

export function engageSilentRunning(run) {
  if (run.ship.docked) return;
  run.ship.silent = !run.ship.silent;
  run.notice(run.ship.silent ? 'Silent running  /  low thrust, masked signature' : 'Full thrust restored');
}

export function raiseShield(run) {
  const { ship, resources } = run;
  if (ship.docked || ship.shieldReady > run.time || resources.fuel < 6) return;
  spendFuel(run, 6);
  ship.shieldUntil = run.time + 7;
  ship.shieldReady = run.time + 16;
  run.notice('Shield raised  /  7s');
  run.audio('scan');
}

export function flightSpeed(run) {
  if (run.ship.silent) return 4;
  return run.ship.boostUntil > run.time ? 14.4 : 9;
}

function crossAlignmentLane(run, dt) {
  const ship = run.ship;
  const transit = ship.transit;
  const { lane, from, to } = transit;
  const open = laneIsOpen(lane, run.time);
  if (!open && !ship.stranded) {
    run.notice('MISSED WINDOW  /  drifting until realignment');
    run.audio('hit');
  }
  ship.stranded = !open;
  const advance = open && run.resources.fuel > 0 ? flightSpeed(run) * dt : 0;
  transit.progress = Math.min(1, transit.progress + advance / lane.length);
  ship.angle = Math.atan2(to.y - from.y, to.x - from.x);
  ship.x = from.x + (to.x - from.x) * transit.progress;
  ship.y = from.y + (to.y - from.y) * transit.progress;
  ship.thrust = advance > 0 ? 1 : 0;
  run.distance += advance;
  spendFuel(run, advance * (ship.silent ? 0.075 : 0.20));
  if (transit.progress === 1) {
    ship.transit = null;
    ship.vx = 0;
    ship.vy = 0;
    run.arrive(to);
  }
}

export function thrustAndDrift(run, keys, dt) {
  const { ship, system } = run;
  if (ship.transit) return crossAlignmentLane(run, dt);
  let dx = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  let dy = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  const manual = dx !== 0 || dy !== 0;
  if (manual) {
    ship.target = null;
    ship.docked = null;
  }
  if (ship.docked) return;
  let throttle = 1;
  if (ship.target) {
    dx = ship.target.x - ship.x;
    dy = ship.target.y - ship.y;
    const remaining = Math.hypot(dx, dy);
    throttle = Math.min(1, remaining / 12);
    if (remaining < 1.6) {
      ship.target = null;
      ship.vx *= 0.65;
      ship.vy *= 0.65;
      dx = 0;
      dy = 0;
    }
  }
  const input = Math.hypot(dx, dy);
  const speedLimit = flightSpeed(run) * 2.5;
  ship.thrust = input > 0 && run.resources.fuel > 0 ? throttle : 0;
  if (ship.thrust) {
    const targetVX = dx / input * speedLimit * throttle;
    const targetVY = dy / input * speedLimit * throttle;
    const steering = Math.min(1, dt * 3.5);
    ship.angle = Math.atan2(dy, dx);
    ship.vx += (targetVX - ship.vx) * steering;
    ship.vy += (targetVY - ship.vy) * steering;
    spendFuel(run, dt * throttle * (ship.silent ? 0.24 : 0.92));
  }
  const drag = Math.exp(-dt * (ship.thrust ? 0.18 : 0.9));
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  run.distance += Math.hypot(ship.vx, ship.vy) * dt;
  const radius = Math.hypot(ship.x - system.x, ship.y - system.y);
  if (radius > 62) {
    const bounce = 62 / radius;
    ship.x = system.x + (ship.x - system.x) * bounce;
    ship.y = system.y + (ship.y - system.y) * bounce;
    ship.vx *= -0.22;
    ship.vy *= -0.22;
  }
}
