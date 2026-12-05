import { THREATS } from './config.js';

export function deployThreats() {
  return THREATS.map((threat, index) => ({
    ...threat, arrival: [48, 71, 94, 122][index], angle: [-0.83, 2.69, -2.27, 0.52][index]
  }));
}

export function threatDistance(threat, time) {
  return Math.max(0, threat.arrival - time) * 0.065;
}

export function nextThreat(run) {
  return run.threats.reduce((first, threat) => threat.arrival < first.arrival ? threat : first);
}

export function resolveApproachingThreats(run) {
  const { ship, time } = run;
  for (const threat of run.threats) {
    if (threat.arrival > time) continue;
    threat.arrival += threat.interval;
    const pursuit = threat.kind === 'PIRATE' || threat.kind === 'HUNTER PROBE';
    const evaded = ship.docked || ship.boostUntil > time ||
      (pursuit ? ship.silent : ship.shieldUntil > time);
    if (evaded) {
      run.notice(threat.name + ' passed without contact');
      continue;
    }
    run.resources.hull = Math.max(0, run.resources.hull - threat.damage);
    run.hitAt = time;
    run.notice(threat.name + ' struck  /  −' + threat.damage + ' hull');
    run.audio('hit');
  }
}
