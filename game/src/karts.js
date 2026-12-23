import { DRIFT, KART_ROSTER, PHYSICS, SEGMENT_LENGTH, TOTAL_LAPS } from './config.js';
import { activateKartItem, findNearestAhead, signedWrappedDist } from './items.js';
import { wrapZ } from './track.js';

export function createKarts(track, playerGridRank = 7) {
  const total = track.totalLength;
  const order = [];
  for (let i = 1; i < KART_ROSTER.length; i++) {
    order.push(KART_ROSTER[i]);
  }
  order.splice(playerGridRank, 0, KART_ROSTER[0]);

  return order.map((meta, slot) => {
    const row = Math.floor(slot / 2);
    const side = slot % 2 === 0 ? -0.27 : 0.27;
    const stagger = (row % 2 === 0 ? -0.09 : 0.09);
    const col = side + stagger;
    const startOffset = -SEGMENT_LENGTH * (2.1 + row * 2.2);
    const z = wrapZ(startOffset, total);
    return {
      ...meta,
      slot,
      x: col,
      z,
      prevZ: z,
      speed: 0,
      steer: 0,
      lap: 0,
      lapStartTime: 0,
      bestLapTime: null,
      progress: startOffset,
      rank: slot + 1,
      finished: false,
      finishTime: null,
      drifting: false,
      driftDir: 0,
      driftCharge: 0,
      driftStage: 0,
      boostTimer: 0,
      kiteTimer: 0,
      shieldTimer: 0,
      magnetTimer: 0,
      magnetTargetId: null,
      slowTimer: 0,
      spinTimer: 0,
      bumpCooldown: 0,
      heldItem: null,
      aiTargetX: col,
      aiBaseSpeed: PHYSICS.maxSpeed * (0.87 + (7 - slot) * 0.015),
      aiItemTimer: 4 + slot * 0.9,
      wheelPhase: 0,
      pickupBurstTimer: 0,
    };
  });
}

function advanceLapAndProgress(state, kart, newZ) {
  const total = state.track.totalLength;
  const prevZ = kart.z;
  const wrappedNewZ = wrapZ(newZ, total);
  let delta = wrappedNewZ - prevZ;
  if (delta < -total / 2) {
    // Crossed finish line forward.
    delta += total;
    if (kart.lap === 0) {
      kart.lap = 1;
      kart.lapStartTime = state.raceTime;
    } else {
      const lapTime = state.raceTime - kart.lapStartTime;
      if (lapTime > 3 && (kart.bestLapTime === null || lapTime < kart.bestLapTime)) {
        kart.bestLapTime = lapTime;
      }
      kart.lapStartTime = state.raceTime;
      kart.lap += 1;
      if (kart.isPlayer) {
        if (kart.lap === TOTAL_LAPS) {
          state.sound.playCountdown(true);
          state.banner = { text: 'FINAL LAP!', color: '#ffd166', timer: 1.8 };
        } else if (kart.lap > TOTAL_LAPS) {
          finishKart(state, kart);
        } else {
          state.sound.playPickup();
          state.banner = { text: `LAP ${kart.lap}/${TOTAL_LAPS}`, color: '#ffffff', timer: 1.4 };
        }
      } else if (kart.lap > TOTAL_LAPS) {
        finishKart(state, kart);
      }
    }
  } else if (delta > total / 2) {
    delta -= total;
    if (kart.lap > 0) kart.lap -= 1;
  }

  kart.z = wrappedNewZ;
  kart.progress += delta;
}

function finishKart(state, kart) {
  if (kart.finished) return;
  kart.finished = true;
  kart.finishTime = state.raceTime;
  if (kart.isPlayer) {
    state.phase = 'finished';
    state.sound.playFinishJingle();
  }
}

export function updatePlayerKart(state, kart, input, dt) {
  if (kart.finished) {
    kart.speed = Math.max(PHYSICS.maxSpeed * 0.45, kart.speed - 2500 * dt);
    advanceLapAndProgress(state, kart, kart.z + kart.speed * dt);
    return;
  }

  tickKartTimers(kart, dt);
  const seg = state.track.getSegment(kart.z);
  const speedRatio = kart.speed / PHYSICS.maxSpeed;

  // Drift handling: hold Shift while steering at speed.
  if (input.drift && speedRatio > DRIFT.minSpeedRatio && (kart.drifting || input.steer !== 0)) {
    if (!kart.drifting) {
      kart.drifting = true;
      kart.driftDir = input.steer !== 0 ? Math.sign(input.steer) : 1;
      kart.driftCharge = 0;
      kart.driftStage = 0;
    }
    const steerMod = input.steer === kart.driftDir ? 1.28 : input.steer === -kart.driftDir ? 0.45 : 0.85;
    kart.x += kart.driftDir * DRIFT.steerBoost * steerMod * speedRatio * dt;
    kart.driftCharge += dt * (input.steer === kart.driftDir ? 1.18 : 0.9);
    kart.driftStage =
      kart.driftCharge >= DRIFT.stage3Time ? 3 :
      kart.driftCharge >= DRIFT.stage2Time ? 2 :
      kart.driftCharge >= DRIFT.stage1Time ? 1 : 0;
    kart.steer = kart.driftDir * (0.75 + 0.25 * steerMod);
  } else {
    if (kart.drifting) {
      if (kart.driftStage > 0) {
        const dur = DRIFT.boostDurations[kart.driftStage];
        kart.boostTimer = Math.max(kart.boostTimer, dur);
        kart.speed = Math.max(kart.speed, PHYSICS.maxSpeed * DRIFT.boostSpeedMult[kart.driftStage]);
        state.sound.playBoost();
        state.banner = { text: 'DRIFT BOOST!', color: '#ffb703', timer: 1.0 };
      }
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftStage = 0;
    }
    const steerAmount = input.steer * PHYSICS.steerSpeed * (0.35 + 0.65 * Math.min(1, speedRatio)) * dt;
    kart.x += steerAmount;
    kart.steer = input.steer;
  }

  // Centrifugal force on curves.
  kart.x -= speedRatio * speedRatio * seg.curve * PHYSICS.centrifugal * dt * 2.2;
  kart.x = Math.max(-2.1, Math.min(2.1, kart.x));

  // Acceleration, braking, off-road, and boost caps.
  let topSpeed = PHYSICS.maxSpeed;
  if (kart.kiteTimer > 0) {
    topSpeed *= 1.38;
  } else if (kart.magnetTimer > 0) {
    topSpeed *= 1.25;
  } else if (kart.boostTimer > 0) {
    topSpeed *= 1.28;
  }
  if (kart.slowTimer > 0) {
    topSpeed *= 0.65;
  }

  if (input.throttle > 0) {
    const accelBoost = kart.boostTimer > 0 || kart.kiteTimer > 0 ? 1.55 : 1.0;
    kart.speed += PHYSICS.accel * accelBoost * dt;
  } else if (input.brake > 0) {
    kart.speed += PHYSICS.braking * dt;
  } else {
    kart.speed += PHYSICS.coastDecel * dt;
  }

  const offRoad = Math.abs(kart.x) > PHYSICS.offRoadLimit;
  if (offRoad && kart.kiteTimer <= 0 && kart.shieldTimer <= 0 && kart.speed > PHYSICS.offRoadMaxSpeed) {
    kart.speed += PHYSICS.offRoadDecel * dt;
    if (kart.speed < PHYSICS.offRoadMaxSpeed) kart.speed = PHYSICS.offRoadMaxSpeed;
  }

  // Magnet pull subtly steers toward rival ahead.
  if (kart.magnetTimer > 0) {
    const target = findNearestAhead(state, kart);
    if (target) {
      kart.magnetTargetId = target.id;
      kart.x += Math.max(-0.9, Math.min(0.9, target.x - kart.x)) * 1.4 * dt;
      target.speed *= 1 - 0.08 * dt;
    }
  }

  kart.speed = Math.max(0, Math.min(topSpeed, kart.speed));
  kart.wheelPhase += kart.speed * dt * 0.012;
  advanceLapAndProgress(state, kart, kart.z + kart.speed * dt);
}

export function updateAiKart(state, kart, player, dt) {
  if (kart.finished) {
    kart.speed = Math.max(PHYSICS.maxSpeed * 0.4, kart.speed - 2200 * dt);
    advanceLapAndProgress(state, kart, kart.z + kart.speed * dt);
    return;
  }

  tickKartTimers(kart, dt);

  // Light rubber-banding relative to player progress so races stay competitive.
  const gap = player.progress - kart.progress;
  const rubber = Math.max(-0.07, Math.min(0.11, gap / (state.track.totalLength * 0.35)));
  let targetSpeed = kart.aiBaseSpeed * (1 + rubber);
  if (kart.kiteTimer > 0 || kart.boostTimer > 0) targetSpeed *= 1.24;
  if (kart.slowTimer > 0) targetSpeed *= 0.62;

  if (kart.speed < targetSpeed) {
    kart.speed = Math.min(targetSpeed, kart.speed + PHYSICS.accel * 0.88 * dt);
  } else {
    kart.speed = Math.max(targetSpeed, kart.speed - 4500 * dt);
  }

  // Smoothly weave along racing line and avoid puddles ahead when possible.
  const seg = state.track.getSegment(kart.z);
  const desiredLine = Math.max(-0.78, Math.min(0.78, -seg.curve * 0.16 + Math.sin(state.raceTime * 0.5 + kart.id * 1.7) * 0.25));
  kart.aiTargetX += (desiredLine - kart.aiTargetX) * Math.min(1, dt * 2.0);
  const dx = kart.aiTargetX - kart.x;
  kart.x += Math.max(-1.4 * dt, Math.min(1.4 * dt, dx * 2.2 * dt));
  kart.steer = Math.max(-1, Math.min(1, dx * 2.0));

  if (kart.heldItem) {
    kart.aiItemTimer -= dt;
    if (kart.aiItemTimer <= 0) {
      activateKartItem(state, kart);
      kart.aiItemTimer = 3.5 + state.rng() * 4.5;
    }
  }

  kart.wheelPhase += kart.speed * dt * 0.012;
  advanceLapAndProgress(state, kart, kart.z + kart.speed * dt);
}

export function resolveKartCollisions(state) {
  const { karts, track, sound } = state;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i];
      const b = karts[j];
      if (a.finished || b.finished) continue;
      const dz = Math.abs(signedWrappedDist(a.z, b.z, track.totalLength));
      const dx = a.x - b.x;
      if (dz < SEGMENT_LENGTH * 0.9 && Math.abs(dx) < 0.34) {
        const push = (0.35 - Math.abs(dx)) * 0.55;
        const dir = dx >= 0 ? 1 : -1;
        a.x = Math.max(-1.6, Math.min(1.6, a.x + dir * push));
        b.x = Math.max(-1.6, Math.min(1.6, b.x - dir * push));

        if (a.bumpCooldown <= 0 && b.bumpCooldown <= 0) {
          a.bumpCooldown = 0.4;
          b.bumpCooldown = 0.4;
          if (a.shieldTimer <= 0) a.speed *= PHYSICS.bumpSlowFactor;
          if (b.shieldTimer <= 0) b.speed *= PHYSICS.bumpSlowFactor;
          if (a.isPlayer || b.isPlayer) sound.playBump();
        }
      }
    }
  }
}

export function updateRankings(karts) {
  const sorted = [...karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, idx) => {
    k.rank = idx + 1;
  });
  return sorted;
}

function tickKartTimers(kart, dt) {
  if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);
  if (kart.kiteTimer > 0) kart.kiteTimer = Math.max(0, kart.kiteTimer - dt);
  if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
  if (kart.magnetTimer > 0) kart.magnetTimer = Math.max(0, kart.magnetTimer - dt);
  if (kart.slowTimer > 0) kart.slowTimer = Math.max(0, kart.slowTimer - dt);
  if (kart.spinTimer > 0) kart.spinTimer = Math.max(0, kart.spinTimer - dt);
  if (kart.bumpCooldown > 0) kart.bumpCooldown = Math.max(0, kart.bumpCooldown - dt);
  if (kart.pickupBurstTimer > 0) kart.pickupBurstTimer = Math.max(0, kart.pickupBurstTimer - dt);
}
