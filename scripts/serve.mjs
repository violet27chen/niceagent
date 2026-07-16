import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

// Serve a static dist directory with SPA fallback to index.html.
// Cloudflare Pages already handles _redirects/_headers; locally we only need
// correct MIME types + fallback so /category/x and /tool/x resolve.
export function createServer(distDir, port) {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';

      // Resolve safely inside distDir (prevent path traversal).
      const rel = pathname.replace(/^[/\\]+/, '');
      const filePath = normalize(join(distDir, rel));
      if (!filePath.startsWith(distDir)) {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('403 Forbidden');
        return;
      }

      let info;
      try {
        info = await stat(filePath);
      } catch {
        info = null;
      }

      if (info && info.isDirectory()) {
        filePath = join(filePath, 'index.html');
      }

      try {
        const body = await readFile(filePath);
        const type = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
        res.end(body);
      } catch {
        // SPA fallback: unknown routes (no file extension) -> index.html
        if (!extname(pathname)) {
          const html = await readFile(join(distDir, 'index.html'));
          res.writeHead(200, { 'Content-Type': MIME['.html'] });
          res.end(html);
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('404 Not Found');
        }
      }
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('500 ' + err.message);
    }
  });

  return new Promise((resolve) => {
    server.listen(port, () => {
      console.log(`Serving ${distDir} at http://localhost:${port}`);
      resolve(server);
    });
  });
}
