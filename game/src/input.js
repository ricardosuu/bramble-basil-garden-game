// Bramble & Basil — mouse and keyboard input.
// Geometry comes from render.js so a click and a drawing never disagree.

import { COLS, ROWS, CROP_KEYS, TOTAL_DAYS } from './config.js';
import { plotRect, TOOL_CARDS, END_DAY_BTN } from './render.js';
import { actOnPlot, endDay } from './state.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function hitTest(state, x, y) {
  if (state.screen !== 'play') return null;
  if (inside(x, y, END_DAY_BTN)) return { type: 'end' };
  for (const card of TOOL_CARDS) {
    if (inside(x, y, card)) return { type: 'tool', id: card.id };
  }
  for (let i = 0; i < COLS * ROWS; i++) {
    const r = plotRect(i);
    if (inside(x, y, r)) return { type: 'plot', index: i, x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  return null;
}

// A click. Returns 'start' or 'restart' when the screen changes, else true
// when the click did something, false when it did nothing.
export function clickAt(state, x, y) {
  if (state.screen === 'title') return 'start';
  if (state.screen === 'over') return 'restart';
  const hit = hitTest(state, x, y);
  if (hit === null) return false;
  if (hit.type === 'end') {
    endDay(state);
    return true;
  }
  if (hit.type === 'tool') {
    state.tool = hit.id;
    state.message = CROP_KEYS.includes(hit.id)
      ? `${hit.id[0].toUpperCase() + hit.id.slice(1)} seeds in hand — click a bed to plant.`
      : hit.id === 'water'
        ? 'Watering can in hand — click a crop to water it.'
        : 'Hoe in hand — click weeds, aphids or wilted plants.';
    return true;
  }
  return actOnPlot(state, hit.index, hit.x, hit.y);
}

// A key press. Same return contract as clickAt.
export function keyPress(state, key) {
  if (state.screen === 'title' && (key === 'Enter' || key === ' ')) return 'start';
  if (state.screen === 'over' && (key === 'r' || key === 'R' || key === 'Enter' || key === ' ')) return 'restart';
  if (state.screen !== 'play') return false;
  if (key === '1') { state.tool = 'radish'; return true; }
  if (key === '2') { state.tool = 'carrot'; return true; }
  if (key === '3') { state.tool = 'pumpkin'; return true; }
  if (key === '4' || key === 'w' || key === 'W') { state.tool = 'water'; return true; }
  if (key === '5' || key === 'h' || key === 'H') { state.tool = 'hoe'; return true; }
  if (key === ' ' || key === 'Enter') {
    endDay(state);
    return true;
  }
  return false;
}
