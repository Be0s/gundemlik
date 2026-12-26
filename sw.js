/* SURUM paketleme sırasında yazılır. Haber önce ağdan, olmazsa son kayıttan gelir. */
const SURUM='2364bf1996',KABUK='gundemlik-kabuk-'+SURUM,VERI='gundemlik-veri',FOTO='gundemlik-foto',YAZI='gundemlik-yazi',KAL=[KABUK,VERI,FOTO,YAZI,'gundemlik-ayar'];
self.addEventListener('install',e=>e.waitUntil(caches.open(KABUK).then(c=>c.addAll(['./','app.js','manifest.webmanifest','kunye.html','simge/192.png'].map(u=>new Request(u,{cache:'reload'})))).then(()=>caches.open(VERI)).then(c=>c.add(new Request('gundem.json',{cache:'reload'}))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gundemlik-')&&!KAL.includes(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const koy=async(ad,istek,yanit)=>{if(yanit.ok)await(await caches.open(ad)).put(istek,yanit.clone());return yanit};
const once=async(ad,istek,ms)=>{const c=await caches.open(ad),k=new Request(istek.url.split('?')[0]);const ag=fetch(istek).then(r=>koy(ad,k,r));ag.catch(()=>{});
 try{const r=await Promise.race([ag,new Promise((_,h)=>setTimeout(()=>h(0),ms))]);if(r.ok)return r;throw 0}catch{return await c.match(k)||ag}};
const kayitli=async(ad,istek)=>{const v=await(await caches.open(ad)).match(istek);return v||koy(ad,istek,await fetch(istek))};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
 if(/(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return e.respondWith(kayitli(YAZI,r));
 if(u.origin!==location.origin)return;
 if(r.mode==='navigate')return e.respondWith((async()=>{const ku=u.pathname.endsWith('/kunye.html'),c=await caches.open(KABUK);try{const y=await Promise.race([fetch(r),new Promise((_,h)=>setTimeout(()=>h(0),4000))]);if(y.ok)return y;throw 0}catch{return await c.match(ku?'kunye.html':'./')||fetch(r)}})());
 if(/\/gundem\.json$|\/gunler\//.test(u.pathname))return e.respondWith(once(VERI,r,5000));
 if(u.pathname.includes('/foto/'))return e.respondWith(kayitli(FOTO,r));
 e.respondWith(kayitli(KABUK,r))});

/* Yeni baskı çıktıysa tek bildirim. Aynı baskı için ikinci kez haber vermez, gece susar. */
async function bak(){const a=await caches.open('gundemlik-ayar'),oku=async(k,y)=>{const r=await a.match(k);return r?r.json():y},t=await oku('ayar.json',{esik:3,sus:[]}),son=await oku('son.json',{});
 const saat=+new Date().toLocaleString('en-GB',{timeZone:'Europe/Istanbul',hour:'2-digit',hour12:false});if(saat<7||saat>=22)return;
 const r=await fetch('gundem.json',{cache:'no-store'});if(!r.ok)return;await koy(VERI,new Request(new URL('gundem.json',self.registration.scope)),r.clone());const D=await r.json();if(D.baski===son.baski)return;
 const l=D.manset.map(i=>D.haberler.find(h=>h.id===i)).filter(h=>h&&!t.sus.includes(h.kat)&&h.onem>=t.esik).slice(0,3);
 await self.registration.showNotification(l[0]?.b||'Günün haberleri hazır',{body:[...l.slice(1).map(h=>h.b),`${D.tarih}. ${D.haberler.length+1} haber.`].join('\n'),icon:'simge/192.png',badge:'simge/rozet.png',tag:'sabah',lang:'tr',data:{g:D.baski,h:l[0]?'#haber-'+l[0].id:'#ozet'}});
 await a.put('son.json',new Response(JSON.stringify({baski:D.baski})))}
self.addEventListener('periodicsync',e=>{if(e.tag==='sabah')e.waitUntil(bak())});
self.addEventListener('notificationclick',e=>{e.notification.close();const d=e.notification.data||{},u=new URL(`./?g=${d.g||''}${d.h||''}`,self.registration.scope).href;e.waitUntil(self.clients.matchAll({type:'window'}).then(async c=>{if(c[0]){await c[0].focus();return c[0].navigate(u)}return self.clients.openWindow(u)}))});
