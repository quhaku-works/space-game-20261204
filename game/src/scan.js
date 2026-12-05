import { surveyAnomaly } from './discoveries.js';

export function scanPulse(run) {
  if (run.ship.transit || run.time < run.scanReady) return;
  run.ship.docked = null;
  run.view = 'system';
  run.scanReady = run.time + 3;
  run.pulse = { x: run.ship.x, y: run.ship.y, at: run.time };
  run.notice('Survey pulse transmitted');
  run.audio('scan');
}

export function revealAnomalies(run) {
  if (!run.pulse) return;
  const range = (run.time - run.pulse.at) * 66;
  for (const anomaly of run.system.anomalies) {
    const distance = Math.hypot(anomaly.x - run.pulse.x, anomaly.y - run.pulse.y);
    if (distance <= range) run.revealed.add(anomaly.id);
  }
  if (range > 145) run.pulse = null;
}

export function nearestSurveySignal(run, range = 14) {
  return run.system.anomalies.filter(anomaly =>
    run.revealed.has(anomaly.id) && !run.surveyed.has(anomaly.id)
  ).find(anomaly => Math.hypot(anomaly.x - run.ship.x, anomaly.y - run.ship.y) <= range);
}

export function collectSurveySignal(run) {
  const signal = nearestSurveySignal(run);
  return signal ? surveyAnomaly(run, signal) : false;
}
