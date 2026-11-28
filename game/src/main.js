// Turkey Run — main: the loop, the states, and the screenshot helper.
// Wires input, audio, world, turkey and render together; nothing else
// draws, and nothing else decides what state the game is in.

import { GROUND_Y, GOAL_M } from './config.js';
import { makeWorld, updateWorld, stageName } from './world.js';
import { makeTurkey, makeFarmer, startRun, updateTurkey, loadBest } from './turkey.js';
import { drawGame } from './render.js';
import * as input from './input.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const t = makeTurkey();
const farmer = makeFarmer();
let world = makeWorld(20261127);
t.best = loadBest();

const g = { t, farmer, world, speed: 340, bannerT: 0, time: 0 };
let lastStage = 'FARMYARD';
let last = performance.now();

// ---- screenshot helper: ?shot=title|play|caught|escaped ----
// The maker stages one honest frame of the game's own rendering code
// and renders it once, so the screenshots are real renders, not art.
function stagedShot(kind) {
  const shotWorld = makeWorld(7);
  const st = makeTurkey();
  const sf = makeFarmer();
  st.best = 1250;
  if (kind === 'title') {
    st.state = 'title';
    return { t: st, farmer: sf, world: shotWorld, speed: 340, bannerT: 0, time: 1.2 };
  }
  if (kind === 'play') {
    st.state = 'play';
    st.distanceM = 412; st.score = 1250; st.corn = 9; st.hearts = 2;
    st.stage = 'THE BARN';
    // Mid-jump right over the fence: the leap reads at a glance.
    st.x = 400;
    st.y = GROUND_Y - 120; st.vy = -320; st.onGround = false; st.runPhase = 2.4;
    sf.x = 30; sf.mode = 'chase'; sf.walkPhase = 1.1;
    shotWorld.items = [
      { kind: 'fence', x: 470, y: GROUND_Y - 70, w: 26, h: 70, state: 'live', t: 0, taken: false },
      { kind: 'corn', x: 620, y: GROUND_Y - 120, w: 30, h: 30, state: 'live', t: 0, taken: false },
      { kind: 'corn', x: 672, y: GROUND_Y - 150, w: 30, h: 30, state: 'live', t: 0, taken: false },
      { kind: 'corn', x: 724, y: GROUND_Y - 120, w: 30, h: 30, state: 'live', t: 0, taken: false },
      { kind: 'knife', x: 830, y: 60, w: 16, h: 56, state: 'telegraph', t: 0.85, taken: false },
      { kind: 'hay', x: 950, y: GROUND_Y - 92, w: 118, h: 92, state: 'live', t: 0, taken: false },
      { kind: 'bale', x: 1120, y: GROUND_Y - 66, w: 74, h: 66, state: 'live', t: 0, taken: false },
    ];
    return { t: st, farmer: sf, world: shotWorld, speed: 400, bannerT: 0, time: 2.0 };
  }
  if (kind === 'caught') {
    st.state = 'caught';
    st.distanceM = 412; st.score = 1250; st.corn = 9; st.hearts = 0;
    st.stage = 'THE BARN'; st.y = GROUND_Y; st.onGround = true;
    sf.x = 150; sf.mode = 'chase'; sf.walkPhase = 0.4;
    shotWorld.items = [
      { kind: 'fence', x: 700, y: GROUND_Y - 70, w: 26, h: 70, state: 'live', t: 0, taken: false },
    ];
    return { t: st, farmer: sf, world: shotWorld, speed: 400, bannerT: 0, time: 2.0 };
  }
  // escaped
  st.state = 'escaped';
  st.distanceM = GOAL_M; st.score = 2980; st.corn = 21; st.hearts = 2;
  st.stage = 'THE KITCHEN'; st.y = GROUND_Y; st.onGround = true; st.runPhase = 1.2;
  sf.x = -160; sf.mode = 'chase';
  shotWorld.items = [
    { kind: 'oven', x: 900, y: GROUND_Y - 150, w: 116, h: 150, state: 'live', t: 0, taken: false },
  ];
  return { t: st, farmer: sf, world: shotWorld, speed: 460, bannerT: 0, time: 2.0 };
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot === 'title' || shot === 'play' || shot === 'caught' || shot === 'escaped') {
  const staged = stagedShot(shot);
  drawGame(ctx, staged, staged.time);
} else {
  input.bindInput(canvas);
  requestAnimationFrame(frame);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  g.time += dt;

  const click = input.takeClick();
  if (click) audio.unlockAudio();

  if (t.state === 'title') {
    if (input.jumpPressed() || click) {
      audio.unlockAudio();
      audio.sfxGobble();
      startRun(t, farmer);
      world = makeWorld((Math.random() * 1e9) | 0);
      g.world = world;
      lastStage = 'FARMYARD';
    }
  } else if (t.state === 'play') {
    if (input.keyPressed('KeyP')) {
      t.state = 'paused';
    } else {
      g.speed = 340 + Math.min(120, t.distanceM * 0.12);
      updateWorld(world, dt, t.distanceM, g.speed);
      updateTurkey(t, farmer, world, input, dt);
      const nowStage = stageName(t.distanceM);
      if (nowStage !== lastStage) {
        lastStage = nowStage;
        g.bannerT = 2.2;
      }
      g.bannerT = Math.max(0, g.bannerT - dt);
    }
  } else if (t.state === 'paused') {
    if (input.keyPressed('KeyP') || input.jumpPressed() || click) t.state = 'play';
  } else if (t.state === 'caught' || t.state === 'escaped') {
    if (input.keyPressed('KeyR') || input.jumpPressed() || click) {
      audio.sfxGobble();
      startRun(t, farmer);
      world = makeWorld((Math.random() * 1e9) | 0);
      g.world = world;
      lastStage = 'FARMYARD';
    }
  }

  if (input.keyPressed('KeyM')) {
    audio.toggleMute();
  }

  g.t = t; g.farmer = farmer; g.world = world;
  drawGame(ctx, g, g.time);
  input.endFrame();
}

// Keep the page honest about what it is, for the curious.
console.log('Turkey Run — a turkey escapes Thanksgiving dinner. SPACE to jump.');
