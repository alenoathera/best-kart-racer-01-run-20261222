import {
  CAMERA_DEPTH,
  CAMERA_HEIGHT,
  CAMERA_Z_OFFSET,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  COLORS,
  DRAW_DISTANCE,
  ROAD_WIDTH,
  SEGMENT_LENGTH,
} from './config.js';
import { signedWrappedDist } from './items.js';

function projectPoint(point, cameraX, cameraY, cameraZ, width, height, roadWidth) {
  point.camera.x = (point.world.x || 0) - cameraX;
  point.camera.y = (point.world.y || 0) - cameraY;
  point.camera.z = (point.world.z || 0) - cameraZ;
  const z = Math.max(1, point.camera.z);
  point.screen.scale = CAMERA_DEPTH / z;
  point.screen.x = Math.round(width / 2 + (point.screen.scale * point.camera.x * width) / 2);
  point.screen.y = Math.round(height / 2 - (point.screen.scale * point.camera.y * height) / 2);
  point.screen.w = Math.round((point.screen.scale * roadWidth * width) / 2);
}

function drawQuad(ctx, x1, y1, w1, x2, y2, w2, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1);
  ctx.lineTo(x2 - w2, y2);
  ctx.lineTo(x2 + w2, y2);
  ctx.lineTo(x1 + w1, y1);
  ctx.closePath();
  ctx.fill();
}

function drawBackground(ctx, skyOffset, playerY, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT * 0.58);
  grad.addColorStop(0, COLORS.skyTop);
  grad.addColorStop(0.55, COLORS.skyMid);
  grad.addColorStop(1, COLORS.skyHorizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Deterministic stars.
  for (let i = 0; i < 65; i++) {
    const sx = ((i * 197 + skyOffset * 28) % CANVAS_WIDTH + CANVAS_WIDTH) % CANVAS_WIDTH;
    const sy = 18 + ((i * 89) % 210);
    const twinkle = 0.45 + 0.55 * Math.sin(time * 2.1 + i * 1.3);
    ctx.fillStyle = `rgba(255, 246, 214, ${twinkle.toFixed(2)})`;
    const sz = i % 5 === 0 ? 2.5 : 1.5;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Harvest moon with warm halo (kept cleanly in the open sky between item slot and minimap).
  const moonX = 875 + Math.sin(skyOffset * 0.2) * 32;
  const moonY = 98 - playerY * 0.008;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 130);
  moonGlow.addColorStop(0, 'rgba(255, 242, 198, 0.48)');
  moonGlow.addColorStop(0.5, 'rgba(255, 200, 130, 0.14)');
  moonGlow.addColorStop(1, 'rgba(255, 200, 130, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.moon;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(220, 195, 145, 0.35)';
  ctx.beginPath();
  ctx.arc(moonX - 13, moonY - 9, 9, 0, Math.PI * 2);
  ctx.arc(moonX + 14, moonY + 11, 6, 0, Math.PI * 2);
  ctx.arc(moonX + 7, moonY - 16, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Parallax mountain silhouettes.
  const horizonY = CANVAS_HEIGHT * 0.52 - playerY * 0.014;
  drawMountainLayer(ctx, horizonY + 16, skyOffset * 55, 95, '#13193b', 0.0045);
  drawMountainLayer(ctx, horizonY + 34, skyOffset * 110, 68, '#0d132f', 0.0072);
  drawMountainLayer(ctx, horizonY + 54, skyOffset * 170, 44, '#091124', 0.011);
}

function drawMountainLayer(ctx, baseY, shift, peakH, color, freq) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_HEIGHT);
  for (let x = 0; x <= CANVAS_WIDTH; x += 32) {
    const h =
      Math.sin((x + shift) * freq) * peakH * 0.55 +
      Math.cos((x + shift) * freq * 2.1 + 1.2) * peakH * 0.32 +
      peakH * 0.5;
    ctx.lineTo(x, baseY - h);
  }
  ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function drawLanternProp(ctx, x, y, scale, phase) {
  const postH = 1400 * scale;
  const postW = Math.max(2, 34 * scale);
  const lanternR = 135 * scale;
  const topY = y - postH;
  const sway = Math.sin(phase) * 14 * scale;

  ctx.fillStyle = '#2b1d19';
  ctx.fillRect(x - postW * 0.5, topY, postW, postH);
  ctx.fillRect(x - postW * 0.5, topY + postH * 0.08, sway + (x < CANVAS_WIDTH / 2 ? 90 : -90) * scale, postW * 0.7);

  const lx = x + sway + (x < CANVAS_WIDTH / 2 ? 85 : -85) * scale;
  const ly = topY + postH * 0.2;

  const glow = ctx.createRadialGradient(lx, ly, lanternR * 0.2, lx, ly, lanternR * 2.6);
  glow.addColorStop(0, 'rgba(255, 165, 52, 0.55)');
  glow.addColorStop(0.5, 'rgba(255, 110, 30, 0.18)');
  glow.addColorStop(1, 'rgba(255, 100, 20, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, lanternR * 2.6, 0, Math.PI * 2);
  ctx.fill();

  const bodyGrad = ctx.createRadialGradient(lx, ly - lanternR * 0.2, lanternR * 0.1, lx, ly, lanternR);
  bodyGrad.addColorStop(0, '#fff3b0');
  bodyGrad.addColorStop(0.55, '#ff9f1c');
  bodyGrad.addColorStop(1, '#d64018');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(lx, ly, lanternR * 0.75, lanternR, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3a2218';
  ctx.fillRect(lx - lanternR * 0.45, ly - lanternR * 1.05, lanternR * 0.9, lanternR * 0.16);
  ctx.fillRect(lx - lanternR * 0.45, ly + lanternR * 0.9, lanternR * 0.9, lanternR * 0.16);

  ctx.strokeStyle = '#e63946';
  ctx.lineWidth = Math.max(1, 10 * scale);
  ctx.beginPath();
  ctx.moveTo(lx, ly + lanternR * 1.06);
  ctx.lineTo(lx, ly + lanternR * 1.48);
  ctx.stroke();
}

function drawPineProp(ctx, x, y, scale) {
  const w = 480 * scale;
  const h = 1150 * scale;
  ctx.fillStyle = '#191418';
  ctx.fillRect(x - w * 0.08, y - h * 0.25, w * 0.16, h * 0.25);

  const layers = [
    { top: 1.0, bottom: 0.45, width: 0.34, color: '#10343a' },
    { top: 0.76, bottom: 0.3, width: 0.45, color: '#0d2b32' },
    { top: 0.54, bottom: 0.18, width: 0.54, color: '#092228' },
  ];
  for (const tier of layers) {
    ctx.fillStyle = tier.color;
    ctx.beginPath();
    ctx.moveTo(x, y - h * tier.top);
    ctx.lineTo(x + w * tier.width, y - h * tier.bottom);
    ctx.lineTo(x - w * tier.width, y - h * tier.bottom);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFinishGantry(ctx, x, y, roadW, scale, countdownLightStage) {
  const postW = Math.max(4, 160 * scale);
  const spanW = roadW * 1.18;
  const topY = y - 2450 * scale;
  const bannerH = 560 * scale;

  // Twin pillars.
  ctx.fillStyle = '#262b44';
  ctx.fillRect(x - spanW, topY, postW, y - topY);
  ctx.fillRect(x + spanW - postW, topY, postW, y - topY);

  // Pillar glowing stripes.
  ctx.fillStyle = '#ffb703';
  ctx.fillRect(x - spanW + postW * 0.25, topY + 260 * scale, postW * 0.5, (y - topY) * 0.7);
  ctx.fillRect(x + spanW - postW * 0.75, topY + 260 * scale, postW * 0.5, (y - topY) * 0.7);

  // Overhead banner.
  ctx.fillStyle = '#14182e';
  ctx.fillRect(x - spanW, topY, spanW * 2, bannerH);

  // Checkered pattern inside banner.
  const cols = 16;
  const rows = 3;
  const cw = (spanW * 2) / cols;
  const ch = bannerH / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f8f9fa' : '#1b1f33';
      ctx.fillRect(x - spanW + c * cw, topY + r * ch, cw + 0.5, ch + 0.5);
    }
  }

  // Center FINISH sign.
  if (bannerH > 14) {
    const signW = spanW * 0.85;
    const signH = bannerH * 0.72;
    ctx.fillStyle = '#0e1326';
    ctx.fillRect(x - signW / 2, topY + (bannerH - signH) / 2, signW, signH);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = Math.max(1.5, 16 * scale);
    ctx.strokeRect(x - signW / 2, topY + (bannerH - signH) / 2, signW, signH);

    const fontPx = Math.max(8, Math.round(signH * 0.66));
    ctx.fillStyle = '#ffd166';
    ctx.font = `900 ${fontPx}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', x, topY + bannerH / 2 + 1);
  }

  // Start lights suspended under gantry when on grid / countdown.
  if (countdownLightStage > 0) {
    const boxW = spanW * 0.72;
    const boxH = 260 * scale;
    const boxY = topY + bannerH + 35 * scale;
    ctx.fillStyle = '#111422';
    ctx.fillRect(x - boxW / 2, boxY, boxW, boxH);
    ctx.strokeStyle = '#525b88';
    ctx.lineWidth = Math.max(1, 10 * scale);
    ctx.strokeRect(x - boxW / 2, boxY, boxW, boxH);

    const lightColors = [
      countdownLightStage >= 1 ? '#ff3b30' : '#3a1a1d',
      countdownLightStage >= 2 ? '#ffb703' : '#3d2e14',
      countdownLightStage >= 3 ? '#2ec4b6' : '#14322f',
    ];
    const radius = Math.max(3, boxH * 0.34);
    for (let i = 0; i < 3; i++) {
      const lx = x + (i - 1) * (boxW * 0.28);
      const ly = boxY + boxH * 0.5;
      ctx.fillStyle = lightColors[i];
      ctx.beginPath();
      ctx.arc(lx, ly, radius, 0, Math.PI * 2);
      ctx.fill();
      if (
        (i === 0 && countdownLightStage >= 1) ||
        (i === 1 && countdownLightStage >= 2) ||
        (i === 2 && countdownLightStage >= 3)
      ) {
        const lg = ctx.createRadialGradient(lx, ly, radius * 0.2, lx, ly, radius * 2.1);
        lg.addColorStop(0, lightColors[i]);
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, radius * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawLanternArch(ctx, x, y, roadW, scale) {
  const spanW = roadW * 1.15;
  const topY = y - 1950 * scale;
  const postW = Math.max(2, 90 * scale);
  ctx.fillStyle = '#5e1914';
  ctx.fillRect(x - spanW, topY, postW, y - topY);
  ctx.fillRect(x + spanW - postW, topY, postW, y - topY);
  ctx.fillRect(x - spanW * 1.08, topY, spanW * 2.16, postW * 1.3);
  ctx.fillStyle = '#ffb703';
  const count = 7;
  for (let i = 0; i < count; i++) {
    const lx = x - spanW * 0.85 + (i / (count - 1)) * (spanW * 1.7);
    const ly = topY + postW * 1.9 + Math.sin((i / (count - 1)) * Math.PI) * 140 * scale;
    ctx.beginPath();
    ctx.arc(lx, ly, Math.max(2, 65 * scale), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItemBox(ctx, x, y, scale, phase) {
  const bob = Math.sin(phase) * 65 * scale;
  const size = Math.max(8, 225 * scale);
  const cx = x;
  const cy = y - 280 * scale + bob;

  const glow = ctx.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 1.45);
  glow.addColorStop(0, 'rgba(255, 214, 102, 0.72)');
  glow.addColorStop(0.6, 'rgba(255, 136, 17, 0.25)');
  glow.addColorStop(1, 'rgba(255, 136, 17, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(phase * 0.6) * 0.22);

  const boxGrad = ctx.createLinearGradient(-size * 0.5, -size * 0.5, size * 0.5, size * 0.5);
  boxGrad.addColorStop(0, '#ffe169');
  boxGrad.addColorStop(0.5, '#ff9f1c');
  boxGrad.addColorStop(1, '#e76f51');
  ctx.fillStyle = boxGrad;
  ctx.strokeStyle = '#fff8dc';
  ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.beginPath();
  ctx.roundRect(-size * 0.5, -size * 0.5, size, size, size * 0.18);
  ctx.fill();
  ctx.stroke();

  if (size > 12) {
    ctx.fillStyle = '#1d1e33';
    ctx.font = `900 ${Math.round(size * 0.64)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
  }
  ctx.restore();
}

function drawPuddle(ctx, x, y, scale) {
  const rx = Math.max(6, 360 * scale);
  const ry = Math.max(2, 95 * scale);
  const grad = ctx.createRadialGradient(x, y, rx * 0.15, x, y, rx);
  grad.addColorStop(0, '#72efdd');
  grad.addColorStop(0.55, '#5e60ce');
  grad.addColorStop(1, '#1d1135');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawKartSprite(ctx, kart, x, y, scale, time, targetScreenPos) {
  const w = 390 * scale;
  const h = 290 * scale;
  if (w < 6) return;

  ctx.save();
  ctx.translate(x, y);

  // Spin animation if hit by puddle.
  if (kart.spinTimer > 0) {
    ctx.rotate(kart.spinTimer * 14);
  } else if (kart.drifting) {
    ctx.rotate(kart.driftDir * 0.13);
  } else {
    ctx.rotate(kart.steer * 0.06);
  }

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.04, w * 0.54, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rear wheels.
  ctx.fillStyle = '#14161f';
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -h * 0.42, w * 0.19, h * 0.36, w * 0.05);
  ctx.roundRect(w * 0.31, -h * 0.42, w * 0.19, h * 0.36, w * 0.05);
  ctx.fill();

  // Tire tread highlights.
  ctx.fillStyle = '#33394d';
  const treadShift = ((kart.wheelPhase % 1) + 1) % 1;
  ctx.fillRect(-w * 0.48, -h * (0.38 - treadShift * 0.12), w * 0.15, h * 0.06);
  ctx.fillRect(w * 0.33, -h * (0.38 - treadShift * 0.12), w * 0.15, h * 0.06);

  // Front wheels.
  ctx.fillStyle = '#1a1d29';
  ctx.beginPath();
  ctx.roundRect(-w * 0.41, -h * 0.62, w * 0.14, h * 0.24, w * 0.04);
  ctx.roundRect(w * 0.27, -h * 0.62, w * 0.14, h * 0.24, w * 0.04);
  ctx.fill();

  // Main chassis & side pods.
  ctx.fillStyle = kart.body;
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.16);
  ctx.lineTo(-w * 0.28, -h * 0.62);
  ctx.lineTo(w * 0.28, -h * 0.62);
  ctx.lineTo(w * 0.34, -h * 0.16);
  ctx.closePath();
  ctx.fill();

  // Trim stripe & nose cone.
  ctx.fillStyle = kart.trim;
  ctx.fillRect(-w * 0.13, -h * 0.62, w * 0.26, h * 0.42);

  // Rear wing spoiler.
  ctx.fillStyle = '#161b33';
  ctx.fillRect(-w * 0.33, -h * 0.46, w * 0.66, h * 0.09);
  ctx.fillStyle = kart.trim;
  ctx.fillRect(-w * 0.35, -h * 0.48, w * 0.05, h * 0.13);
  ctx.fillRect(w * 0.3, -h * 0.48, w * 0.05, h * 0.13);

  // Twin exhausts.
  ctx.fillStyle = '#9aa5c4';
  ctx.fillRect(-w * 0.14, -h * 0.21, w * 0.08, h * 0.11);
  ctx.fillRect(w * 0.06, -h * 0.21, w * 0.08, h * 0.11);

  // Boost / kite exhaust flames.
  if (kart.boostTimer > 0 || kart.kiteTimer > 0 || kart.magnetTimer > 0) {
    const flicker = 0.85 + 0.3 * Math.sin(time * 38 + kart.id);
    const flameLen = h * 0.26 * flicker;
    for (const ex of [-w * 0.1, w * 0.1]) {
      const fGrad = ctx.createRadialGradient(ex, -h * 0.12, 2, ex, -h * 0.08, flameLen);
      fGrad.addColorStop(0, '#ffffff');
      fGrad.addColorStop(0.45, kart.kiteTimer > 0 ? '#ffb703' : '#48cae4');
      fGrad.addColorStop(1, 'rgba(255, 90, 0, 0)');
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.ellipse(ex, -h * 0.08, w * 0.075, flameLen, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Driver torso & helmet.
  const leanX = kart.steer * w * 0.055;
  ctx.fillStyle = kart.body;
  ctx.beginPath();
  ctx.roundRect(-w * 0.15 + leanX * 0.5, -h * 0.72, w * 0.3, h * 0.28, w * 0.08);
  ctx.fill();

  ctx.fillStyle = kart.helmet;
  ctx.beginPath();
  ctx.arc(leanX, -h * 0.82, w * 0.145, 0, Math.PI * 2);
  ctx.fill();

  // Visor & helmet stripe.
  ctx.fillStyle = kart.visor;
  ctx.fillRect(leanX - w * 0.11, -h * 0.86, w * 0.22, h * 0.07);
  ctx.fillStyle = kart.trim;
  ctx.fillRect(leanX - w * 0.03, -h * 0.96, w * 0.06, h * 0.11);

  // Number plate on rear wing.
  if (w > 42) {
    ctx.fillStyle = '#0e1326';
    ctx.fillRect(-w * 0.08, -h * 0.38, w * 0.16, h * 0.17);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(8, Math.round(h * 0.14))}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(kart.number), 0, -h * 0.295);
  }

  // Drift sparks.
  if (kart.drifting) {
    const sparkColors = ['#ffd166', '#ffb703', '#48cae4', '#ff4dff'];
    const sc = sparkColors[kart.driftStage] || '#ffd166';
    for (let s = 0; s < 7; s++) {
      const side = kart.driftDir >= 0 ? -1 : 1;
      const spread = s * w * 0.075;
      const sx = side * (w * 0.36 + spread);
      const sy = -h * 0.08 - ((s * 17 + time * 180) % 28) * (scale * 1.4);
      ctx.fillStyle = sc;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2.5, w * 0.042), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tailwind kite ribbons streaming overhead.
  if (kart.kiteTimer > 0) {
    const kiteY = -h * 1.25;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = Math.max(2, w * 0.024);
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.72);
    ctx.lineTo(Math.sin(time * 9) * w * 0.12, kiteY);
    ctx.stroke();

    ctx.fillStyle = '#ff5d47';
    ctx.beginPath();
    ctx.moveTo(0, kiteY - h * 0.22);
    ctx.lineTo(w * 0.26, kiteY);
    ctx.lineTo(0, kiteY + h * 0.18);
    ctx.lineTo(-w * 0.26, kiteY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff3b0';
    ctx.stroke();
  }

  // Bubble shield dome.
  if (kart.shieldTimer > 0) {
    const shieldR = w * 0.62;
    const sGrad = ctx.createRadialGradient(-w * 0.12, -h * 0.62, shieldR * 0.15, 0, -h * 0.5, shieldR);
    sGrad.addColorStop(0, 'rgba(202, 240, 248, 0.08)');
    sGrad.addColorStop(0.75, 'rgba(72, 202, 228, 0.25)');
    sGrad.addColorStop(1, 'rgba(144, 224, 239, 0.75)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(0, -h * 0.5, shieldR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(202, 240, 248, 0.85)';
    ctx.lineWidth = Math.max(1.5, w * 0.02);
    ctx.stroke();
  }

  // Magnet lantern floating orb.
  if (kart.magnetTimer > 0) {
    const orbY = -h * 1.15;
    const mg = ctx.createRadialGradient(0, orbY, 2, 0, orbY, w * 0.25);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.45, '#ffd166');
    mg.addColorStop(1, 'rgba(255, 158, 0, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, orbY, w * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Magnet tether beam from player to target kart in screen space.
  if (kart.magnetTimer > 0 && targetScreenPos) {
    ctx.save();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff9e00';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(x, y - h * 1.12);
    const midX = (x + targetScreenPos.x) * 0.5 + Math.sin(time * 24) * 18;
    const midY = (y - h * 1.12 + targetScreenPos.y) * 0.5 - 24;
    ctx.quadraticCurveTo(midX, midY, targetScreenPos.x, targetScreenPos.y);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderScene(ctx, state) {
  const { track, karts, itemBoxes, puddles, particles, raceTime, countdownStage } = state;
  const player = karts.find((k) => k.isPlayer) || karts[0];
  const segments = track.segments;
  const totalSegments = segments.length;

  const cameraZ = ((player.z - SEGMENT_LENGTH * CAMERA_Z_OFFSET) % track.totalLength + track.totalLength) % track.totalLength;
  const baseSegment = track.getSegment(cameraZ);
  const basePercent = (cameraZ % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSeg = track.getSegment(player.z);
  const playerPercent = (player.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPercent;

  const skyOffset = -baseSegment.index * 0.015 - player.x * 0.15;
  drawBackground(ctx, skyOffset, playerY, raceTime);

  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  let maxY = CANVAS_HEIGHT;

  const visibleSegments = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segIdx = (baseSegment.index + n) % totalSegments;
    const seg = segments[segIdx];
    const looped = segIdx < baseSegment.index;
    const camZOffset = looped ? track.totalLength : 0;

    seg.clip = maxY;

    projectPoint(seg.p1, player.x * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, cameraZ - camZOffset, CANVAS_WIDTH, CANVAS_HEIGHT, ROAD_WIDTH);
    projectPoint(seg.p2, player.x * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, cameraZ - camZOffset, CANVAS_WIDTH, CANVAS_HEIGHT, ROAD_WIDTH);

    x += dx;
    dx += seg.curve;

    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      visibleSegments.push(seg);
      continue;
    }

    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;

    // Grass across full viewport width.
    ctx.fillStyle = seg.color.grass;
    ctx.fillRect(0, p2.y, CANVAS_WIDTH, p1.y - p2.y + 1);

    // Rumble strips.
    drawQuad(ctx, p1.x, p1.y, p1.w * 1.15, p2.x, p2.y, p2.w * 1.15, seg.color.rumble);

    // Road asphalt.
    const isFinishBand = segIdx === 0 || segIdx === 1;
    drawQuad(ctx, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, seg.color.road);

    if (isFinishBand) {
      const tiles = 10;
      for (let t = 0; t < tiles; t++) {
        const frac1 = -1 + (t / tiles) * 2;
        const frac2 = -1 + ((t + 1) / tiles) * 2;
        const centerFrac = (frac1 + frac2) / 2;
        const halfFrac = (frac2 - frac1) / 2;
        const col = (t + segIdx) % 2 === 0 ? '#f8f9fa' : '#141728';
        drawQuad(
          ctx,
          p1.x + p1.w * centerFrac,
          p1.y,
          p1.w * halfFrac,
          p2.x + p2.w * centerFrac,
          p2.y,
          p2.w * halfFrac,
          col
        );
      }
    } else if (seg.color.lane) {
      const laneW1 = p1.w * 0.024;
      const laneW2 = p2.w * 0.024;
      drawQuad(ctx, p1.x - p1.w * 0.34, p1.y, laneW1, p2.x - p2.w * 0.34, p2.y, laneW2, seg.color.lane);
      drawQuad(ctx, p1.x + p1.w * 0.34, p1.y, laneW1, p2.x + p2.w * 0.34, p2.y, laneW2, seg.color.lane);
    }

    // Crisp outer shoulder lines.
    drawQuad(ctx, p1.x - p1.w * 0.96, p1.y, p1.w * 0.025, p2.x - p2.w * 0.96, p2.y, p2.w * 0.025, '#f1ebd8');
    drawQuad(ctx, p1.x + p1.w * 0.96, p1.y, p1.w * 0.025, p2.x + p2.w * 0.96, p2.y, p2.w * 0.025, '#f1ebd8');

    // Starting grid box lines behind finish line.
    if (segIdx >= totalSegments - 14 && segIdx % 2 === 0) {
      const boxCol = segIdx % 4 === 0 ? -0.34 : 0.34;
      drawQuad(
        ctx,
        p1.x + p1.w * boxCol,
        p1.y,
        p1.w * 0.14,
        p2.x + p2.w * boxCol,
        p2.y,
        p2.w * 0.14,
        'rgba(255, 225, 130, 0.25)'
      );
    }

    maxY = p2.y;
    visibleSegments.push(seg);
  }

  // Group dynamic objects onto their segment index for painter's order back-to-front.
  const segObjects = new Map();
  const addSegObj = (idx, obj) => {
    let list = segObjects.get(idx);
    if (!list) {
      list = [];
      segObjects.set(idx, list);
    }
    list.push(obj);
  };

  for (const box of itemBoxes) {
    if (box.cooldown <= 0 || box.forceVisible) {
      const idx = Math.floor(box.z / SEGMENT_LENGTH) % totalSegments;
      addSegObj(idx, { kind: 'box', data: box });
    }
  }
  for (const puddle of puddles) {
    const idx = Math.floor(puddle.z / SEGMENT_LENGTH) % totalSegments;
    addSegObj(idx, { kind: 'puddle', data: puddle });
  }
  for (const kart of karts) {
    const idx = Math.floor(kart.z / SEGMENT_LENGTH) % totalSegments;
    addSegObj(idx, { kind: 'kart', data: kart });
  }

  const screenPosByKartId = new Map();

  for (let n = visibleSegments.length - 1; n >= 0; n--) {
    const seg = visibleSegments[n];
    const p1 = seg.p1.screen;
    if (seg.p1.camera.z <= CAMERA_DEPTH) continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, CANVAS_WIDTH, seg.clip);
    ctx.clip();

    for (const prop of seg.props) {
      const sx = p1.x + p1.w * prop.offset;
      const sScale = p1.scale * (CANVAS_WIDTH / 2);
      if (prop.type === 'lantern') {
        drawLanternProp(ctx, sx, p1.y, sScale, raceTime * 2.2 + prop.phase);
      } else if (prop.type === 'pine') {
        drawPineProp(ctx, sx, p1.y, sScale);
      } else if (prop.type === 'arch') {
        drawLanternArch(ctx, p1.x, p1.y, p1.w, sScale);
      } else if (prop.type === 'gantry') {
        drawFinishGantry(ctx, p1.x, p1.y, p1.w, sScale, countdownStage);
      }
    }

    const objects = segObjects.get(seg.index);
    if (objects) {
      objects.sort((a, b) => (a.kind === 'puddle' ? -1 : b.kind === 'puddle' ? 1 : 0));
      for (const obj of objects) {
        const objScale = p1.scale * (CANVAS_WIDTH / 2);
        if (obj.kind === 'puddle') {
          drawPuddle(ctx, p1.x + p1.w * obj.data.x, p1.y, objScale);
        } else if (obj.kind === 'box') {
          drawItemBox(ctx, p1.x + p1.w * obj.data.x, p1.y, objScale, obj.data.phase);
        } else if (obj.kind === 'kart') {
          const kart = obj.data;
          const kPct = (kart.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
          const kx = p1.x + (seg.p2.screen.x - p1.x) * kPct + (p1.w + (seg.p2.screen.w - p1.w) * kPct) * kart.x;
          const ky = p1.y + (seg.p2.screen.y - p1.y) * kPct;
          const kScale = (p1.scale + (seg.p2.screen.scale - p1.scale) * kPct) * (CANVAS_WIDTH / 2);
          screenPosByKartId.set(kart.id, { x: kx, y: ky - 140 * kScale });
          const targetPos = kart.magnetTargetId !== null ? screenPosByKartId.get(kart.magnetTargetId) : null;
          drawKartSprite(ctx, kart, kx, ky, kScale, raceTime, targetPos);
        }
      }
    }
    ctx.restore();
  }

  // Subtle warm headlight beams cast onto the night asphalt ahead of the player kart.
  const headGrad = ctx.createLinearGradient(0, CANVAS_HEIGHT * 0.78, 0, CANVAS_HEIGHT * 0.5);
  headGrad.addColorStop(0, 'rgba(255, 240, 190, 0.16)');
  headGrad.addColorStop(1, 'rgba(255, 240, 190, 0)');
  ctx.fillStyle = headGrad;
  const hx = CANVAS_WIDTH / 2 + player.steer * 36;
  ctx.beginPath();
  ctx.moveTo(CANVAS_WIDTH / 2 - 48, CANVAS_HEIGHT * 0.78);
  ctx.lineTo(hx - 230, CANVAS_HEIGHT * 0.5);
  ctx.lineTo(hx + 230, CANVAS_HEIGHT * 0.5);
  ctx.lineTo(CANVAS_WIDTH / 2 + 48, CANVAS_HEIGHT * 0.78);
  ctx.closePath();
  ctx.fill();

  // Draw floating pickup sparkle particles near player.
  for (const pt of particles) {
    const dz = signedWrappedDist(pt.z, cameraZ, track.totalLength);
    if (dz <= 80) continue;
    const scale = CAMERA_DEPTH / dz;
    const px = CANVAS_WIDTH / 2 + scale * (pt.x * ROAD_WIDTH - player.x * ROAD_WIDTH) * (CANVAS_WIDTH / 2);
    const py = CANVAS_HEIGHT / 2 - scale * (-CAMERA_HEIGHT + pt.vy * 140) * (CANVAS_HEIGHT / 2);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2, pt.size * 2.2 * scale * (CANVAS_WIDTH / 2)), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Speed lines when boosting or drifting fast.
  if (player.boostTimer > 0 || player.kiteTimer > 0 || player.magnetTimer > 0) {
    ctx.save();
    ctx.strokeStyle = player.kiteTimer > 0 ? 'rgba(255, 209, 102, 0.36)' : 'rgba(144, 224, 239, 0.32)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + 0.14;
      const r1 = 310 + ((i * 53 + Math.floor(raceTime * 420)) % 90);
      const r2 = r1 + 145;
      ctx.beginPath();
      ctx.moveTo(CANVAS_WIDTH / 2 + Math.cos(angle) * r1, CANVAS_HEIGHT * 0.56 + Math.sin(angle) * r1 * 0.55);
      ctx.lineTo(CANVAS_WIDTH / 2 + Math.cos(angle) * r2, CANVAS_HEIGHT * 0.56 + Math.sin(angle) * r2 * 0.55);
      ctx.stroke();
    }
    ctx.restore();
  }
}
