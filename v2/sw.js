/* l'aperçu est devenu le vrai site : ce service s'efface, et les pages ouvertes proposent « Actualiser » (elles renvoient alors vers le site) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await caches.delete('pandora-v2'); await self.registration.unregister();
  (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).forEach(c => c.postMessage('maj'));
})()));
