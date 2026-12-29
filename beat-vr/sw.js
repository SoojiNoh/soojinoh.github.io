// 한 번 받으면 인터넷 없이도 열리게 폰에 담아 둔다. 파일을 고치면 아래 판 이름을 바꾼다.
const N='beatvr-4',F=['./','index.html','studio.html','app2.js','head2.js','link2.js','handle.html','handle.js','tilt.js','lib/three.module.js','lib/three.core.js','lib/Paperlogy-8ExtraBold.ttf','data/scene.json','data/scene.bin','data/atlas.webp','data/bit.webp','manifest.webmanifest','icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('beatvr-')&&x!==N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// 글 파일은 새 판을 먼저 받아 보고(3초), 안 되면 담아 둔 것을 쓴다. 큰 그림·모형은 담아 둔 것을 먼저 쓴다
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;const old=()=>caches.match(e.request,{ignoreSearch:true});
 if(/\/data\/|\/lib\//.test(u.pathname)){e.respondWith(old().then(r=>r||fetch(e.request)));return}
 e.respondWith(new Promise((ok,no)=>{let t=setTimeout(()=>old().then(r=>r&&ok(r)),3000);fetch(e.request).then(r=>{clearTimeout(t);if(r.ok){const c=r.clone();e.waitUntil(caches.open(N).then(x=>x.put(e.request,c)))}ok(r)}).catch(x=>old().then(r=>r?ok(r):no(x)))}))});
