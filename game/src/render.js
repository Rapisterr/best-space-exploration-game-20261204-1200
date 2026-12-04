// Canvas renderer for VELA DRIFT: nebula starfield, Vela Prime, six worlds,
// the waystation, the asteroid belt, salvage pods, and the player's ship.
import { clamp } from './rng.js';

function drawStar(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(0.35, color.replace(', 1)', ', 0.55)'));
  g.addColorStop(1, color.replace(', 1)', ', 0)'));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlanet(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(0, 0, p.size * 0.7, 0, 0, p.size * 1.7);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, p.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.size * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Body with a light-side gradient.
  const body = ctx.createRadialGradient(-p.size * 0.35, -p.size * 0.35, p.size * 0.2, 0, 0, p.size);
  body.addColorStop(0, lighten(p.color));
  body.addColorStop(1, p.color);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, p.size, 0, Math.PI * 2);
  ctx.fill();
  // Surface patches.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const seed = p.id * 7 + 3;
  for (let i = 0; i < 5; i++) {
    const a = seed * 1.7 + i * 1.31;
    const px = Math.cos(a) * p.size * 0.5;
    const py = Math.sin(a * 1.3) * p.size * 0.45;
    ctx.beginPath();
    ctx.arc(px, py, p.size * (0.16 + (i % 3) * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  // Ring for ringed worlds.
  if (p.ring) {
    ctx.strokeStyle = 'rgba(220,200,160,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.7, p.size * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,200,160,0.3)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.9, p.size * 0.62, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name + survey state.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), 0, -p.size - 12);
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = p.surveyed ? '#7dff9e' : '#ffc857';
  ctx.fillText(p.surveyed ? `✓ SURVEYED · ${p.ore}` : `${p.ore} · ${p.value} cr`, 0, p.size + 18);
  ctx.restore();
}

function lighten(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) + 70);
  const g = Math.min(255, ((n >> 8) & 255) + 70);
  const b = Math.min(255, (n & 255) + 70);
  return `rgb(${r},${g},${b})`;
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    const g = ctx.createLinearGradient(-10, 0, -10 - flick - 12, 0);
    g.addColorStop(0, 'rgba(255,220,120,0.95)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-10 - flick - 10, 0);
    ctx.lineTo(-10, 4);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart with twin pods.
  ctx.fillStyle = '#dfe9ff';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-4, -3);
  ctx.lineTo(-12, -3);
  ctx.lineTo(-12, 3);
  ctx.lineTo(-4, 3);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b8cff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function render(ctx, world, view, time) {
  const { camX, camY, w, h } = view;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#04060d';
  ctx.fillRect(0, 0, w, h);

  const shakeX = world.shake ? (Math.random() - 0.5) * world.shake * 24 : 0;
  const shakeY = world.shake ? (Math.random() - 0.5) * world.shake * 24 : 0;

  ctx.save();
  ctx.translate(-camX + shakeX, -camY + shakeY);

  // Nebulae.
  for (const nb of world.nebulae) {
    const g = ctx.createRadialGradient(nb.x, nb.y, 0, nb.x, nb.y, nb.r);
    g.addColorStop(0, nb.color + '0.20)');
    g.addColorStop(1, nb.color + '0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(nb.x, nb.y, nb.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Background stars with parallax.
  for (const s of world.stars) {
    const sx = camX * (1 - s.z) + s.x * s.z;
    const sy = camY * (1 - s.z) + s.y * s.z;
    if (sx < camX - 10 || sx > camX + w + 10 || sy < camY - 10 || sy > camY + h + 10) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe0ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Orbit rings.
  ctx.strokeStyle = 'rgba(120,170,255,0.10)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.ellipse(world.cx, world.cy, p.orbit, p.orbit * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Vela Prime, the star.
  const flaring = world.flare.active > 0;
  const starR = flaring ? 74 : 62;
  const pulse = 1 + Math.sin(time * 2.2) * 0.04;
  drawStar(ctx, world.cx, world.cy, starR * 2.6 * pulse, flaring ? 'rgba(255,90,60,1)' : 'rgba(255,190,90,1)');
  const sg = ctx.createRadialGradient(world.cx - 12, world.cy - 12, 4, world.cx, world.cy, starR);
  sg.addColorStop(0, '#fff6d8');
  sg.addColorStop(0.6, flaring ? '#ff7a4d' : '#ffc857');
  sg.addColorStop(1, '#e8862e');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(world.cx, world.cy, starR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VELA PRIME', world.cx, world.cy + starR + 20);
  if (flaring) {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    ctx.fillText('⚠ SOLAR FLARE — KEEP CLEAR', world.cx, world.cy + starR + 38);
    for (let i = 0; i < 5; i++) {
      const a = time * 0.9 + (i * Math.PI * 2) / 5;
      ctx.strokeStyle = 'rgba(255,110,70,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(world.cx + Math.cos(a) * starR, world.cy + Math.sin(a) * starR);
      ctx.quadraticCurveTo(
        world.cx + Math.cos(a + 0.3) * (starR + 90),
        world.cy + Math.sin(a + 0.3) * (starR + 90),
        world.cx + Math.cos(a + 0.6) * starR,
        world.cy + Math.sin(a + 0.6) * starR,
      );
      ctx.stroke();
    }
  }

  // Waystation.
  const st = world.station;
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.rotate(time * 0.4);
  ctx.strokeStyle = '#9fd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#5fd4ff';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26, Math.sin(a) * 26, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(-time * 0.4);
  ctx.fillStyle = '#d7e6ff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WAYSTATION KESTREL', st.x, st.y - 38);
  ctx.fillStyle = '#5fd4ff';
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('DOCK · SELL · REFUEL', st.x, st.y + 42);

  // Salvage pods.
  for (const pod of world.pods) {
    if (pod.taken) continue;
    const bob = Math.sin(time * 1.4 + pod.drift) * 3;
    ctx.save();
    ctx.translate(pod.x, pod.y + bob);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = '#8a6d1f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(-9, -6, 18, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8a6d1f';
    ctx.font = 'bold 10px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SALVAGE', 0, -12);
    ctx.restore();
  }

  // Asteroids.
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#6b7280';
    ctx.strokeStyle = '#3f4550';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < a.verts.length; i++) {
      const ang = (i / a.verts.length) * Math.PI * 2;
      const r = a.r * a.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Planets.
  for (const p of world.planets) drawPlanet(ctx, p, time);

  // Waypoint marker.
  if (world.waypoint) {
    ctx.save();
    ctx.strokeStyle = '#5fd4ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(world.waypoint.x, world.waypoint.y, 16 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Mining beam.
  const ship = world.ship;
  if (ship.mining) {
    const p = ship.mining;
    ctx.save();
    ctx.strokeStyle = 'rgba(125,255,158,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.fillStyle = '#7dff9e';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ship.
  drawShip(ctx, ship, time);

  // Danger vignette when hull is low.
  if (ship.hull < 30) {
    const vg = ctx.createRadialGradient(
      camX + w / 2, camY + h / 2, Math.min(w, h) * 0.35,
      camX + w / 2, camY + h / 2, Math.max(w, h) * 0.75,
    );
    vg.addColorStop(0, 'rgba(255,40,40,0)');
    vg.addColorStop(1, `rgba(255,40,40,${0.25 + 0.12 * Math.sin(time * 5)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(camX, camY, w, h);
  }

  ctx.restore();

  // Flare warning banner.
  if (world.flare.active <= 0 && world.flare.next < 5) {
    ctx.fillStyle = 'rgba(255,107,107,0.9)';
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ SOLAR FLARE IN ${Math.ceil(world.flare.next)}s — STAY CLEAR OF VELA PRIME`, w / 2, 22);
  }
}

export function cameraFor(world, w, h) {
  const ship = world.ship;
  const camX = clamp(ship.x - w / 2, 0, Math.max(0, 2600 - w));
  const camY = clamp(ship.y - h / 2, 0, Math.max(0, 1800 - h));
  return { camX, camY, w, h };
}
