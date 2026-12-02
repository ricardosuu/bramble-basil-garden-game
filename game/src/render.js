// Bramble & Basil — all canvas drawing. One job: turn state into a picture.
// The HUD is drawn big on purpose: score on top, hearts in a corner, the
// day and season calendar on screen, the toolbar below the beds.

import {
  VIEW_W, VIEW_H, COLS, ROWS, PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y,
  GARDEN_X, GARDEN_Y, CROPS, CROP_KEYS, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS,
  seasonOf, starCropOf,
} from './config.js';
import { isMature, growthStage, seasonIndex, starCrop, finalStats } from './state.js';

export function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

// Toolbar cards, in the same order the input handler checks them.
export const TOOL_CARDS = [
  { id: 'radish', label: 'Radish', x: 24, y: 620, w: 150, h: 150 },
  { id: 'carrot', label: 'Carrot', x: 186, y: 620, w: 150, h: 150 },
  { id: 'pumpkin', label: 'Pumpkin', x: 348, y: 620, w: 150, h: 150 },
  { id: 'water', label: 'Water', x: 522, y: 620, w: 150, h: 150 },
  { id: 'hoe', label: 'Hoe', x: 684, y: 620, w: 150, h: 150 },
];
export const END_DAY_BTN = { x: 880, y: 630, w: 220, h: 110 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 20, s / 20);
  ctx.beginPath();
  ctx.moveTo(10, 18);
  ctx.bezierCurveTo(0, 10, 0, 2, 5, 2);
  ctx.bezierCurveTo(8, 2, 10, 5, 10, 7);
  ctx.bezierCurveTo(10, 5, 12, 2, 15, 2);
  ctx.bezierCurveTo(20, 2, 20, 10, 10, 18);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ef4b6b' : '#4a4038';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = filled ? '#a92c46' : '#6b5f52';
  ctx.stroke();
  ctx.restore();
}

function drawDrop(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 20, s / 20);
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.bezierCurveTo(16, 9, 18, 13, 18, 16);
  ctx.arc(10, 16, 8, 0, Math.PI, false);
  ctx.bezierCurveTo(2, 13, 4, 9, 10, 0);
  ctx.closePath();
  ctx.fillStyle = color || '#3fa7e0';
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.22, len / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawCan(ctx, x, y, s) {
  // A watering can, spout pointing left-down.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 60, s / 60);
  ctx.fillStyle = '#5b8dd9';
  ctx.strokeStyle = '#2f5e9e';
  ctx.lineWidth = 2;
  rr(ctx, 8, 18, 34, 26, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(8, 26);
  ctx.lineTo(-8, 36);
  ctx.lineTo(-6, 42);
  ctx.lineTo(10, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-9, 40, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#7fb2ec';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(25, 18, 7, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#2f5e9e';
  ctx.fillRect(38, 24, 6, 4);
  ctx.restore();
}

function drawHoe(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 60, s / 60);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(14, 6);
  ctx.lineTo(40, 44);
  ctx.stroke();
  ctx.fillStyle = '#9aa0a6';
  ctx.strokeStyle = '#5d6166';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 44);
  ctx.lineTo(56, 40);
  ctx.lineTo(52, 52);
  ctx.lineTo(38, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCrop(ctx, key, stage, cx, cy, s, time) {
  const crop = CROPS[key];
  const bob = stage === 4 ? Math.sin(time / 350 + cx) * 3 : 0;
  const y = cy + bob;
  ctx.save();
  ctx.translate(cx, y);
  if (stage === 0) {
    // Freshly sown: three seed dots in the soil.
    ctx.fillStyle = '#e8d9a8';
    for (const [dx, dy] of [[-12, 4], [0, -4], [12, 5]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Leaves grow with the stage.
  const leafLen = (stage === 1 ? 16 : stage === 2 ? 26 : stage === 3 ? 32 : 38) * s;
  drawLeaf(ctx, -6 * s, -4 * s, leafLen, -0.7, crop.leaf);
  drawLeaf(ctx, 6 * s, -4 * s, leafLen, 0.7, crop.leafDark);
  drawLeaf(ctx, 0, -8 * s, leafLen * 0.9, 0, crop.leaf);
  if (key === 'radish') {
    const r = (stage === 1 ? 6 : stage === 2 ? 10 : stage === 3 ? 14 : 18) * s;
    ctx.beginPath();
    ctx.arc(0, 6 * s, r, 0, Math.PI * 2);
    ctx.fillStyle = crop.bulb;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.3, r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  } else if (key === 'carrot') {
    const h = (stage === 1 ? 10 : stage === 2 ? 18 : stage === 3 ? 26 : 32) * s;
    ctx.beginPath();
    ctx.moveTo(-9 * s, 2 * s);
    ctx.lineTo(9 * s, 2 * s);
    ctx.lineTo(0, 2 * s + h);
    ctx.closePath();
    ctx.fillStyle = crop.bulb;
    ctx.fill();
    ctx.strokeStyle = crop.bulbDark;
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(-5 * s, 10 * s);
    ctx.lineTo(5 * s, 10 * s);
    ctx.moveTo(-3 * s, 18 * s);
    ctx.lineTo(3 * s, 18 * s);
    ctx.stroke();
  } else {
    // Pumpkin: a ribbed round fruit.
    const r = (stage === 1 ? 8 : stage === 2 ? 14 : stage === 3 ? 20 : 26) * s;
    ctx.beginPath();
    ctx.ellipse(0, 8 * s, r, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fillStyle = crop.bulb;
    ctx.fill();
    ctx.strokeStyle = crop.bulbDark;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(0, 8 * s, r * 0.55, r * 0.85, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 8 * s, r * 0.55, r * 0.85, 0, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#6b4a1f';
    ctx.fillRect(-2 * s, (8 - r) * s - 6 * s, 4 * s, 8 * s);
  }
  ctx.restore();
}

function drawWeed(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#1e5c26';
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(Math.sin(a) * 14 * s, -16 * s, Math.sin(a) * 20 * s, -26 * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffcf3f';
  ctx.font = `bold ${Math.round(20 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, -30 * s);
  ctx.restore();
}

function drawBug(ctx, x, y, s, time) {
  const wob = Math.sin(time / 200 + x) * 3;
  ctx.save();
  ctx.translate(x + wob, y);
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9 * s, 6.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2b2b';
  ctx.lineWidth = 1.6 * s;
  for (const [dx, dy] of [[-6, -6], [0, -8], [6, -6], [-6, 6], [0, 8], [6, 6]]) {
    ctx.beginPath();
    ctx.moveTo(dx * s * 0.8, dy * s * 0.5);
    ctx.lineTo(dx * s * 1.4, dy * s);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(6 * s, -2 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.arc(6 * s, 2 * s, 1.8 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlot(ctx, state, index, time, hover) {
  const plot = state.plots[index];
  const r = plotRect(index);
  const season = SEASONS[seasonIndex(state)];
  const soil = plot.watered ? season.soilWet : season.soil;
  ctx.save();
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = soil;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (const fy of [r.y + 42, r.y + 82, r.y + 118]) {
    ctx.beginPath();
    ctx.moveTo(r.x + 14, fy);
    ctx.lineTo(r.x + r.w - 14, fy);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 + 8;
  if (plot.wilted) {
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 18);
    ctx.quadraticCurveTo(cx - 22, cy - 6, cx - 8, cy - 14);
    ctx.moveTo(cx + 14, cy + 18);
    ctx.quadraticCurveTo(cx + 20, cy - 2, cx + 6, cy - 12);
    ctx.stroke();
    ctx.fillStyle = '#ffcf3f';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WILTED — hoe it', cx, r.y + 24);
  } else if (plot.crop !== null) {
    drawCrop(ctx, plot.crop, growthStage(plot), cx, cy, 1.0, time);
    if (isMature(plot)) {
      // Golden glow + READY tag.
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time / 300);
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ READY ★', cx, r.y + 24);
      ctx.restore();
    }
    if (plot.pest) drawBug(ctx, cx + 52, cy - 18, 1.0, time);
  }
  if (plot.weed) drawWeed(ctx, r.x + 34, r.y + r.h - 18, 1.0);
  if (plot.watered && plot.crop !== null) {
    drawDrop(ctx, r.x + r.w - 22, r.y + 20, 16, '#7cc4f0');
  }
  if (hover && hover.type === 'plot' && hover.index === index) {
    ctx.save();
    rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 16);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffd94d';
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('S C O R E', 22, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(state.score), 22, 52);
  // Day + season, centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const season = SEASONS[seasonIndex(state)];
  ctx.fillText(`DAY ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}  ·  ${season.name.toUpperCase()}`, VIEW_W / 2, 38);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`STAR CROP: ${CROPS[starCrop(state)].name.toUpperCase()} ×2`, VIEW_W / 2, 54);
  // Hearts, top right.
  for (let i = 0; i < 5; i++) {
    drawHeart(ctx, VIEW_W - 34 - i * 32, 22, 22, i < state.hearts);
  }
  // Water left.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`× ${state.water}`, VIEW_W - 200, 34);
  drawDrop(ctx, VIEW_W - 238, 26, 22);
  ctx.fillStyle = '#c9b8a3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WATER LEFT TODAY', VIEW_W - 200, 52);
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(0, 62, VIEW_W, 34);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEASON', 22, 84);
  const x0 = 110;
  const cw = 66;
  const gap = 4;
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const x = x0 + (d - 1) * (cw + gap);
    const done = d < state.day;
    const current = d === state.day;
    ctx.fillStyle = done ? '#5d5346' : SEASONS[s].grass;
    if (current) ctx.fillStyle = '#ffd94d';
    rr(ctx, x, 68, cw, 22, 5);
    ctx.fill();
    ctx.fillStyle = current ? '#3d2b1a' : '#20301a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cw / 2, 84);
    if (current) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      rr(ctx, x - 2, 66, cw + 4, 26, 6);
      ctx.stroke();
    }
  }
  // (Star crop of the season is named in the top bar.)
}

function drawToolbar(ctx, state, time, hover) {
  ctx.fillStyle = '#3d2b1a';
  ctx.fillRect(0, 600, VIEW_W, VIEW_H - 600);
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(0, 600, VIEW_W, 4);
  for (const card of TOOL_CARDS) {
    const selected = state.tool === card.id;
    const isSeed = CROP_KEYS.includes(card.id);
    const isStar = isSeed && starCrop(state) === card.id;
    ctx.save();
    rr(ctx, card.x, card.y, card.w, card.h, 12);
    ctx.fillStyle = selected ? '#fff3c4' : '#f7ecd2';
    ctx.fill();
    ctx.lineWidth = selected ? 5 : 2;
    ctx.strokeStyle = selected ? '#e8a100' : '#b09b78';
    ctx.stroke();
    if (selected) {
      ctx.fillStyle = '#e8a100';
      rr(ctx, card.x + 18, card.y - 12, 114, 22, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ IN HAND ★', card.x + card.w / 2, card.y + 4);
    }
    if (hover && hover.type === 'tool' && hover.id === card.id) {
      rr(ctx, card.x - 3, card.y - 3, card.w + 6, card.h + 6, 14);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffd94d';
      ctx.stroke();
    }
    const cx = card.x + card.w / 2;
    if (isSeed) {
      drawCrop(ctx, card.id, 4, cx, card.y + 62, 0.9, time);
      ctx.fillStyle = '#3d2b1a';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(card.label, cx, card.y + 108);
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = '#7a5c22';
      ctx.fillText(`SEEDS × ${state.seeds[card.id]}`, cx, card.y + 132);
      if (isStar) {
        ctx.fillStyle = '#c47f00';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.fillText('★ DOUBLE POINTS', cx, card.y + 150 - 8);
      } else {
        ctx.fillStyle = '#8a7a5f';
        ctx.font = '13px system-ui, sans-serif';
        ctx.fillText(`${CROPS[card.id].days} days · ${CROPS[card.id].value} pts`, cx, card.y + 142);
      }
    } else if (card.id === 'water') {
      drawCan(ctx, cx - 30, card.y + 38, 60);
      ctx.fillStyle = '#3d2b1a';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Watering Can', cx, card.y + 108);
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = '#2f6fb0';
      ctx.fillText(`WATER × ${state.water}`, cx, card.y + 132);
    } else {
      drawHoe(ctx, cx - 28, card.y + 34, 56);
      ctx.fillStyle = '#3d2b1a';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Hoe', cx, card.y + 108);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = '#8a7a5f';
      ctx.fillText('weeds · pests · wilt', cx, card.y + 132);
    }
    ctx.restore();
  }
  // END DAY button.
  const b = END_DAY_BTN;
  const hov = hover && hover.type === 'end';
  ctx.save();
  rr(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fillStyle = hov ? '#7ec850' : '#5da83c';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3c7a24';
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('END DAY ▶', b.x + b.w / 2, b.y + 48);
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`Day ${Math.min(state.day, TOTAL_DAYS)} of ${TOTAL_DAYS}`, b.x + b.w / 2, b.y + 82);
  ctx.restore();
  // Keys hint + status message.
  ctx.fillStyle = '#c9b8a3';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Keys: 1/2/3 seeds · 4 water · 5 hoe · Space end day · R restart', 880, 762);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(state.message, 24, 790);
}

function drawTitle(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 34, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('BRAMBLE & BASIL', VIEW_W / 2, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('A tiny garden game', VIEW_W / 2, 238);
  ctx.fillStyle = '#e8dcc8';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Plant seeds · Water them daily · Pull weeds · Shoo aphids', VIEW_W / 2, 300);
  ctx.fillText('Harvest ripe crops before the season turns. 15 days, 3 seasons.', VIEW_W / 2, 332);
  ctx.fillText('Each season has a star crop worth DOUBLE points.', VIEW_W / 2, 364);
  const pulse = 0.65 + 0.35 * Math.sin(time / 400);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('— CLICK TO START —', VIEW_W / 2, 450);
  ctx.restore();
  ctx.fillStyle = '#c9b8a3';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Mouse to play · Keys 1-5 choose tools · Space ends the day', VIEW_W / 2, 500);
  // A little garden strip below the instructions, clear of the toolbar.
  for (let i = 0; i < 4; i++) {
    const x = 380 + i * 170;
    drawCrop(ctx, CROP_KEYS[i % 3], 4, x, 548, 1.0, time);
  }
  ctx.restore();
}

function drawGameOver(ctx, state, time) {
  const stats = finalStats(state);
  ctx.save();
  ctx.fillStyle = 'rgba(24, 34, 20, 0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A solid panel so the settlement text never collides with the toolbar.
  ctx.fillStyle = '#2c2118';
  rr(ctx, 290, 84, 700, 676, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#e8a100';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(state.overTitle, VIEW_W / 2, 158);
  ctx.fillStyle = '#ffffff';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(state.overReason, VIEW_W / 2, 200);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', VIEW_W / 2, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 104px system-ui, sans-serif';
  ctx.fillText(String(stats.score), VIEW_W / 2, 368);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(`★ ${stats.rank}`, VIEW_W / 2, 424);
  const rows = [
    [`Days played`, String(stats.days)],
    [`Crops harvested`, String(stats.harvested)],
    [`Seeds planted`, String(stats.planted)],
    [`Times watered`, String(stats.watered)],
    [`Weeds pulled`, String(stats.weeds)],
    [`Aphids shooed`, String(stats.pests)],
  ];
  ctx.font = '20px system-ui, sans-serif';
  let y = 478;
  for (const [label, value] of rows) {
    ctx.fillStyle = '#e8dcc8';
    ctx.textAlign = 'right';
    ctx.fillText(label, VIEW_W / 2 - 20, y);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(value, VIEW_W / 2 + 20, y);
    ctx.font = '20px system-ui, sans-serif';
    y += 32;
  }
  const pulse = 0.65 + 0.35 * Math.sin(time / 400);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('— CLICK OR PRESS R TO PLAY AGAIN —', VIEW_W / 2, 712);
  ctx.restore();
  ctx.restore();
}

export function render(ctx, state, ui, time) {
  const season = SEASONS[seasonIndex(state)];
  // Sky + grass.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 96, VIEW_W, 504);
  // Soft sun.
  ctx.fillStyle = 'rgba(255, 236, 160, 0.85)';
  ctx.beginPath();
  ctx.arc(1120, 130, 34, 0, Math.PI * 2);
  ctx.fill();
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  for (let i = 0; i < state.plots.length; i++) drawPlot(ctx, state, i, time, ui.hover);
  drawToolbar(ctx, state, time, ui.hover);
  // Floating score popups and watering droplets.
  const now = Date.now();
  ctx.save();
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    const age = (now - f.born) / 900;
    if (age >= 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = '#fff3c4';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.strokeStyle = '#7a5c22';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y - age * 46);
    ctx.fillText(f.text, f.x, f.y - age * 46);
  }
  ctx.restore();
  ctx.save();
  for (const d of state.drops) {
    const age = (now - d.born) / 700;
    if (age >= 1) continue;
    drawDrop(ctx, d.x, d.y + age * 60, 12, 'rgba(63,167,224,0.9)');
  }
  ctx.restore();
  state.floats = state.floats.filter((f) => now - f.born < 900);
  state.drops = state.drops.filter((d) => now - d.born < 700);
  // Cursor watering can when the can is in hand.
  if (state.screen === 'play' && state.tool === 'water' && ui.mouse) {
    drawCan(ctx, ui.mouse.x - 8, ui.mouse.y - 46, 54);
  }
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'over') drawGameOver(ctx, state, time);
}
