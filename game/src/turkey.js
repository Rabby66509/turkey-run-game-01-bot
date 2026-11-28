// Turkey Run — the turkey and the farmer.
// The turkey runs, jumps, ducks and hides; the farmer chases, searches
// and corners it. One clear job: who moves, who wins, who gets caught.

import {
  GROUND_Y, TURKEY_X, GOAL_M, GRAVITY, JUMP_V, TURKEY_W,
} from './config.js';
import { collideWorld, hayUnder, speedFor, stageName } from './world.js';
import {
  sfxJump, sfxCorn, sfxHit, sfxSplash, sfxHide, sfxStage, sfxCaught, sfxEscaped,
} from './audio.js';

export function makeTurkey() {
  return {
    x: TURKEY_X, y: GROUND_Y, vy: 0,
    onGround: true, ducking: false, hiding: false, hideT: 0,
    hearts: 3, invuln: 0, slowT: 0,
    runPhase: 0, // leg animation clock
    distanceM: 0, score: 0, corn: 0,
    stage: 'FARMYARD', stageBonusPaid: false,
    state: 'title', // title | play | caught | escaped | paused
    best: 0,
  };
}

export function makeFarmer() {
  return {
    x: 20, // at the left edge, half in view: always visibly chasing
    mode: 'chase', // chase | search
    searchT: 0,
    walkPhase: 0,
  };
}

// The farmer gains this far on every stumble, and loses ground while
// the turkey runs clean, eats corn, or hides from him. He also drifts
// slowly forward on his own, so he is always visibly closing in.
const FARMER_HIT_GAIN = 90;
const FARMER_PUDDLE_GAIN = 16;
const FARMER_CLEAN_LOSS = 9; // px per second of clean running
const FARMER_DRIFT = 4; // px per second he gains just by walking
const FARMER_CORN_LOSS = 7;
const FARMER_HIDE_LOSS = 34;
const CATCH_DIST = 64; // farmer this close to the turkey: caught

export function startRun(t, farmer) {
  t.y = GROUND_Y; t.vy = 0;
  t.onGround = true; t.ducking = false; t.hiding = false;
  t.hearts = 3; t.invuln = 0; t.slowT = 0;
  t.distanceM = 0; t.score = 0; t.corn = 0;
  t.stage = 'FARMYARD'; t.stageBonusPaid = false;
  t.state = 'play';
  farmer.x = 20; farmer.mode = 'chase'; farmer.searchT = 0;
}

export function updateTurkey(t, farmer, world, input, dt) {
  if (t.state !== 'play') return;

  const speed = speedFor(t.distanceM) * (t.slowT > 0 ? 0.55 : 1);
  t.distanceM += (speed * dt) / 12; // 12 px to the metre
  t.score += (speed * dt) / 12;
  t.runPhase += dt * (t.onGround ? speed / 34 : 0);
  t.invuln = Math.max(0, t.invuln - dt);
  t.slowT = Math.max(0, t.slowT - dt);

  // Hiding: ride the haystack while the farmer searches and loses ground.
  if (t.hiding) {
    const hay = hayUnder(world, t);
    t.hideT -= dt;
    if (!hay || t.hideT <= 0 || input.jumpPressed()) {
      t.hiding = false;
      t.x = TURKEY_X;
      t.vy = -260; // pop out with a little hop
      t.onGround = false;
    } else {
      t.x = hay.x + hay.w / 2 - 20;
      farmer.mode = 'search';
      farmer.searchT = 1.6;
      farmer.x -= FARMER_HIDE_LOSS * dt;
    }
  } else {
    t.x = TURKEY_X;
    // Jump, duck, and the ground itself.
    t.ducking = input.duckHeld() && t.onGround;
    if (input.jumpPressed() && t.onGround) {
      t.vy = -JUMP_V;
      t.onGround = false;
      t.ducking = false;
      sfxJump();
    }
    if (!t.onGround) {
      t.vy += GRAVITY * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y) {
        t.y = GROUND_Y; t.vy = 0; t.onGround = true;
      }
    }
  }

  // The farmer: he walks in while you stumble, and falls back while
  // you run clean. While he searches, he stands still and looks.
  if (farmer.mode === 'search') {
    farmer.searchT -= dt;
    if (farmer.searchT <= 0) farmer.mode = 'chase';
  } else {
    farmer.x += FARMER_DRIFT * dt;
    farmer.x -= FARMER_CLEAN_LOSS * dt;
    farmer.walkPhase += dt * 7;
  }
  if (farmer.x < 0) farmer.x = 0;

  // Collisions: corn, puddles, hay to hide in, hard hits.
  const events = collideWorld(world, t);
  for (const ev of events) {
    if (ev === 'corn') {
      t.corn += 1;
      t.score += 50;
      farmer.x -= FARMER_CORN_LOSS;
      sfxCorn();
    } else if (ev === 'puddle') {
      t.slowT = 0.8;
      farmer.x += FARMER_PUDDLE_GAIN;
      sfxSplash();
    } else if (ev === 'hay') {
      t.hiding = true;
      t.hideT = 2.5;
      t.score += 25;
      sfxHide();
    } else if (ev === 'hit') {
      t.hearts -= 1;
      t.invuln = 0.6; // brief grace: one obstacle cannot hit twice,
      // but the next one still threatens
      farmer.x += FARMER_HIT_GAIN;
      sfxHit();
      if (t.hearts <= 0) {
        endRun(t, farmer, 'caught');
        return;
      }
    }
  }

  // A new stage: a little bonus, and the world gets harder.
  const now = stageName(t.distanceM);
  if (now !== t.stage) {
    t.stage = now;
    t.score += 200;
    sfxStage();
  }

  // Home free beats caught: crossing the 1000m line is an escape even
  // with the farmer on your heels.
  if (t.distanceM >= GOAL_M) {
    endRun(t, farmer, 'escaped');
    return;
  }
  if (!t.hiding && farmer.x >= t.x - CATCH_DIST) {
    endRun(t, farmer, 'caught');
  }
}

function endRun(t, farmer, how) {
  t.state = how;
  if (how === 'escaped') {
    t.score += 500;
    sfxEscaped();
  } else {
    sfxCaught();
  }
  const final = Math.floor(t.score);
  if (final > t.best) t.best = final;
  try {
    const saved = Number(localStorage.getItem('turkey-run-best') || 0);
    if (final > saved) localStorage.setItem('turkey-run-best', String(final));
  } catch (e) {
    // Private mode: the best score simply does not persist.
  }
}

export function loadBest() {
  try {
    return Number(localStorage.getItem('turkey-run-best') || 0);
  } catch (e) {
    return 0;
  }
}

export { TURKEY_W };
