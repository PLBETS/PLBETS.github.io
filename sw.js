// Retired: PLBETS does not use a service worker or cache betting data.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
    await self.registration.unregister();
    const windows = await self.clients.matchAll({type:'window'});
    for (const client of windows) client.postMessage({type:'plbets-worker-retired'});
})()));
