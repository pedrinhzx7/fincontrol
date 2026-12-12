// Never cache account data, auth URLs, API responses, or config.js.
const cacheName='fincontrol5-offline-v1';
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.add(new URL('offline.html',self.registration.scope).href)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('fincontrol4-offline-')||k.startsWith('fincontrol5-offline-'))&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.mode!=='navigate'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(fetch(e.request).catch(()=>caches.match(new URL('offline.html',self.registration.scope).href)));});
