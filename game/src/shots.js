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
    lane.period = 60;
    lane.duration = 25;
    lane.phase = -6;
    lane.warning = 45;
    run.system = from;
    run.lane = lane;
    run.ship.transit = { lane, from, to, progress: 0.28 };
    run.ship.x = from.x + (to.x - from.x) * 0.28;
    run.ship.y = from.y + (to.y - from.y) * 0.28;
    run.ship.angle = Math.atan2(to.y - from.y, to.x - from.x);
    run.ship.thrust = 1;
    run.view = 'chart';
    run.message = 'WINDOW CLOSES IN 9s   /   JETTISON TO OUTRUN IT OR DRIFT';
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
    run.resources.fuel = 100;
    run.resources.oxygen = 175;
    run.resources.cargo = 0;
    run.resources.delivered = 26;
    run.ship.docked = system.worlds[0];
    run.regions.add(run.map.regions[1]);
    run.completed.add('Reach Halcyon Reach');
    run.landed.add(system.worlds[0].id);
    run.message = 'DOCKED AT ' + system.name.toUpperCase() + ' RELAY   /   26 DATA TRANSMITTED';
  }
}
