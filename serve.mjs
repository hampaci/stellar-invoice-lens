import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/core.js': ['core.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
  '/testnet-receipt.json': ['testnet-receipt.json', 'application/json'],
};
createServer(async (request, response) => {
  const file = files[new URL(request.url, 'http://localhost').pathname];
  if (!file) { response.writeHead(404).end(); return; }
  try {
    const data = await readFile(new URL(file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1] }).end(data);
  } catch {
    response.writeHead(500).end();
  }
}).listen(4181, '127.0.0.1', () => console.log('Invoice Lens at http://127.0.0.1:4181'));
