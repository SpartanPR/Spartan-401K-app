// Spartan 401(k) — guarda la app para que abra sin internet
const PREFIX='spartan401k-',CACHE=PREFIX+'v4'; // v4: precios diarios (data/) red primero, Tope, Comparar mezclas
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','data/funds.json',
  'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js'];
const HERE=new URL('./',self.location).pathname;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
// Solo borra las copias viejas de ESTA app: otras apps en la misma dirección (github.io) tienen las suyas.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PREFIX)&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
const save=(key,res)=>{const c=res.clone();return caches.open(CACHE).then(x=>x.put(key,c)).catch(()=>{})};
const saved=key=>caches.open(CACHE).then(x=>x.match(key));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),mine=u.origin===self.location.origin;
  if(r.mode==='navigate'||(mine&&u.pathname.endsWith('index.html'))){ // red primero para recibir actualizaciones; sin red, la copia guardada
    e.respondWith(fetch(r).then(res=>{if(res.ok)e.waitUntil(save('index.html',res));return res}).catch(()=>saved('index.html').then(h=>h||saved('./')).then(h=>h||Response.error())));return}
  if(mine&&u.pathname.startsWith(HERE+'data/')){ // precios: red primero, sin red la última copia (nunca congelados)
    const key=u.origin+u.pathname;
    e.respondWith(fetch(r).then(res=>{if(res.ok)e.waitUntil(save(key,res));return res}).catch(()=>saved(key).then(h=>h||Response.error())));return}
  if(u.hostname==='raw.githubusercontent.com')return; // respaldo de precios: siempre directo de la red
  e.respondWith(saved(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque')e.waitUntil(save(r,res));return res})));
});
