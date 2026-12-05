import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname);
    const path = resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    const kind = types[extname(path)];
    if (!path.startsWith(root.endsWith(sep) ? root : root + sep) || !kind) {
      response.writeHead(404).end();
      return;
    }
    const bytes = await readFile(path);
    response.writeHead(200, { 'content-type': kind }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
}).listen(8080, '127.0.0.1', () => console.log('WINDOWDRIFT at http://localhost:8080'));
