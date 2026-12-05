const benefitLabels = {
  fuel: '+12 fuel', oxygen: '+22 seconds O₂', shield: 'Shield cooldown cleared',
  window: '+8 seconds local alignment', hull: '+12 hull'
};

export function surveyAnomaly(run, anomaly) {
  if (run.surveyed.has(anomaly.id)) return false;
  const { resources } = run;
  run.surveyed.add(anomaly.id);
  resources.credits += anomaly.value;
  resources.cargo += anomaly.value;
  run.log.unshift(anomaly);
  if (anomaly.benefit === 'fuel') resources.fuel = Math.min(100, resources.fuel + 12);
  if (anomaly.benefit === 'oxygen') resources.oxygen = Math.min(175, resources.oxygen + 22);
  if (anomaly.benefit === 'hull') resources.hull = Math.min(100, resources.hull + 12);
  if (anomaly.benefit === 'shield') run.ship.shieldReady = run.time;
  if (anomaly.benefit === 'window') {
    for (const lane of run.system.lanes) lane.duration = Math.min(lane.period - 5, lane.duration + 8);
  }
  run.notice(anomaly.name + ' surveyed  /  ' + benefitLabels[anomaly.benefit]);
  run.audio('discovery');
  return true;
}
