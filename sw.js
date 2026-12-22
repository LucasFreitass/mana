// Guarda o jogo no aparelho para abrir sem internet.
// Cada publicação troca o nome do CACHE (.github/workflows/publicar.yml). O celular baixa a versão nova
// inteira e passa a usá-la na abertura seguinte, sem misturar arquivos de versões diferentes.
const CACHE = 'mana-local';
const ARQUIVOS = [
  './', 'css/app.css', 'manifest.webmanifest',
  'assets/feltro.png', 'assets/icone-180.png', 'assets/icone-192.png', 'assets/fontes/grandstander.woff2', 'assets/fontes/figtree.woff2',
  'js/app.js', 'js/arte.js', 'js/som.js', 'js/ui.js', 'js/util.js',
  ...['infiltrado', 'escrito', 'rodadas', 'galera', 'canaa'].map((j) => `js/jogos/${j}.js`),
  ...['infiltrado', 'escrito', 'cartas', 'galera', 'canaa', 'onde', 'versiculos'].map((d) => `js/dados/${d}.js`),
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('mana-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const pedido = e.request.mode === 'navigate' ? './' : e.request;
    return (await cache.match(pedido, { ignoreSearch: true })) ?? fetch(e.request);
  })());
});
