// Pinball Nusantara — a make.fun best-game entry (Node 22, stdlib only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library,
// no network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Determinism: this program reads only the files beside it, writes only
// to MAKEFUN_OUTPUT_DIR, and uses no clock, no randomness and no network.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
// Local sanity check before the dossier is built: the hand-in is
// meaningless without its entry point and its screenshots, so fail fast
// with a plain message instead of a cryptic dossier error.
const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath)) {
  console.error('pinball-nusantara: game/index.html is missing');
  process.exitCode = 1;
} else {
  const shotDir = join(here, 'screenshots');
  const shotCount = existsSync(shotDir)
    ? readdirSync(shotDir).filter((name) => !name.startsWith('.')).length
    : 0;
  if (shotCount < 3 || shotCount > 4) {
    console.error(`pinball-nusantara: screenshots/ holds ${shotCount} images, need 3 or 4`);
    process.exitCode = 1;
  }
}
if (process.exitCode !== 1) {
  try {
    writeFileSync(
      join(out, 'dossier.json'),
      buildDossier(out, caps),
    );
    console.log('pinball-nusantara: dossier written to ' + join(out, 'dossier.json'));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; print every one, each path with the cap it is over, and exit 1. The
    // grader keeps a run's output from you, so a local run (above) is where you read this before you submit.
    console.error(refusalReport(out, 'game', caps, err));
    process.exitCode = 1;
  }
}

// ---- dossier refusals: this block is the same in every make.fun game and app kit's main.ts ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each, where buildDossier itself stops at the
 * first: a cap (`dossier cap:`) with the path over it and what was measured, a count or bytes, or another rule a file
 * breaks (`dossier:`). `root` is the directory the kit hands in, game or app. It reads only directory listings and
 * each screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined => (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const listing = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };
  const readMagic = (path: string): Uint8Array | null => {
    let fd: number | undefined;
    try {
      fd = openSync(path, 'r');
      const buf = new Uint8Array(8);
      const nread = readSync(fd, buf, 0, 8, 0);
      return buf.subarray(0, nread);
    } catch {
      return null;
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
  };
  const isPng = (magic: Uint8Array | null): boolean =>
    !!magic && magic.length >= 8 && magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47 && magic[4] === 0x0d && magic[5] === 0x0a && magic[6] === 0x1a && magic[7] === 0x0a;
  const isJpeg = (magic: Uint8Array | null): boolean =>
    !!magic && magic.length >= 3 && magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
  const walk = (path: string, shown: string, depth: number): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    for (const entry of listing(path, shown)) {
      const child = join(path, entry.name);
      const childShown = `${shown}/${entry.name}`;
      if (entry.isDirectory()) {
        const sub = walk(child, childShown, depth + 1);
        files += sub.files;
        bytes += sub.bytes;
      } else if (entry.isFile() || entry.isSymbolicLink()) {
        files += 1;
        try {
          bytes += lstatSync(child).size;
        } catch {
          found.push(`dossier: ${childShown} cannot be read`);
        }
        if (new TextEncoder().encode(childShown).length > (cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES)) {
          found.push(`dossier cap: ${childShown} path over ${n(cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES)} bytes`);
        }
      }
    }
    return { files, bytes };
  };
  const game = walk(join(dir, root), root, 0);
  const maxFiles = cap('max_files');
  if (maxFiles !== undefined && game.files > maxFiles) {
    found.push(`dossier cap: ${root}/ has ${n(game.files)} files over ${n(maxFiles)}`);
  }
  const maxBytes = cap('max_bytes');
  if (maxBytes !== undefined && game.bytes > maxBytes) {
    found.push(`dossier cap: ${root}/ is ${n(game.bytes)} bytes over ${n(maxBytes)}`);
  }
  const shots = listing(join(dir, 'screenshots'), 'screenshots');
  const shotFiles = shots.filter((e) => e.isFile() && !e.name.startsWith('.'));
  if (shotFiles.length > DOSSIER_MAX_IMAGES) {
    found.push(`dossier cap: screenshots/ has ${shotFiles.length} images over ${DOSSIER_MAX_IMAGES}`);
  }
  for (const shot of shotFiles) {
    const shotPath = join(dir, 'screenshots', shot.name);
    const size = (() => {
      try {
        return lstatSync(shotPath).size;
      } catch {
        return 0;
      }
    })();
    if (size > (caps.screenshots?.max_bytes ?? 262144)) {
      found.push(`dossier cap: screenshots/${shot.name} is ${n(size)} bytes over ${n(caps.screenshots?.max_bytes ?? 262144)}`);
    }
    const magic = readMagic(shotPath);
    if (!isPng(magic) && !isJpeg(magic)) {
      found.push(`dossier: screenshots/${shot.name} is not a PNG or JPEG`);
    }
  }
  const indexPath = join(dir, root, 'index.html');
  try {
    if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: ${root}/index.html over ${n(INDEX_HTML_MAX_BYTES)} bytes`);
    }
  } catch {
    found.push(`dossier: ${root}/index.html cannot be read`);
  }
  void DOSSIER_MAX_BYTES;
  return found;
}

function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: DossierError): string {
  const lines = dossierRefusals(dir, root, caps);
  lines.push(`dossier: ${err.message}`);
  return lines.join('\n');
}
