// Black Ledger: Curse of the Seventh Sea — boot, loop and screens.
// Fixed-step simulation, one render per animation frame. With ?shot=<scene> the
// game stages that screenshot scene instead and holds the frame.

import { STEP, VIEW } from './config.js';
import { Input } from './input.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_PORT, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { Sound } from './audio.js';
import { World, EV_BOOM, EV_COIN, EV_HIT, EV_SINK, EV_SPLASH, EV_THUNDER } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');

const world = new World(seed);
const input = new Input(canvas);
const sound = new Sound();
const ui = { screen: SCREEN_TITLE, portNote: '' };

if (shotName) {
  const staged = stageShot(shotName, world);
  ui.screen = staged.screen;
  ui.portNote = staged.portNote || '';
  render(ctx, world, ui);
  document.title = 'SHOT-READY';
  // Hold the staged frame (a gentle redraw keeps the same picture if the tab repaints).
  setInterval(() => render(ctx, world, ui), 500);
} else {
  let last = performance.now();
  let acc = 0;
  let announced = '';

  function playEvents(ev) {
    if (ev & EV_BOOM) sound.boom(false);
    if (ev & EV_HIT) sound.hit();
    if (ev & EV_SINK) sound.sunk();
    if (ev & EV_SPLASH) sound.splash();
    if (ev & EV_COIN) sound.coin();
    if (ev & EV_THUNDER) sound.thunder();
  }

  function startRun() {
    world.reset();
    ui.screen = SCREEN_PLAY;
    ui.portNote = '';
  }

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    if (ui.screen !== SCREEN_PLAY) acc = 0;

    const clicked = input.takeClick();
    if (clicked || input.pressed.size) sound.unlock();

    if (ui.screen === SCREEN_TITLE) {
      world.step(STEP, { steer: 0, sailDelta: 0, fire: false });
      if (clicked || input.take('Enter')) { sound.click(); startRun(); }
    } else if (ui.screen === SCREEN_OVER || ui.screen === SCREEN_WIN) {
      world.step(STEP, { steer: 0, sailDelta: 0, fire: false });
      if (input.take('Enter')) { sound.click(); startRun(); }
    } else if (ui.screen === SCREEN_PORT) {
      for (const n of [1, 2, 3, 4, 5]) {
        if (input.take(`Digit${n}`)) { ui.portNote = world.portAction(n); sound.click(); }
      }
      if (input.take('KeyE') || input.take('Escape')) { ui.screen = SCREEN_PLAY; sound.click(); }
    } else {
      // PLAY: fixed steps so the sea behaves the same on every machine.
      let steps = 0;
      while (acc >= STEP && steps < 5) {
        const sailDelta = input.sailRate() * STEP * 0.9;
        const fire = input.mouse.down || input.keys.has('Space');
        const ev = world.step(STEP, { steer: input.steer(), sailDelta, fire });
        playEvents(ev);
        acc -= STEP; steps += 1;
      }
      world.setAim(world.camX + input.mouse.x, input.mouse.y);
      sound.shanty(dt, true);
      if (input.take('KeyE')) {
        if (world.nearPort()) { ui.screen = SCREEN_PORT; ui.portNote = ''; sound.click(); }
        else playEvents(world.dig());
      }
      if (world.over && world.sinkTimer > 2.4) ui.screen = SCREEN_OVER;
      if (world.won) ui.screen = SCREEN_WIN;
    }
    if (input.take('KeyM')) sound.toggleMute();

    render(ctx, world, ui);
    const line = ui.screen === SCREEN_PLAY
      ? `Sailing ${world.sea.name}. Hull ${Math.ceil(world.player.hull)} of ${world.player.hullMax}. ${world.doubloons} doubloons. Cursed coins ${world.coins} of 3.`
      : ui.screen;
    if (line !== announced) { announced = line; status.textContent = line; }
    input.endFrame();
  }
  requestAnimationFrame(frame);
}
