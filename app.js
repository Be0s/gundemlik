/* Uygulama katmanı: kurulum, internetsiz açılış, yeni baskı denetimi, sabah bildirimi. */
{
const KEY='gundemlik',S=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}},yaz=o=>{try{localStorage.setItem(KEY+'-app',JSON.stringify({...ayar(),...o}))}catch{}},ayar=()=>{try{return JSON.parse(localStorage.getItem(KEY+'-app'))||{}}catch{return {}}};
const kurulu=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const m=document.getElementById('m');let ist=null,bant=null;

const isci='serviceWorker' in navigator?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).catch(()=>null):Promise.resolve(null);

/* Kurulum bandı: yalnız kurulabildiğinde, kapatılınca bir daha çıkmaz. */
const bantAc=ic=>{if(kurulu||bant||ayar().kurma)return;bant=document.createElement('div');bant.className='kurb';bant.innerHTML=`<div class="w"><p>${ic}</p>${ist?'<button class="kurd" type="button">Kur</button>':''}<button class="kurk" type="button">Kapat</button></div>`;m.before(bant);
 bant.querySelector('.kurk').onclick=()=>{yaz({kurma:1});bantKap()};const k=bant.querySelector('.kurd');if(k)k.onclick=async()=>{const i=ist;ist=null;bantKap();await i.prompt()}};
const bantKap=()=>{bant?.remove();bant=null};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ist=e;bantAc('<b>Gündemlik telefonunda dursun.</b> Ana ekrana kur, internetsiz de aç.')});
addEventListener('appinstalled',bantKap);
if(ios&&!kurulu)bantAc('<b>Ana ekrana ekle:</b> Safari\'de Paylaş düğmesine dokun, "Ana Ekrana Ekle"yi seç.');

/* Uygulama arkada bekleyip geri gelince yeni baskı var mı diye bakar. */
let son=Date.now(),elde='';const imza=d=>d.baski+' '+d.guncelleme;
fetch('gundem.json').then(r=>r.json()).then(async d=>{elde=imza(d);if(window.caches)await(await caches.open('gundemlik-ayar')).put('son.json',new Response(JSON.stringify({baski:d.baski})))}).catch(()=>{});
document.addEventListener('visibilitychange',async()=>{if(document.hidden||Date.now()-son<9e5)return;son=Date.now();try{const y=imza(await(await fetch('gundem.json',{cache:'no-store'})).json());if(elde&&y!==elde)location.reload()}catch{}});
const ag=()=>document.documentElement.classList.toggle('agyok',!navigator.onLine);addEventListener('online',ag);addEventListener('offline',ag);ag();

/* Bildirim: tarayıcı destekliyorsa telefon arada bir yeni baskıya bakar ve haber verir. */
const tercih=async()=>{const s=S(),c=await caches.open('gundemlik-ayar');await c.put('ayar.json',new Response(JSON.stringify({esik:s.esik||3,sus:s.sus||[]})))};
const durum=async()=>{const r=await isci;if(!('Notification' in window)||!r)return 'yok';if(!('periodicSync' in r))return 'desteksiz';if(Notification.permission==='denied')return 'engelli';
 if(Notification.permission==='granted'&&(await r.periodicSync.getTags()).includes('sabah'))return 'acik';return 'kapali'};
const Y={yok:'Bu tarayıcı bildirimi desteklemiyor.',desteksiz:'Bu cihazda uygulama kapalıyken bildirim gelmiyor. Android telefonda Chrome ile kurarsan açabilirsin.',engelli:'Bildirim izni kapalı. Telefonunun ayarlarından Gündemlik için izin verebilirsin.',kapali:'Yeni baskı çıkınca tek bir bildirim gelir: günün en önemli haberleri.',acik:'Bildirim açık. Telefon yeni baskıya günde yaklaşık bir kez bakar; saati telefon seçer, bu yüzden gecikebilir.',kur:'Önce uygulamayı ana ekrana kur, sonra bildirimi aç.'};
async function bildirimKart(){if(location.hash!=='#bildirim')return;const nb=m.querySelector('.nb');if(!nb||nb.querySelector('.bild'))return;
 const k=document.createElement('section');k.className='kt bild';k.innerHTML='<h2>Sabah bildirimi</h2><p id="bdm" aria-live="polite"></p><button class="bt" type="button" id="bdd" hidden></button>';nb.prepend(k);
 const ciz=async z=>{const d=z||await durum(),b=k.querySelector('#bdd');k.querySelector('#bdm').textContent=Y[d];b.hidden=!['kapali','acik','kur'].includes(d);b.textContent=d==='acik'?'Bildirimi kapat':'Bildirimi aç';b.dataset.d=d};
 k.querySelector('#bdd').onclick=async e=>{const r=await isci;if(e.target.dataset.d==='acik'){await r.periodicSync.unregister('sabah');return ciz()}
  if(await Notification.requestPermission()!=='granted')return ciz();try{await tercih();await r.periodicSync.register('sabah',{minInterval:6*36e5});ciz()}catch{ciz('kur')}};
 ciz()}
new MutationObserver(bildirimKart).observe(m,{childList:true});addEventListener('hashchange',()=>setTimeout(bildirimKart,0));
document.addEventListener('change',e=>{if(e.target.closest?.('#nf')&&window.caches)setTimeout(()=>tercih().catch(()=>{}),0)});
}
