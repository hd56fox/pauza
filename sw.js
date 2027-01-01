// Pastreaza paginile in telefon, ca sa mearga si fara internet.
// Cu internet intreaba mereu serverul: daca fisierul s-a schimbat, il ia pe cel nou.
// Nu trebuie modificat cand urci o versiune noua a unui program.
var CUTIE = 'pauza';
var BAZA = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CUTIE).then(function (c) { return c.addAll(BAZA); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

// lista programelor, trimisa de index.html: le descarca in fundal pe cele care lipsesc
self.addEventListener('message', function (e) {
  if (!Array.isArray(e.data)) return;
  e.waitUntil(caches.open(CUTIE).then(function (c) {
    return Promise.all(e.data.map(function (f) {
      return c.match(f).then(function (are) {
        return are || c.add(f).catch(function () {});
      });
    }));
  }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CUTIE).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (vechi) {
      var nou = fetch(r.url, { cache: 'no-cache' }).then(function (x) {
        if (x.ok) c.put(r.url.split('?')[0], x.clone());
        return x.ok || !vechi ? x : vechi;
      });
      if (!vechi) return nou;
      e.waitUntil(nou.catch(function () {}));
      // semnal slab: dupa 4 secunde foloseste ce e deja in telefon
      var gata = new Promise(function (da) { setTimeout(function () { da(vechi); }, 4000); });
      return Promise.race([nou.catch(function () { return vechi; }), gata]);
    });
  }));
});
