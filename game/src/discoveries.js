const benefitLabels = {
  fuel: ['+12 fuel', '+12% FUEL'],
  oxygen: ['+22 seconds O₂', '+22s O₂'],
  shield: ['Shield cooldown cleared', 'SHIELD READY'],
  window: ['+8 seconds local alignment', '+8s WINDOW'],
  hull: ['+12 hull', '+12 HULL']
};

export function benefitTag(anomaly) {
  const labels = benefitLabels[anomaly.benefit];
  return labels ? labels[1] : '';
}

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
  const [notice, benefit] = benefitLabels[anomaly.benefit];
  const { name, value, x, y } = anomaly;
  run.discoveryFlash = { name, value, benefit, x, y, at: run.time, system: run.system.id };
  run.notice(name + ' surveyed  /  ' + notice);
  run.audio('discovery');
  return true;
}
