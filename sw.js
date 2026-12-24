/* يفتح البرنامج بلا إنترنت: يحفظ نسخة من ملفاته على الجهاز. لا يحفظ أي بيانات */
const C='rest-2',G='https://www.gstatic.com/firebasejs/10.14.1/',OWN=['./','config.js','firebase-adapter.js','qrcode.js'],SDK=['app','auth','firestore'].map(n=>G+'firebase-'+n+'-compat.js');
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all([...OWN.map(u=>c.add(new Request(u,{cache:'reload'}))),...SDK.map(u=>c.match(u).then(h=>h||fetch(u,{mode:'no-cors'}).then(r=>c.put(u,r))))])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const old=async r=>(await caches.match(r,{ignoreSearch:true}))||(r.mode=='navigate'?caches.match('./'):undefined)||Response.error();
const put=(r,x)=>{if(x.ok||x.type=='opaque'){const y=x.clone();caches.open(C).then(c=>c.put(r,y)).catch(()=>{})}return x};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET')return;
 if(u.href.startsWith(G)||/fonts\.(googleapis|gstatic)\.com$/.test(u.host))return e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>put(r,x))));
 if(u.origin!=location.origin||u.search)return;
 const w=fetch(r.url,{cache:'no-cache'}).then(x=>put(r,x));e.waitUntil(w.catch(()=>{}));
 e.respondWith(Promise.race([w,new Promise((_,n)=>setTimeout(n,5000))]).catch(()=>caches.match(r).then(h=>h||w)).catch(()=>old(r)))});
