#!/usr/bin/env node
/**
 * Minimal static server for the UI fixture. No dependencies, so `npm install`
 * stays limited to Playwright. Started by Playwright's `webServer` option.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'tests', 'ui', 'fixture');
const port = Number(process.env.FIXTURE_PORT || 8080);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const requested = url.pathname === '/' || url.pathname === '/api' ? '/index.html' : url.pathname;
  const file = path.join(root, path.normalize(requested).replace(/^(\.\.[/\\])+/, ''));

  if (!file.startsWith(root)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(file, (error, body) => {
    if (error) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Fixture server on http://127.0.0.1:${port}`);
});
