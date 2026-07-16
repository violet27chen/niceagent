import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { watch } from 'node:fs';
import { run as build } from './build.mjs';
import { createServer } from './serve.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const distDir = join(root, 'dist');
const port = Number(process.env.PORT) || 5173;

let rebuilding = false;
let pending = false;

function scheduleRebuild() {
  if (rebuilding) { pending = true; return; }
  rebuilding = true;
  console.log('\n[dev] source changed -> rebuilding…');
  build()
    .catch((e) => console.error(e))
    .finally(() => {
      rebuilding = false;
      if (pending) { pending = false; scheduleRebuild(); }
    });
}

await build();
const server = await createServer(distDir, port);

// Watch src/data/scripts/public for changes (Windows supports recursive watch).
const watched = ['src', 'data', 'scripts', 'public'];
for (const dir of watched) {
  const abs = join(root, dir);
  try {
    watch(abs, { recursive: true }, (event, filename) => {
      if (!filename) return;
      if (filename.includes('prerender.bundle')) return; // ignore build artifact
      scheduleRebuild();
    });
  } catch (e) {
    console.warn(`[dev] could not watch ${dir}: ${e.message}`);
  }
}

console.log('[dev] watching for changes… (Ctrl+C to stop)');

function shutdown() {
  console.log('\n[dev] shutting down.');
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
