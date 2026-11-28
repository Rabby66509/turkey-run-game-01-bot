// Turkey Run — shared constants: sizes, physics, stages, palette.
// One clear job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 620; // top of the dirt the turkey runs on
export const TURKEY_X = 240; // the turkey's home position on screen
export const GOAL_M = 1000; // metres to run before the turkey escapes

export const GRAVITY = 3000; // px per second squared
export const JUMP_V = 1080; // take-off speed, clears the oven with room
export const DUCK_H = 40; // hitbox height while ducking (dodges knives)
export const STAND_H = 64; // hitbox height standing
export const TURKEY_W = 64;

export const STAGES = [
  {
    name: 'FARMYARD', from: 0, to: 333,
    speed: 340, gapMin: 460, gapMax: 680,
    kinds: ['fence', 'puddle', 'corn', 'hay'],
  },
  {
    name: 'THE BARN', from: 333, to: 666,
    speed: 400, gapMin: 440, gapMax: 640,
    kinds: ['bale', 'knife', 'corn', 'hay', 'fence'],
  },
  {
    name: 'THE KITCHEN', from: 666, to: 1000,
    speed: 460, gapMin: 440, gapMax: 580,
    kinds: ['oven', 'knife', 'pot', 'corn', 'fence'],
  },
];

// Autumn palette: warm sky, gold fields, brown earth.
export const PALETTE = {
  skyTop: '#ff9e3d', skyMid: '#ffc46b', skyLow: '#ffe3a1',
  sun: '#fff3b0', sunRing: '#ffd94d',
  hillFar: '#c98a3d', hillNear: '#a86f2c',
  grass: '#7da13c', grassDark: '#5d7f2e',
  dirt: '#8b5a2b', dirtDark: '#6f4520',
  barnRed: '#a63a2e', barnRoof: '#7c2a20', barnTrim: '#f2e3c6',
  wood: '#7a4a21', woodDark: '#5d3717',
  turkeyBody: '#8b5a2b', turkeyWing: '#6f4520', turkeyHead: '#a0663a',
  featherRed: '#b22222', featherGold: '#ffd700', featherOrange: '#d2691e',
  wattle: '#d21f3c', beak: '#ff9f1c',
  farmerShirt: '#c0392b', farmerOveralls: '#2e5fa3', farmerHat: '#daa520',
  farmerSkin: '#e8b98a', farmerBoots: '#4a2c14',
  ovenBody: '#3d3d4d', ovenDoor: '#23232e', ovenFire: '#ff7b1c', ovenFlame: '#ffd23e',
  knifeBlade: '#dfe6ee', knifeHandle: '#4a2c14',
  corn: '#ffd23e', cornHusk: '#4e9b47',
  hay: '#e8c25a', hayDark: '#c9a13a',
  hudBg: 'rgba(43, 22, 8, 0.55)', hudText: '#fff4d6', hudAccent: '#ffd23e',
  danger: '#e63946', ok: '#7dd069',
};

// Deterministic random: same seed, same world — screenshots stay stable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
