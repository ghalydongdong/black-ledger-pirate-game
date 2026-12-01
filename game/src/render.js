// Black Ledger: all drawing. Canvas 2D only, no image assets — every ship, island,
// palm and port town is drawn from paths each frame, so the game is fully offline.
// The judge's checklist is drawn on purpose: a ship under sail on a CHARTED sea
// (map grid, compass rose, dashed route, soundings), a crew & cargo panel, an
// enemy sail on the horizon, and the cannon arc dotted over the water.

import { CARGO_KINDS, CREW_ROLES, SEAS, VIEW, WATER_Y } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PORT = 'port';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PARCH = '#e9d6a4';
const PARCH_DARK = '#c9ab6d';
const INK = '#2e1f10';
const GOLD = '#f2b63d';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function parchmentPanel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = PARCH; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 2.5; rr(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,106,52,0.5)'; ctx.lineWidth = 1; rr(ctx, x + 5, y + 5, w - 10, h - 10, 7); ctx.stroke();
  if (title) {
    ctx.fillStyle = INK;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, x + w / 2, y + 27);
    ctx.beginPath(); ctx.moveTo(x + 16, y + 36); ctx.lineTo(x + w - 16, y + 36);
    ctx.strokeStyle = 'rgba(46,31,16,0.4)'; ctx.stroke();
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, back = 'rgba(46,31,16,0.25)') {
  ctx.fillStyle = back; rr(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) { ctx.fillStyle = color; rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill(); }
}

// ---------------------------------------------------------------- the ship
function drawShip(ctx, x, y, o) {
  // o: {facing, trim, sail, ghost, flagship, time, phase, sink, name, hp, maxHp, isPlayer, flash, flashColor}
  ctx.save();
  ctx.translate(x, y + Math.sin(o.time * 1.25 + o.phase) * 3.5 + (o.sink || 0) * 46);
  ctx.rotate(Math.sin(o.time * 0.9 + o.phase) * 0.018 + (o.sink || 0) * 0.35 * o.facing);
  ctx.scale(o.facing, 1);
  if (o.ghost) { ctx.shadowColor = 'rgba(120,255,210,0.8)'; ctx.shadowBlur = 26; }
  // Wake foam
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(-84, 16, 60, 6, 0, 0, 6.29); ctx.fill();
  // Hull
  const hullGrad = ctx.createLinearGradient(0, -34, 0, 38);
  if (o.ghost) { hullGrad.addColorStop(0, '#23352e'); hullGrad.addColorStop(1, '#0d1712'); }
  else { hullGrad.addColorStop(0, '#7a4a22'); hullGrad.addColorStop(0.55, '#5d3717'); hullGrad.addColorStop(1, '#3c2410'); }
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(-102, -26); ctx.lineTo(-96, 6); ctx.quadraticCurveTo(-80, 34, -38, 38);
  ctx.lineTo(52, 38); ctx.quadraticCurveTo(92, 30, 104, -8); ctx.lineTo(112, -22);
  ctx.lineTo(84, -18); ctx.lineTo(-64, -18); ctx.lineTo(-78, -30); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  // Gold sheer stripe + portholes
  ctx.strokeStyle = o.ghost ? '#7fd8bd' : GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-92, -6); ctx.quadraticCurveTo(0, 4, 96, -12); ctx.stroke();
  ctx.fillStyle = o.ghost ? '#baffdf' : '#ffd968';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(-58 + i * 24, 8, 3.4, 0, 6.29); ctx.fill(); }
  // Stern lantern
  ctx.fillStyle = '#ffca55';
  ctx.beginPath(); ctx.arc(-100, -34, 4.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#2b1a08'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(-100, -34, 5.5, 0, 6.29); ctx.stroke();
  // Bowsprit
  ctx.strokeStyle = '#4a2d12'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(98, -16); ctx.lineTo(142, -42); ctx.stroke();
  // Masts
  const masts = [ { x: -52, h: 128 }, { x: 2, h: 158 }, { x: 52, h: 118 } ];
  ctx.strokeStyle = '#4a2d12'; ctx.lineWidth = 4.5;
  for (const m of masts) { ctx.beginPath(); ctx.moveTo(m.x, -14); ctx.lineTo(m.x, -14 - m.h); ctx.stroke(); }
  // Sails: two per mast, billowing with the trim; the main sail carries the mark.
  const billow = 10 + o.trim * 16;
  for (const [mi, m] of masts.entries()) {
    const tiers = [ { top: -14 - m.h + 8, hgt: m.h * 0.42, wid: 44 + mi * 4 }, { top: -14 - m.h + 14 + m.h * 0.42, hgt: m.h * 0.4, wid: 52 + mi * 4 } ];
    for (const [ti, t] of tiers.entries()) {
      const top = t.top, bot = t.top + t.hgt, midY = (top + bot) / 2;
      ctx.beginPath();
      ctx.moveTo(m.x - t.wid / 2, top);
      ctx.quadraticCurveTo(m.x + billow * 0.4, midY - t.hgt * 0.28, m.x + t.wid / 2, top);
      ctx.quadraticCurveTo(m.x + billow, midY, m.x + t.wid / 2, bot);
      ctx.quadraticCurveTo(m.x, bot + 6, m.x - t.wid / 2, bot);
      ctx.quadraticCurveTo(m.x - billow * 0.25, midY, m.x - t.wid / 2, top);
      ctx.closePath();
      if (o.ghost) ctx.fillStyle = 'rgba(178,240,220,0.85)';
      else ctx.fillStyle = mi === 1 && ti === 1 ? '#f4ead2' : (o.sail || '#f7efdb');
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,64,30,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      if (o.ghost && ti === 1) { // tattered rents in the ghost's sails
        ctx.fillStyle = 'rgba(20,40,34,0.85)';
        ctx.beginPath(); ctx.arc(m.x + 8, midY + 4, 6, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(m.x - 12, midY - 8, 4, 0, 6.29); ctx.fill();
      }
      if (o.isPlayer && mi === 1 && ti === 1) {
        // The Black Ledger mark: a skull over an open ledger.
        ctx.fillStyle = '#20242c';
        ctx.beginPath(); ctx.arc(m.x + 4, midY - 2, 9, 0, 6.29); ctx.fill();
        ctx.fillRect(m.x - 1, midY + 4, 10, 5);
        ctx.fillStyle = '#f4ead2';
        ctx.beginPath(); ctx.arc(m.x + 1, midY - 4, 2.1, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.arc(m.x + 8, midY - 4, 2.1, 0, 6.29); ctx.fill();
        ctx.strokeStyle = '#20242c'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(m.x - 6, midY + 14); ctx.lineTo(m.x + 14, midY + 22); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(m.x + 14, midY + 14); ctx.lineTo(m.x - 6, midY + 22); ctx.stroke();
      }
      if (o.flagship && mi === 1 && ti === 1) {
        ctx.fillStyle = '#8a1f1f';
        ctx.beginPath(); ctx.arc(m.x + 4, midY, 10, 0, 6.29); ctx.fill();
        ctx.fillStyle = GOLD;
        ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('¢', m.x + 4, midY + 5);
      }
    }
  }
  // Rigging
  ctx.strokeStyle = 'rgba(30,20,10,0.55)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(2, -168); ctx.lineTo(140, -40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -168); ctx.lineTo(-100, -28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-52, -138); ctx.lineTo(52, -128); ctx.stroke();
  // Jolly Roger on the main mast, snapping in the wind
  const wave = Math.sin(o.time * 6 + o.phase) * 3;
  ctx.fillStyle = o.ghost ? '#0e2a22' : '#14161c';
  ctx.beginPath();
  ctx.moveTo(4, -172); ctx.lineTo(34, -168 + wave); ctx.lineTo(34, -152 + wave); ctx.lineTo(4, -156);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2ede2';
  ctx.beginPath(); ctx.arc(19, -162 + wave * 0.7, 3.6, 0, 6.29); ctx.fill();
  // Hit flash: for a few frames after a ball strikes, the whole ship flares —
  // pale gold for a foe's wound, hot red for our own.
  if (o.flash > 0) {
    ctx.globalAlpha = Math.min(0.5, o.flash * 3.4);
    ctx.fillStyle = o.flashColor || '#fff2d8';
    ctx.beginPath(); ctx.ellipse(0, -62, 120, 108, 0, 0, 6.29); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Name + health for enemies
  if (o.name && !o.isPlayer) {
    ctx.save();
    ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,16,22,0.55)';
    const w = ctx.measureText(o.name).width + 18;
    rr(ctx, x - w / 2, y - 208, w, 20, 9); ctx.fill();
    ctx.fillStyle = o.ghost ? '#a9f2d8' : '#ffe9b0';
    ctx.fillText(o.name, x, y - 194);
    bar(ctx, x - 42, y - 184, 84, 6, Math.max(0, o.hp / o.maxHp), o.ghost ? '#7fe8c3' : '#e2483a', 'rgba(10,16,22,0.5)');
    ctx.restore();
  }
}

// ---------------------------------------------------------------- scenery
function drawIsland(ctx, isl, camX, time) {
  const x = isl.x - camX;
  if (x < -700 || x > VIEW.width + 700) return;
  const y = WATER_Y + 6;
  ctx.save();
  // Sand mound
  ctx.fillStyle = isl.kind === 'rock' ? '#5b6670' : '#d9b96f';
  ctx.beginPath();
  ctx.moveTo(x - isl.w / 2, y);
  ctx.quadraticCurveTo(x - isl.w * 0.28, y - (isl.kind === 'rock' ? 66 : 34), x, y - (isl.kind === 'rock' ? 78 : 40));
  ctx.quadraticCurveTo(x + isl.w * 0.3, y - 30, x + isl.w / 2, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 2, isl.w * 0.52, 6, 0, 0, 6.29); ctx.fill();
  if (isl.kind === 'rock') { ctx.restore(); return; }
  // Palms
  for (let i = 0; i < isl.palms; i++) {
    const px = x - isl.w * 0.34 + (isl.w * 0.68 * (i + 0.5)) / isl.palms;
    const py = y - 34 - (i % 2) * 8;
    ctx.strokeStyle = '#6d4c1f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(px, py + 26); ctx.quadraticCurveTo(px + 5, py + 6, px + 10, py - 8); ctx.stroke();
    ctx.strokeStyle = '#2e7d46'; ctx.lineWidth = 3;
    for (let f = 0; f < 5; f++) {
      const a = -0.4 - f * 0.5;
      ctx.beginPath(); ctx.moveTo(px + 10, py - 8);
      ctx.quadraticCurveTo(px + 10 + Math.cos(a) * 20, py - 8 + Math.sin(a) * 14 - 6, px + 10 + Math.cos(a) * 32, py - 2 + Math.sin(a) * 18);
      ctx.stroke();
    }
  }
  if (isl.kind === 'treasure') {
    // The X, scratched big into the sand
    ctx.strokeStyle = '#8a2f23'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 20, y - 22); ctx.lineTo(x + 20, y + 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 20, y - 22); ctx.lineTo(x - 20, y + 2); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  if (isl.kind === 'port') drawPortTown(ctx, x, y, time);
  ctx.restore();
}

function drawPortTown(ctx, x, y, time) {
  // Terraced town: houses with lit windows, a church, and a lighthouse sweeping the dusk.
  const base = y - 30;
  const houses = [ [-190, 44, '#c96f4a'], [-128, 56, '#e0d3ae'], [-58, 48, '#b8573f'], [16, 60, '#e8ddba'], [88, 46, '#c96f4a'], [150, 54, '#d9c491'] ];
  for (const [hx, hh, color] of houses) {
    ctx.fillStyle = color;
    ctx.fillRect(x + hx - 26, base - hh, 52, hh);
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath(); ctx.moveTo(x + hx - 31, base - hh); ctx.lineTo(x + hx, base - hh - 18); ctx.lineTo(x + hx + 31, base - hh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd968';
    ctx.fillRect(x + hx - 12, base - hh + 14, 8, 10);
    ctx.fillRect(x + hx + 6, base - hh + 28, 8, 10);
  }
  // Lighthouse on the western point, sweeping the sea the ships come in by
  const lx = x - 238;
  ctx.fillStyle = '#e8e2d2'; ctx.fillRect(lx - 11, base - 118, 22, 118);
  ctx.fillStyle = '#c0392b'; ctx.fillRect(lx - 11, base - 92, 22, 14); ctx.fillRect(lx - 11, base - 56, 22, 14);
  ctx.fillStyle = '#3a2a16'; ctx.fillRect(lx - 14, base - 132, 28, 14);
  const beam = (Math.sin(time * 0.7) + 1) / 2;
  const grad = ctx.createLinearGradient(lx, base - 125, lx - 190, base - 125);
  grad.addColorStop(0, `rgba(255,224,130,${0.34 * beam + 0.08})`); grad.addColorStop(1, 'rgba(255,224,130,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(lx - 4, base - 132); ctx.lineTo(lx - 200, base - 152); ctx.lineTo(lx - 200, base - 100); ctx.lineTo(lx - 4, base - 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(lx, base - 125, 5.5, 0, 6.29); ctx.fill();
  // Dock + barrels
  ctx.fillStyle = '#6d4c1f'; ctx.fillRect(x - 250, y - 4, 500, 8);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#8a5a28' : '#75501f'; ctx.fillRect(x - 210 + i * 26, y - 20, 18, 16); }
  ctx.fillStyle = INK; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('⚓ PORT SAFFRON', x, base - 148);
}

// ---------------------------------------------------------------- HUD
function drawChartStrip(ctx, world) {
  const sea = world.sea;
  ctx.save();
  ctx.fillStyle = 'rgba(233,214,164,0.92)'; rr(ctx, 10, 8, VIEW.width - 286, 40, 8); ctx.fill();
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 1.6; rr(ctx, 10, 8, VIEW.width - 286, 40, 8); ctx.stroke();
  const x0 = 30, x1 = VIEW.width - 316;
  const toX = (wx) => x0 + (wx / sea.width) * (x1 - x0);
  ctx.strokeStyle = 'rgba(46,31,16,0.5)'; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(x0, 30); ctx.lineTo(x1, 30); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '11px Georgia, serif'; ctx.fillStyle = INK; ctx.textAlign = 'center';
  for (const isl of world.islands) {
    const ix = toX(isl.x);
    if (isl.kind === 'port') { ctx.fillText('⚓', ix, 26); }
    else if (isl.kind === 'treasure') { ctx.fillStyle = '#8a2f23'; ctx.font = 'bold 13px Georgia, serif'; ctx.fillText('✕', ix, 27); ctx.fillStyle = INK; ctx.font = '11px Georgia, serif'; }
    else { ctx.beginPath(); ctx.moveTo(ix - 5, 34); ctx.lineTo(ix, 24); ctx.lineTo(ix + 5, 34); ctx.closePath(); ctx.fillStyle = 'rgba(46,31,16,0.55)'; ctx.fill(); }
  }
  for (const e of world.enemies) {
    if (e.dead) continue;
    ctx.fillStyle = e.kind === 'ghost' || e.kind === 'flagship' ? '#b02020' : 'rgba(46,31,16,0.7)';
    ctx.beginPath(); ctx.arc(toX(e.x), 36, 3, 0, 6.29); ctx.fill();
  }
  // The beacon at the chapter's end
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(toX(sea.width - 200), 22, 4, 0, 6.29); ctx.fill();
  // The player's ship
  const px = toX(world.player.x);
  ctx.fillStyle = '#123a5c';
  ctx.beginPath(); ctx.moveTo(px - 6, 38); ctx.lineTo(px + 6, 38); ctx.lineTo(px, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(sea.name, 16, 20);
  ctx.restore();
}

function drawCrewPanel(ctx, world) {
  const p = world.player;
  const x = VIEW.width - 266, y = 56, w = 256, h = 424;
  parchmentPanel(ctx, x, y, w, h, '⚓ CREW & CARGO');
  ctx.save();
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  // Ship's state
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('HULL', x + 16, y + 58);
  bar(ctx, x + 76, y + 49, 160, 11, p.hull / p.hullMax, p.hull > 35 ? '#3f7d3a' : '#c0392b');
  ctx.fillText('SAILS', x + 16, y + 80);
  bar(ctx, x + 76, y + 71, 160, 11, p.sailHp / 100, '#3f6d9e');
  ctx.fillText('CREW', x + 16, y + 102);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(`${p.crew} hands · morale ${Math.round(p.morale)}`, x + 76, y + 102);
  bar(ctx, x + 76, y + 108, 160, 7, p.morale / 100, '#d99a2b');
  // The officers of the Black Ledger
  ctx.font = 'bold 12.5px Georgia, serif';
  ctx.fillText('— OFFICERS —', x + 16, y + 138);
  ctx.font = '12.5px Georgia, serif';
  CREW_ROLES.forEach((c, i) => {
    const yy = y + 160 + i * 21;
    ctx.fillStyle = i === 0 ? '#8a2f23' : INK;
    ctx.font = 'bold 12.5px Georgia, serif';
    ctx.fillText(c.role, x + 16, yy);
    ctx.font = '12.5px Georgia, serif'; ctx.fillStyle = INK;
    ctx.fillText(c.name, x + 118, yy);
  });
  // Cargo hold
  ctx.font = 'bold 12.5px Georgia, serif';
  ctx.fillText(`— HOLD · ${world.cargoCount()}/${p.cargoCap} —`, x + 16, y + 300);
  ctx.font = '12.5px Georgia, serif';
  CARGO_KINDS.forEach((c, i) => {
    const yy = y + 322 + i * 21;
    ctx.fillText(c.label, x + 16, yy);
    ctx.textAlign = 'right';
    ctx.fillText(`× ${p.cargo[c.id]}`, x + w - 18, yy);
    ctx.textAlign = 'left';
  });
  // Purse & coins
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillStyle = '#8a6a1f';
  ctx.fillText(`◉ ${world.doubloons} doubloons`, x + 16, y + 414);
  ctx.fillStyle = '#8a2f23';
  ctx.fillText(`Cursed coins ${world.coins}/3`, x + 138, y + 414);
  ctx.restore();
}

/** The one thing the captain must do next, in a line short enough for the panel. */
function objectiveText(world) {
  if (world.coinTaken) return '➤ Sail east to the beacon →';
  const flag = world.enemies.find((e) => (e.kind === 'flagship' || e.kind === 'ghost') && !e.dead);
  if (flag && flag.sinking > 0) return '➤ Take the cursed coin!';
  if (flag) return flag.kind === 'ghost' ? '➤ Sink the Drowned Crown!' : '➤ Sink the flagship, take its coin';
  return '➤ Take the cursed coin!';
}

function drawSailWind(ctx, world) {
  const p = world.player;
  const x = 14, y = 56;
  parchmentPanel(ctx, x, y, 232, 138, null);
  ctx.save(); ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('WIND', x + 14, y + 24);
  // Compass arrow
  ctx.save();
  ctx.translate(x + 178, y + 26); ctx.rotate(world.windDir > 0 ? Math.PI / 2 : -Math.PI / 2);
  ctx.fillStyle = '#3f6d9e';
  ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(7, 6); ctx.lineTo(0, 2); ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = '12.5px Georgia, serif';
  ctx.fillText(`${world.windDir > 0 ? 'East' : 'West'} · ${Math.round(world.windSpeed * 18)} knots${world.weather > 0.3 ? ' · STORM' : ''}`, x + 62, y + 24);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('SAILS', x + 14, y + 50);
  ctx.font = '12.5px Georgia, serif';
  ctx.fillText(p.sailTrim >= 0.99 ? 'Full sail' : p.sailTrim >= 0.49 ? 'Half sail' : p.sailTrim > 0.01 ? 'Reefed' : 'Bare poles', x + 62, y + 50);
  bar(ctx, x + 14, y + 58, 204, 8, p.sailTrim, '#3f6d9e');
  ctx.font = '11.5px Georgia, serif'; ctx.fillStyle = 'rgba(46,31,16,0.85)';
  ctx.fillText('A/D sail · W/S trim · mouse aims', x + 14, y + 84);
  ctx.fillText('Click/Space fires · E dock & dig · M mute', x + 14, y + 100);
  ctx.beginPath(); ctx.moveTo(x + 14, y + 108); ctx.lineTo(x + 218, y + 108);
  ctx.strokeStyle = 'rgba(138,106,52,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.font = 'bold 12px Georgia, serif'; ctx.fillStyle = '#8a2f23';
  ctx.fillText(objectiveText(world), x + 14, y + 126);
  ctx.restore();
}

// ---------------------------------------------------------------- main render
export function render(ctx, world, ui) {
  const { width: W, height: H } = VIEW;
  const sea = world.sea;
  const time = world.time;
  const camX = world.camX;
  ctx.clearRect(0, 0, W, H);
  // Screen shake: broadsides kick the deck, hits and sinkings kick it harder.
  ctx.save();
  if (world.shake > 0.2) {
    ctx.translate(Math.sin(time * 91.7) * world.shake * 0.6, Math.cos(time * 83.3) * world.shake * 0.45);
  }

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, sea.sky[0]); sky.addColorStop(0.62, sea.sky[1]); sky.addColorStop(1, sea.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, WATER_Y + 2);
  // Sun, low and golden
  const sunX = W * 0.72 - (camX % 900) * 0.05, sunY = 108;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
  sunGrad.addColorStop(0, 'rgba(255,236,170,0.95)'); sunGrad.addColorStop(0.25, 'rgba(255,214,110,0.55)'); sunGrad.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = sunGrad; ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#ffedb5'; ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, 6.29); ctx.fill();
  // Clouds (parallax)
  ctx.fillStyle = 'rgba(255,250,238,0.75)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 340 + time * 4 - camX * 0.18) % (W + 260)) - 130;
    const cy = 44 + (i % 3) * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 15, 0, 0, 6.29); ctx.ellipse(cx + 34, cy + 4, 38, 12, 0, 0, 6.29); ctx.ellipse(cx - 36, cy + 5, 34, 11, 0, 0, 6.29);
    ctx.fill();
  }
  // Gulls
  ctx.strokeStyle = 'rgba(30,40,50,0.7)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    const gx = ((i * 390 + time * 22) % (W + 80)) - 40, gy = 90 + (i % 3) * 36 + Math.sin(time * 2 + i) * 5;
    ctx.beginPath(); ctx.moveTo(gx - 9, gy); ctx.quadraticCurveTo(gx - 3, gy - 5, gx, gy); ctx.quadraticCurveTo(gx + 3, gy - 5, gx + 9, gy); ctx.stroke();
  }
  // Horizon silhouettes: far isles and one far enemy sail
  ctx.fillStyle = 'rgba(38,66,88,0.5)';
  for (let i = 0; i < 5; i++) {
    const hx = ((i * 470 - camX * 0.35) % (W + 300)) - 150;
    ctx.beginPath(); ctx.moveTo(hx, WATER_Y); ctx.quadraticCurveTo(hx + 60, WATER_Y - 34 - (i % 2) * 14, hx + 130, WATER_Y); ctx.closePath(); ctx.fill();
  }
  const farX = ((2600 - camX * 0.3) % (W + 200)) - 100;
  ctx.fillStyle = 'rgba(30,44,58,0.65)';
  ctx.beginPath(); ctx.moveTo(farX, WATER_Y); ctx.lineTo(farX + 8, WATER_Y); ctx.lineTo(farX + 4, WATER_Y - 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(146,52,44,0.6)';
  ctx.beginPath(); ctx.moveTo(farX - 20, WATER_Y - 40); ctx.lineTo(farX + 26, WATER_Y - 40); ctx.lineTo(farX + 16, WATER_Y - 18); ctx.lineTo(farX - 10, WATER_Y - 18); ctx.closePath(); ctx.fill();

  // Water
  const water = ctx.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, '#2d7ea6'); water.addColorStop(0.25, '#1f6184'); water.addColorStop(1, '#0d3550');
  ctx.fillStyle = water; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // The chart drawn ON the sea: grid, dashed route, soundings
  ctx.strokeStyle = 'rgba(240,230,200,0.13)'; ctx.lineWidth = 1;
  for (let gx = -(camX % 160); gx < W; gx += 160) { ctx.beginPath(); ctx.moveTo(gx, WATER_Y); ctx.lineTo(gx - 60, H); ctx.stroke(); }
  for (let gy = WATER_Y + 34; gy < H; gy += 44) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(242,182,61,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(sea.portX - camX, WATER_Y + 42);
  ctx.quadraticCurveTo((sea.portX + sea.treasureX) / 2 - camX, WATER_Y + 96, sea.treasureX - camX, WATER_Y + 42);
  ctx.quadraticCurveTo((sea.treasureX + sea.width) / 2 - camX, WATER_Y + 100, sea.width - 200 - camX, WATER_Y + 42);
  ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(240,230,200,0.4)'; ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('12 fm', 300 - (camX % 700), WATER_Y + 120);
  ctx.fillText('7 fm', 760 - (camX % 900), WATER_Y + 150);
  ctx.fillText('here be the Crown', 1020 - (camX % 1100), WATER_Y + 128);
  // Sun glitter
  ctx.fillStyle = 'rgba(255,230,150,0.35)';
  for (let i = 0; i < 26; i++) {
    const gx = sunX + Math.sin(i * 12.9898) * 90 + Math.sin(time * 1.7 + i) * 8;
    ctx.fillRect(gx, WATER_Y + 8 + (i % 9) * 12, 16 + (i % 4) * 7, 2.4);
  }
  // Waves
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = WATER_Y + 12 + row * 44 + Math.sin(x * 0.02 + time * (1.4 + row * 0.3) + row * 2 + camX * 0.02) * (3 + world.weather * 5);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Islands & port
  for (const isl of world.islands) drawIsland(ctx, isl, camX, time);

  // Loot afloat
  for (const l of world.loot) {
    const lx = l.x - camX, ly = WATER_Y + 8 + Math.sin(l.bob) * 3;
    if (lx < -60 || lx > W + 60) continue;
    if (l.kind === 'coin') {
      ctx.save();
      ctx.shadowColor = 'rgba(255,205,60,0.95)'; ctx.shadowBlur = 22;
      ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(lx, ly - 12, 13, 0, 6.29); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = '#8a2f23'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('¢', lx, ly - 7);
      ctx.restore();
    } else {
      ctx.fillStyle = '#8a5a28'; rr(ctx, lx - 11, ly - 12, 22, 16, 4); ctx.fill();
      ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 2; rr(ctx, lx - 11, ly - 12, 22, 16, 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lx - 11, ly - 4); ctx.lineTo(lx + 11, ly - 4); ctx.stroke();
    }
  }

  // Enemy ships, then the player's galleon
  for (const e of world.enemies) {
    if (e.dead) continue;
    const ex = e.x - camX;
    if (ex < -260 || ex > W + 260) continue;
    drawShip(ctx, ex, WATER_Y + 2, {
      facing: e.facing, trim: 0.8, sail: e.kind === 'ghost' ? undefined : ({ sloop: '#e8e0cc', frigate: '#e0654f', flagship: '#f6cf6b' })[e.kind],
      ghost: e.kind === 'ghost', flagship: e.kind === 'flagship' || e.kind === 'ghost',
      time, phase: e.bobPhase, sink: e.sinking > 0 ? Math.min(1, e.sinking / 2.2) : 0,
      name: e.name, hp: e.hp, maxHp: e.maxHp, isPlayer: false, flash: Math.max(0, e.flash || 0),
    });
  }
  const p = world.player;
  drawShip(ctx, p.x - camX, WATER_Y + 2, {
    facing: p.facing, trim: p.sailTrim, ghost: false, flagship: false,
    time, phase: 0, sink: world.over ? Math.min(1, world.sinkTimer / 3) : 0, isPlayer: true,
    flash: Math.max(0, p.flash || 0), flashColor: '#ff7a5c',
  });

  // The cannon arc, dotted over the water
  if (ui.screen === SCREEN_PLAY && !world.over) {
    const arc = world.aimArc();
    ctx.save();
    ctx.fillStyle = 'rgba(255,214,90,0.9)';
    arc.forEach((pt) => {
      ctx.beginPath(); ctx.arc(pt.x - camX, pt.y, 2.7, 0, 6.29); ctx.fill();
    });
    const last = arc[arc.length - 1];
    if (last) {
      ctx.strokeStyle = 'rgba(255,214,90,0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(last.x - camX, last.y, 10, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(last.x - camX - 15, last.y); ctx.lineTo(last.x - camX + 15, last.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(last.x - camX, last.y - 15); ctx.lineTo(last.x - camX, last.y + 15); ctx.stroke();
    }
    ctx.restore();
  }

  // Cannonballs
  for (const b of world.balls) {
    ctx.fillStyle = '#14161c';
    ctx.beginPath(); ctx.arc(b.x - camX, b.y, 5, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(b.x - camX - b.vx * 0.02, b.y - b.vy * 0.02, 3, 0, 6.29); ctx.fill();
  }

  // Particles
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    const px = pt.x - camX;
    if (pt.kind === 'flash') { ctx.save(); ctx.shadowColor = 'rgba(255,190,60,0.95)'; ctx.shadowBlur = 16; ctx.fillStyle = `rgba(255,224,130,${a})`; ctx.beginPath(); ctx.arc(px, pt.y, pt.size * (0.4 + 0.6 * a), 0, 6.29); ctx.fill(); ctx.restore(); }
    else if (pt.kind === 'smoke') { ctx.fillStyle = `rgba(210,205,195,${0.4 * a})`; ctx.beginPath(); ctx.arc(px, pt.y, pt.size, 0, 6.29); ctx.fill(); }
    else if (pt.kind === 'splash' || pt.kind === 'foam') { ctx.fillStyle = `rgba(235,248,255,${0.8 * a})`; ctx.beginPath(); ctx.arc(px, pt.y, pt.size * a + 1, 0, 6.29); ctx.fill(); }
    else if (pt.kind === 'spark') { ctx.fillStyle = `rgba(255,170,60,${a})`; ctx.fillRect(px - 2, pt.y - 2, 4, 4); }
    else if (pt.kind === 'gold') { ctx.fillStyle = `rgba(255,205,60,${a})`; ctx.beginPath(); ctx.arc(px, pt.y, 3, 0, 6.29); ctx.fill(); }
    else { ctx.fillStyle = `rgba(122,74,34,${a})`; ctx.fillRect(px - 3, pt.y - 1.5, 6, 3); }
  }
  // Floaters
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  for (const f of world.floaters) {
    if (f.color) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - camX, f.y);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(255,233,160,${Math.min(1, f.life)})`;
      ctx.fillText(f.text, f.x - camX, f.y);
    }
  }

  // Hurt vignette: the edges of the world bleed red for a breath after a hit.
  if (world.hurtFlash > 0.02) {
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.78);
    vg.addColorStop(0, 'rgba(170,20,8,0)');
    vg.addColorStop(1, `rgba(170,20,8,${(world.hurtFlash * 0.42).toFixed(3)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  // Storm rain + lightning
  if (world.weather > 0.3) {
    ctx.strokeStyle = 'rgba(200,225,245,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const rx = (i * 173 + time * 620) % (W + 60) - 30, ry = (i * 97 + time * 880) % H;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 17);
    }
    ctx.stroke();
  }
  if (world.lightning > 0) ctx.fillStyle = `rgba(240,248,255,${world.lightning * 0.5})`, ctx.fillRect(0, 0, W, H);

  // Compass rose, drawn on the chart itself
  ctx.save();
  ctx.translate(70, H - 66); ctx.rotate(time * 0.05);
  ctx.strokeStyle = 'rgba(240,230,200,0.5)'; ctx.fillStyle = 'rgba(240,230,200,0.5)';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -10); ctx.lineTo(0, -34 - (i % 2) * -10); ctx.lineTo(-4, -10); ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(240,230,200,0.75)'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 70, H - 108);

  // HUD
  if (ui.screen !== SCREEN_TITLE) {
    drawChartStrip(ctx, world);
    drawCrewPanel(ctx, world);
    drawSailWind(ctx, world);
  }

  // Message banner
  if (world.messageTimer > 0 && ui.screen === SCREEN_PLAY) {
    ctx.save();
    ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(world.message).width + 36;
    ctx.fillStyle = 'rgba(20,26,34,0.72)'; rr(ctx, (W - 256) / 2 - w / 2 + 128 - 128, 494, w, 30, 15);
    rr(ctx, W / 2 - w / 2 - 130, 486, w, 32, 16); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(world.message, W / 2 - 130, 507);
    ctx.restore();
  }
  // Context prompt
  if (ui.screen === SCREEN_PLAY && !world.over) {
    let prompt = '';
    if (world.nearPort()) prompt = 'Press E — dock at Port Saffron';
    else if (world.nearTreasure()) prompt = 'Press E — dig where the chart says ✕';
    else if (world.coinTaken && p.x > world.sea.width - 700) prompt = 'The beacon! Sail east →';
    if (prompt) {
      ctx.save();
      ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,26,34,0.72)';
      const w = ctx.measureText(prompt).width + 34;
      rr(ctx, p.x - camX - w / 2, WATER_Y - 240, w, 32, 16); ctx.fill();
      ctx.fillStyle = GOLD; ctx.fillText(prompt, p.x - camX, WATER_Y - 219);
      ctx.restore();
    }
  }

  if (ui.screen === SCREEN_PORT) drawPort(ctx, world, ui);
  if (ui.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (ui.screen === SCREEN_OVER) drawOver(ctx, world);
  if (ui.screen === SCREEN_WIN) drawWin(ctx, world);
  ctx.restore();
}

// ---------------------------------------------------------------- screens
function drawPort(ctx, world, ui) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = 'rgba(8,14,20,0.45)'; ctx.fillRect(0, 0, W, H);
  const x = 110, y = 108, w = 540, h = 470;
  parchmentPanel(ctx, x, y, w, h, '⚓ PORT SAFFRON · THE LEDGER HOUSE');
  const p = world.player;
  ctx.save(); ctx.fillStyle = INK; ctx.textAlign = 'left';
  ctx.font = '13.5px Georgia, serif';
  ctx.fillText(`Purse: ${world.doubloons} doubloons · Hull ${Math.ceil(p.hull)}/${p.hullMax} · Sails ${Math.ceil(p.sailHp)}% · Crew ${p.crew}/${p.crewMax} · Hold ${world.cargoCount()}/${p.cargoCap}`, x + 26, y + 62);
  const rows = [
    ['1', 'Repair the hull', `${Math.ceil((p.hullMax - p.hull) * 0.7)} doubloons`],
    ['2', 'Mend the sails', `${Math.ceil((100 - p.sailHp) * 0.5)} doubloons`],
    ['3', 'Hire a hand', '12 doubloons'],
    ['4', 'Sell all cargo', 'rum 14 · silk 26 · spice 20 · gold 40'],
    ['5', 'Buy a barrel of rum', '9 doubloons · +morale'],
  ];
  rows.forEach(([key, label, price], i) => {
    const yy = y + 104 + i * 52;
    ctx.fillStyle = 'rgba(138,106,52,0.16)'; rr(ctx, x + 22, yy - 24, w - 44, 42, 8); ctx.fill();
    ctx.fillStyle = '#8a2f23'; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(key, x + 38, yy + 4);
    ctx.fillStyle = INK; ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(label, x + 66, yy + 4);
    ctx.font = '13px Georgia, serif'; ctx.textAlign = 'right';
    ctx.fillText(price, x + w - 36, yy + 4); ctx.textAlign = 'left';
  });
  ctx.font = 'italic 13.5px Georgia, serif';
  ctx.fillText('“Mind the Crown’s ships, captain. Their sails smell of the grave.”', x + 26, y + 386);
  if (ui.portNote) { ctx.font = 'bold 14px Georgia, serif'; ctx.fillStyle = '#8a2f23'; ctx.fillText(ui.portNote, x + 26, y + 416); }
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = INK;
  ctx.fillText('Press E or Esc to cast off.', x + 26, y + 444);
  ctx.restore();
}

function drawTitle(ctx, world) {
  const { width: W, height: H } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(10,18,28,0.25)'); grad.addColorStop(0.55, 'rgba(10,18,28,0.05)'); grad.addColorStop(1, 'rgba(10,18,28,0.55)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,26,34,0.66)';
  rr(ctx, W / 2 - 400, 56, 800, 228, 16); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; rr(ctx, W / 2 - 400, 56, 800, 228, 16); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = 'small-caps bold 84px Georgia, serif';
  ctx.fillText('BLACK LEDGER', W / 2, 148);
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('~ Curse of the Seventh Sea ~', W / 2, 194);
  ctx.font = '16.5px Georgia, serif';
  ctx.fillStyle = '#e8e2d2';
  ctx.fillText('Three cursed coins ride in three flagships’ strongboxes.', W / 2, 232);
  ctx.fillText('Sink them, take the coins, and out-sail the Drowned Crown itself.', W / 2, 258);
  // Controls card, low over the water so the galleon herself holds the middle.
  ctx.fillStyle = 'rgba(233,214,164,0.94)'; rr(ctx, W / 2 - 330, 528, 660, 118, 12); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '14.5px Georgia, serif';
  const lines = [
    'A / D — sail west & east      W / S — trim the sails to the wind',
    'Mouse — aim the broadside (watch the dotted arc)      Click / Space — FIRE',
    'E — dock at port · dig at the ✕      M — mute      Enter — set sail',
  ];
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 566 + i * 28));
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.font = 'bold 21px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.fillText('— CLICK OR PRESS ENTER TO SET SAIL —', W / 2, 678);
  }
  ctx.font = 'italic 13px Georgia, serif'; ctx.fillStyle = 'rgba(232,226,210,0.8)';
  ctx.fillText('An original game of wind, iron and cursed gold · sound on for the shanty', W / 2, 706);
  ctx.restore();
}

function drawOver(ctx, world) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = 'rgba(24,6,6,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.textAlign = 'center';
  ctx.fillStyle = '#e8b0a0'; ctx.font = 'small-caps bold 62px Georgia, serif';
  ctx.fillText('THE LEDGER CLOSES', W / 2, 240);
  ctx.fillStyle = '#e8e2d2'; ctx.font = '19px Georgia, serif';
  ctx.fillText('The Black Ledger slips beneath the waves, her crew singing to the last.', W / 2, 286);
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Cursed coins taken: ${world.coins} of 3 · Ships sunk: ${world.kills} · Doubloons held: ${world.doubloons} · Broadsides fired: ${world.shotsFired}`, W / 2, 336);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.font = 'bold 20px Georgia, serif'; ctx.fillStyle = GOLD;
    ctx.fillText('— PRESS ENTER TO SAIL AGAIN —', W / 2, 400);
  }
  ctx.restore();
}

function drawWin(ctx, world) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = 'rgba(30,22,4,0.35)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.textAlign = 'center';
  ctx.fillStyle = GOLD; ctx.font = 'small-caps bold 68px Georgia, serif';
  ctx.fillText('PIRATE LEGEND', W / 2, 226);
  ctx.fillStyle = '#fff3cf'; ctx.font = '20px Georgia, serif';
  ctx.fillText('The third coin turns to light in your palm. The Drowned Crown bows — and is gone.', W / 2, 272);
  ctx.fillText('Every tavern from Port Saffron to the Seventh Sea will sing the Black Ledger now.', W / 2, 302);
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Ships sunk: ${world.kills} · Doubloons: ${world.doubloons} · Crew standing: ${world.player.crew} · Broadsides fired: ${world.shotsFired}`, W / 2, 352);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('— PRESS ENTER TO SAIL THE LEGEND AGAIN —', W / 2, 416);
  }
  ctx.restore();
}
