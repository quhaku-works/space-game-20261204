import { CONTRACTS, SYSTEMS } from './config.js';

export function contractProgress(run, key) {
  switch (key) {
    case 'veil': return [...run.surveyed].filter(id => run.map.anomalies[id].system !== undefined &&
      run.map.systems[run.map.anomalies[id].system].region === 0).length;
    case 'visited': return run.visited.size;
    case 'surveyed': return run.surveyed.size;
    case 'landed': return run.landed.size;
    case 'delivered': return run.resources.delivered;
    default: {
      const region = ['veil', 'halcyon', 'cinder', 'vesper', 'meridian', 'shore'].indexOf(key);
      return Number(region >= 0 && run.regions.has(SYSTEMS[region]));
    }
  }
}

export function advanceContracts(run) {
  for (const [title, key, target, reward] of CONTRACTS) {
    if (run.completed.has(title) || contractProgress(run, key) < target) continue;
    run.completed.add(title);
    run.resources.credits += reward;
    run.notice('Contract paid  /  ' + title + '  +' + reward + ' CR');
    run.audio('discovery');
  }
}

export function visibleContracts(run) {
  if (run.contractPage !== null) {
    return CONTRACTS.slice(run.contractPage * 4, run.contractPage * 4 + 4);
  }
  const active = CONTRACTS.filter(([title]) => !run.completed.has(title));
  return active.length >= 4 ? active.slice(0, 4) : [...active, ...CONTRACTS.filter(([title]) => run.completed.has(title))].slice(0, 4);
}
