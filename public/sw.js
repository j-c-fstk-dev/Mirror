self.addEventListener('install',event=>event.waitUntil(caches.open('mirror-public-v1').then(cache=>cache.addAll(['/icon-192.png','/icon-512.png']))));
self.addEventListener('fetch',event=>{
 if(event.request.mode==='navigate')event.respondWith(fetch(event.request).catch(()=>new Response('Mirror · Offline. Reconecte para continuar / Reconnect to continue.',{headers:{'Content-Type':'text/plain; charset=utf-8'}})));
});
