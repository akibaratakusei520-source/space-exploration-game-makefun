// Starlight Cartographer — sector generation.
// One clear job: build the whole explorable map from one seed: stars, nebula,
// planets, survey sites, the home station and the Far Beacon at the far edge.

import { BEACON, HOME, PLANET_NAMES, PLANET_TYPES, WORLD_H, WORLD_W } from './config.js';
import { chance, createRng, pick, range, rangeInt, shuffle } from './random.js';

/** Survey value grows with distance from home: the far edge pays best. */
export function surveyValue(base, x, y) {
  const dist = Math.hypot(x - HOME.x, y - HOME.y);
  const mult = 1 + dist / 1800;
  return Math.round((base * mult) / 5) * 5;
}

function farEnough(x, y, placed, minDist) {
  return placed.every((p) => Math.hypot(p.x - x, p.y - y) >= minDist);
}

/** A background star with a parallax layer (0 = far, 1 = near). */
function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      layer: pick(rng, [0.15, 0.3, 0.55, 0.85]),
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      tint: pick(rng, ['#ffffff', '#cfe4ff', '#ffe9c4', '#ffd166']),
    });
  }
  return stars;
}

function makeNebula(rng, count) {
  const clouds = [];
  const hues = ['#2a3f7a', '#4a2a6e', '#1d5a6e', '#6e2a4a', '#2a4a6e'];
  for (let i = 0; i < count; i++) {
    clouds.push({
      x: range(rng, 0, WORLD_W),
      y: range(rng, 0, WORLD_H),
      r: range(rng, 220, 520),
      hue: pick(rng, hues),
      alpha: range(rng, 0.05, 0.11),
    });
  }
  return clouds;
}

function makePlanets(rng) {
  const types = shuffle(rng, Object.keys(PLANET_TYPES));
  const placed = [{ x: HOME.x, y: HOME.y }, { x: BEACON.x, y: BEACON.y }];
  const planets = [];
  for (let i = 0; i < PLANET_NAMES.length; i++) {
    const type = types[i % types.length];
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = range(rng, 260, WORLD_W - 260);
      y = range(rng, 260, WORLD_H - 260);
      tries++;
    } while (!farEnough(x, y, placed, 430) && tries < 200);
    placed.push({ x, y });
    const typeDef = PLANET_TYPES[type];
    planets.push({
      id: `planet-${i}`,
      name: PLANET_NAMES[i],
      type,
      typeLabel: typeDef.label,
      colors: typeDef.colors,
      x,
      y,
      radius: type === 'gas' ? rangeInt(rng, 58, 74) : rangeInt(rng, 34, 52),
      value: surveyValue(typeDef.base, x, y),
      hasAnomaly: chance(rng, 0.38),
      scanned: false,
      ring: type === 'ringed' || (type === 'gas' && chance(rng, 0.5)),
    });
  }
  return planets;
}

function makeSites(rng, planets) {
  const placed = planets.map((p) => ({ x: p.x, y: p.y }));
  placed.push({ x: HOME.x, y: HOME.y }, { x: BEACON.x, y: BEACON.y });
  const kinds = ['depot', 'depot', 'depot', 'derelict', 'derelict', 'derelict', 'asteroid', 'asteroid'];
  const labels = {
    depot: 'Fuel Depot',
    derelict: 'Derelict Hull',
    asteroid: 'Asteroid Field',
  };
  const sites = [];
  for (let i = 0; i < kinds.length; i++) {
    const kind = kinds[i];
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = range(rng, 220, WORLD_W - 220);
      y = range(rng, 220, WORLD_H - 220);
      tries++;
    } while (!farEnough(x, y, placed, 360) && tries < 200);
    placed.push({ x, y });
    sites.push({
      id: `site-${i}`,
      kind,
      name: `${labels[kind]} ${String.fromCharCode(65 + i)}`,
      x,
      y,
      radius: kind === 'asteroid' ? 46 : 30,
      value: kind === 'depot' ? 0 : surveyValue(kind === 'derelict' ? 55 : 45, x, y),
      scanned: false,
    });
  }
  return sites;
}

/**
 * Build a sector from a seed. The same seed always yields the same map,
 * so screenshots and replays are reproducible.
 */
export function generateSector(seed) {
  const rng = createRng(seed);
  const planets = makePlanets(rng);
  return {
    seed,
    stars: makeStars(rng, 420),
    nebula: makeNebula(rng, 9),
    planets,
    sites: makeSites(rng, planets),
    beacon: { ...BEACON, scanned: false, value: 400, typeLabel: 'Far Beacon' },
    home: { ...HOME },
    charted: 0,
  };
}

/** Planets not yet scanned, nearest first — for the autopilot and hints. */
export function nearestUnscanned(sector, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of sector.planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(planet.x - x, planet.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}
