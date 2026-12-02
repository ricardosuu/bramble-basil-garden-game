// Bramble & Basil — entry point: the loop, the canvas, the wiring.
// A shot in the URL (?shot=play&seed=1) jumps straight to that garden;
// otherwise the game opens on its title screen.

import { VIEW_W, VIEW_H } from './config.js';
import { newGame, startGame } from './state.js';
import { render } from './render.js';
import { clickAt, keyPress, hitTest } from './input.js';
import { shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

canvas.width = VIEW_W;
canvas.height = VIEW_H;

let state = shotFromUrl() ?? newGame();
const ui = { hover: null, mouse: null };

function setStatus() {
  const season = ['Spring', 'Summer', 'Autumn'][Math.min(2, Math.floor((state.day - 1) / 5))];
  statusEl.textContent = state.screen === 'title'
    ? 'Bramble and Basil: a tiny garden game. Click to start.'
    : state.screen === 'over'
      ? `${state.overTitle} Final score ${state.score}. Click to play again.`
      : `Day ${state.day} of 15, ${season}. Score ${state.score}. Hearts ${state.hearts}. Water ${state.water}. ${state.message}`;
}

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = toCanvas(event);
  ui.mouse = p;
  ui.hover = state.screen === 'play' ? hitTest(state, p.x, p.y) : null;
});

canvas.addEventListener('pointerleave', () => {
  ui.mouse = null;
  ui.hover = null;
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toCanvas(event);
  const result = clickAt(state, p.x, p.y);
  if (result === 'start') state = startGame(state);
  else if (result === 'restart') state = startGame(state);
  setStatus();
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  const result = keyPress(state, event.key);
  if (result === 'start' || result === 'restart') state = startGame(state);
  setStatus();
});

function frame(time) {
  render(ctx, state, ui, time);
  requestAnimationFrame(frame);
}

setStatus();
requestAnimationFrame(frame);
