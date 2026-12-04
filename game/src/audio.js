// Tiny synthesized sound effects (WebAudio, no audio files, no network).
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const ac = audio();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function blip(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  } catch {
    // Sound is garnish; never break the game.
  }
}

export const sfx = {
  thrust() { blip(120, 0.12, 'sawtooth', 0.02, 90); },
  survey() { blip(660, 0.18, 'sine', 0.09, 990); setTimeout(() => blip(990, 0.22, 'sine', 0.07, 1320), 90); },
  mine() { blip(220 + Math.random() * 60, 0.07, 'square', 0.03); },
  sell() { blip(523, 0.12, 'triangle', 0.08); setTimeout(() => blip(784, 0.2, 'triangle', 0.08), 110); },
  alarm() { blip(180, 0.3, 'sawtooth', 0.07, 120); },
  scan() { blip(440, 0.4, 'sine', 0.06, 1760); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.09), i * 140)); },
  lose() { [392, 311, 233].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'sawtooth', 0.06), i * 180)); },
};
