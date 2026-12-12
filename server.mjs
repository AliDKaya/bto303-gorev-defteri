import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import handler from './api/index.mjs';
const root = path.resolve('public');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname.startsWith('/api/')) return handler(req, res);
  const file = ['/', '/konsol', '/nasil-calisir'].includes(pathname) ? 'index.html' : pathname.slice(1);
  const target = path.resolve(root, file);
  if (!target.startsWith(root + path.sep)) { res.writeHead(404).end(); return; }
  try { const content = await readFile(target); res.writeHead(200, { 'Content-Type': types[path.extname(target)] || 'application/octet-stream' }); res.end(content); }
  catch { res.writeHead(404).end('Bulunamadı'); }
}).listen(process.env.PORT || 3000, '127.0.0.1', () => console.log(`Görev Defteri: http://localhost:${process.env.PORT || 3000}`));
