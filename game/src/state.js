// Bramble & Basil — game state and rules. Pure logic: no canvas, no DOM.
// A plot holds at most one crop; weeds and pests are the two troubles to clear.

import {
  COLS, ROWS, CROPS, CROP_KEYS, DAYS_PER_SEASON, TOTAL_DAYS,
  MAX_HEARTS, WATER_PER_DAY, MAX_SEEDS_HELD, DAILY_SEEDS,
  seasonOf, seasonName, starCropOf, rankTitle,
} from './config.js';
import { makeRng, shuffle } from './random.js';

export function emptyPlot() {
  return {
    crop: null,      // crop key or null
    grown: 0,        // watered days accumulated
    watered: false,  // watered today
    dryDays: 0,      // consecutive unwatered days
    weed: false,
    pest: false,
    wilted: false,
  };
}

export function newGame(seed) {
  const rng = makeRng(seed == null ? (Date.now() % 2147483647) : seed);
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(emptyPlot());
  return {
    screen: 'title', // 'title' | 'play' | 'over'
    rng,
    day: 1,
    score: 0,
    hearts: MAX_HEARTS,
    water: WATER_PER_DAY,
    seeds: { radish: 3, carrot: 2, pumpkin: 1 },
    plots,
    tool: 'water',
    harvested: 0,
    weedsPulled: 0,
    pestsShooed: 0,
    planted: 0,
    wateredCount: 0,
    message: 'Welcome to Bramble & Basil! Plant a seed, water it daily.',
    overReason: '',
    overTitle: '',
    floats: [],   // {x, y, text, born} floating score popups
    drops: [],    // {x, y, vy, born} watering droplets
    startedAt: Date.now(),
  };
}

export function seasonIndex(state) {
  return seasonOf(state.day);
}

export function starCrop(state) {
  return starCropOf(state.day);
}

export function cropValue(state, key) {
  const base = CROPS[key].value;
  return starCrop(state) === key ? base * 2 : base;
}

export function isMature(plot) {
  return plot.crop !== null && plot.grown >= CROPS[plot.crop].days;
}

export function growthStage(plot) {
  // 0 seed, 1 sprout, 2 growing, 3 almost, 4 mature
  if (plot.crop === null) return 0;
  if (isMature(plot)) return 4;
  const p = plot.grown / CROPS[plot.crop].days;
  if (p <= 0) return 0;
  if (p < 0.34) return 1;
  if (p < 0.67) return 2;
  return 3;
}

export function plotAt(state, col, row) {
  return state.plots[row * COLS + col];
}

function addFloat(state, x, y, text) {
  state.floats.push({ x, y, text, born: Date.now() });
  if (state.floats.length > 12) state.floats.shift();
}

export function plantSeed(state, plot, key, x, y) {
  if (state.screen !== 'play') return false;
  if (plot.crop !== null || plot.weed || plot.wilted) {
    state.message = plot.weed
      ? 'A weed blocks this bed — hoe it first.'
      : plot.wilted
        ? 'A wilted plant blocks this bed — hoe it clear.'
        : 'This bed already has a crop.';
    return false;
  }
  if ((state.seeds[key] | 0) <= 0) {
    state.message = `No ${CROPS[key].name} seeds left — more arrive tomorrow morning.`;
    return false;
  }
  state.seeds[key]--;
  plot.crop = key;
  plot.grown = 0;
  plot.dryDays = 0;
  state.planted++;
  state.message = `Planted a ${CROPS[key].name}. Water it every day to grow.`;
  return true;
}

export function waterPlot(state, plot, x, y) {
  if (state.screen !== 'play') return false;
  if (plot.crop === null) {
    state.message = 'Nothing to water here — plant a seed first.';
    return false;
  }
  if (plot.wilted) {
    state.message = 'This plant has wilted. Hoe it clear and replant.';
    return false;
  }
  if (plot.watered) {
    state.message = 'Already watered today.';
    return false;
  }
  if (state.water <= 0) {
    state.message = 'The can is empty — it refills tomorrow morning.';
    return false;
  }
  state.water--;
  plot.watered = true;
  plot.dryDays = 0;
  state.wateredCount++;
  for (let i = 0; i < 5; i++) {
    state.drops.push({ x: x + (i - 2) * 9, y: y - 18, vy: 90 + i * 12, born: Date.now() });
  }
  state.message = 'Splish! Watered. It will grow overnight.';
  return true;
}

export function hoePlot(state, plot, x, y) {
  if (state.screen !== 'play') return false;
  if (plot.pest) {
    plot.pest = false;
    state.pestsShooed++;
    state.message = 'Shooed the aphid away. The crop is safe.';
    return true;
  }
  if (plot.weed) {
    plot.weed = false;
    state.weedsPulled++;
    state.message = 'Weed pulled. The bed is clear again.';
    return true;
  }
  if (plot.wilted) {
    plot.crop = null;
    plot.wilted = false;
    plot.grown = 0;
    plot.dryDays = 0;
    state.message = 'Cleared the wilted plant. Ready to replant.';
    return true;
  }
  state.message = 'Nothing to hoe here.';
  return false;
}

export function harvestPlot(state, plot, x, y) {
  if (state.screen !== 'play') return false;
  if (plot.crop === null || !isMature(plot)) return false;
  const key = plot.crop;
  const value = cropValue(state, key);
  state.score += value;
  state.harvested++;
  addFloat(state, x, y, `+${value}`);
  plot.crop = null;
  plot.grown = 0;
  plot.watered = false;
  plot.dryDays = 0;
  const star = starCrop(state) === key ? ' Star crop — double points!' : '';
  state.message = `Harvested a ${CROPS[key].name} for ${value} points.${star}`;
  return true;
}

// One click on a plot: harvest when ripe, else apply the chosen tool.
export function actOnPlot(state, index, x, y) {
  const plot = state.plots[index];
  if (plot === undefined) return false;
  if (isMature(plot)) return harvestPlot(state, plot, x, y);
  if (CROP_KEYS.includes(state.tool)) return plantSeed(state, plot, state.tool, x, y);
  if (state.tool === 'water') return waterPlot(state, plot, x, y);
  if (state.tool === 'hoe') return hoePlot(state, plot, x, y);
  return false;
}

function spawnWeeds(state) {
  const empty = state.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.crop === null && !p.weed && !p.wilted)
    .map(({ i }) => i);
  const shuffled = shuffle(state.rng, empty);
  const count = Math.min(empty.length, state.day >= 8 ? 2 : 1);
  for (let i = 0; i < count; i++) state.plots[shuffled[i]].weed = true;
  return count;
}

function spawnPest(state) {
  if (state.day < 3) return false;
  const cropped = state.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.crop !== null && !p.wilted && !p.pest)
    .map(({ i }) => i);
  if (cropped.length === 0) return false;
  if (state.rng() < 0.6) {
    const target = cropped[Math.floor(state.rng() * cropped.length)];
    state.plots[target].pest = true;
    return true;
  }
  return false;
}

export function endDay(state) {
  if (state.screen !== 'play') return;
  let wiltedNow = 0;
  let weedBites = 0;
  for (const plot of state.plots) {
    if (plot.crop !== null && !plot.wilted) {
      if (plot.watered) {
        plot.grown++;
        plot.dryDays = 0;
      } else {
        plot.dryDays++;
        if (plot.dryDays >= 2) {
          plot.wilted = true;
          wiltedNow++;
        }
      }
      plot.watered = false;
    }
    if (plot.pest) {
      // An aphid nibbles one day of growth, then leaves.
      plot.grown = Math.max(0, plot.grown - 1);
      plot.pest = false;
    }
    if (plot.weed) weedBites++;
  }
  if (weedBites > 0) {
    state.hearts = Math.max(0, state.hearts - weedBites);
    state.message = `${weedBites} weed${weedBites > 1 ? 's' : ''} left overnight — the garden lost ${weedBites} heart${weedBites > 1 ? 's' : ''}!`;
  } else if (wiltedNow > 0) {
    state.message = `${wiltedNow} thirsty plant${wiltedNow > 1 ? 's' : ''} wilted. Hoe them clear.`;
  } else {
    state.message = 'A quiet night. The garden grows.';
  }

  if (state.hearts <= 0) {
    state.screen = 'over';
    state.overTitle = 'THE GARDEN WILTED…';
    state.overReason = 'Too many weeds were left standing overnight.';
    return;
  }

  state.day++;
  if (state.day > TOTAL_DAYS) {
    state.screen = 'over';
    state.overTitle = 'HARVEST FESTIVAL!';
    state.overReason = 'Fifteen days, three seasons — the harvest is in.';
    return;
  }

  // Morning: refill the can, deliver seeds, stir up trouble.
  state.water = WATER_PER_DAY;
  for (const key of CROP_KEYS) {
    state.seeds[key] = Math.min(MAX_SEEDS_HELD, (state.seeds[key] | 0) + DAILY_SEEDS[key]);
  }
  const weeds = spawnWeeds(state);
  const pest = spawnPest(state);
  if (weeds > 0 && weedBites === 0) {
    state.message += ` ${weeds} new weed${weeds > 1 ? 's' : ''} sprouted — hoe them!`;
  }
  if (pest) state.message += ' An aphid is nibbling a crop!';
  if (state.day % DAYS_PER_SEASON === 1 && state.day > 1) {
    state.message = `A new season begins: ${seasonName(state.day)}! Star crop is ${CROPS[starCrop(state)].name} (double points).`;
  }
}

export function startGame(state) {
  const fresh = newGame();
  fresh.screen = 'play';
  return fresh;
}

export function finalStats(state) {
  return {
    score: state.score,
    days: Math.min(state.day, TOTAL_DAYS),
    harvested: state.harvested,
    planted: state.planted,
    watered: state.wateredCount,
    weeds: state.weedsPulled,
    pests: state.pestsShooed,
    rank: rankTitle(state.score),
  };
}
