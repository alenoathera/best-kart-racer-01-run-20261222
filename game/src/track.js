import { COLORS, RUMBLE_SEGMENTS, SEGMENT_LENGTH } from './config.js';

function easeIn(a, b, percent) {
  return a + (b - a) * (percent * percent);
}

function easeInOut(a, b, percent) {
  return a + (b - a) * ((-Math.cos(percent * Math.PI) / 2) + 0.5);
}

function addSection(segments, enter, hold, leave, curve, hillDelta) {
  const startY = segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
  const endY = startY + hillDelta;
  const total = enter + hold + leave;
  for (let n = 0; n < total; n++) {
    let segCurve = 0;
    if (n < enter) {
      segCurve = easeIn(0, curve, n / Math.max(1, enter));
    } else if (n < enter + hold) {
      segCurve = curve;
    } else {
      segCurve = easeInOut(curve, 0, (n - enter - hold) / Math.max(1, leave));
    }

    const y1 = n === 0 ? startY : segments[segments.length - 1].p2.world.y;
    const y2 = easeInOut(startY, endY, (n + 1) / total);
    const index = segments.length;
    const group = Math.floor(index / RUMBLE_SEGMENTS) % 2;

    segments.push({
      index,
      curve: segCurve,
      p1: { world: { x: 0, y: y1, z: index * SEGMENT_LENGTH }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y2, z: (index + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
      color: {
        road: group ? COLORS.roadDark : COLORS.roadLight,
        grass: group ? COLORS.grassDark : COLORS.grassLight,
        rumble: group ? COLORS.rumbleDark : COLORS.rumbleLight,
        lane: group ? COLORS.laneLine : null,
      },
      props: [],
      clip: 0,
    });
  }
}

function buildMinimapPoints(segments) {
  // Integrate heading smoothly and adjust closure error so the minimap forms a seamless closed circuit.
  const raw = [];
  let x = 0;
  let z = 0;
  let heading = 0;
  const step = 1;
  for (let i = 0; i < segments.length; i++) {
    raw.push({ x, z, heading });
    heading += segments[i].curve * 0.0056;
    x += Math.sin(heading) * step;
    z -= Math.cos(heading) * step;
  }

  const endX = x;
  const endZ = z;
  const n = raw.length;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  const closed = raw.map((pt, i) => {
    const t = i / n;
    const cx = pt.x - endX * t;
    const cz = pt.z - endZ * t;
    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cz < minZ) minZ = cz;
    if (cz > maxZ) maxZ = cz;
    return { x: cx, z: cz };
  });

  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = 1 / Math.max(spanX, spanZ);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  return closed.map((pt) => ({
    x: (pt.x - cx) * scale,
    y: (pt.z - cz) * scale,
  }));
}

export function createTrack() {
  const segments = [];

  // Start/finish straight, sweeping lantern curves, rolling hills, and final curve back to gantry.
  addSection(segments, 0, 26, 8, 0, 0);
  addSection(segments, 14, 24, 14, 2.4, 2200);
  addSection(segments, 12, 16, 12, -1.6, -1200);
  addSection(segments, 10, 18, 10, 3.1, 1800);
  addSection(segments, 14, 22, 14, 2.6, -2400);
  addSection(segments, 10, 16, 10, -2.8, 1500);
  addSection(segments, 12, 22, 12, 1.9, -1100);
  addSection(segments, 14, 26, 14, 2.9, -800);
  addSection(segments, 8, 22, 6, 3.6, 0);
  addSection(segments, 0, 8, 0, 0, 0);

  // Snap final segment height cleanly back to 0 so the loop is continuous.
  const lastSeg = segments[segments.length - 1];
  const residualY = lastSeg.p2.world.y;
  if (Math.abs(residualY) > 1) {
    const fixStart = Math.max(0, segments.length - 36);
    const fixLen = segments.length - fixStart;
    for (let i = fixStart; i < segments.length; i++) {
      const t1 = (i - fixStart) / fixLen;
      const t2 = (i + 1 - fixStart) / fixLen;
      segments[i].p1.world.y -= residualY * t1;
      segments[i].p2.world.y -= residualY * t2;
    }
  }

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (i === 1) {
      seg.props.push({ type: 'gantry', offset: 0 });
    }
    if (i % 7 === 0) {
      seg.props.push({ type: 'lantern', offset: -1.32, side: -1, phase: i * 0.4 });
      seg.props.push({ type: 'lantern', offset: 1.32, side: 1, phase: i * 0.4 + 1.5 });
    }
    if (i % 14 === 5) {
      seg.props.push({ type: 'pine', offset: -2.05 });
      seg.props.push({ type: 'pine', offset: 2.05 });
    }
    if (i % 60 === 32 && i > 20 && i < segments.length - 30) {
      seg.props.push({ type: 'arch', offset: 0 });
    }
  }

  const totalLength = segments.length * SEGMENT_LENGTH;
  const minimap = buildMinimapPoints(segments);

  function getSegment(z) {
    const wrapped = ((z % totalLength) + totalLength) % totalLength;
    const idx = Math.floor(wrapped / SEGMENT_LENGTH);
    return segments[idx];
  }

  function getMinimapPos(z) {
    const wrapped = ((z % totalLength) + totalLength) % totalLength;
    const exact = (wrapped / totalLength) * minimap.length;
    const i0 = Math.floor(exact) % minimap.length;
    const i1 = (i0 + 1) % minimap.length;
    const frac = exact - Math.floor(exact);
    return {
      x: minimap[i0].x + (minimap[i1].x - minimap[i0].x) * frac,
      y: minimap[i0].y + (minimap[i1].y - minimap[i0].y) * frac,
    };
  }

  return {
    segments,
    totalLength,
    minimap,
    getSegment,
    getMinimapPos,
  };
}

export function wrapZ(z, totalLength) {
  return ((z % totalLength) + totalLength) % totalLength;
}
