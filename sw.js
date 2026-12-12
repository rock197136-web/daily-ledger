const VERSION='1.17';
const CACHE='everyday-ledger-v19';
const SCOPE=new URL(self.registration.scope);
const SHELL=new URL('index.html',SCOPE);
const ASSETS=[SHELL.href,'./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'].map(path=>new URL(path,SCOPE).href);

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // Keep the installed app if a network error or a partial deployment serves an older shell.
    const requests=ASSETS.map(path=>new Request(path,{cache:'reload'}));
    const response=await fetch(requests[0]);
    if(!response.ok||!(await response.clone().text()).includes('<meta name="app-version" content="'+VERSION+'">')){
      throw new Error('Ledger shell is not ready');
    }
    await cache.addAll(requests.slice(1));
    await cache.put(SHELL.href,response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>/^everyday-ledger-v\d+$/.test(key)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='ledger-version'||!event.source)return;
  event.waitUntil(caches.match(SHELL.href,{cacheName:CACHE}).then(response=>{
    event.source.postMessage({type:'ledger-version',version:VERSION,ready:Boolean(response)});
  }));
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==SCOPE.origin)return;
  const navigation=request.mode==='navigate'&&(url.pathname===SCOPE.pathname||url.pathname===SHELL.pathname);
  if(!navigation&&!ASSETS.includes(url.href))return;
  const resource=navigation?SHELL.href:request.url;
  event.respondWith((async()=>{
    const cached=await caches.match(resource,{cacheName:CACHE}).catch(()=>null);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok&&response.type==='basic'){
      const valid=resource!==SHELL.href||(await response.clone().text()).includes('<meta name="app-version" content="'+VERSION+'">');
      if(valid)await caches.open(CACHE).then(cache=>cache.put(resource,response.clone())).catch(()=>{});
    }
    return response;
  })());
});
