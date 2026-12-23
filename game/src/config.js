export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const TOTAL_LAPS = 3;
export const SEGMENT_LENGTH = 200;
export const RUMBLE_SEGMENTS = 3;
export const ROAD_WIDTH = 2000;
export const LANES = 3;
export const DRAW_DISTANCE = 230;
export const FOV_DEGREES = 100;
export const CAMERA_HEIGHT = 860;
export const CAMERA_Z_OFFSET = 4.45;
export const CAMERA_DEPTH = 1 / Math.tan(((FOV_DEGREES / 2) * Math.PI) / 180);

export const PHYSICS = {
  maxSpeed: 6800,
  accel: 4800,
  braking: -7600,
  coastDecel: -2100,
  offRoadLimit: 1.06,
  offRoadMaxSpeed: 3100,
  offRoadDecel: -5400,
  steerSpeed: 2.35,
  centrifugal: 0.34,
  bumpSlowFactor: 0.72,
  bumpDuration: 0.35,
  puddleSlowFactor: 0.45,
  puddleDuration: 1.25,
};

export const DRIFT = {
  minSpeedRatio: 0.42,
  steerBoost: 1.48,
  slideSlip: 0.24,
  stage1Time: 0.42,
  stage2Time: 1.05,
  stage3Time: 1.75,
  boostDurations: [0, 0.9, 1.45, 2.1],
  boostSpeedMult: [1, 1.22, 1.32, 1.42],
};

export const ITEM_TYPES = {
  KITE: 'kite',
  SHIELD: 'shield',
  MAGNET: 'magnet',
  PUDDLE: 'puddle',
};

export const ITEM_INFO = {
  [ITEM_TYPES.KITE]: {
    id: ITEM_TYPES.KITE,
    name: 'TAILWIND KITE',
    short: 'BOOST',
    color: '#ffb703',
    accent: '#ff5d47',
    duration: 2.6,
  },
  [ITEM_TYPES.SHIELD]: {
    id: ITEM_TYPES.SHIELD,
    name: 'BUBBLE SHIELD',
    short: 'GUARD',
    color: '#48cae4',
    accent: '#caf0f8',
    duration: 6.5,
  },
  [ITEM_TYPES.MAGNET]: {
    id: ITEM_TYPES.MAGNET,
    name: 'MAGNET LANTERN',
    short: 'PULL',
    color: '#ff9e00',
    accent: '#ffe169',
    duration: 2.4,
  },
  [ITEM_TYPES.PUDDLE]: {
    id: ITEM_TYPES.PUDDLE,
    name: 'PUDDLE SLICK',
    short: 'TRAP',
    color: '#72efdd',
    accent: '#7b2cbf',
    duration: 14.0,
  },
};

export const KART_ROSTER = [
  { id: 0, name: 'YOU (REI)', number: 1, body: '#e63946', trim: '#ffd166', helmet: '#ffffff', visor: '#1d3557', isPlayer: true },
  { id: 1, name: 'AKARI', number: 2, body: '#ff9f1c', trim: '#fff3b0', helmet: '#ffbf69', visor: '#22223b', isPlayer: false },
  { id: 2, name: 'KENJI', number: 3, body: '#2ec4b6', trim: '#cbf3f0', helmet: '#ffffff', visor: '#0b2545', isPlayer: false },
  { id: 3, name: 'SORA', number: 4, body: '#3a86ff', trim: '#bde0fe', helmet: '#f8f9fa', visor: '#14213d', isPlayer: false },
  { id: 4, name: 'HANA', number: 5, body: '#ff4d8d', trim: '#ffd6e7', helmet: '#fff0f6', visor: '#3c096c', isPlayer: false },
  { id: 5, name: 'TARO', number: 6, body: '#8ac926', trim: '#e9f5db', helmet: '#fcbf49', visor: '#1b4332', isPlayer: false },
  { id: 6, name: 'MIKA', number: 7, body: '#9b5de5', trim: '#e0aaff', helmet: '#f3d5ff', visor: '#240046', isPlayer: false },
  { id: 7, name: 'REN', number: 8, body: '#f77f00', trim: '#fcbf49', helmet: '#eae2b7', visor: '#003049', isPlayer: false },
];

export const COLORS = {
  skyTop: '#060a1d',
  skyMid: '#131b42',
  skyHorizon: '#2a275c',
  moon: '#fff4d2',
  roadLight: '#282d46',
  roadDark: '#20243a',
  grassLight: '#10242c',
  grassDark: '#0b1b22',
  rumbleLight: '#f4a261',
  rumbleDark: '#c93b2b',
  laneLine: '#e8e2d0',
};
