export function laneWindowCountdown(lane, time) {
  const position = ((time + lane.phase) % lane.period + lane.period) % lane.period;
  const open = position < lane.duration;
  return { open, seconds: open ? lane.duration - position : lane.period - position };
}

export function laneWindowState(lane, time, travelTime = 20) {
  const window = laneWindowCountdown(lane, time);
  if (!window.open) return 'closed';
  return window.seconds <= Math.max(lane.warning ?? 12, travelTime) ? 'closing' : 'open';
}

export function laneIsOpen(lane, time) {
  return laneWindowCountdown(lane, time).open;
}

export function clockLabel(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}
