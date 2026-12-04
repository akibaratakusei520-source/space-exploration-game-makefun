// Starlight Cartographer — canvas drawing.
// One clear job: paint the sector, the ship, the HUD and the screens.

import { FUEL, PALETTE, SCAN, VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';

/** Camera that follows the ship, clamped to the sector. */
export function cameraFor(shipX, shipY, shakeX, shakeY) {
  const x = Math.max(0, Math.min(WORLD_W - VIEW_W, shipX - VIEW_W / 2)) + shakeX;
  const y = Math.max(0, Math.min(WORLD_H - VIEW_H, shipY - VIEW_H / 2)) + shakeY;
  return { x, y };
}

function drawBackground(ctx, sector, cam, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const cloud of sector.nebula) {
    const sx = cloud.x - cam.x * 0.25;
    const sy = cloud.y - cam.y * 0.25;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, cloud.r);
    g.addColorStop(0, cloud.hue + Math.round(cloud.alpha * 255).toString(16).padStart(2, '0'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - cloud.r, sy - cloud.r, cloud.r * 2, cloud.r * 2);
  }

  for (const star of sector.stars) {
    const sx = star.x - cam.x * star.layer;
    const sy = star.y - cam.y * star.layer;
    const wrapX = ((sx % VIEW_W) + VIEW_W) % VIEW_W;
    const wrapY = ((sy % VIEW_H) + VIEW_H) % VIEW_H;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.tint;
    ctx.fillRect(wrapX, wrapY, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, planet, cam, time) {
  const sx = planet.x - cam.x;
  const sy = planet.y - cam.y;
  if (sx < -160 || sx > VIEW_W + 160 || sy < -160 || sy > VIEW_H + 160) return;
  const r = planet.radius;

  const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.4, r * 0.1, sx, sy, r);
  g.addColorStop(0, planet.colors[2]);
  g.addColorStop(0.55, planet.colors[0]);
  g.addColorStop(1, planet.colors[1]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface bands and craters, so each world reads as a place.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = planet.colors[1];
  ctx.fillRect(sx - r, sy - r * 0.25, r * 2, r * 0.22);
  ctx.fillRect(sx - r, sy + r * 0.35, r * 2, r * 0.16);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(sx + r * 0.3, sy - r * 0.2, r * 0.14, 0, Math.PI * 2);
  ctx.arc(sx - r * 0.45, sy + r * 0.3, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (planet.ring) {
    ctx.strokeStyle = 'rgba(220, 200, 150, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Name tag: bright when uncharted, dim once surveyed.
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.scanned ? 'rgba(160, 190, 220, 0.75)' : '#ffd166';
  ctx.fillText(planet.scanned ? `✓ ${planet.name}` : planet.name, sx, sy + r + 20);
  if (!planet.scanned) {
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(207, 228, 255, 0.7)';
    ctx.fillText('uncharted', sx, sy + r + 35);
  }
}

function drawSite(ctx, site, cam, time) {
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  if (sx < -120 || sx > VIEW_W + 120 || sy < -120 || sy > VIEW_H + 120) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 2 + site.x * 0.01);

  ctx.save();
  ctx.translate(sx, sy);
  if (site.kind === 'depot') {
    ctx.strokeStyle = '#7dff9e';
    ctx.lineWidth = 2;
    ctx.strokeRect(-18, -18, 36, 36);
    ctx.fillStyle = '#7dff9e';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', 0, 6);
    ctx.globalAlpha = 0.35 + 0.3 * pulse;
    ctx.strokeStyle = '#7dff9e';
    ctx.beginPath();
    ctx.arc(0, 0, 30 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (site.kind === 'derelict') {
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(4, -6);
    ctx.lineTo(14, 6);
    ctx.lineTo(-14, 8);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(-24, -2, 6, 4);
  } else {
    ctx.fillStyle = '#9aa7b8';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + site.x * 0.001;
      const rr = 14 + ((i * 13) % 26);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 3 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = site.scanned ? 'rgba(160, 190, 220, 0.75)' : '#cfe4ff';
  ctx.fillText(site.scanned ? `✓ ${site.name}` : site.name, sx, sy + 44);
}

function drawBeacon(ctx, beacon, cam, time) {
  const sx = beacon.x - cam.x;
  const sy = beacon.y - cam.y;
  if (sx < -140 || sx > VIEW_W + 140 || sy < -140 || sy > VIEW_H + 140) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 3);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.globalAlpha = 0.25 + 0.35 * pulse;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 46 + pulse * 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(10, 0);
  ctx.lineTo(0, 26);
  ctx.lineTo(-10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a1230';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(beacon.scanned ? '✓ FAR BEACON' : 'FAR BEACON — chart it to win', sx, sy + 62);
}

function drawHome(ctx, home, cam) {
  const sx = home.x - cam.x;
  const sy = home.y - cam.y;
  if (sx < -120 || sx > VIEW_W + 120 || sy < -120 || sy > VIEW_H + 120) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.strokeStyle = '#7fa0c8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(30, 0);
  ctx.moveTo(0, -30);
  ctx.lineTo(0, 30);
  ctx.stroke();
  ctx.fillStyle = '#cfe4ff';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fa0c8';
  ctx.fillText('HEARTHGATE STATION', sx, sy + 46);
}

function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  for (const p of ship.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Thrust flame.
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(ship.angle) * 12, sy - Math.sin(ship.angle) * 12);
    ctx.lineTo(sx - Math.cos(ship.angle) * (12 + flame) + Math.cos(ship.angle + Math.PI / 2) * 5, sy - Math.sin(ship.angle) * (12 + flame) + Math.sin(ship.angle + Math.PI / 2) * 5);
    ctx.lineTo(sx - Math.cos(ship.angle) * (12 + flame) - Math.cos(ship.angle + Math.PI / 2) * 5, sy - Math.sin(ship.angle) * (12 + flame) - Math.sin(ship.angle + Math.PI / 2) * 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#5a7ba6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5df2ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Autopilot course line and destination marker.
  if (ship.target) {
    ctx.strokeStyle = 'rgba(93, 242, 255, 0.5)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ship.target.x - cam.x, ship.target.y - cam.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#5df2ff';
    ctx.beginPath();
    ctx.arc(ship.target.x - cam.x, ship.target.y - cam.y, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanRing(ctx, ship, cam, time) {
  if (!ship.scan) return;
  const body = ship.scan.body;
  const sx = body.x - cam.x;
  const sy = body.y - cam.y;
  const r = body.radius + 18 + Math.sin(time * 6) * 3;
  ctx.strokeStyle = PALETTE.scanRing;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ship.scan.progress);
  ctx.stroke();
  ctx.globalAlpha = 0.15 + 0.1 * ship.scan.progress;
  ctx.fillStyle = PALETTE.scanRing;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.scanRing;
  ctx.fillText(`SCANNING ${body.name.toUpperCase()}… ${Math.round(ship.scan.progress * 100)}%`, sx, sy - r - 12);
}

function drawMinimap(ctx, sector, ship) {
  const mw = 150;
  const mh = 108;
  const mx = VIEW_W - mw - 16;
  const my = VIEW_H - mh - 16;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.fill();
  ctx.stroke();
  const kx = mw / WORLD_W;
  const ky = mh / WORLD_H;
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(mx + sector.beacon.x * kx - 2, my + sector.beacon.y * ky - 2, 4, 4);
  for (const p of sector.planets) {
    ctx.fillStyle = p.scanned ? '#7dff9e' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(mx + p.x * kx, my + p.y * ky, p.scanned ? 2 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of sector.sites) {
    ctx.fillStyle = s.kind === 'depot' ? '#7dff9e' : '#9aa7b8';
    ctx.fillRect(mx + s.x * kx - 1.5, my + s.y * ky - 1.5, 3, 3);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + ship.x * kx, my + ship.y * ky, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.strokeRect(mx + 0, my + 0, mw * (VIEW_W / WORLD_W), mh * (VIEW_H / WORLD_H));
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('SECTOR MAP', mx + 4, my + 12);
}

/** Top resource bar + discovery log + hints. Always on screen while playing. */
function drawHud(ctx, game) {
  const { ship, sector, elapsed, log } = game;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(12, 12, 560, 54, 8);
  ctx.fill();
  ctx.stroke();

  // Fuel bar.
  const fuelW = 150;
  const fuelFrac = ship.fuel / 100;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(26, 30, fuelW, 12);
  ctx.fillStyle = fuelFrac > 0.3 ? '#7dff9e' : fuelFrac > FUEL.critical / 100 ? '#ffd166' : '#ff5d5d';
  ctx.fillRect(26, 30, fuelW * fuelFrac, 12);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(`FUEL ${Math.ceil(ship.fuel)}`, 26, 24);
  ctx.fillText(`CREDITS ${Math.floor(ship.credits)}`, 200, 24);
  const mins = Math.floor(elapsed / 60);
  const secs = Math.floor(elapsed % 60);
  ctx.fillText(`TIME T+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, 200, 42);
  ctx.fillText(`CHARTED ${sector.charted}/${sector.planets.length} PLANETS`, 360, 24);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(ship.boostTimer > 0 ? 'engines boosted' : 'survey the sector — chart all planets or reach the Far Beacon', 360, 42);

  // Discovery log, right side.
  const logW = 300;
  const logH = 34 + log.length * 20;
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.beginPath();
  ctx.roundRect(VIEW_W - logW - 12, 12, logW, Math.max(64, logH), 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('DISCOVERY LOG', VIEW_W - logW + 2, 32);
  ctx.font = '12px system-ui, sans-serif';
  log.slice(-7).forEach((entry, i) => {
    ctx.fillStyle = entry.kind === 'anomaly' ? '#ffd166' : PALETTE.hudText;
    ctx.fillText(entry.text, VIEW_W - logW + 2, 54 + i * 20, logW - 16);
  });
  if (log.length === 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('Nothing surveyed yet — fly to a planet and scan it.', VIEW_W - logW + 2, 54, logW - 16);
  }

  // Controls hint, bottom left.
  ctx.fillStyle = 'rgba(8, 16, 36, 0.6)';
  ctx.fillRect(12, VIEW_H - 30, 430, 20);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('WASD / arrows thrust · E or Space scan · click a planet to set course · P pause · R restart', 18, VIEW_H - 16);

  // Low-fuel warning.
  if (ship.fuel < FUEL.lowWarning && ship.fuel > 0) {
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5d5d';
    ctx.fillText('LOW FUEL — find an ice world or a fuel depot', VIEW_W / 2, 92);
  }
  if (game.flash) {
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = game.flashColor;
    ctx.globalAlpha = Math.min(1, game.flashTimer);
    ctx.fillText(game.flash, VIEW_W / 2, 130);
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, 300);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '16px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW_W / 2, 350 + i * 28);
  });
}

export function drawTitle(ctx, sector, cam, time) {
  drawBackground(ctx, sector, cam, time);
  for (const p of sector.planets) drawPlanet(ctx, p, cam, time);
  drawBeacon(ctx, sector.beacon, cam, time);
  drawHome(ctx, sector.home, cam);
  overlay(ctx, 'STARLIGHT CARTOGRAPHER', [
    'Chart the unmapped sector. Every burn costs fuel — choose your route.',
    'Scan all 9 planets, or reach the Far Beacon at the far edge to win.',
    '',
    'WASD / arrows — thrust      E or Space — scan      Click a planet — set course',
    '',
    'Press Enter or click to launch',
  ], '#ffd166');
}

export function drawPause(ctx) {
  overlay(ctx, 'PAUSED', ['Press P to resume', 'R — restart the survey'], '#cfe4ff');
}

export function drawEnd(ctx, game, won) {
  const stats = [
    `Planets charted: ${game.sector.charted} / ${game.sector.planets.length}`,
    `Credits earned: ${Math.floor(game.ship.credits)}`,
    `Fuel remaining: ${Math.ceil(game.ship.fuel)}`,
    `Mission time: T+${String(Math.floor(game.elapsed / 60)).padStart(2, '0')}:${String(Math.floor(game.elapsed % 60)).padStart(2, '0')}`,
    `Discoveries logged: ${game.log.length}`,
    '',
    'Press R to survey again',
  ];
  overlay(ctx, won ? 'SECTOR FULLY CHARTED' : 'OUT OF FUEL — ADRIFT', stats, won ? '#7dff9e' : '#ff5d5d');
}

/** One frame of the live game. */
export function drawGame(ctx, game, time) {
  const cam = cameraFor(game.ship.x, game.ship.y, game.shakeX, game.shakeY);
  drawBackground(ctx, game.sector, cam, time);
  for (const p of game.sector.planets) drawPlanet(ctx, p, cam, time);
  for (const s of game.sector.sites) drawSite(ctx, s, cam, time);
  drawBeacon(ctx, game.sector.beacon, cam, time);
  drawHome(ctx, game.sector.home, cam);
  drawScanRing(ctx, game.ship, cam, time);
  drawShip(ctx, game.ship, cam);
  drawMinimap(ctx, game.sector, game.ship);
  drawHud(ctx, game);
}
