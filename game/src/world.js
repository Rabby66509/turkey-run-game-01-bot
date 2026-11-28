// Turkey Run — world: what scrolls past the turkey.
// Spawns fences, puddles, bales, ovens, knives, corn and haystacks,
// moves them, and answers who hit whom. No drawing lives here.

import { VIEW_W, GROUND_Y, STAGES, mulberry32, clamp } from './config.js';

const KINDS = {
  fence: { w: 26, h: 70, hard: true },
  puddle: { w: 96, h: 14, hard: false }, // splash: slows you, no heart lost
  bale: { w: 74, h: 66, hard: true },
  oven: { w: 116, h: 150, hard: true },
  pot: { w: 62, h: 56, hard: true },
  knife: { w: 16, h: 56, hard: true },
  corn: { w: 30, h: 30, hard: false },
  hay: { w: 118, h: 92, hard: false }, // hide here: hold DOWN inside one
};

export function stageFor(distanceM) {
  for (const s of STAGES) {
    if (distanceM < s.to) return s;
  }
  return STAGES[STAGES.length - 1];
}

export function makeWorld(seed) {
  return {
    rng: mulberry32(seed || 20261127),
    items: [], // {kind, x, y, w, h, state, t, taken, scored}
    spawnX: VIEW_W + 240,
    splashes: [], // {x, y, t} little particle bursts
    shake: 0,
  };
}

// Place one obstacle at x. y is its top (ground-anchored unless given).
function spawn(world, kind, x, y) {
  const k = KINDS[kind];
  const top = y === undefined ? GROUND_Y - k.h : y;
  const item = { kind, x, y: top, w: k.w, h: k.h, state: 'live', t: 0, taken: false };
  if (kind === 'knife') {
    item.state = 'telegraph'; // hangs in the air, marked, then drops
    item.y = 60;
    item.t = 0.85;
  }
  world.items.push(item);
  return item;
}

function pickKind(world, stage) {
  const r = world.rng();
  const kinds = stage.kinds;
  // Corn appears often enough to chase, but most spawns must threaten.
  if (r < 0.15) return 'corn';
  return kinds[Math.floor(world.rng() * kinds.length)];
}

export function updateWorld(world, dt, distanceM, speedPx) {
  const stage = stageFor(distanceM);
  for (const it of world.items) {
    it.x -= speedPx * dt;
    if (it.kind === 'knife') {
      if (it.state === 'telegraph') {
        it.t -= dt;
        if (it.t <= 0) { it.state = 'falling'; it.vy = 0; }
      } else if (it.state === 'falling') {
        it.vy = (it.vy || 0) + 4200 * dt;
        it.y += it.vy * dt;
        if (it.y >= GROUND_Y - it.h) { it.y = GROUND_Y - it.h; it.state = 'landed'; it.t = 0.7; }
      } else if (it.state === 'landed') {
        it.t -= dt;
        if (it.t <= 0) it.state = 'gone';
      }
    }
  }
  world.items = world.items.filter((it) => it.x > -220 && it.state !== 'gone' && !it.taken);

  // Spawn ahead of the right edge, keeping a fair CLEAR gap: the gap is
  // measured from the last obstacle's right edge, so there is always
  // room to land from one jump and take the next.
  const last = world.items[world.items.length - 1];
  const lastX = last ? last.x + last.w : VIEW_W;
  if (lastX < VIEW_W + 60) {
    const gap = stage.gapMin + world.rng() * (stage.gapMax - stage.gapMin);
    const kind = pickKind(world, stage);
    const x = Math.max(lastX + gap, VIEW_W + 80);
    if (kind === 'corn') {
      // A little arc of three cobs to chase.
      const baseY = GROUND_Y - 46 - world.rng() * 90;
      for (let i = 0; i < 3; i++) spawn(world, 'corn', x + i * 52, baseY - Math.sin((i / 2) * Math.PI) * 40);
    } else {
      spawn(world, kind, x);
    }
  }

  for (const s of world.splashes) s.t -= dt;
  world.splashes = world.splashes.filter((s) => s.t > 0);
  world.shake = Math.max(0, world.shake - dt * 3);
}

// Hitbox of the turkey right now (ducking shrinks it; hiding removes it).
function turkeyBox(t) {
  const h = t.ducking ? 40 : 64;
  return { x: t.x - 26, y: t.y - h, w: 56, h };
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Check the turkey against everything. Returns the events of this frame:
// 'hit' (lost a heart), 'puddle', 'corn', 'hay' (a haystack to hide in).
export function collideWorld(world, t) {
  const events = [];
  if (t.hiding) return events;
  const box = turkeyBox(t);
  const hayHere = world.items.find((it) => it.kind === 'hay' && overlap(box, it));
  if (hayHere && t.ducking && t.onGround) events.push('hay');
  for (const it of world.items) {
    if (it.taken || it.state === 'gone' || it.state === 'telegraph') continue;
    const hit = { x: it.x, y: it.y, w: it.w, h: it.h };
    if (!overlap(box, hit)) continue;
    if (it.kind === 'corn') {
      it.taken = true;
      events.push('corn');
    } else if (it.kind === 'puddle') {
      it.taken = true;
      events.push('puddle');
      world.splashes.push({ x: it.x + it.w / 2, y: GROUND_Y, t: 0.5 });
    } else if (it.kind === 'hay') {
      // Soft: the turkey runs through the hay, it only hides while ducking.
    } else if (t.invuln <= 0) {
      it.taken = true;
      events.push('hit');
      world.shake = 0.6;
    }
  }
  return events;
}

// The haystack the turkey is hiding in, if it is still there.
export function hayUnder(world, t) {
  return world.items.find((it) => it.kind === 'hay' && it.x < t.x + 40 && it.x + it.w > t.x - 40);
}

export function stageName(distanceM) {
  return stageFor(distanceM).name;
}

export function speedFor(distanceM) {
  return stageFor(distanceM).speed + Math.min(60, distanceM * 0.05);
}

export { clamp };
