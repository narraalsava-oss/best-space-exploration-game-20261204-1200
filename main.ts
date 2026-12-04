// main.ts — hands STARFALL SURVEY in (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fresh output every run: stale files from an earlier build must never
// survive into the entry.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse.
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
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written — ${err.message}`);
    console.error('Local checks before the next run:');
    for (const line of localChecks(out)) console.error(`  ${line}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// A quick local report of what is in the output, so a refusal names the
// file that broke the cap instead of leaving the builder guessing.
function localChecks(dir: string): string[] {
  const lines: string[] = [];
  const countTree = (path: string): { files: number; bytes: number } => {
    let files = 0;
    let bytes = 0;
    const stack = [path];
    while (stack.length > 0) {
      const current = stack.pop()!;
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        const full = join(current, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (entry.isFile()) {
          files += 1;
          bytes += statSync(full).size;
        }
      }
    }
    return { files, bytes };
  };
  try {
    const game = countTree(join(dir, 'game'));
    lines.push(`game/: ${game.files} files, ${game.bytes.toLocaleString('en-US')} bytes`);
    const index = statSync(join(dir, 'game', 'index.html'));
    lines.push(`game/index.html: ${index.size.toLocaleString('en-US')} bytes (max 1,048,576)`);
  } catch {
    lines.push('game/ could not be read');
  }
  try {
    for (const entry of readdirSync(join(dir, 'screenshots'), { withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('.')) continue;
      const size = statSync(join(dir, 'screenshots', entry.name)).size;
      lines.push(`screenshots/${entry.name}: ${size.toLocaleString('en-US')} bytes (max 262,144)`);
    }
  } catch {
    lines.push('screenshots/ could not be read');
  }
  return lines;
}
