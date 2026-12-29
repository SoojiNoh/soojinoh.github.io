// 한 번 받으면 인터넷 없이도 열리게 폰에 담아 둔다. 파일을 고치면 아래 판 이름을 바꾼다.
const N='beatvr-1',F=['./','index.html','app.js','head.js','link.js','lib/three.module.js','lib/three.core.js','lib/Paperlogy-8ExtraBold.ttf','data/scene.json','data/scene.bin','data/atlas.webp','data/bit.webp','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('beatvr-')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
