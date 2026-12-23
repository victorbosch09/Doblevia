// ═══════════ PWA + PUSH ═══════════
const VAPID_PUBLIC='BKSY9mGbG82t-F33Z3t8wpJbDQYmPOKv7YJc_0NgJJRmG7TEZveePFaa3esY-wChCUO-RWDsjyEHCjYASOuwK2Y';
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const pushSupported=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
let swReg=null;

if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').then(r=>{swReg=r;}).catch(()=>{}));
}

function b64ToBytes(s){const p='='.repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0));}

async function savePushSub(sub){
  const r=await fetch(SB_URL+'/rest/v1/dv_push',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},
    body:JSON.stringify({endpoint:sub.endpoint,user_id:U.id,sub:sub.toJSON(),tz_offset:new Date().getTimezoneOffset()})});
  if(!r.ok)throw new Error('No se pudo guardar la suscripción ('+r.status+')');
}

async function enablePush(){
  try{
    if(!pushSupported()){toast(isIOS&&!isStandalone()?'📱 Primero instala la app en tu pantalla de inicio':'Este navegador no admite notificaciones');return;}
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){toast('Permiso denegado. Actívalo en Ajustes → Notificaciones → Doble Vía',3500);renderAppCard();return;}
    const reg=swReg||await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToBytes(VAPID_PUBLIC)});
    await savePushSub(sub);
    P.push=true;save();
    toast('🔔 ¡Recordatorios activados!');renderAppCard();
    testPush(true);
  }catch(e){toast('⚠️ '+e.message,4000);}
}

async function disablePush(){
  try{
    const reg=swReg||await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(sub){
      await fetch(SB_URL+'/rest/v1/dv_push?endpoint=eq.'+encodeURIComponent(sub.endpoint),{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}});
      await sub.unsubscribe();
    }
  }catch(e){}
  P.push=false;save();toast('🔕 Recordatorios desactivados');renderAppCard();
}

async function testPush(silent){
  try{
    const reg=swReg||await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();
    if(!sub){toast('Activa primero los recordatorios');return;}
    const r=await fetch('/api/test-push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||('Error '+r.status));
    if(!silent)toast('📨 Notificación de prueba enviada');
  }catch(e){toast('⚠️ Prueba fallida: '+e.message,4500);}
}

function iosSteps(){
  return`<ol class="f14 mt8" style="margin-left:20px;line-height:1.9">
    <li>Abre <b>doblevia.vercel.app</b> en <b>Safari</b></li>
    <li>Toca el botón <b>Compartir</b> <span class="kbd">⬆︎</span> abajo en la pantalla</li>
    <li>Elige <b>“Añadir a pantalla de inicio”</b> y luego <b>Añadir</b></li>
    <li>Abre Doble Vía desde el <b>icono nuevo</b> y activa los recordatorios aquí</li></ol>`;
}

function renderAppCard(){
  const el=$('app-card');if(!el)return;
  const perm='Notification' in window?Notification.permission:'unsupported';
  let body;
  if(isIOS&&!isStandalone()){
    body=`<div class="f13 tx2">Para recibir notificaciones en iPhone, instala la app (requiere iOS 16.4 o superior):</div>${iosSteps()}`;
  }else if(!pushSupported()){
    body=`<div class="f13 tx2">Este navegador no admite notificaciones push. En iPhone usa Safari e instala la app; en Android o computadora usa Chrome.</div>`;
  }else if(perm==='denied'){
    body=`<div class="f13 tx2">Bloqueaste las notificaciones. Actívalas en <b>Ajustes del teléfono → Notificaciones → Doble Vía</b> y vuelve aquí.</div>`;
  }else if(P.push&&perm==='granted'){
    body=`<div class="row"><span class="chip ok">🔔 Activados</span><span class="f13 tx2 grow">Te escribiré por la mañana y por la noche si aún no cumpliste tu meta.</span></div>
    <div class="row mt16" style="gap:8px"><button class="btn btn-g btn-sm" onclick="testPush()">Enviar prueba</button><button class="btn-link" onclick="disablePush()">Desactivar</button></div>`;
  }else{
    body=`<div class="f13 tx2 mb16">Recibe un aviso por la mañana y por la noche si no has estudiado: racha en peligro, tarjetas pendientes y meta del día.</div><button class="btn btn-p btn-sm" onclick="enablePush()">🔔 Activar recordatorios</button>`;
  }
  el.innerHTML=`<h3 class="mb8">📱 App en tu teléfono y recordatorios</h3>${body}`;
}

function installBanner(){
  if(!isIOS||isStandalone())return'';
  try{if(localStorage.getItem('dv_hide_install'))return'';}catch(e){}
  return`<div class="card mb16" style="border-color:var(--acc)"><div class="row" style="align-items:flex-start"><div style="font-size:30px">📲</div><div class="grow"><b>Instala Doble Vía en tu iPhone</b><details><summary class="f13 tx2" style="cursor:pointer">Ábrela como app y recibe recordatorios. <b style="color:var(--acc)">Ver cómo →</b></summary>${iosSteps()}</details></div><button class="xbtn" onclick="try{localStorage.setItem('dv_hide_install','1')}catch(e){};this.closest('.card').remove()">✕</button></div></div>`;
}
