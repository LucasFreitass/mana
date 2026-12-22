// Servidor simples para jogar pela rede Wi-Fi: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const PORTA = Number(process.env.PORT) || 4173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2',
};
const PUBLICO = /^(index\.html|manifest\.webmanifest|sw\.js|(css|js|assets)\/.+)$/;

createServer(async (req, res) => {
  try {
    const pedido = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    const caminho = normalize(pedido === '/' ? 'index.html' : pedido.slice(1));
    if (!PUBLICO.test(caminho.split(sep).join('/'))) throw new Error('fora da lista');
    const corpo = await readFile(join(RAIZ, caminho));
    res.writeHead(200, { 'content-type': TIPOS[extname(caminho)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(corpo);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
  }
}).listen(PORTA, () => {
  const rede = Object.values(networkInterfaces()).flat().find((i) => i.family === 'IPv4' && !i.internal);
  console.log(`Neste computador: http://localhost:${PORTA}`);
  if (rede) console.log(`No iPhone, no mesmo Wi-Fi: http://${rede.address}:${PORTA}`);
});
