import esbuild from 'esbuild';
import { rmSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const distDir = join(root, 'dist');

const esbuildCommon = {
  bundle: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info'
};

async function run() {
  rmSync(distDir, { recursive: true, force: true });
  console.log('[1/3] Bundling client (app.js + app.css)…');
  await esbuild.build({
    ...esbuildCommon,
    entryPoints: [join(root, 'src/main.jsx')],
    outdir: join(distDir, 'assets'),
    entryNames: 'app',
    minify: true,
    format: 'esm',
    target: 'es2020'
  });

  console.log('[2/3] Prerendering static pages…');
  const prerenderOut = join(root, 'tmp/prerender.bundle.cjs');
  await esbuild.build({
    ...esbuildCommon,
    entryPoints: [join(root, 'scripts/prerender.jsx')],
    outfile: prerenderOut,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    minify: false
  });
  const mod = await import('file://' + prerenderOut);
  await mod.run(distDir);
  rmSync(prerenderOut, { force: true });

  console.log('[3/3] Copying public assets + data…');
  const publicFiles = ['robots.txt', '_headers', '_redirects', 'favicon.svg'];
  if (existsSync(join(root, 'public'))) {
    for (const f of publicFiles) {
      const src = join(root, 'public', f);
      if (existsSync(src)) {
        writeFileSync(join(distDir, f), readFileSync(src));
      }
    }
  }
  mkdirSync(join(distDir, 'data'), { recursive: true });
  writeFileSync(join(distDir, 'data', 'links.json'), readFileSync(join(root, 'data/links.json')));

  console.log('Build complete ->', distDir);
}

const isMain = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/build.mjs');
if (isMain) {
  run().catch((e) => { console.error(e); process.exit(1); });
}

export { run };
