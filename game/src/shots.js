// Staged screenshot states. Each is a real render of the game's own code:
// the world is set to a fixed, seeded state and the simulation is frozen so
// the shot is reproducible. ?shot=start|play|end&seed=N
import { log } from './world.js';

function setLog(world, entries) {
  world.log = [];
  world.logClock = 0;
  for (const text of entries) log(world, text);
  world.log.reverse();
}

export function applyShot(world, shot) {
  const ship = world.ship;
  if (shot === 'start') {
    world.state = 'title';
    ship.x = world.cx + 260;
    ship.y = world.cy + 170;
    ship.vx = 0; ship.vy = 0;
    ship.angle = -0.6;
    ship.fuel = 100; ship.hull = 100; ship.ore = 0; ship.credits = 0;
    world.shotCamFrac = 0.2; // ship sits left of the title panel, in view
    setLog(world, [
      'Waystation Kestrel: tanks full, hull sound. The Reach is open.',
      'Charter: survey all six worlds — or bank 600 credits.',
    ]);
    return;
  }
  if (shot === 'play') {
    world.state = 'playing';
    const kestrel = world.planets[2];
    ship.x = kestrel.x - kestrel.size - 46;
    ship.y = kestrel.y + 20;
    ship.vx = 0; ship.vy = 0;
    ship.angle = 0.15;
    ship.fuel = 67; ship.hull = 88; ship.ore = 14; ship.oreValue = 84;
    ship.credits = 132;
    ship.mining = kestrel;
    ship.thrusting = true;
    world.planets[0].surveyed = true;
    world.planets[1].surveyed = true;
    world.atlas = 2;
    world.flare.next = 18;
    setLog(world, [
      'Mining Titanium on Kestrel-3… hold 14/40.',
      'Surveyed Thale: an ocean world locked in blue ice. Atlas 2/6 (+25 cr).',
      'Salvaged a drifting pod: +42 cr of parts.',
      'Surveyed Cinder: a scorched foundry-world, rich in ferrite. Atlas 1/6 (+25 cr).',
      'Deep scan: nearest unsurveyed world is Kestrel-3 — course plotted.',
      'Waystation Kestrel: tanks full, hull sound. The Reach is open.',
    ]);
    return;
  }
  if (shot === 'end') {
    world.state = 'won';
    world.winReason = 'ATLAS COMPLETE — all six worlds of the Vela Reach surveyed.';
    for (const p of world.planets) p.surveyed = true;
    world.atlas = 6;
    ship.x = world.cx + 260;
    ship.y = world.cy + 170;
    ship.vx = 0; ship.vy = 0;
    ship.fuel = 41; ship.hull = 92; ship.ore = 6; ship.oreValue = 48;
    ship.credits = 612;
    world.stats = { mined: 58, surveyed: 6, sold: 52, scans: 4 };
    setLog(world, [
      'Surveyed Meridian: the wreck of the colony ship Meridian. Atlas 6/6 (+25 cr).',
      'Docked at Waystation Kestrel: sold 22 ore for 186 cr.',
      'Surveyed Halcyon: a frozen giant, helium-3 in its storms. Atlas 5/6 (+25 cr).',
      'Mining Helium-3 on Halcyon… hold 22/40.',
      'Surveyed Mire: a swamp world humming with spores. Atlas 4/6 (+25 cr).',
    ]);
    return;
  }
}
