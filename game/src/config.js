// Starlight Cartographer — tuning constants and fiction text.
// One clear job: every number and label the rest of the game shares.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const WORLD_W = 3600;
export const WORLD_H = 2600;

export const HOME = { x: 320, y: 300, name: 'Hearthgate Station' };
export const BEACON = { x: 3350, y: 2350, name: 'Far Beacon' };

export const SHIP = {
  thrust: 260, // px per second squared
  drag: 0.22, // velocity damping per second while coasting
  maxSpeed: 330,
  turnRate: 5.2, // radians per second toward the thrust heading
  radius: 14,
};

export const FUEL = {
  max: 100,
  start: 100,
  burnPerSecond: 5.5, // thrusting
  scanCost: 4, // starting a scan
  depotPrice: 30, // credits to refuel at a depot
  iceBonus: 25, // fuel found by scanning an ice world
  lowWarning: 20, // below this the HUD warns and the alarm sounds
  critical: 12, // below this the fuel bar turns red
};

export const SCAN = {
  range: 235, // px from a body to start a scan
  duration: 1.4, // seconds the scan channel takes
  dockRange: 150, // px to dock at a fuel depot
};

export const ECONOMY = {
  startCredits: 40,
  depotPrice: FUEL.depotPrice,
};

export const PLANET_TYPES = {
  terran: { label: 'Terran World', base: 90, colors: ['#4f9e5f', '#2f6f4a', '#7ec8e3'] },
  ocean: { label: 'Ocean World', base: 80, colors: ['#2f6fb2', '#1d4e89', '#7fd4e3'] },
  desert: { label: 'Desert World', base: 60, colors: ['#c89a4b', '#a67c33', '#e3c07f'] },
  ice: { label: 'Ice World', base: 70, colors: ['#cfe8f2', '#9fc6dd', '#ffffff'] },
  volcanic: { label: 'Volcanic World', base: 75, colors: ['#8a2f23', '#5c1d15', '#e8703a'] },
  gas: { label: 'Gas Giant', base: 110, colors: ['#c9a86a', '#9a7a45', '#e8d5a0'] },
  barren: { label: 'Barren Rock', base: 45, colors: ['#8d8d8d', '#6b6b6b', '#b5b5b5'] },
  ringed: { label: 'Ringed World', base: 100, colors: ['#b08d5a', '#7d6240', '#d9c08a'] },
};

export const PLANET_NAMES = [
  'Auralis', 'Brennok', 'Calypsis', 'Dunemere', 'Eos Veil',
  'Faraday Deep', 'Glimmerhold', 'Hollow Reach', 'Ithaca Minor',
];

export const ANOMALIES = [
  { id: 'ion-bloom', label: 'Ion bloom', text: 'Ion bloom harvested: +15 fuel', fuel: 15, credits: 0 },
  { id: 'old-signal', label: 'Ancient signal', text: 'Ancient signal decoded: +40 credits', fuel: 0, credits: 40 },
  { id: 'flare', label: 'Solar flare', text: 'Solar flare caught: engines boosted for 20s', fuel: 0, credits: 0, boost: 20 },
  { id: 'ripple', label: 'Gravity ripple', text: 'Gravity ripple rode out: -8 fuel, +60 credits', fuel: -8, credits: 60 },
  { id: 'cache', label: 'Derelict cache', text: 'Derelict cache cracked open: +50 credits', fuel: 0, credits: 50 },
];

export const PALETTE = {
  spaceTop: '#050914',
  spaceBottom: '#0a1230',
  hudPanel: 'rgba(8, 16, 36, 0.78)',
  hudBorder: 'rgba(120, 180, 255, 0.35)',
  hudText: '#cfe4ff',
  hudDim: '#7fa0c8',
  accent: '#ffd166',
  danger: '#ff5d5d',
  good: '#7dff9e',
  scanRing: '#5df2ff',
};

export const HINTS = [
  'WASD / arrows — thrust',
  'E or Space — scan nearby body',
  'Click a planet — autopilot course',
  'P — pause   R — restart',
];
