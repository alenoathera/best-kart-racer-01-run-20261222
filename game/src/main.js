import { SoundEngine } from './audio.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, PHYSICS } from './config.js';
import { renderHud } from './hud.js';
import { InputManager } from './input.js';
import { activateKartItem, createItemBoxes, createSeededRng, updateItemSystem } from './items.js';
import { createKarts, resolveKartCollisions, updateAiKart, updatePlayerKart, updateRankings } from './karts.js';
import { renderScene } from './render.js';
import { applyShotState } from './shots.js';
import { createTrack } from './track.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const sound = new SoundEngine();

function createInitialState(seed = 20261222) {
  const track = createTrack();
  const karts = createKarts(track, 7);
  const itemBoxes = createItemBoxes(track);
  return {
    track,
    karts,
    itemBoxes,
    puddles: [],
    particles: [],
    rng: createSeededRng(seed),
    sound,
    phase: 'title',
    raceTime: 0,
    countdownTimer: 3.0,
    countdownStage: 1,
    lastBeepStage: 0,
    banner: null,
    standings: null,
  };
}

let state = createInitialState();

function startRace() {
  sound.unlock();
  state = createInitialState();
  state.phase = 'countdown';
  state.countdownTimer = 3.0;
  state.countdownStage = 1;
  state.lastBeepStage = 1;
  state.banner = { text: 'READY... 3', color: '#ff5d47', timer: 1.0 };
  sound.playCountdown(false);
}

function restartRace() {
  startRace();
}

const input = new InputManager(canvas, (action, pt, btnId) => {
  if (action === 'start') {
    if (state.phase === 'title' || state.phase === 'finished') {
      startRace();
    }
    return;
  }
  if (action === 'restart') {
    if (state.phase !== 'title') {
      restartRace();
    }
    return;
  }
  if (action === 'mute') {
    sound.toggleMute();
    return;
  }
  if (action === 'pause') {
    if (state.phase === 'racing') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'racing';
    return;
  }
  if (action === 'useItem') {
    if (state.phase === 'racing') {
      const player = state.karts.find((k) => k.isPlayer);
      if (player) activateKartItem(state, player);
    }
    return;
  }
  if (action === 'pointer') {
    sound.unlock();
    if (state.phase === 'title') {
      startRace();
      return;
    }
    if (state.phase === 'finished') {
      restartRace();
      return;
    }
    if (state.phase === 'racing' && !btnId) {
      // Clicking the top-center item slot or canvas uses held item.
      if (pt && pt.y < 140 && pt.x > CANVAS_WIDTH / 2 - 140 && pt.x < CANVAS_WIDTH / 2 + 140) {
        const player = state.karts.find((k) => k.isPlayer);
        if (player) activateKartItem(state, player);
      }
    }
  }
});

function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }
}

function stepGame(dt) {
  if (state.banner && state.banner.timer > 0) {
    state.banner.timer = Math.max(0, state.banner.timer - dt);
  }

  if (state.phase === 'title' || state.phase === 'paused') {
    sound.updateEngine(0, false, false);
    return;
  }

  if (state.phase === 'countdown') {
    state.countdownTimer -= dt;
    const stage = state.countdownTimer > 2.0 ? 1 : state.countdownTimer > 1.0 ? 2 : state.countdownTimer > 0 ? 3 : 4;
    state.countdownStage = stage;
    if (stage !== state.lastBeepStage) {
      state.lastBeepStage = stage;
      if (stage === 2) {
        state.banner = { text: 'SET... 2', color: '#ffb703', timer: 1.0 };
        sound.playCountdown(false);
      } else if (stage === 3) {
        state.banner = { text: 'READY... 1', color: '#ffd166', timer: 1.0 };
        sound.playCountdown(false);
      } else if (stage === 4) {
        state.phase = 'racing';
        state.countdownStage = 0;
        state.banner = { text: 'GO!', color: '#2ec4b6', timer: 1.1 };
        sound.playCountdown(true);
      }
    }
    sound.updateEngine(0.15, false, true);
    return;
  }

  const player = state.karts.find((k) => k.isPlayer) || state.karts[0];
  const drive = input.getDriveState();

  if (state.phase === 'racing') {
    state.raceTime += dt;
    updatePlayerKart(state, player, drive, dt);
    for (const kart of state.karts) {
      if (!kart.isPlayer) updateAiKart(state, kart, player, dt);
    }
    resolveKartCollisions(state);
    updateItemSystem(state, dt);
    updateParticles(state.particles, dt);
    state.standings = updateRankings(state.karts);
    sound.updateEngine(Math.min(1.2, player.speed / PHYSICS.maxSpeed), player.drifting, true);
  } else if (state.phase === 'finished') {
    updatePlayerKart(state, player, { throttle: 0, brake: 0, steer: 0, drift: false }, dt);
    for (const kart of state.karts) {
      if (!kart.isPlayer) updateAiKart(state, kart, player, dt);
    }
    updateParticles(state.particles, dt);
    sound.updateEngine(0, false, false);
  }
}

function drawFrame() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  renderScene(ctx, state);
  renderHud(ctx, state, input);
}

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');

if (shotParam && applyShotState(state, shotParam)) {
  drawFrame();
  window.__KART_SHOT_READY__ = shotParam;
} else {
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    stepGame(dt);
    drawFrame();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
