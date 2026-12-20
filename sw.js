// 통복천 현장조사 - service worker
const SHELL='shell-v12', PLAN='plan-v6';
const SHELL_FILES=['./','index.html','manifest.webmanifest','meta.json','lib/leaflet.js','lib/leaflet.css','lib/jszip.min.js','lib/supabase.js','font/kopub-Medium.woff2','font/kopub-Bold.woff2','icon/icon-192.png','icon/icon-512.png','icon/maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(SHELL_FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==PLAN).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const p=u.pathname;
  if(/sections\/index\.json$/.test(p)){
    // section list: network first (so updates show), keep a copy in PLAN for offline
    e.respondWith(caches.open(PLAN).then(c=>fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r})
      .catch(()=>c.match(e.request,{ignoreSearch:true}).then(r=>r||new Response('{}',{status:404,headers:{'Content-Type':'application/json'}})))));
    return;
  }
  if(/\/t\/\d+\/\d+\/\d+\.webp$/.test(p)||/sections\/.+\.(svg|json)$/.test(p)){
    // plan tiles + station cross-sections: cache first, then network (and keep)
    e.respondWith(caches.open(PLAN).then(async c=>{
      const hit=await c.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}
      catch(err){return new Response('',{status:404})}
    }));
    return;
  }
  if(p.endsWith('/tiles.json'))return;
  // app files: network first, fall back to cache when offline
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const cl=r.clone();caches.open(SHELL).then(c=>c.put(e.request,cl))}return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
