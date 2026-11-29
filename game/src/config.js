// Ember Clash — fighters, arenas and tuning. One job: the numbers and
// descriptions every other module reads, so a balance change lives here.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 600;
export const STAGE_LEFT = 90;
export const STAGE_RIGHT = 1190;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_METER_COST = 50;
export const STEP = 1 / 60;

// Four original fighters. Each has a silhouette, a palette, a walk speed and
// a distinct moveset: light is fast and short, heavy is slow and long, and
// the special is unique per fighter and gated by meter.
export const FIGHTERS = [
  {
    id: 'kira',
    name: 'Kira',
    title: 'Ember Blade',
    tagline: 'A travelling sword-dancer who fights with festival fire.',
    body: '#e2483a',
    trim: '#ffb347',
    skin: '#f2c89b',
    hair: '#ff7a2f',
    height: 186,
    width: 78,
    speed: 4.6,
    jump: 15.5,
    build: 'slim',
    light: { range: 78, damage: 5, startup: 5, active: 4, recovery: 9, knockback: 4, hitstop: 4 },
    heavy: { range: 112, damage: 11, startup: 13, active: 5, recovery: 19, knockback: 11, hitstop: 7 },
    special: { kind: 'fireball', name: 'Ember Wave', range: 999, damage: 14, startup: 16, active: 4, recovery: 22, knockback: 10, hitstop: 8, desc: 'A rolling wave of festival fire.' },
  },
  {
    id: 'taro',
    name: 'Taro',
    title: 'Stone Guardian',
    tagline: 'A retired harbour guard built like a breakwater.',
    body: '#4a6fa5',
    trim: '#9db8d6',
    skin: '#d9a06b',
    hair: '#2e2a26',
    height: 204,
    width: 106,
    speed: 3.4,
    jump: 13.0,
    build: 'bulky',
    light: { range: 72, damage: 6, startup: 7, active: 4, recovery: 11, knockback: 5, hitstop: 5 },
    heavy: { range: 104, damage: 13, startup: 16, active: 5, recovery: 23, knockback: 14, hitstop: 8 },
    special: { kind: 'rush', name: 'Boulder Rush', range: 260, damage: 16, startup: 12, active: 18, recovery: 20, knockback: 16, hitstop: 8, desc: 'A shoulder-first charge, unstoppable.' },
  },
  {
    id: 'yuna',
    name: 'Yuna',
    title: 'Gale Dancer',
    tagline: 'A kite-maker whose kicks ride the evening wind.',
    body: '#3fae7a',
    trim: '#c8f5d8',
    skin: '#f6d3a7',
    hair: '#1d5c40',
    height: 178,
    width: 70,
    speed: 5.4,
    jump: 17.0,
    build: 'slim',
    light: { range: 82, damage: 4, startup: 4, active: 4, recovery: 8, knockback: 3, hitstop: 3 },
    heavy: { range: 118, damage: 10, startup: 12, active: 5, recovery: 17, knockback: 10, hitstop: 6 },
    special: { kind: 'uppercut', name: 'Cyclone Rise', range: 96, damage: 18, startup: 10, active: 8, recovery: 24, knockback: 12, hitstop: 9, desc: 'A rising kick that launches the foe.' },
  },
  {
    id: 'ren',
    name: 'Ren',
    title: 'Shadow Fox',
    tagline: 'A night-market trickster who fights in circles.',
    body: '#7b4fd0',
    trim: '#e3c8ff',
    skin: '#eec39a',
    hair: '#241533',
    height: 182,
    width: 76,
    speed: 5.0,
    jump: 16.0,
    build: 'hooded',
    light: { range: 76, damage: 5, startup: 5, active: 4, recovery: 9, knockback: 4, hitstop: 4 },
    heavy: { range: 108, damage: 11, startup: 14, active: 5, recovery: 20, knockback: 11, hitstop: 7 },
    special: { kind: 'spin', name: 'Foxfire Spin', range: 130, damage: 15, startup: 11, active: 14, recovery: 21, knockback: 13, hitstop: 8, desc: 'A low sweep that hits all around.' },
  },
];

// Three original arenas. Each is a palette plus the shapes the renderer
// paints behind the fighters; none of them crowds the play space.
export const ARENAS = [
  {
    id: 'rooftop',
    name: 'Rooftop at Dusk',
    skyTop: '#2b1a4e',
    skyBottom: '#ff8c5a',
    sun: '#ffd166',
    floor: '#3a2b52',
    floorLine: '#5a4480',
    accent: '#ffb347',
    detail: 'lanterns',
    blurb: 'Paper lanterns over a sleeping town as the sun goes down.',
  },
  {
    id: 'market',
    name: 'Lantern Market',
    skyTop: '#0d2b3a',
    skyBottom: '#1d6f6a',
    sun: '#ffe9a8',
    floor: '#233028',
    floorLine: '#3f5a4a',
    accent: '#ff5d73',
    detail: 'stalls',
    blurb: 'A night market of striped awnings and warm paper light.',
  },
  {
    id: 'dojo',
    name: 'Misty Dojo Courtyard',
    skyTop: '#dfeee6',
    skyBottom: '#a8c8b0',
    sun: '#fff3c4',
    floor: '#6b7a63',
    floorLine: '#8ba184',
    accent: '#c0392b',
    detail: 'pines',
    blurb: 'Morning mist, pine trees and a quiet wooden courtyard.',
  },
];

export const DIFFICULTIES = [
  { id: 'easy', name: 'Easy', reaction: 26, aggression: 0.35, blocks: 0.12 },
  { id: 'normal', name: 'Normal', reaction: 16, aggression: 0.55, blocks: 0.3 },
  { id: 'hard', name: 'Hard', reaction: 9, aggression: 0.75, blocks: 0.5 },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}

export function arenaById(id) {
  return ARENAS.find((a) => a.id === id) ?? ARENAS[0];
}

// A tiny deterministic generator so staged screenshot scenes always land
// the same way: the same seed, the same fight.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
