/* Guarda o jogo no aparelho, para abrir sem internet. VERSAO e ARQUIVOS, com a marca de cada arquivo, são escritos por versao.py. */
const VERSAO = 'truco-pitoco-36674e88f4';
const ARQUIVOS = {
  "./": "813ab3b7c740249e",
  "bolicho.js": "3524f30bed854820",
  "cabeca.js": "73e688aa0b0b6af3",
  "cartas.js": "017d792ee5ec03f4",
  "fontes/fraunces.woff2": "05ab2319d22d1063",
  "icones/192.png": "c179fd98cdbfaf0e",
  "icones/512.png": "e702f67879c4a7fc",
  "icones/mascara.png": "b5e0940487b66357",
  "personagens.js": "2ad2ae152e977efc",
  "pitoco.js": "137447a1e9c7bb8e",
  "regras.js": "4c6eba7a5d55b56e",
  "som.js": "944404cef7bb1c3d",
  "tela.js": "ed0d3481beeb133a",
  "textos.js": "944176134505b66d",
  "truco.css": "9d2952d44507f418",
  "truco.webmanifest": "50f01c1bcbecc246"
};
/* só guarda a versão nova se todos os arquivos conferirem com a marca. Se um vier velho ou faltar, fica a versão anterior, inteira, e o navegador tenta de novo depois */
async function baixa(u) {
  const r = await fetch(u, { cache: 'reload' }), h = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.clone().arrayBuffer()));
  if (!r.ok || Array.from(h.slice(0, 8), x => x.toString(16).padStart(2, '0')).join('') !== ARQUIVOS[u]) throw new Error('não confere: ' + u);
  return [u, r];
}
async function instala() {
  const tudo = await Promise.all(Object.keys(ARQUIVOS).map(baixa)), c = await caches.open(VERSAO);
  await Promise.all(tudo.map(([u, r]) => c.put(u, r)));
  await self.skipWaiting();
}
self.addEventListener('install', e => e.waitUntil(instala()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('truco-pitoco-') && n !== VERSAO).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSAO).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
