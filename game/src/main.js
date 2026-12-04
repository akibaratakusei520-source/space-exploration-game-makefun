// Starlight Cartographer — game loop, rules, HUD data and win/lose.
// One clear job: own the game state and drive every frame.

import { ANOMALIES, FUEL, SCAN, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { SoundBank } from './audio.js';
import { Ship } from './entities.js';
import { Input } from './input.js';
import { createRng, pick } from './random.js';
import { cameraFor, drawEnd, drawGame, drawPause, drawTitle } from './render.js';
import { applyShotScene } from './shots.js';
import { generateSector } from './world.js';

const params = new URLSearchParams(window.location.search);
const SEED = Number(params.get('seed') || '20261204') || 20261204;
const SHOT = params.get('shot') || '';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const sounds = new SoundBank();

/** Fresh game state for one survey run. */
function createGame(seed) {
  return {
    sector: generateSector(seed),
    ship: new Ship(),
    log: [],
    elapsed: 0,
    phase: 'title',
    flash: '',
    flashTimer: 0,
    flashColor: '#ffd166',
    shakeX: 0,
    shakeY: 0,
    shakeMag: 0,
    time: 0,
    won: false,
    alarmed: false,
    frozen: false, // screenshot scenes freeze the simulation mid-moment
  };
}

let game = createGame(SEED);
if (SHOT) applyShotScene(game, SHOT);

function missionClock() {
  const mins = Math.floor(game.elapsed / 60);
  const secs = Math.floor(game.elapsed % 60);
  return `T+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function logDiscovery(text, kind = 'discovery') {
  game.log.push({ time: missionClock(), text, kind });
  if (game.log.length > 40) game.log.shift();
}

function announce(text, color = '#ffd166') {
  game.flash = text;
  game.flashColor = color;
  game.flashTimer = 2.2;
}

function shake(mag) {
  game.shakeMag = Math.max(game.shakeMag, mag);
}

/** Resolve a finished scan: pay out the survey, maybe trigger an anomaly. */
function resolveScan(body) {
  const ship = game.ship;
  const sector = game.sector;
  body.scanned = true;
  if (body.id && body.id.startsWith('planet-')) sector.charted += 1;
  ship.credits += body.value;
  logDiscovery(`Surveyed ${body.name} — ${body.typeLabel || body.kind}, +${body.value} credits`);
  sounds.discovery();
  shake(7);

  if (body.type === 'ice') {
    ship.fuel = Math.min(FUEL.max, ship.fuel + FUEL.iceBonus);
    logDiscovery(`Ice world meltwater refined: +${FUEL.iceBonus} fuel`, 'anomaly');
  }
  if (body.hasAnomaly) {
    const anomaly = pick(createRng(SEED + body.name.length * 131 + game.log.length), ANOMALIES);
    if (anomaly.fuel) ship.fuel = Math.max(0, Math.min(FUEL.max, ship.fuel + anomaly.fuel));
    if (anomaly.credits) ship.credits += anomaly.credits;
    if (anomaly.boost) ship.boostTimer = anomaly.boost;
    logDiscovery(anomaly.text, 'anomaly');
    announce(`ANOMALY — ${anomaly.label.toUpperCase()}`, '#ffd166');
    sounds.anomaly();
    shake(9);
  } else {
    announce(`CHARTED — ${body.name.toUpperCase()}`, '#7dff9e');
  }

  if (body === sector.beacon) {
    endGame(true, 'The Far Beacon is charted — the sector is yours.');
  } else if (sector.charted >= sector.planets.length) {
    endGame(true, 'Every planet charted — the sector is fully mapped.');
  }
}

function endGame(won, message) {
  game.phase = won ? 'won' : 'lost';
  game.won = won;
  logDiscovery(message, won ? 'discovery' : 'anomaly');
  if (won) sounds.win();
  else sounds.lose();
  sounds.setThrust(false);
}

/** Nearest unscanned body the ship can scan right now, or null. */
function scannableBody() {
  const ship = game.ship;
  const sector = game.sector;
  const candidates = [];
  for (const planet of sector.planets) if (!planet.scanned) candidates.push(planet);
  for (const site of sector.sites) if (!site.scanned && site.kind !== 'depot') candidates.push(site);
  if (!sector.beacon.scanned) candidates.push(sector.beacon);
  let best = null;
  let bestDist = Infinity;
  for (const body of candidates) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y) - body.radius;
    if (d < SCAN.range && d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  return best;
}

/** Nearest fuel depot in docking range, or null. */
function depotInRange() {
  const ship = game.ship;
  for (const site of game.sector.sites) {
    if (site.kind !== 'depot') continue;
    if (Math.hypot(site.x - ship.x, site.y - ship.y) < SCAN.dockRange) return site;
  }
  return null;
}

function tryScanOrDock() {
  const ship = game.ship;
  if (ship.scan) return;
  const depot = depotInRange();
  if (depot) {
    if (ship.fuel >= FUEL.max - 1) {
      announce('TANKS ALREADY FULL', '#cfe4ff');
      return;
    }
    if (ship.credits < FUEL.depotPrice) {
      announce(`NEED ${FUEL.depotPrice} CREDITS TO REFUEL`, '#ff5d5d');
      sounds.alarm();
      return;
    }
    ship.credits -= FUEL.depotPrice;
    ship.fuel = FUEL.max;
    logDiscovery(`Refuelled at ${depot.name} — ${FUEL.depotPrice} credits`);
    announce('TANKS FULL — SAFE TO FLY ON', '#7dff9e');
    sounds.discovery();
    return;
  }
  const body = scannableBody();
  if (!body) {
    announce('NOTHING IN SCAN RANGE — FLY CLOSER', '#cfe4ff');
    return;
  }
  if (ship.startScan(body)) sounds.scanTick();
}

function handleClick() {
  if (!input.clickConsumed()) return;
  sounds.ensure();
  if (game.phase === 'title') {
    game.phase = 'playing';
    return;
  }
  if (game.phase !== 'playing') return;
  const cam = cameraFor(game.ship.x, game.ship.y, 0, 0);
  const wx = input.mouse.x + cam.x;
  const wy = input.mouse.y + cam.y;
  // Clicking a body sets course for it; clicking empty space sets a waypoint.
  const bodies = [
    ...game.sector.planets,
    ...game.sector.sites,
    game.sector.beacon,
    game.sector.home,
  ];
  let best = null;
  let bestDist = Infinity;
  for (const body of bodies) {
    const d = Math.hypot(body.x - wx, body.y - wy);
    if (d < (body.radius || 24) + 26 && d < bestDist) {
      bestDist = d;
      best = body;
    }
  }
  if (best) {
    game.ship.target = { x: best.x, y: best.y, label: best.name };
    announce(`COURSE SET — ${best.name.toUpperCase()}`, '#5df2ff');
  } else {
    game.ship.target = { x: wx, y: wy, label: 'Waypoint' };
  }
}

function restart() {
  game = createGame(SEED);
  if (SHOT) applyShotScene(game, SHOT);
  else game.phase = 'playing';
}

function update(dt) {
  game.time += dt;
  if (game.flashTimer > 0) game.flashTimer -= dt;
  if (game.shakeMag > 0) {
    game.shakeMag = Math.max(0, game.shakeMag - dt * 22);
    game.shakeX = (Math.random() - 0.5) * game.shakeMag;
    game.shakeY = (Math.random() - 0.5) * game.shakeMag;
  } else {
    game.shakeX = 0;
    game.shakeY = 0;
  }

  // A frozen scene (a ?shot= moment) holds still: the stars twinkle, but the
  // ship, the scan and the clock do not advance before the screenshot.
  if (game.frozen) return;

  if (input.anyGesture) sounds.ensure();

  if (input.wasPressed('KeyP') && (game.phase === 'playing' || game.phase === 'paused')) {
    game.phase = game.phase === 'playing' ? 'paused' : 'playing';
  }
  if (input.wasPressed('KeyR') && game.phase !== 'title') restart();

  if (game.phase === 'title') {
    if (input.wasPressed('Enter', 'Space')) {
      game.phase = 'playing';
      sounds.ensure();
    }
    handleClick();
    return;
  }
  if (game.phase === 'paused') {
    handleClick();
    return;
  }
  if (game.phase === 'won' || game.phase === 'lost') {
    handleClick();
    return;
  }

  // Playing.
  game.elapsed += dt;
  const ship = game.ship;
  handleClick();
  if (input.wasPressed('KeyE', 'Space')) tryScanOrDock();

  const thrust = input.thrustVector();
  ship.update(dt, thrust);
  sounds.setThrust(ship.thrusting);

  const done = ship.updateScan(dt);
  if (done) resolveScan(done);

  if (ship.fuel < FUEL.lowWarning && !game.alarmed) {
    game.alarmed = true;
    sounds.alarm();
  } else if (ship.fuel >= FUEL.lowWarning + 5) {
    game.alarmed = false;
  }

  if (ship.stranded) {
    endGame(false, 'Out of fuel and adrift — the survey ends here.');
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  if (game.phase === 'title') {
    // The title looks over a busy stretch of the sector, planets in frame.
    const cam = cameraFor(2300, 1300, 0, 0);
    drawTitle(ctx, game.sector, cam, game.time);
  } else if (game.phase === 'paused') {
    drawGame(ctx, game, game.time);
    drawPause(ctx);
  } else if (game.phase === 'won' || game.phase === 'lost') {
    drawGame(ctx, game, game.time);
    drawEnd(ctx, game, game.phase === 'won');
  } else {
    drawGame(ctx, game, game.time);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
