export function initialResources() {
  return { fuel: 100, oxygen: 175, hull: 100, credits: 18, cargo: 0, delivered: 0 };
}

export function spendFuel(run, amount) {
  run.resources.fuel = Math.max(0, run.resources.fuel - amount);
}

export function consumeLifeSupport(run, dt) {
  if (run.ship.docked) return;
  run.resources.oxygen = Math.max(0, run.resources.oxygen - dt * (run.ship.stranded ? 2.35 : 1));
  if (run.ship.stranded) spendFuel(run, dt * 1.35);
}

export function resupplyAtWorld(run, world) {
  const supplies = run.resources;
  if (!world.friendly) return 'Surface chart recorded';
  supplies.fuel = 100;
  supplies.oxygen = 175;
  if (world.kind === 'station') {
    supplies.hull = Math.min(100, supplies.hull + 45);
    const delivered = supplies.cargo;
    supplies.delivered += delivered;
    supplies.cargo = 0;
    return delivered > 0 ? delivered + ' DATA transmitted to relay' : 'Fuel, oxygen and hull serviced';
  }
  return 'Fuel and oxygen replenished';
}
