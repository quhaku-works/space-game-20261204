import { advanceContracts } from './contracts.js';
import { collectSurveySignal } from './scan.js';
import { deployThreats } from './threats.js';

export function composeScreenshotScene(run, name) {
  if (name === 'title') {
    run.mode = 'title';
    return;
  }
  run.mode = 'play';
  run.time = 22;
  run.resources = { fuel: 73, oxygen: 98, hull: 86, cargo: 26, credits: 61, delivered: 18 };
  run.visited = new Set([0, 1, 8, 9]);
  const entries = [run.map.systems[0].anomalies[0], run.map.systems[9].anomalies[0],
    run.map.systems[3].anomalies[1], run.map.systems[11].anomalies[0]];
  run.surveyed = new Set(entries.map(item => item.id));
  run.log = [...entries].reverse();
  run.threats.forEach((threat, index) => { threat.arrival = run.time + [48, 71, 94, 122][index]; });
  if (name === 'cover') {
    const from = run.map.systems[19];
    const to = run.map.systems[20];
    const lane = from.lanes.find(candidate => candidate.b === to);
    lane.period = 92;
    lane.duration = 58;
    lane.phase = -6;
    lane.warning = 45;
    run.system = from;
    run.lane = lane;
    run.ship.transit = { lane, from, to, progress: 0.53 };
    run.ship.x = from.x + (to.x - from.x) * 0.53;
    run.ship.y = from.y + (to.y - from.y) * 0.53;
    run.ship.angle = Math.atan2(to.y - from.y, to.x - from.x);
    run.ship.thrust = 1;
    run.view = 'chart';
    run.message = 'ALIGNMENT FAILS IN 42s   /   HOLD COURSE FOR ' + to.name.toUpperCase() + ' RELAY';
    return;
  }
  const system = run.map.systems[name === 'scan' ? 1 : 11];
  run.system = system;
  run.lane = system.lanes.find(lane => lane.a === system) || system.lanes[0];
  run.ship.x = system.x - (name === 'scan' ? 15 : 0);
  run.ship.y = system.y + (name === 'scan' ? 16 : 0);
  run.ship.angle = name === 'scan' ? -0.88 : -1.16;
  run.ship.thrust = name === 'scan' ? 0.7 : 0;
  run.view = 'system';
  if (name === 'scan') {
    run.pulse = { x: run.ship.x, y: run.ship.y, at: run.time - 0.78 };
    run.revealed = new Set(system.anomalies.map(anomaly => anomaly.id));
    run.message = '2 SIGNALS RESOLVED  /  CLICK A SIGNAL TO INTERCEPT  /  E TO SURVEY';
  } else {
    const hollow = run.map.systems[14];
    const [mirrorTide, copperBloom] = hollow.anomalies;
    const { systems, regions } = run.map;
    run.system = hollow;
    run.visited = new Set([0, 1, 2, 3, 4, 5, hollow.id]);
    run.regions = new Set(regions.slice(0, 3));
    run.landed.add(systems[0].worlds[0].id);
    run.log = [copperBloom, systems[2].anomalies[1], ...systems[0].anomalies.slice(0, 2)];
    run.surveyed = new Set(run.log.map(anomaly => anomaly.id));
    run.revealed = new Set(hollow.anomalies.map(anomaly => anomaly.id));
    const delivered = run.log.slice(2).reduce((total, anomaly) => total + anomaly.value, 0);
    const cargo = run.log[0].value + run.log[1].value;
    run.resources = { fuel: 73, oxygen: 98, hull: 81, cargo, credits: 18 + cargo + delivered, delivered };
    run.lane = hollow.lanes.find(lane => lane.b.id === 15);

    const age = 0.55;
    const cycle = Math.ceil((265 + run.lane.phase) / run.lane.period);
    const opensAt = cycle * run.lane.period - run.lane.phase;
    run.time = opensAt;
    advanceContracts(run);
    Object.assign(run.ship, { x: mirrorTide.x + 4, y: mirrorTide.y + 3, docked: null });
    collectSurveySignal(run);
    run.time += Math.max(0.01, run.lane.duration - 27.8);
    run.discoveryFlash.at = run.time - age;
    run.threats = deployThreats();
    for (const threat of run.threats) {
      while (threat.arrival <= run.time) threat.arrival += threat.interval;
    }

    const angle = 0.95;
    const x = mirrorTide.x + 10;
    const y = mirrorTide.y + 9;
    Object.assign(run.ship, {
      x, y, angle, thrust: 0.85, vx: 15, vy: 8,
      target: { x: x + Math.cos(angle) * 10.2, y: y + Math.sin(angle) * 10.2 }
    });
  }
}
