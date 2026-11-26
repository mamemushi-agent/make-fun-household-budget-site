// Ledger & Larder — hand-in program for the make.fun "best household budget
// site" bounty (program/v1, Node 22, standard library only).
//
// The site itself lives in app/ as plain static files. This program's only
// job is the hand-in: copy app/ and screenshots/ from beside this file into
// the output directory, then write dossier.json there with the vendored
// make.fun library. The grader compares dossier.json byte for byte against
// what its own copy of that library produces, so vendor/makefun-frontend.ts
// must stay exactly as the kit shipped it.
//
// Where the output goes: MAKEFUN_OUTPUT_DIR when set, otherwise /output.
// Nothing is ever written beside this file, so the program works with its
// own directory read-only.
//
// Local preview: `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'app'), join(outDir, 'app'), { recursive: true });

const shotsFrom = join(root, 'screenshots');
if (existsSync(shotsFrom)) {
  cpSync(shotsFrom, join(outDir, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's gate: at most 4 screenshots of 256 KiB each,
// at most 993 entries and 16 MiB under app/, source text capped at 160 KiB.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
