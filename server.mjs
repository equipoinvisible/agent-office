#!/usr/bin/env node
// Serves the office to this computer only. Nothing leaves it.
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import {extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {office} from './agents.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url)), TYPES = {'.html':'text/html', '.js':'text/javascript', '.png':'image/png', '.jpg':'image/jpeg'};
export function serve({folder, port = 7920, lang = ''} = {}) {
  const server = createServer(async (request, reply) => {
    const es = /^es/i.test(new URL(request.url, 'http://localhost').searchParams.get('lang') || lang || request.headers['accept-language']);
    const send = (code, type, body) => { reply.writeHead(code, {'content-type':type + '; charset=utf-8', 'cache-control':'no-store', 'x-content-type-options':'nosniff'}); reply.end(body); };
    // Another website open in the browser must not be able to read this.
    if (!/^(127\.0\.0\.1|localhost):\d+$/.test(request.headers.host || '') || /cross-site|same-site/.test(request.headers['sec-fetch-site'] || '')) return send(403, 'text/plain', es ? 'Solo acceso local' : 'Local only');
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    try {
      if (path === '/office.json') return folder ? send(200, 'application/json', JSON.stringify(await office(folder))) : send(404, 'text/plain', 'Demo');
      const file = normalize(join(HERE, path === '/' ? 'index.html' : path));
      if (!file.startsWith(HERE) || !TYPES[extname(file)] || !(path === '/' || /^\/(src|docs)\/[\w-]+\.\w+$/.test(path))) return send(404, 'text/plain', es ? 'No encontrado' : 'Not found');
      if (path === '/' && lang) return send(200, TYPES['.html'], (await readFile(file, 'utf8')).replace('<html lang="en">', `<html lang="${es ? 'es' : 'en'}" data-lang="${lang === 'es' ? 'es' : 'en'}">`));
      send(200, TYPES[extname(file)], await readFile(file));
    } catch { send(404, 'text/plain', es ? 'No encontrado' : 'Not found'); }
  });
  return new Promise((ok, fail) => server.once('error', fail).listen(port, '127.0.0.1', () => ok(server)));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--port'), port = at < 0 ? 7920 : +args.splice(at, 2)[1];
  const i = args.indexOf('--lang'), lang = i < 0 ? '' : args.splice(i, 2)[1];
  const es = /^es/i.test(lang || Intl.DateTimeFormat().resolvedOptions().locale);
  const folder = args.includes('--demo') ? undefined : resolve(args[0] || '.');
  if (folder && !(await stat(folder).catch(() => null))?.isDirectory()) { console.error((es ? 'Esa carpeta no existe: ' : 'That folder does not exist: ') + folder); process.exit(1); }
  await serve({folder, port, lang});
  console.log(es ? `Oficina de agentes en http://127.0.0.1:${port}\n${folder ? 'Observando ' + folder : 'Demo con agentes ficticios'}` : `Agent Office is open at http://127.0.0.1:${port}\n${folder ? 'Watching ' + folder : 'Demo with made-up agents'}`);
}
