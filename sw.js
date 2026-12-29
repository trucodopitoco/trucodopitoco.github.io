/* Guarda o jogo no aparelho, para abrir sem internet. VERSAO e ARQUIVOS são escritos por versao.py. */
const VERSAO = 'truco-pitoco-79d6cf7939';
const ARQUIVOS = ['./', 'bolicho.js', 'cabeca.js', 'cartas.js', 'fontes/fraunces.woff2', 'icones/192.png', 'icones/512.png', 'icones/mascara.png', 'personagens.js', 'pitoco.js', 'regras.js', 'som.js', 'tela.js', 'textos.js', 'truco.css', 'truco.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('truco-pitoco-') && n !== VERSAO).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSAO).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
