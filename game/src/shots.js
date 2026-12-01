// The screenshot scenes behind ?shot=cover|title|battle|port|glory&seed=N. Each one builds
// a real world from the seed and plays the real rules forward with scripted hands on
// the helm, so every screenshot is an honest render of the game's own code — and the
// same seed always gives the same frame.

import { STEP, WATER_Y } from './config.js';
import { SCREEN_PLAY, SCREEN_PORT, SCREEN_TITLE } from './render.js';

function idle(world, seconds) {
  for (let i = 0; i < seconds / STEP; i++) {
    world.step(STEP, { steer: 0, sailDelta: 0, fire: false });
  }
}

function sailTo(world, x, seconds) {
  for (let i = 0; i < seconds / STEP; i++) {
    const steer = Math.sign(x - world.player.x);
    world.step(STEP, { steer, sailDelta: 0, fire: false });
    if (Math.abs(world.player.x - x) < 30) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'battle') {
    // Open water, a frigate closing to cannon range, a flagship's sail on the
    // horizon — and our broadside already in the air along the dotted arc.
    sailTo(world, 3050, 30);
    const frigate = world.enemies.find((e) => e.kind === 'frigate') || world.enemies[0];
    const flagship = world.enemies.find((e) => e.kind === 'flagship');
    for (const e of world.enemies) {
      if (e !== frigate && e !== flagship) e.x = world.player.x - 2600;
    }
    frigate.x = world.player.x + 500; frigate.hp = frigate.maxHp * 0.62;
    if (flagship) flagship.x = world.player.x + 1130;
    world.player.facing = 1;
    world.setAim(frigate.x - 30, WATER_Y - 330);
    world.step(STEP, { steer: 0, sailDelta: 0, fire: true });
    for (let i = 0; i < 22; i++) world.step(STEP, { steer: 0, sailDelta: 0, fire: false });
    world.setAim(frigate.x - 30, WATER_Y - 330);
    world.camX = world.player.x - 380; // compose: both ships clear of the panels
    return { screen: SCREEN_PLAY, portNote: '' };
  }
  if (name === 'cover') {
    // The cover: the whole game in one frame — our galleon trading broadsides
    // with a frigate at close range, the flagship's sail marked on the chart
    // strip, the dotted arc in the air, and the crew & cargo panel open.
    sailTo(world, 3050, 30);
    const frigate = world.enemies.find((e) => e.kind === 'frigate') || world.enemies[0];
    const flagship = world.enemies.find((e) => e.kind === 'flagship');
    for (const e of world.enemies) {
      if (e !== frigate && e !== flagship) e.x = world.player.x - 2600;
    }
    frigate.x = world.player.x + 500; frigate.hp = frigate.maxHp * 0.62;
    if (flagship) flagship.x = world.player.x + 1130;
    world.player.facing = 1;
    world.setAim(frigate.x - 30, WATER_Y - 330);
    world.step(STEP, { steer: 0, sailDelta: 0, fire: true });
    for (let i = 0; i < 22; i++) world.step(STEP, { steer: 0, sailDelta: 0, fire: false });
    world.setAim(frigate.x - 30, WATER_Y - 330);
    world.camX = world.player.x - 330; // compose: both ships clear of the panels
    return { screen: SCREEN_PLAY, portNote: '' };
  }
  if (name === 'port') {
    world.player.x = world.sea.portX;
    world.player.vx = 0;
    idle(world, 2);
    world.camX = world.sea.portX - 920; // the town in frame beside the ledger house
    return { screen: SCREEN_PORT, portNote: 'Cargo sold for 66 doubloons.' };
  }
  if (name === 'glory') {
    // The last chapter: storm light, the ghost flagship alongside, gold in the air.
    world.startSea(2);
    world.coins = 2;
    world.weather = 0.8;
    world.lightning = 0.65;
    world.player.x = 4300;
    const ghost = world.enemies.find((e) => e.kind === 'ghost');
    for (const e of world.enemies) if (e !== ghost) e.x = world.player.x - 3000;
    if (ghost) { ghost.x = world.player.x + 430; ghost.hp = ghost.maxHp * 0.55; }
    world.player.facing = 1;
    world.setAim(world.player.x + 410, WATER_Y - 330);
    world.step(STEP, { steer: 0, sailDelta: 0, fire: true });
    for (let i = 0; i < 22; i++) world.step(STEP, { steer: 0, sailDelta: 0, fire: false });
    world.burst(world.player.x + 240, WATER_Y - 60, 'gold', 22, 70);
    world.setAim(world.player.x + 410, WATER_Y - 330);
    world.camX = world.player.x - 380;
    world.message = 'The Drowned Crown itself — take her coin, captain!';
    world.messageTimer = 99;
    return { screen: SCREEN_PLAY, portNote: '' };
  }
  // title: the galleon at rest under a golden sky, a few seconds into a calm sea.
  idle(world, 4);
  return { screen: SCREEN_TITLE, portNote: '' };
}
