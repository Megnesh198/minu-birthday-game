self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open('minu-game-v1').then((cache) => {
      return cache.addAll([
        './index.html',
        './style.css',
        './script.js',
        './wife.jpg',
        'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
      ]);
    })
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((response) => {
      return response || fetch(e.request);
    })
  );
});