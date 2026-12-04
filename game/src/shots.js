// Starlight Cartographer — deterministic screenshot scenes.
// One clear job: given a ?shot= name, arrange the game into a fixed,
// readable moment so screenshots are reproducible renders, not accidents.

/** A log line, as the game itself writes them. */
function entry(time, text, kind = 'discovery') {
  return { time, text, kind };
}

/** Put the ship beside a body, aimed at it, drifting slowly. */
function parkBeside(ship, body, dx, dy) {
  ship.x = body.x + dx;
  ship.y = body.y + dy;
  ship.vx = 12;
  ship.vy = -6;
  ship.angle = Math.atan2(body.y - ship.y, body.x - ship.x);
  ship.target = null;
}

/**
 * Arrange `game` into the named scene. The game object is the one main.js
 * builds: { sector, ship, log, elapsed, phase, flash, flashTimer, won }.
 * Unknown scene names leave the game untouched.
 */
export function applyShotScene(game, scene) {
  const { sector, ship } = game;
  if (scene === 'cover') {
    game.phase = 'title';
    game.elapsed = 0;
    return;
  }

  if (scene === 'scan') {
    game.phase = 'playing';
    game.frozen = true;
    const planet = sector.planets[2];
    // The first two worlds are already charted: 40 start + 70 + 155 + 50 cache.
    sector.planets[0].scanned = true;
    sector.planets[1].scanned = true;
    sector.charted = 2;
    parkBeside(ship, planet, -150, 60);
    ship.fuel = 72;
    ship.credits = 315;
    ship.scan = { body: planet, progress: 0.55 };
    game.elapsed = 145;
    game.log = [
      entry('T+00:41', `Surveyed ${sector.planets[0].name} — ${sector.planets[0].typeLabel}, +${sector.planets[0].value} credits`),
      entry('T+01:12', `Surveyed ${sector.planets[1].name} — ${sector.planets[1].typeLabel}, +${sector.planets[1].value} credits`),
      entry('T+02:05', `Derelict cache cracked open: +50 credits`, 'anomaly'),
    ];
    game.flash = `SCANNING ${planet.name.toUpperCase()}`;
    game.flashColor = '#5df2ff';
    game.flashTimer = 1;
    return;
  }

  if (scene === 'far') {
    game.phase = 'playing';
    game.frozen = true;
    // Late game: seven worlds charted, the ship out at the far edge, fuel low.
    sector.planets.forEach((planet, i) => {
      planet.scanned = i < 7;
    });
    sector.charted = 7;
    parkBeside(ship, sector.beacon, -170, 90);
    ship.fuel = 18;
    ship.credits = 486;
    ship.target = { x: sector.beacon.x, y: sector.beacon.y, label: 'Far Beacon' };
    game.elapsed = 418;
    game.log = [
      entry('T+01:12', `Surveyed ${sector.planets[1].name} — +${sector.planets[1].value} credits`),
      entry('T+02:40', 'Ancient signal decoded: +40 credits', 'anomaly'),
      entry('T+03:31', `Surveyed ${sector.planets[3].name} — +${sector.planets[3].value} credits`),
      entry('T+04:58', 'Ion bloom harvested: +15 fuel', 'anomaly'),
      entry('T+05:47', `Surveyed ${sector.planets[5].name} — +${sector.planets[5].value} credits`),
      entry('T+06:22', `Surveyed ${sector.planets[6].name} — +${sector.planets[6].value} credits`),
      entry('T+06:58', 'Far Beacon in range — one scan wins the sector'),
    ];
    game.flash = 'LOW FUEL — THE FAR BEACON IS CLOSE';
    game.flashColor = '#ff5d5d';
    game.flashTimer = 1;
    return;
  }

  if (scene === 'end') {
    game.phase = 'won';
    game.frozen = true;
    sector.planets.forEach((planet) => {
      planet.scanned = true;
    });
    sector.charted = sector.planets.length;
    sector.beacon.scanned = true;
    parkBeside(ship, sector.beacon, -160, 70);
    ship.fuel = 34;
    ship.credits = 642;
    game.elapsed = 512;
    game.log = [
      entry('T+03:31', `Surveyed ${sector.planets[3].name} — +${sector.planets[3].value} credits`),
      entry('T+04:58', 'Ion bloom harvested: +15 fuel', 'anomaly'),
      entry('T+06:22', `Surveyed ${sector.planets[6].name} — +${sector.planets[6].value} credits`),
      entry('T+07:41', `Surveyed ${sector.planets[7].name} — +${sector.planets[7].value} credits`),
      entry('T+08:12', `Surveyed ${sector.planets[8].name} — +${sector.planets[8].value} credits`),
      entry('T+08:32', 'FAR BEACON charted — the sector is fully mapped'),
    ];
    return;
  }
}

/** The scene names shots.json may ask for. */
export const SHOT_SCENES = ['cover', 'scan', 'far', 'end'];
