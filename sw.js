// Never cache account data, auth URLs, API responses, or config.js.
const cacheName='fincontrol51-offline-v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.add(new URL('offline.html',self.registration.scope).href)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('fincontrol4-offline-')||k.startsWith('fincontrol5-offline-')||k.startsWith('fincontrol51-offline-'))&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||e.request.mode!=='navigate'||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(fetch(e.request).catch(()=>caches.match(new URL('offline.html',self.registration.scope).href)));});
self.addEventListener('push',e=>{e.waitUntil(self.registration.showNotification('FinControl',{body:'Você tem um lembrete financeiro. Abra o aplicativo para conferir.',icon:new URL('icon-192.png',self.registration.scope).href,tag:'fincontrol-reminder'}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{const w=list.find(c=>c.url.startsWith(self.registration.scope));return w?w.focus():self.clients.openWindow(self.registration.scope);}));});
