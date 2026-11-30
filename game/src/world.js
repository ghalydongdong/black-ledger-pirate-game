// Black Ledger: the simulation. A galleon on a long charted sea per chapter: wind and
// sail trim set her speed, mouse-aimed cannon arcs fight enemy sails, ports trade and
// re-crew her, a buried X pays out once per chapter, and each chapter's flagship
// carries one of the three cursed coins of the Drowned Crown. Take all three from
// their flagships and the legend — and the game — is won.

import { GRAVITY, SEAS, VIEW, WATER_Y } from './config.js';
import { makeRng, randInt, randRange, pick } from './random.js';

export const EV_BOOM = 1, EV_SPLASH = 2, EV_HIT = 4, EV_COIN = 8, EV_THUNDER = 16, EV_CLICK = 32;

const ENEMY_KINDS = {
  sloop: { hp: 70, speed: 52, damage: 6, reload: 3.4, sail: '#e8e0cc', name: 'Sloop' },
  frigate: { hp: 130, speed: 42, damage: 9, reload: 3.0, sail: '#d84f3d', name: 'Frigate' },
  flagship: { hp: 260, speed: 36, damage: 12, reload: 2.7, sail: '#f2b63d', name: 'Flagship' },
  ghost: { hp: 560, speed: 40, damage: 15, reload: 2.4, sail: '#9fe8d8', name: 'The Drowned Crown' },
};

export class World {
  constructor(seed = 1) {
    this.baseSeed = seed;
    this.reset();
  }

  reset() {
    this.seaIndex = 0;
    this.time = 0;
    this.doubloons = 60;
    this.coins = 0;
    this.kills = 0;
    this.shotsFired = 0;
    this.over = false;
    this.won = false;
    this.sinkTimer = 0;
    this.player = {
      x: 420, vx: 0, facing: 1, hull: 100, hullMax: 100, sailHp: 100,
      sailTrim: 1, crew: 18, crewMax: 24, morale: 78,
      cargo: { rum: 2, silk: 1, spice: 0, gold: 0 }, cargoCap: 12,
      fireCd: 0, aimAngle: -0.6, aimPower: 520, healFlash: 0,
    };
    this.startSea(0);
  }

  startSea(index) {
    this.seaIndex = index;
    const sea = SEAS[index];
    this.sea = sea;
    const rng = makeRng(this.baseSeed * 1000 + index * 77 + 5);
    this.rng = rng;
    this.windDir = 1;
    this.windSpeed = 0.55;
    this.windTimer = 6;
    this.weather = 0;
    this.weatherTimer = 14;
    this.lightning = 0;
    this.lightningTimer = randRange(rng, 5, 11);
    this.balls = [];
    this.loot = [];
    this.particles = [];
    this.floaters = [];
    this.enemies = [];
    this.islands = [];
    // Charted isles: the port, the treasure isle, and wild isles between.
    this.islands.push({ x: sea.portX, w: 560, kind: 'port', palms: 5 });
    this.islands.push({ x: sea.treasureX, w: 300, kind: 'treasure', palms: 3 });
    for (let x = 800; x < sea.width - 600; x += randRange(rng, 700, 1300)) {
      if (Math.abs(x - sea.portX) < 620 || Math.abs(x - sea.treasureX) < 480) continue;
      this.islands.push({ x, w: randRange(rng, 200, 460), kind: rng() < 0.24 ? 'rock' : 'isle', palms: randInt(rng, 1, 5) });
    }
    this.islands.sort((a, b) => a.x - b.x);
    // Enemy sails: regulars spread along the sea, one flagship guarding the coin.
    const flagX = Math.min(sea.width - 1400, sea.treasureX + 1500);
    for (let i = 0; i < sea.enemies; i++) {
      const kind = i % 2 === 0 ? 'sloop' : 'frigate';
      this.spawnEnemy(kind, 1800 + i * ((sea.width - 3200) / Math.max(1, sea.enemies)) + randRange(rng, -200, 200));
    }
    const ghost = index === SEAS.length - 1;
    this.spawnEnemy(ghost ? 'ghost' : 'flagship', flagX);
    this.treasureDug = false;
    this.coinTaken = false;
    this.player.x = 420;
    this.player.vx = 0;
    this.message = `${sea.name} — find the flagship, take its cursed coin.`;
    this.messageTimer = 6;
    this.camX = 0;
  }

  spawnEnemy(kind, x) {
    const spec = ENEMY_KINDS[kind];
    const hp = kind === 'flagship' || kind === 'ghost' ? this.sea.flagshipHp : spec.hp;
    this.enemies.push({
      kind, x, vx: 0, hp, maxHp: hp, facing: -1,
      fireCd: randRange(this.rng, 1.5, 3.5), bobPhase: randRange(this.rng, 0, 6.28),
      name: kind === 'ghost' ? spec.name : `${spec.name} ${pick(this.rng, ['“Petrel”', '“Widow”', '“San Roque”', '“Kestrel”', '“Banshee”', '“Albatross”'])}`,
      sinking: 0, dead: false,
    });
  }

  cargoCount() {
    const c = this.player.cargo;
    return c.rum + c.silk + c.spice + c.gold;
  }

  setAim(worldX, worldY) {
    const p = this.player;
    const mx = p.x + p.facing * 30, my = WATER_Y - 62;
    const dx = worldX - mx, dy = worldY - my;
    let angle = Math.atan2(dy, dx);
    // Broadsides fire outward and up: clamp to a useful arc on the facing side.
    if (p.facing > 0) angle = Math.max(-1.25, Math.min(0.15, angle));
    else angle = Math.max(Math.PI - 0.15, Math.min(Math.PI + 1.25, angle));
    const dist = Math.hypot(dx, dy);
    p.aimAngle = angle;
    p.aimPower = Math.max(300, Math.min(820, dist * 1.6));
  }

  /** Where a ball fired now would fly: points along the arc, for the drawn preview. */
  aimArc() {
    const p = this.player;
    const pts = [];
    let x = p.x + p.facing * 46, y = WATER_Y - 62;
    let vx = Math.cos(p.aimAngle) * p.aimPower, vy = Math.sin(p.aimAngle) * p.aimPower;
    const dt = 0.055;
    for (let i = 0; i < 42; i++) {
      pts.push({ x, y });
      x += vx * dt; y += vy * dt; vy += GRAVITY * dt;
      if (y > WATER_Y + 4) break;
    }
    return pts;
  }

  fire(side) {
    const p = this.player;
    const fromPlayer = side === 'player';
    const ship = fromPlayer ? p : side;
    if (fromPlayer) {
      if (p.fireCd > 0 || this.over) return 0;
      p.fireCd = 0.85;
      this.shotsFired += 1;
    }
    const spec = fromPlayer ? null : ENEMY_KINDS[ship.kind];
    const angle = fromPlayer ? p.aimAngle : ship.aimAngle || 0;
    const power = fromPlayer ? p.aimPower : ship.aimPower || 480;
    const n = fromPlayer ? 3 : (ship.kind === 'sloop' ? 2 : 3);
    let ev = EV_BOOM;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * 0.035;
      const a = angle + spread;
      const pw = power * (1 + (i - (n - 1) / 2) * 0.03);
      this.balls.push({
        x: ship.x + (fromPlayer ? p.facing : ship.facing) * 46,
        y: WATER_Y - 62,
        vx: Math.cos(a) * pw, vy: Math.sin(a) * pw,
        owner: fromPlayer ? 'player' : 'enemy',
        damage: fromPlayer ? 16 : spec.damage,
      });
    }
    // Muzzle smoke.
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x: ship.x + (fromPlayer ? p.facing : ship.facing) * 52, y: WATER_Y - 66,
        vx: randRange(this.rng, -14, 14) + (fromPlayer ? p.facing : ship.facing) * 30,
        vy: randRange(this.rng, -26, -4), life: randRange(this.rng, 0.5, 1.1), maxLife: 1.1, kind: 'smoke', size: randRange(this.rng, 5, 11),
      });
    }
    return ev;
  }

  burst(x, y, kind, n, spread = 60) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y, vx: randRange(this.rng, -spread, spread), vy: randRange(this.rng, -spread * 1.4, -10),
        life: randRange(this.rng, 0.35, 0.9), maxLife: 0.9, kind, size: randRange(this.rng, 2, 5),
      });
    }
  }

  step(dt, input) {
    let ev = 0;
    this.time += dt;
    const p = this.player;
    if (this.messageTimer > 0) this.messageTimer -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.healFlash > 0) p.healFlash -= dt;

    // --- wind & weather ---
    this.windTimer -= dt;
    if (this.windTimer <= 0) {
      this.windTimer = randRange(this.rng, 6, 13);
      if (this.rng() < 0.4) this.windDir *= -1;
      this.windSpeed = randRange(this.rng, 0.25, 1);
    }
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = randRange(this.rng, 10, 20);
      this.weather = this.weather > 0.3 ? 0 : this.sea.storm;
    }
    if (this.weather > 0.3) {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) { this.lightning = 1; this.lightningTimer = randRange(this.rng, 4, 10); ev |= EV_THUNDER; }
    }
    if (this.lightning > 0) this.lightning = Math.max(0, this.lightning - dt * 2.4);

    // --- sailing ---
    if (input.sailDelta) p.sailTrim = Math.max(0, Math.min(1, p.sailTrim + input.sailDelta));
    const sailArea = 0.25 + 0.75 * p.sailTrim * (p.sailHp / 100);
    let target = 0;
    if (input.steer !== 0) {
      p.facing = input.steer;
      const withWind = Math.sign(input.steer) === this.windDir;
      const windFactor = withWind ? 1 : 0.42;
      target = input.steer * (36 + 225 * sailArea * windFactor * (0.35 + 0.65 * this.windSpeed));
      if (this.weather > 0.3) target *= 1.12;
    }
    const drift = this.windDir * this.windSpeed * 16;
    p.vx += ((target + drift) - p.vx) * Math.min(1, dt * 1.6);
    if (!this.over) p.x = Math.max(160, Math.min(this.sea.width - 160, p.x + p.vx * dt));
    if (Math.abs(p.vx) > 30 && this.rng() < 0.3) {
      this.particles.push({ x: p.x - p.facing * 78, y: WATER_Y + 8, vx: -p.vx * 0.2, vy: randRange(this.rng, -16, -4), life: 0.5, maxLife: 0.5, kind: 'foam', size: randRange(this.rng, 2, 5) });
    }

    if (input.fire) ev |= this.fire('player');

    // --- enemies ---
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.sinking > 0) { e.sinking += dt; if (e.sinking > 2.2) e.dead = true; continue; }
      const dx = p.x - e.x;
      const adx = Math.abs(dx);
      e.facing = dx > 0 ? 1 : -1;
      let want = 0;
      if (adx > 520) want = Math.sign(dx) * ENEMY_KINDS[e.kind].speed;
      else if (adx < 320) want = -Math.sign(dx) * ENEMY_KINDS[e.kind].speed * 0.7;
      e.vx += (want - e.vx) * Math.min(1, dt * 1.2);
      e.x = Math.max(140, Math.min(this.sea.width - 140, e.x + e.vx * dt));
      e.fireCd -= dt;
      if (e.fireCd <= 0 && adx > 240 && adx < 760 && !this.over) {
        e.fireCd = ENEMY_KINDS[e.kind].reload * randRange(this.rng, 0.9, 1.25);
        // Solve a rough arc onto the player's near future, with honest error.
        const tFly = adx / 430;
        const tx = p.x + p.vx * tFly * 0.7 + randRange(this.rng, -70, 70);
        const ty = WATER_Y - 60;
        const mx = e.x + e.facing * 46, my = WATER_Y - 62;
        const power = 500;
        const ddx = tx - mx;
        const angle = Math.atan2(ty - my - 0.5 * GRAVITY * Math.pow(Math.abs(ddx) / power, 2) * Math.sign(1), ddx);
        e.aimAngle = Math.atan2((ty - my) - 0.5 * GRAVITY * Math.pow(ddx / (power * Math.cos(Math.atan2(ty - my, ddx))), 2), ddx);
        e.aimAngle = angle;
        e.aimPower = power;
        ev |= this.fire(e);
      }
    }

    // --- cannonballs ---
    for (const b of this.balls) {
      b.vy += GRAVITY * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > WATER_Y + 6) {
        b.gone = true; ev |= EV_SPLASH;
        this.burst(b.x, WATER_Y + 2, 'splash', 7, 34);
        continue;
      }
      const targets = b.owner === 'player' ? this.enemies : [p];
      for (const t of targets) {
        if (t.dead || t.sinking > 0) continue;
        if (Math.abs(b.x - t.x) < 92 && b.y > WATER_Y - 108 && b.y < WATER_Y + 14) {
          b.gone = true; ev |= EV_HIT;
          this.burst(b.x, b.y, 'spark', 9, 80);
          this.burst(b.x, b.y, 'plank', 5, 60);
          if (b.owner === 'player') this.damageEnemy(t, b.damage);
          else this.damagePlayer(b.damage);
          break;
        }
      }
    }
    this.balls = this.balls.filter((b) => !b.gone && b.x > -100 && b.x < this.sea.width + 100);

    // --- loot ---
    for (const l of this.loot) {
      l.bob += dt * 2;
      if (Math.abs(l.x - p.x) < 84 && !this.over) {
        l.taken = true; ev |= EV_COIN;
        if (l.kind === 'coin') {
          this.coins += 1; this.coinTaken = true;
          this.message = `Cursed coin ${this.coins} of 3 is yours! Sail east to the beacon.`;
          this.burst(l.x, WATER_Y - 30, 'gold', 26, 90);
        } else if (l.kind === 'doubloons') {
          this.doubloons += l.amount; this.floaters.push({ x: l.x, y: WATER_Y - 90, text: `+${l.amount} doubloons`, life: 1.6 });
        } else {
          if (this.cargoCount() < p.cargoCap) { p.cargo[l.kind] += 1; this.floaters.push({ x: l.x, y: WATER_Y - 90, text: `+1 ${l.kind}`, life: 1.6 }); }
          else { this.doubloons += 8; this.floaters.push({ x: l.x, y: WATER_Y - 90, text: 'Hold full · +8', life: 1.6 }); }
        }
        this.messageTimer = 4;
      }
    }
    this.loot = this.loot.filter((l) => !l.taken);

    // --- particles & floaters ---
    for (const pt of this.particles) {
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.kind === 'splash' || pt.kind === 'spark' || pt.kind === 'gold') pt.vy += 300 * dt;
      if (pt.kind === 'smoke') { pt.vy -= 12 * dt; pt.size += 6 * dt; }
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floaters) { f.life -= dt; f.y -= 26 * dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);

    // --- chapter gate: sail east past the beacon with the coin ---
    if (this.coinTaken && p.x > this.sea.width - 260 && !this.over) {
      if (this.seaIndex === SEAS.length - 1) { this.won = true; }
      else {
        this.startSea(this.seaIndex + 1);
        this.message = `${this.sea.name} — the curse deepens. Coin ${this.coins} of 3 aboard.`;
        this.messageTimer = 6;
      }
    }

    // --- sinking ---
    if (p.hull <= 0 && !this.over) { this.over = true; this.sinkTimer = 0; }
    if (this.over) this.sinkTimer += dt;

    this.camX = Math.max(0, Math.min(this.sea.width - VIEW.width, p.x - VIEW.width * 0.44));
    return ev;
  }

  damageEnemy(e, dmg) {
    e.hp -= dmg;
    if (e.hp <= 0 && e.sinking === 0) {
      e.sinking = 0.001;
      this.kills += 1;
      this.burst(e.x, WATER_Y - 40, 'plank', 16, 110);
      this.burst(e.x, WATER_Y - 20, 'smoke', 10, 40);
      // The sea gives back: loot, and for a flagship, the cursed coin.
      this.loot.push({ x: e.x - 30, kind: 'doubloons', amount: randInt(this.rng, 12, 30), bob: 0 });
      if (this.rng() < 0.8) this.loot.push({ x: e.x + 44, kind: pick(this.rng, ['rum', 'silk', 'spice']), bob: 2 });
      if (e.kind === 'flagship' || e.kind === 'ghost') {
        this.loot.push({ x: e.x + 6, kind: 'coin', bob: 1 });
        this.message = 'The flagship is sinking — take her cursed coin!';
        this.messageTimer = 5;
      } else {
        this.message = `${e.name} is sinking!`;
        this.messageTimer = 3;
      }
    }
  }

  damagePlayer(dmg) {
    const p = this.player;
    if (this.rng() < 0.3) { p.sailHp = Math.max(0, p.sailHp - dmg * 0.7); }
    else p.hull = Math.max(0, p.hull - dmg);
    if (this.rng() < 0.22 && p.crew > 4) { p.crew -= 1; p.morale = Math.max(5, p.morale - 6); }
  }

  nearPort() { return Math.abs(this.player.x - this.sea.portX) < 210; }
  nearTreasure() { return Math.abs(this.player.x - this.sea.treasureX) < 150 && !this.treasureDug; }

  dig() {
    if (!this.nearTreasure()) return 0;
    this.treasureDug = true;
    const p = this.player;
    const gold = randInt(this.rng, 45, 80);
    this.doubloons += gold;
    if (this.cargoCount() < p.cargoCap) p.cargo.gold += 1;
    p.morale = Math.min(100, p.morale + 10);
    this.burst(this.sea.treasureX, WATER_Y - 26, 'gold', 34, 80);
    this.message = `The X pays out: ${gold} doubloons in cursed gold!`;
    this.messageTimer = 5;
    return EV_COIN;
  }

  /** Port actions by number: 1 repair, 2 sails, 3 crew, 4 sell all, 5 buy rum. Returns a note. */
  portAction(n) {
    const p = this.player;
    if (n === 1) {
      const cost = Math.ceil((p.hullMax - p.hull) * 0.9);
      if (p.hull >= p.hullMax) return 'Hull already sound.';
      if (this.doubloons < cost) return 'Not enough doubloons to repair.';
      this.doubloons -= cost; p.hull = p.hullMax; p.healFlash = 1;
      return `Hull repaired for ${cost}.`;
    }
    if (n === 2) {
      const cost = Math.ceil((100 - p.sailHp) * 0.5);
      if (p.sailHp >= 100) return 'Sails already whole.';
      if (this.doubloons < cost) return 'Not enough doubloons for canvas.';
      this.doubloons -= cost; p.sailHp = 100; p.healFlash = 1;
      return `Sails mended for ${cost}.`;
    }
    if (n === 3) {
      if (p.crew >= p.crewMax) return 'The ship is fully crewed.';
      if (this.doubloons < 12) return 'A hand costs 12 doubloons.';
      this.doubloons -= 12; p.crew += 1; p.morale = Math.min(100, p.morale + 3);
      return 'A new hand signs the ledger.';
    }
    if (n === 4) {
      const prices = { rum: 14, silk: 26, spice: 20, gold: 40 };
      let total = 0;
      for (const k of Object.keys(prices)) { total += p.cargo[k] * prices[k]; p.cargo[k] = 0; }
      if (total === 0) return 'The hold is empty.';
      this.doubloons += total;
      return `Cargo sold for ${total} doubloons.`;
    }
    if (n === 5) {
      if (this.doubloons < 9) return 'Rum costs 9 doubloons a barrel.';
      if (this.cargoCount() >= p.cargoCap) return 'The hold is full.';
      this.doubloons -= 9; p.cargo.rum += 1; p.morale = Math.min(100, p.morale + 5);
      return 'Rum aboard — morale rises.';
    }
    return '';
  }
}
