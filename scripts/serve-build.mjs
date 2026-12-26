// Shows the built site in `out/` on this computer, for the end-to-end tests.
// Usage: node scripts/serve-build.mjs 4173
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../out', import.meta.url));
const PORT = Number(process.argv[2] ?? 4173);

const CONTENT_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
};

if (!existsSync(join(ROOT, 'index.html'))) {
  console.error('There is no built site yet. Run `npm run build` first.');
  process.exit(1);
}

/** The file for an address, the way GitHub Pages looks for it. Nothing outside the folder. */
function fileFor(address) {
  const path = normalize(join(ROOT, decodeURIComponent(address.split('?')[0])));
  if (path !== ROOT && !path.startsWith(ROOT + sep)) return null;
  const file = existsSync(path) && statSync(path).isDirectory() ? join(path, 'index.html') : path;

  return existsSync(file) ? file : null;
}

createServer((request, response) => {
  const file = fileFor(request.url ?? '/');
  const shown = file ?? join(ROOT, '404.html');
  response.writeHead(file ? 200 : 404, {
    'Content-Type': CONTENT_TYPES[extname(shown)] ?? 'application/octet-stream',
  });
  createReadStream(shown).pipe(response);
}).listen(PORT, () => console.log(`http://localhost:${PORT}/`));
