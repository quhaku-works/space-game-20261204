import { oppositeSystem, sectorYieldMultiplier } from './starmap.js';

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

export function routeForecast(run, lane, progress = 0) {
  const remainingLength = lane.length * (1 - progress);
  const fuelCost = Math.ceil(remainingLength * (run.ship.silent ? 0.075 : 0.20));
  const crossNormal = remainingLength / 9;
  const boostReach = 14.4 * 8;
  const crossBoost = remainingLength <= boostReach
    ? remainingLength / 14.4
    : 8 + (remainingLength - boostReach) / 9;
  const window = laneWindowCountdown(lane, run.time);
  const driftSeconds = lane.period - lane.duration;
  const transit = run.ship.transit;
  const anchor = transit ? (lane === transit.lane ? transit.from : transit.to) : run.system;
  const destination = oppositeSystem(lane, anchor);
  return {
    remainingLength, fuelCost, crossNormal, crossBoost,
    open: window.open, windowSec: window.seconds,
    driftO2: Math.ceil(driftSeconds * 2.35),
    driftFuel: Math.ceil(driftSeconds * 1.35),
    targetTier: sectorYieldMultiplier(destination.region),
    destination
  };
}

export function tierLabel(tier) {
  return '×' + (Number.isInteger(tier) ? String(tier) : tier.toFixed(1));
}
