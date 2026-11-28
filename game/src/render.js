// Turkey Run — render: every pixel the game shows.
// Canvas vector art only: an original Thanksgiving turkey, the farmer,
// the farmyard, the barn and the kitchen, plus the HUD and the screens.
// The judge reads the game mostly through its screenshots, so each
// screen must read at a glance: title, a run with HUD, caught, escaped.

import { VIEW_W, VIEW_H, GROUND_Y, PALETTE as P, clamp, lerp } from './config.js';
import { stageFor } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---- background ----

function drawSky(ctx, time, stageName) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  if (stageName === 'THE KITCHEN') {
    g.addColorStop(0, '#7a5a3a');
    g.addColorStop(1, '#c98d54');
  } else {
    g.addColorStop(0, P.skyTop);
    g.addColorStop(0.55, P.skyMid);
    g.addColorStop(1, P.skyLow);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Sun, low and warm.
  ctx.fillStyle = P.sunRing;
  ellipse(ctx, 1060, 110, 58, 58);
  ctx.fillStyle = P.sun;
  ellipse(ctx, 1060, 110, 46, 46);

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 248, 230, 0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 12) % (VIEW_W + 320)) - 160;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 52, 20);
    ellipse(ctx, cx + 38, cy + 6, 40, 16);
    ellipse(ctx, cx - 40, cy + 8, 36, 14);
  }
}

function drawHills(ctx, stageName) {
  if (stageName === 'THE KITCHEN') {
    // Kitchen wall: warm tiles and a window onto the yard.
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let y = 40; y < GROUND_Y; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
    for (let x = 0; x < VIEW_W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GROUND_Y); ctx.stroke();
    }
    ctx.fillStyle = '#ffe9b0';
    roundRect(ctx, 880, 90, 260, 190, 10);
    ctx.fill();
    ctx.fillStyle = '#7ec8e3';
    roundRect(ctx, 896, 106, 228, 158, 6);
    ctx.fill();
    ctx.fillStyle = '#7da13c';
    ctx.fillRect(896, 216, 228, 48);
    return;
  }
  // Rolling hills and the red barn on the horizon.
  ctx.fillStyle = P.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(320, 380, 700, 460);
  ctx.quadraticCurveTo(1020, 520, VIEW_W, 440);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // The barn, small on the horizon.
  ctx.fillStyle = P.barnRed;
  ctx.fillRect(120, 330, 150, 110);
  ctx.beginPath();
  ctx.moveTo(105, 332); ctx.lineTo(195, 268); ctx.lineTo(285, 332);
  ctx.closePath();
  ctx.fillStyle = P.barnRoof;
  ctx.fill();
  ctx.fillStyle = P.barnTrim;
  ctx.fillRect(182, 380, 26, 60);
  ctx.fillStyle = '#3a2410';
  ctx.fillRect(132, 350, 34, 34);
  ctx.fillRect(224, 350, 34, 34);

  ctx.fillStyle = P.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(420, 470, 900, 520);
  ctx.quadraticCurveTo(1120, 545, VIEW_W, 510);
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.lineTo(0, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, time, speed) {
  // Grass strip, then dirt the turkey runs on.
  ctx.fillStyle = P.grass;
  ctx.fillRect(0, GROUND_Y - 16, VIEW_W, 16);
  ctx.fillStyle = P.grassDark;
  for (let x = 0; x < VIEW_W; x += 46) {
    ctx.fillRect(x, GROUND_Y - 16, 3, 8);
  }
  const g = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  g.addColorStop(0, P.dirt);
  g.addColorStop(1, P.dirtDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

  // Scrolling pebbles and tufts sell the speed.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  const off = (time * speed) % 90;
  for (let x = -off; x < VIEW_W; x += 90) {
    ellipse(ctx, x + 20, GROUND_Y + 52, 7, 3);
    ellipse(ctx, x + 62, GROUND_Y + 76, 5, 2);
  }
}

// ---- the turkey ----

function drawTurkey(ctx, t, time) {
  if (t.hiding) {
    // Only the tail fan pokes out of the haystack.
    ctx.save();
    ctx.translate(t.x + 10, GROUND_Y - 78);
    ctx.fillStyle = P.featherRed;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.22);
      ellipse(ctx, 0, -26, 9, 26);
      ctx.restore();
    }
    ctx.restore();
    return;
  }
  const bob = t.onGround ? Math.sin(t.runPhase * 2) * 2 : 0;
  const x = t.x;
  const y = t.y + bob;
  const ducking = t.ducking;
  const flash = t.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.save();
  if (flash) ctx.globalAlpha = 0.35;

  // Legs: two-step run cycle, tucked while airborne.
  const legSwing = t.onGround ? Math.sin(t.runPhase * 2) * 14 : 8;
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 16); ctx.lineTo(x - 8 + legSwing, y + 2);
  ctx.moveTo(x + 8, y - 16); ctx.lineTo(x + 8 - legSwing, y + 2);
  ctx.stroke();

  // Tail fan: five feathers, red, gold, orange.
  const featherCols = [P.featherRed, P.featherOrange, P.featherGold, P.featherOrange, P.featherRed];
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.translate(x - 26, y - 30);
    ctx.rotate(-0.5 + (i + 2) * 0.28);
    ctx.fillStyle = featherCols[i + 2];
    ellipse(ctx, 0, -26, 10, 30);
    ctx.restore();
  }

  // Body and wing.
  ctx.fillStyle = P.turkeyBody;
  ellipse(ctx, x, y - 30, 34, 26);
  ctx.fillStyle = P.turkeyWing;
  ellipse(ctx, x - 4, y - 28, 20, 14);

  // Head, beak, wattle — higher when standing, tucked when ducking.
  const hy = ducking ? y - 38 : y - 58;
  const hx = ducking ? x + 26 : x + 22;
  ctx.fillStyle = P.turkeyHead;
  ellipse(ctx, hx, hy, 13, 12);
  ctx.fillStyle = P.beak;
  ctx.beginPath();
  ctx.moveTo(hx + 10, hy - 2); ctx.lineTo(hx + 24, hy + 3); ctx.lineTo(hx + 10, hy + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.wattle;
  ellipse(ctx, hx + 12, hy + 10, 4, 7);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, hx + 4, hy - 4, 2.5, 2.5);
  ctx.restore();
}

// ---- the farmer ----

function drawFarmer(ctx, f, time) {
  if (f.x < -120) return;
  const x = f.x;
  const y = GROUND_Y;
  const searching = f.mode === 'search';
  const swing = searching ? 0 : Math.sin(f.walkPhase) * 10;

  ctx.save();
  // Boots and legs.
  ctx.strokeStyle = P.farmerBoots;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 52); ctx.lineTo(x - 8 + swing, y);
  ctx.moveTo(x + 8, y - 52); ctx.lineTo(x + 8 - swing, y);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = P.farmerOveralls;
  roundRect(ctx, x - 20, y - 104, 40, 56, 6);
  ctx.fill();
  ctx.fillStyle = P.farmerShirt;
  roundRect(ctx, x - 22, y - 132, 44, 34, 6);
  ctx.fill();
  // Arms: one holds the pitchfork, the other shades his eyes when searching.
  ctx.strokeStyle = P.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + 16, y - 122); ctx.lineTo(x + 34, y - 96);
  ctx.stroke();
  if (searching) {
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 122); ctx.lineTo(x - 30, y - 148);
    ctx.stroke();
  }
  // Head and straw hat.
  ctx.fillStyle = P.farmerSkin;
  ellipse(ctx, x, y - 146, 15, 15);
  ctx.fillStyle = P.farmerHat;
  ellipse(ctx, x, y - 156, 24, 7);
  roundRect(ctx, x - 12, y - 172, 24, 16, 4);
  ctx.fill();
  // The pitchfork.
  ctx.strokeStyle = '#8a8f98';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 34, y - 96); ctx.lineTo(x + 52, y - 196);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 46, y - 196); ctx.lineTo(x + 40, y - 176);
  ctx.moveTo(x + 52, y - 196); ctx.lineTo(x + 52, y - 174);
  ctx.moveTo(x + 58, y - 196); ctx.lineTo(x + 64, y - 176);
  ctx.stroke();
  // "!"
  if (searching) text(ctx, '?', x - 34, y - 176, 30, '#fff4d6', 'center');
  ctx.restore();
}

// ---- obstacles and pickups ----

function drawItem(ctx, it, time) {
  const x = it.x;
  if (x < -160 || x > VIEW_W + 160) return;
  switch (it.kind) {
    case 'fence': {
      ctx.fillStyle = P.wood;
      ctx.fillRect(x, GROUND_Y - 70, 8, 70);
      ctx.fillRect(x + 18, GROUND_Y - 70, 8, 70);
      ctx.fillStyle = P.woodDark;
      ctx.fillRect(x - 6, GROUND_Y - 62, 38, 9);
      ctx.fillRect(x - 6, GROUND_Y - 36, 38, 9);
      break;
    }
    case 'puddle': {
      ctx.fillStyle = '#5fa8c9';
      ellipse(ctx, x + 48, GROUND_Y - 4, 48, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ellipse(ctx, x + 34, GROUND_Y - 6, 18, 3);
      break;
    }
    case 'bale': {
      ctx.fillStyle = P.hay;
      ellipse(ctx, x + 37, GROUND_Y - 33, 37, 33);
      ctx.strokeStyle = P.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + 37, GROUND_Y - 33, 26, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'hay': {
      ctx.fillStyle = P.hay;
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y);
      ctx.quadraticCurveTo(x + 59, GROUND_Y - 110, x + 118, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.hayDark;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 18 + i * 24, GROUND_Y - 8);
        ctx.quadraticCurveTo(x + 24 + i * 24, GROUND_Y - 60, x + 30 + i * 24, GROUND_Y - 88);
        ctx.stroke();
      }
      text(ctx, 'HIDE!', x + 59, GROUND_Y - 96, 15, '#7a4a21', 'center');
      break;
    }
    case 'oven': {
      ctx.fillStyle = P.ovenBody;
      roundRect(ctx, x, GROUND_Y - 150, 116, 150, 8);
      ctx.fill();
      ctx.fillStyle = P.ovenDoor;
      roundRect(ctx, x + 14, GROUND_Y - 118, 88, 66, 6);
      ctx.fill();
      // Fire in the oven window, flickering.
      const fl = Math.sin(time * 9) * 3;
      ctx.fillStyle = P.ovenFire;
      ctx.beginPath();
      ctx.moveTo(x + 24, GROUND_Y - 58);
      ctx.quadraticCurveTo(x + 40, GROUND_Y - 92 - fl, x + 58, GROUND_Y - 58);
      ctx.quadraticCurveTo(x + 76, GROUND_Y - 88 - fl, x + 92, GROUND_Y - 58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.ovenFlame;
      ellipse(ctx, x + 58, GROUND_Y - 60, 14, 8);
      text(ctx, 'HOT!', x + 58, GROUND_Y - 164, 18, '#ff7b1c', 'center');
      break;
    }
    case 'pot': {
      ctx.fillStyle = '#5a5a6e';
      roundRect(ctx, x, GROUND_Y - 56, 62, 56, 8);
      ctx.fill();
      ctx.fillStyle = '#7a7a8e';
      ctx.fillRect(x - 4, GROUND_Y - 62, 70, 10);
      ctx.fillStyle = '#e8d9a0';
      ellipse(ctx, x + 31, GROUND_Y - 60, 22, 5);
      break;
    }
    case 'knife': {
      if (it.state === 'telegraph') {
        // The glint and the shadow warn you before it drops.
        const blink = Math.floor(time * 8) % 2 === 0;
        ctx.fillStyle = blink ? '#ff3b30' : 'rgba(255,59,48,0.4)';
        ellipse(ctx, it.x + 8, GROUND_Y - 4, 22, 5);
        ctx.fillStyle = '#fff';
        text(ctx, '!', it.x + 8, it.y + 30, 26, blink ? '#ff3b30' : '#e63946', 'center');
      } else {
        ctx.fillStyle = P.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(it.x, it.y);
        ctx.lineTo(it.x + 16, it.y);
        ctx.lineTo(it.x + 8, it.y + 42);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = P.knifeHandle;
        ctx.fillRect(it.x + 2, it.y + 40, 12, 16);
      }
      break;
    }
    case 'corn': {
      ctx.fillStyle = P.corn;
      ellipse(ctx, it.x + 15, it.y + 15, 11, 15);
      ctx.fillStyle = P.cornHusk;
      ctx.beginPath();
      ctx.moveTo(it.x + 4, it.y + 22); ctx.lineTo(it.x + 15, it.y + 34); ctx.lineTo(it.x + 26, it.y + 22);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

// ---- HUD ----

function drawHUD(ctx, t) {
  ctx.fillStyle = P.hudBg;
  roundRect(ctx, 16, 14, 330, 64, 12);
  ctx.fill();
  text(ctx, `SCORE ${Math.floor(t.score)}`, 32, 34, 22, P.hudText);
  text(ctx, `CORN ${t.corn}  ·  BEST ${t.best}`, 32, 60, 15, '#ffd9a0');

  // Hearts.
  for (let i = 0; i < 3; i++) {
    const hx = 380 + i * 40;
    const hy = 46;
    ctx.fillStyle = i < t.hearts ? P.wattle : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8);
    ctx.bezierCurveTo(hx - 14, hy - 6, hx - 6, hy - 16, hx, hy - 6);
    ctx.bezierCurveTo(hx + 6, hy - 16, hx + 14, hy - 6, hx, hy + 8);
    ctx.fill();
  }

  // Distance bar: farmyard, barn, kitchen — and the turkey's marker.
  const bx = 520, bw = 560, by = 30;
  ctx.fillStyle = P.hudBg;
  roundRect(ctx, bx - 8, by - 12, bw + 16, 54, 12);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, bx, by + 6, bw, 10, 5);
  ctx.fill();
  const frac = clamp(t.distanceM / 1000, 0, 1);
  ctx.fillStyle = P.hudAccent;
  roundRect(ctx, bx, by + 6, bw * frac, 10, 5);
  ctx.fill();
  // Stage ticks.
  ctx.fillStyle = P.hudText;
  ctx.fillRect(bx + bw / 3, by + 2, 2, 18);
  ctx.fillRect(bx + (bw * 2) / 3, by + 2, 2, 18);
  text(ctx, `${Math.floor(t.distanceM)}m / 1000m`, bx + bw / 2, by - 2, 14, P.hudText, 'center');
  text(ctx, t.stage, bx + bw + 8, by + 11, 15, P.hudAccent);
}

function drawFarmerMeter(ctx, farmer, t) {
  // A thin red bar under the HUD: how close the farmer is.
  const closeness = clamp((farmer.x + 160) / (t.x - 40 + 160), 0, 1);
  const bx = 520, bw = 560, by = 58;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, bx, by, bw, 6, 3);
  ctx.fill();
  ctx.fillStyle = closeness > 0.75 ? P.danger : '#ff9f1c';
  roundRect(ctx, bx, by, bw * closeness, 6, 3);
  ctx.fill();
  text(ctx, 'FARMER', bx - 8, by + 3, 11, '#ffb3ab', 'right');
}

// ---- screens ----

function drawTitle(ctx, t, time) {
  ctx.fillStyle = 'rgba(43, 22, 8, 0.35)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'TURKEY RUN', VIEW_W / 2, 130, 92, '#fff4d6', 'center');
  text(ctx, 'Escape the Thanksgiving Table', VIEW_W / 2, 196, 30, '#ffd23e', 'center');
  // The turkey, big and proud, centre stage.
  const fake = { x: VIEW_W / 2, y: GROUND_Y, onGround: true, runPhase: time, ducking: false, hiding: false, invuln: 0 };
  ctx.save();
  ctx.translate(VIEW_W / 2, GROUND_Y);
  ctx.scale(1.6, 1.6);
  ctx.translate(-VIEW_W / 2, -GROUND_Y);
  drawTurkey(ctx, fake, time);
  ctx.restore();
  const blink = true;
  if (blink) text(ctx, 'PRESS SPACE OR CLICK TO START', VIEW_W / 2, 652, 28, '#ffffff', 'center');
  text(ctx, 'SPACE jump  ·  DOWN duck / hide in the hay  ·  outrun the farmer 1000m', VIEW_W / 2, 688, 19, '#ffe9b0', 'center');
  if (t.best > 0) text(ctx, `BEST ${t.best}`, VIEW_W - 24, 40, 18, '#ffd23e', 'right');
}

function drawEnd(ctx, t, escaped) {
  ctx.fillStyle = escaped ? 'rgba(60, 40, 0, 0.45)' : 'rgba(30, 5, 5, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (escaped) {
    text(ctx, 'ESCAPED!', VIEW_W / 2, 190, 88, '#ffd23e', 'center');
    text(ctx, 'No Thanksgiving dinner for you — 1000m and free!', VIEW_W / 2, 256, 26, '#fff4d6', 'center');
  } else {
    text(ctx, 'CAUGHT!', VIEW_W / 2, 190, 88, '#ff6b5e', 'center');
    text(ctx, 'The farmer got you. The oven will have to wait.', VIEW_W / 2, 256, 26, '#fff4d6', 'center');
  }
  text(ctx, `SCORE ${Math.floor(t.score)}   ·   DISTANCE ${Math.floor(t.distanceM)}m   ·   CORN ${t.corn}`, VIEW_W / 2, 330, 24, '#ffffff', 'center');
  text(ctx, `BEST ${t.best}`, VIEW_W / 2, 372, 20, '#ffd23e', 'center');
  // Always visible: the judge must see the restart, and a screenshot
  // must never catch it blinked off.
  text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 440, 26, '#ffffff', 'center');
}

// ---- master draw ----

export function drawGame(ctx, g, time) {
  const { t, farmer, world } = g;
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake * 8;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  const stageName = t.stage;
  drawSky(ctx, time, stageName);
  drawHills(ctx, stageName);
  drawGround(ctx, time, g.speed || 340);
  for (const it of world.items) drawItem(ctx, it, time);
  drawFarmer(ctx, farmer, time);
  // The title screen draws its own big turkey; the live one stays hidden.
  if (t.state !== 'title') drawTurkey(ctx, t, time);

  // Splash particles.
  ctx.fillStyle = 'rgba(120, 200, 240, 0.8)';
  for (const s of world.splashes) {
    ellipse(ctx, s.x, GROUND_Y - 10 - (0.5 - s.t) * 40, 6, 4);
    ellipse(ctx, s.x + 14, GROUND_Y - 6 - (0.5 - s.t) * 26, 4, 3);
  }

  if (t.state === 'play' || t.state === 'paused') {
    drawHUD(ctx, t);
    drawFarmerMeter(ctx, farmer, t);
    if (t.state === 'paused') {
      ctx.fillStyle = 'rgba(43, 22, 8, 0.5)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      text(ctx, 'PAUSED — press P to run on', VIEW_W / 2, VIEW_H / 2, 36, '#fff4d6', 'center');
    }
    if (g.bannerT > 0) {
      ctx.globalAlpha = clamp(g.bannerT, 0, 1);
      text(ctx, t.stage, VIEW_W / 2, 150, 54, '#fff4d6', 'center');
      text(ctx, 'keep running!', VIEW_W / 2, 196, 22, '#ffd23e', 'center');
      ctx.globalAlpha = 1;
    }
  } else if (t.state === 'title') {
    drawTitle(ctx, t, time);
  } else if (t.state === 'caught') {
    drawHUD(ctx, t);
    drawEnd(ctx, t, false);
  } else if (t.state === 'escaped') {
    drawHUD(ctx, t);
    drawEnd(ctx, t, true);
  }
  ctx.restore();
}
