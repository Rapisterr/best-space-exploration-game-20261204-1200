// VELA DRIFT — entry point: input, game loop, HUD, overlays, shot mode.
import { createWorld, updateWorld, log, nearestPlanet, WORLD_W, WORLD_H } from './world.js';
import { render, cameraFor } from './render.js';
import { applyShot } from './shots.js';
import { sfx, unlockAudio, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shot = params.get('shot');

const world = createWorld(seed);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const overlay = document.getElementById('overlay');
const toastEl = document.getElementById('toast');
const logEl = document.getElementById('log');

const input = {
  up: false, down: false, left: false, right: false,
  action: false, actionPressed: false, scanPressed: false,
};

let shotMode = null;
let shotFrames = 0;
let toastTimer = null;
let lastHud = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function showTitle() {
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="panel">
      <h1>VELA <span class="accent">DRIFT</span></h1>
      <h3>DEEP-SPACE PROSPECTING IN THE VELA REACH</h3>
      <p>Fly the survey skiff <b>SS Lumen</b> between the six worlds of Vela Prime.
      Survey each world, mine its ore, and sell at Waystation Kestrel.</p>
      <p>Finish the Atlas (6/6) or bank <b>600 credits</b> to complete your charter.
      Mind the asteroid belt — and the solar flares.</p>
      <div class="keys">
        WASD / arrows — thrust &nbsp;·&nbsp; Click — set course<br>
        E (hold near a world) — survey, then mine &nbsp;·&nbsp; E at the station — dock &amp; sell<br>
        Space — deep scan (5 fuel) &nbsp;·&nbsp; P — pause &nbsp;·&nbsp; M — sound
      </div>
      <button id="launch">LAUNCH THE SKIFF</button>
    </div>`;
  document.getElementById('launch').addEventListener('click', startGame);
}

function showEnd() {
  const ship = world.ship;
  const won = world.state === 'won';
  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="panel">
      <h1>${won ? 'CHARTER <span class="accent">COMPLETE</span>' : 'MISSION <span class="accent">OVER</span>'}</h1>
      <h3>${world.winReason}</h3>
      <div class="stats">
        <div><b>${ship.credits}</b><span>CREDITS</span></div>
        <div><b>${world.atlas} / 6</b><span>ATLAS</span></div>
        <div><b>${Math.floor(world.stats.mined)}</b><span>ORE MINED</span></div>
        <div><b>${world.stats.sold}</b><span>ORE SOLD</span></div>
      </div>
      <p>Final hull ${Math.round(ship.hull)}% · fuel ${Math.round(ship.fuel)}% · ${world.stats.scans} deep scans.</p>
      <button id="again">FLY AGAIN (R)</button>
    </div>`;
  document.getElementById('again').addEventListener('click', restart);
  if (won) sfx.win(); else sfx.lose();
}

function hideOverlay() {
  overlay.classList.add('hidden');
  overlay.innerHTML = '';
}

function startGame() {
  unlockAudio();
  if (world.state === 'title') {
    world.state = 'playing';
    log(world, 'Launched from Waystation Kestrel. The Reach is open.');
    hideOverlay();
  }
}

function restart() {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.state = 'playing';
  prevState = 'playing';
  prevAtlas = 0;
  hideOverlay();
  log(world, 'Launched from Waystation Kestrel. The Reach is open.');
}

function updateHud() {
  const ship = world.ship;
  document.getElementById('hud-credits').textContent = `${ship.credits} cr`;
  document.getElementById('hud-ore').textContent = `${Math.floor(ship.ore)} / ${ship.cargoMax}`;
  document.getElementById('hud-fuel').style.width = `${ship.fuel}%`;
  document.getElementById('hud-fuel-num').textContent = Math.round(ship.fuel);
  const hullEl = document.getElementById('hud-hull');
  hullEl.style.width = `${Math.max(0, ship.hull)}%`;
  hullEl.classList.toggle('low', ship.hull < 30);
  document.getElementById('hud-hull-num').textContent = Math.round(Math.max(0, ship.hull));
  document.getElementById('hud-atlas').textContent = `${world.atlas} / 6`;
  const obj = document.getElementById('objective');
  if (world.state === 'won') obj.textContent = 'Charter complete — fly again?';
  else if (world.state === 'over') obj.textContent = 'Ship lost — press R to fly again.';
  else if (world.atlas >= 6) obj.textContent = 'Atlas complete!';
  else if (ship.credits >= 500) obj.textContent = `Bank 600 cr — ${ship.credits}/600.`;
  else obj.textContent = `Atlas ${world.atlas}/6 · 600 cr (${ship.credits})`;
  // Log panel.
  const html = world.log.map((e) => `<li><span class="t">${e.t}</span>${e.text}</li>`).join('');
  if (logEl.dataset.html !== html) {
    logEl.innerHTML = html;
    logEl.dataset.html = html;
  }
}

// --- Input ---
const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'action',
};
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code] !== undefined) {
    input[KEYMAP[e.code]] = true;
    if (e.code === 'KeyE' && !e.repeat) input.actionPressed = true;
    e.preventDefault();
    return;
  }
  if (e.code === 'Space') {
    if (!e.repeat) input.scanPressed = true;
    e.preventDefault();
    return;
  }
  if (e.code === 'Enter' && world.state === 'title') startGame();
  if (e.code === 'KeyR' && (world.state === 'won' || world.state === 'over')) restart();
  if (e.code === 'KeyP' && world.state === 'playing') {
    world.state = 'paused';
    overlay.classList.remove('hidden');
    overlay.innerHTML = '<div class="panel"><h1>PAUSED</h1><p>Press P to resume.</p></div>';
  } else if (e.code === 'KeyP' && world.state === 'paused') {
    world.state = 'playing';
    hideOverlay();
  }
  if (e.code === 'KeyM') {
    setMuted(!isMuted());
    toast(isMuted() ? 'Sound off' : 'Sound on');
  }
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
});
canvas.addEventListener('mousedown', (e) => {
  unlockAudio();
  if (world.state !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const view = cameraFor(world, rect.width, rect.height);
  const wx = e.clientX - rect.left + view.camX;
  const wy = e.clientY - rect.top + view.camY;
  const planet = nearestPlanet(world, wx, wy, 90);
  if (planet) {
    world.waypoint = { x: planet.x, y: planet.y };
    toast(`Course set: ${planet.name} — ${planet.ore}, ${planet.value} cr per ore.`);
  } else {
    const dStation = Math.hypot(wx - world.station.x, wy - world.station.y);
    if (dStation < 110) {
      world.waypoint = { x: world.station.x, y: world.station.y };
      toast('Course set: Waystation Kestrel.');
    } else {
      world.waypoint = { x: Math.min(Math.max(wx, 30), WORLD_W - 30), y: Math.min(Math.max(wy, 30), WORLD_H - 30) };
    }
  }
});

// --- Main loop ---
let last = performance.now();
let prevState = world.state;
let prevAtlas = 0;
let wasMining = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const rect = canvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  const time = world.time;

  if (shotMode) {
    // Frozen staged scene: render only, no simulation.
    const view = cameraFor(world, w, h);
    if (world.shotCamFrac !== undefined) {
      view.camX = Math.min(Math.max(world.ship.x - w * world.shotCamFrac, 0), Math.max(0, 2600 - w));
    }
    render(ctx, world, view, time);
    updateHud();
    shotFrames += 1;
    if (shotFrames === 3) window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }

  if (world.state === 'playing') {
    updateWorld(world, input, dt);
    if (world.ship.mining && !wasMining) sfx.mine();
    wasMining = !!world.ship.mining;
    if (world.atlas > prevAtlas) sfx.survey();
    prevAtlas = world.atlas;
    if (world.ship.hull < 30 && Math.random() < dt * 0.5) sfx.alarm();
  }
  if (world.state !== prevState) {
    if (world.state === 'won' || world.state === 'over') showEnd();
    prevState = world.state;
  }

  const view = cameraFor(world, w, h);
  render(ctx, world, view, time);
  if (now - lastHud > 120) {
    updateHud();
    lastHud = now;
  }
  requestAnimationFrame(frame);
}

// --- Boot ---
resize();
if (shot) {
  shotMode = shot;
  applyShot(world, shot);
  if (shot === 'start') showTitle();
  if (shot === 'end') showEnd();
} else {
  showTitle();
  log(world, 'Waystation Kestrel: tanks full, hull sound. The Reach is open.');
  log(world, 'Charter: survey all six worlds — or bank 600 credits.');
}
updateHud();
requestAnimationFrame(frame);
