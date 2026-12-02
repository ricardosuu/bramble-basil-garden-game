// Bramble & Basil — deterministic states for screenshots.
// ?shot=start|play|harvest|finale|end&seed=1 builds the same garden every
// time, through the same state the game itself uses. The screenshots are
// real renders of this code, never staged pictures.

import { CROP_KEYS } from './config.js';
import { newGame, emptyPlot } from './state.js';

function setPlot(state, index, patch) {
  Object.assign(state.plots[index], emptyPlot(), patch);
}

export function applyShot(state, name) {
  if (name === 'start') {
    state.screen = 'title';
    return state;
  }
  if (name === 'play') {
    // Summer, day 6: beds at every stage, a weed, an aphid, can in hand.
    state.screen = 'play';
    state.day = 6;
    state.score = 145;
    state.hearts = 4;
    state.water = 4;
    state.seeds = { radish: 2, carrot: 1, pumpkin: 0 };
    state.tool = 'water';
    setPlot(state, 0, { crop: 'radish', grown: 1 });
    setPlot(state, 1, { crop: 'radish', grown: 2, watered: true });
    setPlot(state, 2, { crop: 'carrot', grown: 1, watered: true });
    setPlot(state, 3, { crop: 'carrot', grown: 2 });
    setPlot(state, 4, { crop: 'pumpkin', grown: 2 });
    setPlot(state, 5, { crop: 'pumpkin', grown: 4, watered: true });
    setPlot(state, 6, { crop: 'radish', grown: 0 });
    setPlot(state, 7, { crop: 'carrot', grown: 3 });
    setPlot(state, 8, { weed: true });
    setPlot(state, 9, { crop: 'pumpkin', grown: 3, pest: true });
    setPlot(state, 10, { crop: 'carrot', grown: 2, watered: true });
    setPlot(state, 11, { crop: 'radish', grown: 1 });
    state.message = 'Summer day 6 — water the thirsty beds before nightfall.';
    return state;
  }
  if (name === 'harvest') {
    // Autumn, day 11: ripe crops everywhere, ready to pick.
    state.screen = 'play';
    state.day = 11;
    state.score = 320;
    state.hearts = 5;
    state.water = 3;
    state.seeds = { radish: 1, carrot: 2, pumpkin: 1 };
    state.tool = 'water';
    setPlot(state, 0, { crop: 'pumpkin', grown: 5 });
    setPlot(state, 1, { crop: 'carrot', grown: 3, watered: true });
    setPlot(state, 2, { crop: 'radish', grown: 2 });
    setPlot(state, 3, { crop: 'pumpkin', grown: 5, watered: true });
    setPlot(state, 4, { crop: 'carrot', grown: 2 });
    setPlot(state, 5, { crop: 'radish', grown: 1 });
    setPlot(state, 6, { crop: 'pumpkin', grown: 3 });
    setPlot(state, 7, { crop: 'carrot', grown: 3 });
    setPlot(state, 8, { crop: 'radish', grown: 2, watered: true });
    setPlot(state, 9, { crop: 'pumpkin', grown: 4 });
    setPlot(state, 10, { crop: 'carrot', grown: 1 });
    setPlot(state, 11, { weed: true });
    state.message = 'Autumn day 11 — pumpkins are ripe! Click a glowing crop to harvest.';
    return state;
  }
  if (name === 'finale') {
    // Day 15, one button away from the real Harvest Festival screen.
    state.screen = 'play';
    state.day = 15;
    state.score = 486;
    state.hearts = 3;
    state.water = 2;
    state.seeds = { radish: 0, carrot: 1, pumpkin: 0 };
    state.tool = 'hoe';
    state.harvested = 14;
    state.planted = 18;
    state.wateredCount = 32;
    state.weedsPulled = 6;
    state.pestsShooed = 3;
    setPlot(state, 0, { crop: 'pumpkin', grown: 5 });
    setPlot(state, 1, { crop: 'carrot', grown: 3 });
    setPlot(state, 2, { crop: 'radish', grown: 2 });
    setPlot(state, 3, { crop: 'pumpkin', grown: 4, watered: true });
    setPlot(state, 4, { crop: 'carrot', grown: 2 });
    setPlot(state, 5, { weed: true });
    setPlot(state, 6, { crop: 'radish', grown: 1 });
    setPlot(state, 7, { crop: 'pumpkin', grown: 2 });
    setPlot(state, 8, { crop: 'carrot', grown: 3 });
    setPlot(state, 9, { crop: 'radish', grown: 0 });
    setPlot(state, 10, { crop: 'carrot', grown: 1 });
    setPlot(state, 11, { crop: 'pumpkin', grown: 1 });
    state.message = 'Last day — press END DAY for the Harvest Festival!';
    return state;
  }
  if (name === 'end') {
    // The settlement screen itself, as the game draws it.
    state.screen = 'over';
    state.day = 15;
    state.score = 486;
    state.hearts = 3;
    state.harvested = 14;
    state.planted = 18;
    state.wateredCount = 32;
    state.weedsPulled = 6;
    state.pestsShooed = 3;
    state.overTitle = 'HARVEST FESTIVAL!';
    state.overReason = 'Fifteen days, three seasons — the harvest is in.';
    return state;
  }
  return state;
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1');
  if (shot === null) return null;
  const state = newGame(Number.isFinite(seed) ? seed : 1);
  return applyShot(state, shot);
}
