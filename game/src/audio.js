// Turkey Run — sound: every effect is synthesised with WebAudio.
// No audio files: the game loads nothing over the network, ever.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

// Call from the first user gesture; browsers block audio before one.
export function unlockAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch (e) {
    // Sound is garnish: never let it break the game.
  }
}

function notes(list, gap, type, vol) {
  list.forEach((f, i) => {
    setTimeout(() => tone(f, 0.16, type, vol), i * gap);
  });
}

export function sfxJump() {
  tone(280, 0.16, 'square', 0.06, 620);
}

export function sfxCorn() {
  tone(880, 0.09, 'sine', 0.1);
  setTimeout(() => tone(1318, 0.12, 'sine', 0.1), 70);
}

export function sfxHit() {
  tone(140, 0.22, 'sawtooth', 0.14, 60);
}

export function sfxSplash() {
  tone(320, 0.18, 'triangle', 0.08, 120);
}

export function sfxHide() {
  tone(500, 0.12, 'triangle', 0.05, 700);
  setTimeout(() => tone(420, 0.12, 'triangle', 0.05, 640), 90);
}

export function sfxStage() {
  notes([523, 659, 784], 110, 'triangle', 0.09);
}

export function sfxGobble() {
  // Three quick low gobbles: the turkey announces itself.
  [0, 130, 260].forEach((d) => {
    setTimeout(() => tone(180, 0.09, 'sawtooth', 0.07, 120), d);
    setTimeout(() => tone(240, 0.07, 'sawtooth', 0.06, 150), d + 55);
  });
}

export function sfxCaught() {
  notes([392, 370, 349, 311], 220, 'sawtooth', 0.1);
}

export function sfxEscaped() {
  notes([523, 659, 784, 1046, 1318], 130, 'triangle', 0.11);
}
