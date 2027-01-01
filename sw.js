const CACHE_NAME='domislink-flights-request-v8';
const STATIC_ASSETS=['/','/index.html','/manifest.json','/flight-request.mjs','/air-language.mjs','/shared/registry-preferences/adoption.mjs','/shared/registry-preferences/locales.mjs','/shared/registry-preferences/preferences.mjs','/icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(STATIC_ASSETS.map(path=>new Request(path,{cache:'reload',credentials:'omit'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('domislink-flights-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.search||!STATIC_ASSETS.includes(url.pathname))return;
 event.respondWith(fetch(request).catch(()=>caches.open(CACHE_NAME).then(cache=>cache.match(request)).then(response=>response||Response.error())));
});
