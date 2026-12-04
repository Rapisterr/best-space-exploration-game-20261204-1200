// VELA DRIFT world: one star, six worlds, a waystation, an asteroid belt,
// drifting salvage pods and a solar-flare cycle. All positions derive from a
// seeded RNG so the same seed always builds the same Reach.
import { mulberry32, range, clamp, dist } from './rng.js';

export const WORLD_W = 2600;
export const WORLD_H = 1800;

const PLANET_DEFS = [
  { name: 'Cinder',    ore: 'Ferrite',    value: 3,  color: '#c96a3b', ring: false, orbit: 300, size: 34, note: 'a scorched foundry-world, rich in ferrite' },
  { name: 'Thale',     ore: 'Glacier ice', value: 4, color: '#5fb8e8', ring: false, orbit: 470, size: 44, note: 'an ocean world locked in blue ice' },
  { name: 'Kestrel-3', ore: 'Titanium',   value: 6, color: '#d8a04a', ring: true,  orbit: 640, size: 40, note: 'a ringed desert world, titanium in its dunes' },
  { name: 'Mire',      ore: 'Xenospores', value: 8, color: '#7dc96a', ring: false, orbit: 800, size: 38, note: 'a swamp world humming with spores' },
  { name: 'Halcyon',   ore: 'Helium-3',   value: 10, color: '#b9d9ff', ring: true, orbit: 950, size: 46, note: 'a frozen giant, helium-3 in its storms' },
  { name: 'Meridian',  ore: 'Salvage',    value: 14, color: '#9a8fd0', ring: false, orbit: 1090, size: 30, note: 'the wreck of the colony ship Meridian' },
];

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;

  const planets = PLANET_DEFS.map((def, i) => ({
    ...def,
    id: i,
    angle: range(rng, 0, Math.PI * 2),
    speed: (i % 2 === 0 ? 1 : -1) * range(rng, 0.014, 0.028),
    surveyed: false,
    oreLeft: 60 + Math.floor(rng() * 40),
    x: 0, y: 0,
  }));

  const station = {
    name: 'Waystation Kestrel',
    angle: range(rng, 0, Math.PI * 2),
    orbit: 200, speed: 0.05,
    x: 0, y: 0,
  };

  // Asteroid belt between Kestrel-3 and Mire.
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 700, 780);
    asteroids.push({
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * 0.72,
      vx: range(rng, -9, 9),
      vy: range(rng, -9, 9),
      r: range(rng, 7, 18),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4),
      verts: Array.from({ length: 8 }, () => range(rng, 0.72, 1.15)),
    });
  }

  // Drifting salvage pods, far from the lanes.
  const pods = [];
  for (let i = 0; i < 3; i++) {
    pods.push({
      x: range(rng, 260, WORLD_W - 260),
      y: range(rng, 220, WORLD_H - 220),
      taken: false,
      value: 30 + Math.floor(rng() * 25),
      drift: range(rng, 0, Math.PI * 2),
    });
  }

  // Background stars (parallax layers) and nebula blobs.
  const stars = [];
  for (let i = 0; i < 260; i++) {
    stars.push({
      x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
      z: range(rng, 0.25, 1), r: range(rng, 0.5, 1.8),
      tw: range(rng, 0, Math.PI * 2),
    });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: range(rng, 150, WORLD_W - 150), y: range(rng, 150, WORLD_H - 150),
      r: range(rng, 180, 420),
      color: ['rgba(90,60,160,', 'rgba(30,90,140,', 'rgba(150,50,90,'][i % 3],
    });
  }

  const world = {
    seed, cx, cy, planets, station, asteroids, pods, stars, nebulae,
    time: 0,
    flare: { next: 22, active: 0, period: 26 },
    ship: {
      x: cx + 200, y: cy + 130, vx: 0, vy: 0,
      angle: -Math.PI / 2, thrusting: false,
      fuel: 100, hull: 100, ore: 0, oreValue: 0, credits: 0,
      cargoMax: 40, mining: null, docked: false,
      strandedTimer: 0, scanCooldown: 0,
    },
    log: [],
    logClock: 0,
    atlas: 0,
    state: 'title',
    winReason: '',
    stats: { mined: 0, surveyed: 0, sold: 0, scans: 0 },
    waypoint: null,
  };
  placeOrbitals(world);
  return world;
}

export function placeOrbitals(world) {
  const { cx, cy } = world;
  for (const p of world.planets) {
    p.x = cx + Math.cos(p.angle) * p.orbit;
    p.y = cy + Math.sin(p.angle) * p.orbit * 0.72;
  }
  const s = world.station;
  s.x = cx + Math.cos(s.angle) * s.orbit;
  s.y = cy + Math.sin(s.angle) * s.orbit * 0.72;
}

export function log(world, text) {
  world.logClock += 1;
  const mm = String(Math.floor(world.logClock / 60)).padStart(2, '0');
  const ss = String(world.logClock % 60).padStart(2, '0');
  world.log.unshift({ t: `${mm}:${ss}`, text });
  if (world.log.length > 9) world.log.length = 9;
}

export function nearestPlanet(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.planets) {
    const d = dist(x, y, p.x, p.y) - p.size;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function updateWorld(world, input, dt) {
  const ship = world.ship;
  world.time += dt;

  // Solar flare cycle: warning, then the star burns.
  const flare = world.flare;
  if (flare.active > 0) {
    flare.active -= dt;
    if (flare.active <= 0) flare.next = flare.period;
  } else {
    flare.next -= dt;
    if (flare.next <= 0) flare.active = 6;
  }
  const flaring = flare.active > 0;
  const dStar = dist(ship.x, ship.y, world.cx, world.cy);
  if (flaring && dStar < 320) {
    ship.hull -= 7 * dt;
    if (Math.random() < dt * 2) log(world, 'WARNING: solar flare burning the hull!');
  }

  // Orbitals drift.
  for (const p of world.planets) p.angle += p.speed * dt;
  world.station.angle += world.station.speed * dt;
  placeOrbitals(world);
  for (const a of world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < 40 || a.x > WORLD_W - 40) a.vx *= -1;
    if (a.y < 40 || a.y > WORLD_H - 40) a.vy *= -1;
  }
  for (const pod of world.pods) {
    pod.x += Math.cos(pod.drift) * 4 * dt;
    pod.y += Math.sin(pod.drift) * 4 * dt;
  }

  // --- Ship steering ---
  const ACCEL = 300;
  let ax = 0; let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ax /= len; ay /= len;
    world.waypoint = null;
  } else if (world.waypoint) {
    const dx = world.waypoint.x - ship.x;
    const dy = world.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) {
      world.waypoint = null;
    } else {
      ax = dx / d; ay = dy / d;
      // Ease off as we arrive so the ship does not overshoot and orbit the point.
      const speed = Math.hypot(ship.vx, ship.vy);
      const want = clamp(d * 0.9, 40, 320);
      if (speed > want) { ax = 0; ay = 0; }
    }
  }
  ship.thrusting = (ax !== 0 || ay !== 0) && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += ax * ACCEL * dt;
    ship.vy += ay * ACCEL * dt;
    ship.fuel = Math.max(0, ship.fuel - 2.6 * dt);
    const heading = Math.atan2(ship.vy, ship.vx);
    ship.angle = heading;
  }
  // Drag and speed cap.
  const drag = Math.exp(-0.55 * dt);
  ship.vx *= drag; ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 340) { ship.vx *= 340 / speed; ship.vy *= 340 / speed; }
  ship.x = clamp(ship.x + ship.vx * dt, 30, WORLD_W - 30);
  ship.y = clamp(ship.y + ship.vy * dt, 30, WORLD_H - 30);
  if (ship.scanCooldown > 0) ship.scanCooldown -= dt;

  // --- Asteroid collisions ---
  for (const a of world.asteroids) {
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.r + 12) {
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 190; ship.vy = ny * 190;
      ship.x = a.x + nx * (a.r + 14);
      ship.y = a.y + ny * (a.r + 14);
      ship.hull -= 9;
      log(world, `Hull breach! Struck an asteroid in the belt (−9 hull).`);
      world.shake = 0.35;
      break;
    }
  }

  // --- Planet interaction: survey then mine ---
  const planet = nearestPlanet(world, ship.x, ship.y, 78);
  const wasMining = ship.mining;
  ship.mining = null;
  if (planet && input.action) {
    if (!planet.surveyed) {
      planet.surveyed = true;
      world.atlas += 1;
      world.stats.surveyed += 1;
      ship.credits += 25;
      log(world, `Surveyed ${planet.name}: ${planet.note}. Atlas ${world.atlas}/6 (+25 cr).`);
      world.flash = planet.name;
    } else if (ship.ore < ship.cargoMax && planet.oreLeft > 0) {
      const rate = 3 * dt;
      const got = Math.min(rate, ship.cargoMax - ship.ore, planet.oreLeft);
      ship.ore += got;
      ship.oreValue += got * planet.value;
      planet.oreLeft -= got;
      world.stats.mined += got;
      ship.mining = planet;
      if (!wasMining) {
        log(world, `Mining ${planet.ore} on ${planet.name} — hold E to keep the beam on.`);
      }
      if (ship.ore >= ship.cargoMax && !ship.holdFullLogged) {
        ship.holdFullLogged = true;
        log(world, `Ore hold full (${ship.cargoMax}). Sell at Waystation Kestrel.`);
      }
    }
  }
  if (!ship.mining) ship.holdFullLogged = false;

  // --- Salvage pods ---
  for (const pod of world.pods) {
    if (!pod.taken && dist(ship.x, ship.y, pod.x, pod.y) < 46 && input.action) {
      pod.taken = true;
      ship.credits += pod.value;
      log(world, `Salvaged a drifting pod: +${pod.value} cr of parts.`);
    }
  }

  // --- Docking at the waystation ---
  const st = world.station;
  const dStation = dist(ship.x, ship.y, st.x, st.y);
  if (dStation < 110 && input.actionPressed) {
    const sold = Math.floor(ship.ore);
    const earned = Math.floor(ship.oreValue);
    const fuelCost = Math.ceil((100 - ship.fuel) * 2);
    const repairCost = Math.ceil((100 - ship.hull) * 1);
    const bill = fuelCost + repairCost;
    if (sold > 0) {
      ship.credits += earned;
      world.stats.sold += sold;
      log(world, `Docked at ${st.name}: sold ${sold} ore for ${earned} cr.`);
    }
    if (bill > 0 && ship.credits >= bill) {
      ship.credits -= bill;
      ship.fuel = 100; ship.hull = 100;
      log(world, `Refuelled and repaired (−${bill} cr). Ship is flight-ready.`);
    } else if (bill > 0) {
      log(world, `Docked: refuel/repair costs ${bill} cr — not enough credits.`);
    } else {
      log(world, `Docked at ${st.name}. Tanks full, hull sound.`);
    }
    ship.vx *= 0.2; ship.vy *= 0.2;
    ship.docked = true;
  } else {
    ship.docked = false;
  }

  // --- Deep scan ---
  if (input.scanPressed && ship.scanCooldown <= 0 && ship.fuel >= 5) {
    ship.fuel -= 5;
    ship.scanCooldown = 1.5;
    world.stats.scans += 1;
    let target = null;
    let bestD = Infinity;
    for (const p of world.planets) {
      if (p.surveyed) continue;
      const d = dist(ship.x, ship.y, p.x, p.y);
      if (d < bestD) { bestD = d; target = p; }
    }
    if (target) {
      world.waypoint = { x: target.x, y: target.y };
      log(world, `Deep scan: nearest unsurveyed world is ${target.name} — course plotted.`);
    } else {
      log(world, 'Deep scan: every world is surveyed. The Atlas is complete.');
    }
  }

  // --- Stranded / destroyed / win ---
  if (ship.fuel <= 0 && !ship.docked) {
    const nearStation = dStation < 110;
    if (!nearStation) {
      ship.strandedTimer += dt;
      if (ship.strandedTimer > 8) {
        world.state = 'over';
        world.winReason = 'STRANDED — fuel spent, drifting cold between the stars.';
      }
    } else {
      ship.strandedTimer = 0;
    }
  } else {
    ship.strandedTimer = 0;
  }
  if (ship.hull <= 0) {
    ship.hull = 0;
    world.state = 'over';
    world.winReason = 'SHIP LOST — the hull gave out in the dark.';
  }
  if (world.atlas >= 6) {
    world.state = 'won';
    world.winReason = 'ATLAS COMPLETE — all six worlds of the Vela Reach surveyed.';
  } else if (ship.credits >= 600) {
    world.state = 'won';
    world.winReason = 'CHARTER COMPLETE — 600 credits banked for the Reach Company.';
  }

  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  input.actionPressed = false;
  input.scanPressed = false;
}
