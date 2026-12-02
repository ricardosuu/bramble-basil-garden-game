// Bramble & Basil — the entry program (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json with the vendored make.fun
// library. Running it twice writes the same bytes both times.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: 4 screenshots at most, 256 KiB each;
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

// A short report for a local run: the plain checks that usually explain a
// refusal (missing game/, a missing or oversized index.html, screenshot
// count, size or type), then the library's own words.
function refusalReport(dir: string, err: Error): string {
  const lines: string[] = ['main.ts: no dossier.json written:'];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(gameDir)) {
    lines.push('  dossier: game/ is missing (it holds the static game files)');
  } else if (!existsSync(indexPath)) {
    lines.push('  dossier: game/index.html is missing (the page a browser opens)');
  } else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
    lines.push(`  dossier cap: game/index.html is ${lstatSync(indexPath).size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
  }
  if (!existsSync(shotsDir)) {
    lines.push('  dossier: screenshots/ is missing (it holds the PNG or JPEG screenshots)');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('  dossier: screenshots/ holds no image');
    if (shots.length > 4) lines.push(`  dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      const size = lstatSync(path).size;
      if (size > 262144) lines.push(`  dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`  dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  lines.push(`(buildDossier stopped at the first it met: ${err.message})`);
  return lines.join('\n');
}
