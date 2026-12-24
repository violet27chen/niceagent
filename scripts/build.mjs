import esbuild from 'esbuild';
import { rmSync, mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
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
  console.log('[1/3] Bundling client (hashed app.* resources)…');
  const buildResult = await esbuild.build({
    ...esbuildCommon,
    entryPoints: [join(root, 'src/main.jsx')],
    outdir: join(distDir, 'assets'),
    entryNames: 'app-[hash]',
    metafile: true,
    minify: true,
    format: 'esm',
    target: 'es2020'
  });
  const outputs = Object.keys(buildResult.metafile.outputs).map((p) => p.split('/').pop());
  const assets = {
    js: outputs.find((p) => p.endsWith('.js')),
    css: outputs.find((p) => p.endsWith('.css'))
  };
  if (!assets.js || !assets.css) throw new Error('Client bundle did not produce js and css assets');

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
  const mod = await import(pathToFileURL(prerenderOut).href);
  await mod.run(distDir, assets);
  rmSync(prerenderOut, { force: true });
  rmSync(join(root, 'tmp'), { recursive: true, force: true });

  console.log('[3/3] Copying public assets + data…');
  const pubDir = join(root, 'public');
  function copyRecursive(src, dest) {
    const stat = statSync(src);
    if (stat.isDirectory()) {
      mkdirSync(dest, { recursive: true });
      for (const f of readdirSync(src)) copyRecursive(join(src, f), join(dest, f));
    } else {
      writeFileSync(dest, readFileSync(src));
    }
  }
  copyRecursive(pubDir, distDir);
  console.log('  public copied');
  mkdirSync(join(distDir, 'data'), { recursive: true });
  writeFileSync(join(distDir, 'data', 'links.json'), readFileSync(join(root, 'data/links.json')));
  const { run: generateLlms } = await import(pathToFileURL(join(root, 'scripts/generate-llms.mjs')).href);
  generateLlms(distDir);
  console.log('  llms.txt generated');

  console.log('Build complete ->', distDir);
}

const isMain = process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('scripts/build.mjs');
if (isMain) {
  run().catch((e) => { console.error(e); process.exit(1); });
}

export { run };
