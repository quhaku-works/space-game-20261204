import { ANOMALIES, SYSTEMS, WORLDS, WORLD_NAMES } from './config.js';
import { mulberry32 } from './random.js';

const SECTOR_YIELD = [1, 1.5, 2, 1.5, 2, 3];
export function sectorYieldMultiplier(region) {
  return SECTOR_YIELD[region] ?? 1;
}

export function generateStarMap(seed) {
  const random = mulberry32(seed);
  const systems = [];
  const lanes = [];
  const anomalyOrder = [];
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 8; column++) {
      const id = systems.length;
      const region = Math.floor(column / 3) + 3 * Math.floor(row / 3);
      const system = {
        id, region, name: WORLD_NAMES[id],
        x: 72 + 109 * column + (random() - 0.5) * 44,
        y: 207 + 89 * row + (random() - 0.5) * 39,
        worlds: [], anomalies: [], lanes: []
      };
      for (let index = 0; index < WORLDS.length; index++) {
        const template = WORLDS[index];
        const angle = index * Math.PI * 0.4 + random() * 0.42;
        system.worlds.push({
          ...template, id: id * 5 + index,
          name: index === 0 && id === 0 ? template.name : system.name + ' ' + template.name,
          x: system.x + Math.cos(angle) * (index === 0 ? 0 : 25 + index * 5),
          y: system.y + Math.sin(angle) * (index === 0 ? 0 : 25 + index * 5),
          friendly: index === 0 || index === 2
        });
      }
      const count = (row + column) % 2 === 0 ? 3 : 2;
      for (let index = 0; index < count; index++) {
        const [name, detail, value, benefit] = ANOMALIES[(index + id * 3) % ANOMALIES.length];
        const angle = -0.62 + index * 2.08 + random() * 0.28;
        const radius = 30 + index * 5 + random() * 11;
        const anomaly = {
          id: anomalyOrder.length, system: id,
          name: id === 0 ? name : system.name + ' ' + name,
          detail, value: Math.round(value * sectorYieldMultiplier(region)), benefit,
          x: system.x + Math.cos(angle) * radius,
          y: system.y + Math.sin(angle) * radius
        };
        system.anomalies.push(anomaly);
        anomalyOrder.push(anomaly);
      }
      systems.push(system);
    }
  }
  function addLane(from, to) {
    const a = systems[from];
    const b = systems[to];
    const period = 44 + Math.floor(random() * 54);
    const lane = {
      id: lanes.length, a, b, period,
      phase: random() * period,
      duration: period * (0.44 + random() * 0.15),
      length: Math.hypot(a.x - b.x, a.y - b.y)
    };
    lanes.push(lane);
    a.lanes.push(lane);
    b.lanes.push(lane);
  }
  for (const system of systems) {
    const column = system.id % 8;
    const row = Math.floor(system.id / 8);
    if (column < 7) addLane(system.id, system.id + 1);
    if (row < 5 && (column === 0 || column === 7 || random() < 0.65)) addLane(system.id, system.id + 8);
    if (row < 5 && column < 7 && random() < 0.24) addLane(system.id, system.id + 9);
  }
  lanes[0].phase = 6;
  return { systems, lanes, anomalies: anomalyOrder, regions: SYSTEMS };
}

export function oppositeSystem(lane, system) {
  return lane.a === system ? lane.b : lane.a;
}
