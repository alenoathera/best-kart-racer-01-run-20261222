import { CANVAS_HEIGHT, CANVAS_WIDTH, ITEM_INFO, ITEM_TYPES, PHYSICS, TOTAL_LAPS } from './config.js';
import { TOUCH_BUTTONS } from './input.js';

export function ordinalSuffix(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return `${n}th`;
}

export function formatRaceTime(sec) {
  const safe = Math.max(0, sec || 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const cs = Math.floor((safe * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function drawItemIcon(ctx, itemType, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  if (itemType === ITEM_TYPES.KITE) {
    ctx.fillStyle = '#ff5d47';
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.44);
    ctx.lineTo(size * 0.38, -size * 0.05);
    ctx.lineTo(0, size * 0.36);
    ctx.lineTo(-size * 0.38, -size * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.36);
    ctx.quadraticCurveTo(size * 0.16, size * 0.48, -size * 0.08, size * 0.54);
    ctx.stroke();
  } else if (itemType === ITEM_TYPES.SHIELD) {
    ctx.fillStyle = 'rgba(72, 202, 228, 0.35)';
    ctx.strokeStyle = '#90e0ef';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#caf0f8';
    ctx.beginPath();
    ctx.arc(-size * 0.14, -size * 0.14, size * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (itemType === ITEM_TYPES.MAGNET) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = size * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -size * 0.05, size * 0.28, Math.PI, 0, false);
    ctx.lineTo(size * 0.28, size * 0.26);
    ctx.moveTo(-size * 0.28, -size * 0.05);
    ctx.lineTo(-size * 0.28, size * 0.26);
    ctx.stroke();
    ctx.fillStyle = '#ff5d47';
    ctx.fillRect(-size * 0.36, size * 0.18, size * 0.16, size * 0.14);
    ctx.fillRect(size * 0.2, size * 0.18, size * 0.16, size * 0.14);
  } else if (itemType === ITEM_TYPES.PUDDLE) {
    ctx.fillStyle = '#72efdd';
    ctx.strokeStyle = '#9b5de5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, size * 0.06, size * 0.38, size * 0.22, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawMinimap(ctx, state) {
  const { track, karts } = state;
  const boxX = CANVAS_WIDTH - 208;
  const boxY = 20;
  const boxW = 186;
  const boxH = 178;

  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 34, 0.78)';
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 16);
  ctx.fill();
  ctx.stroke();

  const cx = boxX + boxW / 2;
  const cy = boxY + boxH / 2 + 6;
  const scale = 128;

  ctx.strokeStyle = 'rgba(232, 226, 208, 0.35)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  track.minimap.forEach((pt, idx) => {
    const px = cx + pt.x * scale;
    const py = cy + pt.y * scale;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Finish line tick on minimap.
  const fin = track.minimap[0];
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(cx + fin.x * scale - 6, cy + fin.y * scale - 3, 12, 6);

  // Rivals then player dot on top.
  for (const kart of karts) {
    if (kart.isPlayer) continue;
    const pos = track.getMinimapPos(kart.z);
    ctx.fillStyle = kart.body;
    ctx.beginPath();
    ctx.arc(cx + pos.x * scale, cy + pos.y * scale, 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const player = karts.find((k) => k.isPlayer) || karts[0];
  const pPos = track.getMinimapPos(player.z);
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx + pPos.x * scale, cy + pPos.y * scale, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSpeedometer(ctx, player) {
  const cx = CANVAS_WIDTH - 90;
  const cy = CANVAS_HEIGHT - 166;
  const r = 64;
  const speedRatio = Math.min(1.4, player.speed / PHYSICS.maxSpeed);
  const kmh = Math.round(speedRatio * 145);

  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 34, 0.84)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Arc gauge.
  const startA = Math.PI * 0.78;
  const endA = Math.PI * 2.22;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 11, startA, endA);
  ctx.stroke();

  const fillA = startA + Math.min(1, speedRatio / 1.3) * (endA - startA);
  ctx.strokeStyle = player.kiteTimer > 0 || player.boostTimer > 0 ? '#ffb703' : '#48cae4';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 11, startA, fillA);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kmh), cx, cy - 4);

  ctx.fillStyle = '#ffd166';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText('KM/H', cx, cy + 23);

  // Drift charge meter arc when drifting.
  if (player.drifting) {
    const barW = 112;
    const barH = 12;
    const bx = cx - barW / 2;
    const by = cy - r - 24;
    ctx.fillStyle = 'rgba(10, 14, 34, 0.88)';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 6);
    ctx.fill();
    const fillFrac = Math.min(1, player.driftCharge / 1.75);
    const stageCols = ['#ffd166', '#ffb703', '#48cae4', '#ff4dff'];
    ctx.fillStyle = stageCols[player.driftStage] || '#ffd166';
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, Math.max(6, (barW - 4) * fillFrac), barH - 4, 4);
    ctx.fill();
  }
  ctx.restore();
}

function drawTouchControls(ctx, input) {
  const drive = input ? input.touchState : {};
  ctx.save();
  for (const btn of TOUCH_BUTTONS) {
    const active = Boolean(drive[btn.id]);
    ctx.fillStyle = active ? 'rgba(255, 183, 3, 0.45)' : 'rgba(14, 19, 44, 0.62)';
    ctx.strokeStyle = active ? '#ffd166' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8f5ec';
    ctx.font = '800 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2);
  }
  ctx.restore();
}

export function renderHud(ctx, state, input) {
  const player = state.karts.find((k) => k.isPlayer) || state.karts[0];

  if (state.phase === 'title') {
    drawTitleOverlay(ctx);
    return;
  }
  if (state.phase === 'finished') {
    drawFinishOverlay(ctx, state);
    return;
  }

  // Top-left high-contrast race status card (Rank + Lap + Time).
  ctx.save();
  ctx.fillStyle = 'rgba(10, 14, 34, 0.84)';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, 20, 292, 126, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = player.rank === 1 ? '#ffd166' : '#ffffff';
  ctx.font = '900 58px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(ordinalSuffix(player.rank), 38, 28);

  const lapShown = Math.min(TOTAL_LAPS, Math.max(1, player.lap));
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Trebuchet MS", sans-serif';
  ctx.fillText(`LAP ${lapShown}/${TOTAL_LAPS}`, 152, 36);

  ctx.fillStyle = '#90e0ef';
  ctx.font = '800 24px "Courier New", monospace';
  ctx.fillText(formatRaceTime(state.raceTime), 152, 78);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillText('[P] PAUSE   [M] MUTE   [R] RESTART', 38, 118);
  ctx.restore();

  // Top-center held/active item card (hidden during grid countdown so start gantry shines cleanly).
  const activeItemType =
    player.heldItem ||
    (player.kiteTimer > 0 ? ITEM_TYPES.KITE :
      player.magnetTimer > 0 ? ITEM_TYPES.MAGNET :
      player.shieldTimer > 0 ? ITEM_TYPES.SHIELD : null);

  if (state.phase !== 'countdown' || activeItemType) {
    ctx.save();
    const slotW = 282;
    const slotH = 96;
    const slotX = CANVAS_WIDTH / 2 - slotW / 2;
    const slotY = 20;
    ctx.fillStyle = 'rgba(10, 14, 34, 0.86)';
    ctx.strokeStyle = activeItemType ? ITEM_INFO[activeItemType].color : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(slotX, slotY, slotW, slotH, 16);
    ctx.fill();
    ctx.stroke();

    if (activeItemType) {
      const info = ITEM_INFO[activeItemType];
      drawItemIcon(ctx, activeItemType, slotX + 48, slotY + 48, 56);
      ctx.fillStyle = info.color;
      ctx.font = '900 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.name, slotX + 90, slotY + 35);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px "Trebuchet MS", sans-serif';
      const subText = player.heldItem ? 'SPACE / CLICK TO USE' : 'ACTIVE NOW!';
      ctx.fillText(subText, slotX + 90, slotY + 62);
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '800 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NO ITEM HELD', CANVAS_WIDTH / 2, slotY + slotH / 2);
    }
    ctx.restore();
  }

  drawMinimap(ctx, state);
  drawSpeedometer(ctx, player);
  drawTouchControls(ctx, input);

  // Center banner (countdown, drift boost, final lap, item alert).
  if (state.banner && state.banner.timer > 0) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 50px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(8, 12, 30, 0.92)';
    ctx.strokeText(state.banner.text, CANVAS_WIDTH / 2, 198);
    ctx.fillStyle = state.banner.color || '#ffd166';
    ctx.fillText(state.banner.text, CANVAS_WIDTH / 2, 198);
    ctx.restore();
  }

  if (state.phase === 'paused') {
    drawPauseOverlay(ctx);
  }
}

function drawTitleOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 26, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const cardW = 780;
  const cardH = 510;
  const cardX = (CANVAS_WIDTH - cardW) / 2;
  const cardY = (CANVAS_HEIGHT - cardH) / 2;

  ctx.fillStyle = 'rgba(13, 18, 44, 0.95)';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 48px "Trebuchet MS", sans-serif';
  ctx.fillText('LANTERN LOOP GRAND PRIX', CANVAS_WIDTH / 2, cardY + 68);

  ctx.fillStyle = '#90e0ef';
  ctx.font = '700 20px "Trebuchet MS", sans-serif';
  ctx.fillText('3-Lap Night Circuit Over Moonlit Hills', CANVAS_WIDTH / 2, cardY + 112);

  // Controls panel.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.roundRect(cardX + 44, cardY + 145, 330, 228, 14);
  ctx.roundRect(cardX + 406, cardY + 145, 330, 228, 14);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb703';
  ctx.font = '900 18px "Trebuchet MS", sans-serif';
  ctx.fillText('CONTROLS', cardX + 66, cardY + 178);

  const controls = [
    'Arrows / WASD : Drive & Steer',
    'Shift (hold)  : Drift + Mini-Boost',
    'Space / Click : Use Held Item',
    'P / Esc       : Pause Race',
    'R / M         : Restart / Mute',
  ];
  ctx.fillStyle = '#f8f5ec';
  ctx.font = '700 16px "Courier New", monospace';
  controls.forEach((line, i) => {
    ctx.fillText(line, cardX + 64, cardY + 214 + i * 31);
  });

  ctx.fillStyle = '#ffb703';
  ctx.font = '900 18px "Trebuchet MS", sans-serif';
  ctx.fillText('LANTERN ITEMS', cardX + 428, cardY + 178);

  const items = [
    'Tailwind Kite  : Speed Surge',
    'Bubble Shield  : Blocks 1 Slow',
    'Magnet Lantern : Pulls Ahead',
    'Puddle Slick   : Trap Behind',
  ];
  ctx.fillStyle = '#f8f5ec';
  ctx.font = '700 16px "Courier New", monospace';
  items.forEach((line, i) => {
    ctx.fillText(line, cardX + 428, cardY + 214 + i * 36);
  });

  // Start button.
  const btnW = 360;
  const btnH = 66;
  const btnX = CANVAS_WIDTH / 2 - btnW / 2;
  const btnY = cardY + 406;
  ctx.fillStyle = '#ff9f1c';
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#11162c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.fillText('START RACE  [ENTER / CLICK]', CANVAS_WIDTH / 2, btnY + btnH / 2);
  ctx.restore();
}

function drawPauseOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 10, 26, 0.68)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 56px "Trebuchet MS", sans-serif';
  ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Trebuchet MS", sans-serif';
  ctx.fillText('Press P / Esc to Resume  |  R to Restart', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 32);
  ctx.restore();
}

function drawFinishOverlay(ctx, state) {
  const player = state.karts.find((k) => k.isPlayer) || state.karts[0];
  const standings = state.standings || [...state.karts].sort((a, b) => a.rank - b.rank);

  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 24, 0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const cardW = 790;
  const cardH = 540;
  const cardX = (CANVAS_WIDTH - cardW) / 2;
  const cardY = (CANVAS_HEIGHT - cardH) / 2;

  ctx.fillStyle = 'rgba(12, 18, 44, 0.95)';
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 42px "Trebuchet MS", sans-serif';
  ctx.fillText(`RACE COMPLETE — ${ordinalSuffix(player.rank).toUpperCase()} PLACE!`, CANVAS_WIDTH / 2, cardY + 56);

  ctx.fillStyle = '#90e0ef';
  ctx.font = '800 24px "Courier New", monospace';
  const totalStr = formatRaceTime(player.finishTime ?? state.raceTime);
  const bestStr = formatRaceTime(player.bestLapTime ?? (state.raceTime / TOTAL_LAPS));
  ctx.fillText(`TOTAL TIME ${totalStr}   |   BEST LAP ${bestStr}`, CANVAS_WIDTH / 2, cardY + 102);

  // 8-kart standings table.
  standings.forEach((k, idx) => {
    const rowY = cardY + 134 + idx * 38;
    const isMe = k.isPlayer;
    ctx.fillStyle = isMe ? 'rgba(255, 209, 102, 0.22)' : 'rgba(255, 255, 255, 0.05)';
    ctx.beginPath();
    ctx.roundRect(cardX + 46, rowY, cardW - 92, 32, 8);
    ctx.fill();

    ctx.fillStyle = k.body;
    ctx.beginPath();
    ctx.arc(cardX + 76, rowY + 16, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isMe ? '#ffd166' : '#f8f5ec';
    ctx.font = `${isMe ? '900' : '700'} 18px "Trebuchet MS", sans-serif`;
    ctx.fillText(`${ordinalSuffix(idx + 1)}`, cardX + 98, rowY + 16);
    ctx.fillText(`#${k.number} ${k.name}`, cardX + 164, rowY + 16);

    ctx.textAlign = 'right';
    ctx.font = '700 18px "Courier New", monospace';
    const shownTime = k.finishTime ?? (state.raceTime + (idx - (player.rank - 1)) * 1.42);
    ctx.fillText(formatRaceTime(Math.max(10, shownTime)), cardX + cardW - 68, rowY + 16);
  });

  const btnW = 320;
  const btnH = 56;
  const btnX = CANVAS_WIDTH / 2 - btnW / 2;
  const btnY = cardY + cardH - 76;
  ctx.fillStyle = '#ff9f1c';
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#11162c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.fillText('RACE AGAIN  [R / CLICK]', CANVAS_WIDTH / 2, btnY + btnH / 2);
  ctx.restore();
}
