const VERSAO = 'v2';
const ARQUIVOS = ['./', 'index.html', 'pdf-lib.min.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open('app-' + VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('app-') && k !== 'app-' + VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);

  // PDF recebido pelo menu Compartilhar: guarda e abre a tela principal
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const form = await req.formData();
        const arquivos = form.getAll('pdf').filter(f => f && f.name !== undefined);
        const cache = await caches.open('recebidos');
        for (const k of await cache.keys()) await cache.delete(k);
        let i = 0;
        for (const f of arquivos) {
          await cache.put('recebido/' + (i++), new Response(f, {
            headers: { 'Content-Type': 'application/pdf', 'X-Nome': encodeURIComponent(f.name || 'orcamento.pdf') }
          }));
        }
      } catch (err) { /* a página avisa que nada chegou */ }
      return Response.redirect('./?recebido=1', 303);
    })());
    return;
  }

  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req))
  );
});
