/* Turbo GP 3D — service worker: guarda o jogo no aparelho para abrir sem internet.
   Ao mudar qualquer arquivo do jogo, aumente o número da VERSAO para os aparelhos baixarem de novo. */
const VERSAO = 'turbogp-v12';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const ARQUIVOS = [
  './', 'index.html', 'classico.html', 'manifest.webmanifest', 'css/estilo.css',
  'js/base.js', 'js/pistas.js', 'js/carro.js', 'js/corrida.js', 'js/clima.js', 'js/som.js', 'js/narrador.js', 'js/bonecos.js', 'js/podio.js', 'js/estrategia.js', 'js/danos.js', 'js/replay.js', 'js/vitrine.js', 'js/jogo.js', 'img/logo-tf.jpg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll([...ARQUIVOS, THREE_URL])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nomes => Promise.all(nomes.filter(n => n.startsWith('turbogp-') && n !== VERSAO).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Arquivos do jogo: tenta a internet primeiro (para pegar atualizações) e usa a cópia guardada se estiver sem rede.
// Three.js: usa a cópia guardada, porque essa versão nunca muda.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.url === THREE_URL) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(resp => guardar(req, resp))));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(redePrimeiro(req));
});

function guardar(req, resp) {
  if (resp && resp.ok) { const copia = resp.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
  return resp;
}

function redePrimeiro(req) {
  const daRede = fetch(req).then(resp => guardar(req, resp));
  daRede.catch(() => {});
  const limite = new Promise(ok => setTimeout(ok, 3000));
  const doCache = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  return Promise.race([daRede, limite.then(doCache).then(r => r || daRede)])
    .catch(() => doCache().then(r => r || Response.error()));
}
