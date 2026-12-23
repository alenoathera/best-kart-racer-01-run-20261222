import { ITEM_INFO, ITEM_TYPES, PHYSICS, SEGMENT_LENGTH } from './config.js';
import { wrapZ } from './track.js';

const ITEM_POOL = [
  ITEM_TYPES.KITE,
  ITEM_TYPES.SHIELD,
  ITEM_TYPES.MAGNET,
  ITEM_TYPES.PUDDLE,
];

export function createSeededRng(seed = 20261222) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createItemBoxes(track) {
  const boxes = [];
  const rowOffsets = [-0.62, -0.2, 0.22, 0.64];
  const segmentSpots = [42, 112, 186, 258, 326];

  for (const segIdx of segmentSpots) {
    if (segIdx >= track.segments.length) continue;
    for (const laneX of rowOffsets) {
      boxes.push({
        z: segIdx * SEGMENT_LENGTH,
        x: laneX,
        cooldown: 0,
        phase: (segIdx + laneX * 3) * 0.7,
      });
    }
  }
  return boxes;
}

export function updateItemSystem(state, dt) {
  const { track, karts, itemBoxes, puddles, particles, rng, sound } = state;

  for (const box of itemBoxes) {
    if (box.cooldown > 0) {
      box.cooldown = Math.max(0, box.cooldown - dt);
    }
    box.phase += dt * 3.1;
  }

  for (let i = puddles.length - 1; i >= 0; i--) {
    puddles[i].ttl -= dt;
    if (puddles[i].ttl <= 0) {
      puddles.splice(i, 1);
    }
  }

  // Check item box pickups by all karts.
  for (const kart of karts) {
    if (kart.finished) continue;
    for (const box of itemBoxes) {
      if (box.cooldown > 0) continue;
      const dz = Math.abs(signedWrappedDist(kart.z, box.z, track.totalLength));
      const dx = Math.abs(kart.x - box.x);
      if (dz < SEGMENT_LENGTH * 1.15 && dx < 0.26) {
        box.cooldown = 4.2;
        spawnPickupBurst(particles, kart, 14);
        if (!kart.heldItem) {
          const pick = ITEM_POOL[Math.floor(rng() * ITEM_POOL.length)];
          kart.heldItem = pick;
          if (kart.isPlayer) {
            sound.playPickup();
            state.banner = { text: `${ITEM_INFO[pick].name}!`, color: ITEM_INFO[pick].color, timer: 1.4 };
          }
        } else if (kart.isPlayer) {
          sound.playPickup();
        }
      }
    }

    // Check puddle slick hazards.
    for (let i = puddles.length - 1; i >= 0; i--) {
      const puddle = puddles[i];
      if (puddle.ownerId === kart.id && puddle.grace > 0) continue;
      const dz = Math.abs(signedWrappedDist(kart.z, puddle.z, track.totalLength));
      const dx = Math.abs(kart.x - puddle.x);
      if (dz < SEGMENT_LENGTH * 0.95 && dx < 0.25) {
        puddles.splice(i, 1);
        if (kart.shieldTimer > 0) {
          kart.shieldTimer = 0;
          spawnPickupBurst(particles, kart, 12, '#48cae4');
          if (kart.isPlayer) {
            sound.playShieldBlock();
            state.banner = { text: 'SHIELD BLOCKED SLICK!', color: '#48cae4', timer: 1.3 };
          }
        } else {
          kart.slowTimer = PHYSICS.puddleDuration;
          kart.spinTimer = 0.45;
          kart.speed *= PHYSICS.puddleSlowFactor;
          if (kart.isPlayer) {
            sound.playBump();
            state.banner = { text: 'PUDDLE SLICK!', color: '#72efdd', timer: 1.1 };
          }
        }
      }
    }
  }

  for (const puddle of puddles) {
    if (puddle.grace > 0) puddle.grace = Math.max(0, puddle.grace - dt);
  }
}

export function activateKartItem(state, kart) {
  if (!kart.heldItem || kart.finished) return false;
  const item = kart.heldItem;
  kart.heldItem = null;
  const info = ITEM_INFO[item];

  if (item === ITEM_TYPES.KITE) {
    kart.kiteTimer = info.duration;
    kart.boostTimer = Math.max(kart.boostTimer, info.duration);
    kart.speed = Math.max(kart.speed, PHYSICS.maxSpeed * 1.12);
    if (kart.isPlayer) {
      state.sound.playBoost();
      state.banner = { text: 'TAILWIND KITE!', color: info.color, timer: 1.4 };
    }
  } else if (item === ITEM_TYPES.SHIELD) {
    kart.shieldTimer = info.duration;
    if (kart.isPlayer) {
      state.sound.playPickup();
      state.banner = { text: 'BUBBLE SHIELD!', color: info.color, timer: 1.4 };
    }
  } else if (item === ITEM_TYPES.MAGNET) {
    kart.magnetTimer = info.duration;
    const target = findNearestAhead(state, kart);
    kart.magnetTargetId = target ? target.id : null;
    if (kart.isPlayer) {
      state.sound.playBoost();
      state.banner = { text: 'MAGNET LANTERN!', color: info.color, timer: 1.4 };
    }
  } else if (item === ITEM_TYPES.PUDDLE) {
    state.puddles.push({
      z: wrapZ(kart.z - SEGMENT_LENGTH * 2.2, state.track.totalLength),
      x: kart.x,
      ttl: info.duration,
      grace: 0.45,
      ownerId: kart.id,
    });
    if (kart.isPlayer) {
      state.sound.playShieldBlock();
      state.banner = { text: 'SLICK DROPPED!', color: info.color, timer: 1.1 };
    }
  }
  return true;
}

export function findNearestAhead(state, kart) {
  let best = null;
  let bestGap = Infinity;
  for (const other of state.karts) {
    if (other.id === kart.id || other.finished) continue;
    const gap = other.progress - kart.progress;
    if (gap > 0 && gap < bestGap) {
      bestGap = gap;
      best = other;
    }
  }
  if (!best) {
    // Fallback to nearest rival on track ahead by wrapped distance.
    for (const other of state.karts) {
      if (other.id === kart.id) continue;
      const dz = signedWrappedDist(other.z, kart.z, state.track.totalLength);
      if (dz > 0 && dz < bestGap) {
        bestGap = dz;
        best = other;
      }
    }
  }
  return best;
}

export function signedWrappedDist(a, b, totalLength) {
  let d = a - b;
  if (d > totalLength / 2) d -= totalLength;
  if (d < -totalLength / 2) d += totalLength;
  return d;
}

export function spawnPickupBurst(particles, kart, count = 12, color = '#ffd166') {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    particles.push({
      x: kart.x,
      z: kart.z,
      vx: Math.cos(angle) * 0.85,
      vy: 1.8 + (i % 3) * 0.6,
      life: 0.55,
      maxLife: 0.55,
      color,
      size: 6 + (i % 3) * 2,
    });
  }
}
