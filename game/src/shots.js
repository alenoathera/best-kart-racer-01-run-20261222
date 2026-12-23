import { ITEM_TYPES, PHYSICS, SEGMENT_LENGTH, TOTAL_LAPS } from './config.js';
import { spawnPickupBurst } from './items.js';
import { wrapZ } from './track.js';

export function applyShotState(state, shotName) {
  const { track, karts, itemBoxes } = state;
  const total = track.totalLength;
  const player = karts.find((k) => k.isPlayer) || karts[0];

  if (shotName === 'grid') {
    state.phase = 'countdown';
    state.raceTime = 0;
    state.countdownStage = 2;
    state.banner = { text: 'READY... 2', color: '#ffb703', timer: 1.5 };
    // Position all 8 karts neatly in a staggered 2x4 grid in view of the start gantry lights.
    karts.forEach((k, idx) => {
      const slot = k.isPlayer ? 7 : idx < 7 ? idx : idx - 1;
      const row = Math.floor(slot / 2);
      const side = slot % 2 === 0 ? -0.24 : 0.24;
      const stagger = row % 2 === 0 ? -0.06 : 0.06;
      k.x = k.isPlayer ? 0.14 : side + stagger;
      k.z = wrapZ(-SEGMENT_LENGTH * (2.2 + row * 2.2), total);
      k.speed = 0;
      k.lap = 1;
      k.rank = slot + 1;
      k.heldItem = null;
      k.drifting = false;
      k.boostTimer = 0;
      k.kiteTimer = 0;
      k.shieldTimer = 0;
      k.magnetTimer = 0;
    });
    return true;
  }

  if (shotName === 'cover') {
    state.phase = 'racing';
    state.raceTime = 104.26;
    state.countdownStage = 0;
    state.banner = null;

    // Player on Lap 3/3 in 1st place inside the sweeping final curve with checkered finish gantry ahead.
    const playerZ = total - SEGMENT_LENGTH * 26;
    player.z = playerZ;
    player.x = -0.18;
    player.speed = PHYSICS.maxSpeed * 1.12;
    player.steer = 0.65;
    player.lap = TOTAL_LAPS;
    player.rank = 1;
    player.progress = total * 2 + playerZ;
    player.heldItem = ITEM_TYPES.KITE;
    player.kiteTimer = 0;
    player.boostTimer = 0.8;

    // Floating item box right at the player's front-left being picked up, with crisp sparkle burst.
    itemBoxes.push({
      z: wrapZ(playerZ + SEGMENT_LENGTH * 3.1, total),
      x: -0.32,
      cooldown: 0,
      phase: 1.1,
      forceVisible: true,
    });
    spawnPickupBurst(state.particles, { x: -0.27, z: wrapZ(playerZ + SEGMENT_LENGTH * 2.8, total) }, 14, '#ffd166');

    // Rivals beside + ahead along the curve (ahead karts are on Lap 2 so player is genuinely 1st).
    const rivalConfigs = [
      { dz: 0.5, x: 0.48, lap: 3, progressOffset: -SEGMENT_LENGTH * 0.5, steer: 0.55 },
      { dz: 4.8, x: -0.56, lap: 2, progressOffset: -total * 0.25, steer: 0.5 },
      { dz: 7.4, x: 0.34, lap: 2, progressOffset: -total * 0.35, steer: 0.45 },
      { dz: 11.4, x: -0.18, lap: 2, progressOffset: -total * 0.45, steer: 0.25 },
      { dz: 15.8, x: 0.26, lap: 2, progressOffset: -total * 0.55, steer: 0.1 },
      { dz: -1.2, x: -0.66, lap: 3, progressOffset: -SEGMENT_LENGTH * 1.2, steer: 0.4 },
      { dz: -3.0, x: 0.2, lap: 3, progressOffset: -SEGMENT_LENGTH * 3.0, steer: 0.2 },
    ];
    let rIdx = 0;
    for (const k of karts) {
      if (k.isPlayer) continue;
      const cfg = rivalConfigs[rIdx++];
      k.z = wrapZ(playerZ + SEGMENT_LENGTH * cfg.dz, total);
      k.x = cfg.x;
      k.lap = cfg.lap;
      k.steer = cfg.steer;
      k.speed = PHYSICS.maxSpeed * 0.92;
      k.progress = player.progress + cfg.progressOffset;
      k.rank = rIdx + 1;
    }
    return true;
  }

  if (shotName === 'drift') {
    state.phase = 'racing';
    state.raceTime = 62.45;
    state.countdownStage = 0;
    state.banner = { text: 'DRIFT BOOST + MAGNET!', color: '#ffb703', timer: 1.5 };

    const playerZ = SEGMENT_LENGTH * 58;
    player.z = playerZ;
    player.x = 0.18;
    player.lap = 2;
    player.rank = 2;
    player.progress = total + playerZ;
    player.speed = PHYSICS.maxSpeed * 1.24;
    player.drifting = true;
    player.driftDir = 1;
    player.driftCharge = 1.8;
    player.driftStage = 3;
    player.boostTimer = 1.1;
    player.magnetTimer = 1.8;
    player.heldItem = null;

    // Nearest rival ahead pulled by Magnet Lantern tether beam.
    let targetRival = null;
    let rIdx = 0;
    const offsets = [
      { dz: 7.5, x: -0.26, progress: 1500 },
      { dz: 13.5, x: 0.35, progress: 2700 },
      { dz: -2.5, x: -0.45, progress: -500 },
      { dz: 19.0, x: -0.1, progress: 3800 },
      { dz: -7.0, x: 0.4, progress: -1400 },
      { dz: -11.0, x: -0.2, progress: -2200 },
      { dz: -15.0, x: 0.1, progress: -3000 },
    ];
    for (const k of karts) {
      if (k.isPlayer) continue;
      const cfg = offsets[rIdx++];
      k.z = wrapZ(playerZ + SEGMENT_LENGTH * cfg.dz, total);
      k.x = cfg.x;
      k.lap = 2;
      k.progress = player.progress + cfg.progress;
      k.speed = PHYSICS.maxSpeed * 0.94;
      if (!targetRival) targetRival = k;
    }
    player.magnetTargetId = targetRival ? targetRival.id : null;
    return true;
  }

  if (shotName === 'finish') {
    state.phase = 'finished';
    state.raceTime = 108.42;
    state.countdownStage = 0;
    state.banner = null;

    player.z = SEGMENT_LENGTH * 8;
    player.x = 0;
    player.lap = TOTAL_LAPS + 1;
    player.rank = 1;
    player.finished = true;
    player.finishTime = 108.42;
    player.bestLapTime = 34.81;

    let rank = 2;
    const finishTimes = [109.18, 110.05, 111.44, 112.79, 114.12, 115.65, 117.08];
    for (const k of karts) {
      if (k.isPlayer) continue;
      k.rank = rank;
      k.finished = true;
      k.finishTime = finishTimes[rank - 2];
      k.z = wrapZ(SEGMENT_LENGTH * (6 - rank), total);
      rank++;
    }
    state.standings = [...karts].sort((a, b) => a.rank - b.rank);
    return true;
  }

  return false;
}
