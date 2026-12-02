// Bramble & Basil — configuration: crops, seasons, board and economy.
// Every number that shapes play lives here so tuning never touches logic.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const COLS = 4;
export const ROWS = 3;
export const PLOT_W = 220;
export const PLOT_H = 140;
export const PLOT_GAP_X = 24;
export const PLOT_GAP_Y = 20;
export const GARDEN_X = (VIEW_W - (COLS * PLOT_W + (COLS - 1) * PLOT_GAP_X)) / 2;
export const GARDEN_Y = 112;

export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = 15;
export const MAX_HEARTS = 5;
export const WATER_PER_DAY = 6;
export const MAX_SEEDS_HELD = 9;

// A crop: days counts watered days only, value is its harvest score.
export const CROPS = {
  radish: {
    key: 'radish',
    name: 'Radish',
    days: 2,
    value: 10,
    bulb: '#e2546e',
    bulbDark: '#b83a52',
    leaf: '#3f9e4d',
    leafDark: '#2c7a38',
  },
  carrot: {
    key: 'carrot',
    name: 'Carrot',
    days: 3,
    value: 20,
    bulb: '#f5821f',
    bulbDark: '#c85f0e',
    leaf: '#4c9a3f',
    leafDark: '#35702c',
  },
  pumpkin: {
    key: 'pumpkin',
    name: 'Pumpkin',
    days: 5,
    value: 40,
    bulb: '#f2a007',
    bulbDark: '#c07d05',
    leaf: '#3e7d32',
    leafDark: '#2b5c23',
  },
};
export const CROP_KEYS = ['radish', 'carrot', 'pumpkin'];

export const SEASONS = [
  { name: 'Spring', star: 'radish', sky: '#dcefc9', soil: '#7a5230', soilWet: '#5d3c22', grass: '#8fce6e' },
  { name: 'Summer', star: 'carrot', sky: '#fdf0bf', soil: '#8a5f36', soilWet: '#684423', grass: '#7cc45e' },
  { name: 'Autumn', star: 'pumpkin', sky: '#ffe3bd', soil: '#7d4f2a', soilWet: '#5c3719', grass: '#c9a24a' },
];

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

export function starCropOf(day) {
  return SEASONS[seasonOf(day)].star;
}

// Morning seed delivery: free seeds, capped so the choice stays real.
export const DAILY_SEEDS = { radish: 2, carrot: 1, pumpkin: 1 };

export function rankTitle(score) {
  if (score >= 500) return 'Legend of the Patch';
  if (score >= 300) return 'Master Gardener';
  if (score >= 150) return 'Green Thumb';
  return 'Sprout Tender';
}
