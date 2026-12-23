// ═══════════ SEGUIMIENTO DE FALLOS ═══════════
const _record=record;
record=function(it,ok,chosen){
  if(it.c){examRecord(it,ok,chosen);return;}
  const q=it.src&&DV.Q[it.src];
  if(q&&!QZ.retried.has(QZ.i)){P.stat=P.stat||{};const s=P.stat[q.tid]||(P.stat[q.tid]={r:0,w:0});ok?s.r++:s.w++;}
  _record(it,ok,chosen);
};
const allTopics=()=>DV.careers[P.career].subjects.flatMap(s=>s.topics);
const today0=()=>new Date().setHours(0,0,0,0);
const doneToday=kinds=>P.hist.some(h=>h.d>=today0()&&kinds.includes(h.k));

// ═══════════ PLAN DE EXÁMENES ═══════════
function plan(sid){
  const d=(P.exams||{})[sid];if(!d)return null;
  const s=DV.subject(P.career,sid);if(!s)return null;
  const days=Math.round((new Date(d+'T00:00')-today0())/864e5);if(days<0)return null;
  const left=s.topics.filter(t=>!passed(t.id)).length;
  return{s,d,days,left,per:left?Math.ceil(left/Math.max(1,days)):0};
}
function plans(){return DV.careers[P.career].subjects.map(s=>plan(s.id)).filter(Boolean).sort((a,b)=>a.days-b.days);}
function setExam(sid,v){P.exams=P.exams||{};v?P.exams[sid]=v:delete P.exams[sid];save();renderLab();}

// ═══════════ SESIÓN DE HOY ═══════════
function sessionTopic(){
  for(const p of plans())if(p.left){const t=p.s.topics.find(x=>!passed(x.id));return t;}
  return nextStep(P.career)?.t||null;
}
function sessionHTML(){
  const due=dueCards(P.career).length,t=sessionTopic(),mist=Object.keys(P.mist).filter(q=>DV.Q[q]&&DV.T[DV.Q[q].tid].career===P.career).length;
  const p=t&&(P.t[t.id]||{}),step=t&&(!p.l?'lesson':(p.pr||0)<PASS?'practice':'exam');
  const rows=[
    [!due,'🃏','Tarjetas pendientes',due?Math.min(due,20)+' tarjetas':'Al día',"startCards(dueCards(P.career).slice(0,20),'Sesión de hoy')"],
    [!t||doneToday(['lesson','practice','exam']),'📖','Un avance',t?{lesson:'Lección',practice:'Práctica',exam:'Examen'}[step]+': '+esc(t.title):'Sin temas pendientes',t?`openStep('${t.id}','${step}')`:''],
    [!mist||doneToday(['mistakes']),'❗','Sus errores',mist?mist+' por corregir':'Ninguno',"startQuiz('mistakes')"]];
  const n=rows.filter(r=>r[0]).length;
  return`<div class="card mb16"><div class="row"><h3 class="grow">🎯 Sesión de hoy · 20 min</h3><span class="chip ${n===3?'ok':'acc'}">${n}/3</span></div>${rows.map(r=>`<button class="step${r[0]?' done':''} mt8" ${r[0]?'disabled':''} onclick="${r[4]}"><div class="si">${r[0]?'✅':r[1]}</div><div><div class="st">${r[2]}</div><div class="sd">${r[3]}</div></div></button>`).join('')}
  ${plans().slice(0,2).map(p=>`<div class="f13 tx2 mt8">📅 ${esc(p.s.name)}: faltan ${p.days} día(s) y ${p.left} unidad(es)${p.left?' · '+p.per+' por día':''}</div>`).join('')}</div>`;
}
const _renderHome=renderHome;
renderHome=function(){_renderHome();const h=$('s-home').querySelector('.hero');if(h)h.insertAdjacentHTML('beforebegin',sessionHTML());};

// ═══════════ MAPA DE DEBILIDADES ═══════════
function weakHTML(){
  const rows=allTopics().map(t=>({t,s:(P.stat||{})[t.id]})).filter(x=>x.s&&x.s.w).map(x=>({...x,pct:Math.round(x.s.w/(x.s.r+x.s.w)*100)})).sort((a,b)=>b.pct-a.pct||b.s.w-a.s.w).slice(0,6);
  const qs=Object.entries(P.mist).filter(([q])=>DV.Q[q]&&DV.T[DV.Q[q].tid].career===P.career).sort((a,b)=>b[1]-a[1]).slice(0,5);
  return`<div class="card mb16"><h3 class="mb8">🩺 Dónde pierde puntos</h3>${rows.length?rows.map(x=>`<div class="mb16"><div class="row f13 mb8"><b class="grow">${esc(x.t.title)}</b><span class="tx2">${x.pct}% de fallos</span><button class="btn btn-g btn-sm" onclick="startLesson('${x.t.id}',0)">Repasar</button></div><div class="bar thin"><i style="width:${x.pct}%;background:var(--err)"></i></div></div>`).join(''):'<div class="tx2 f13">Aparecerá cuando responda preguntas.</div>'}
  ${qs.length?'<h3 class="mt16 mb8">Preguntas que más falla</h3>'+qs.map(([q,n])=>`<div class="f13 mb8">✗ ×${n} · ${DV.Q[q].q}</div>`).join(''):''}</div>`;
}
const _renderProgress=renderProgress;
renderProgress=function(){_renderProgress();$('s-progress').insertAdjacentHTML('beforeend',weakHTML());};

// ═══════════ TALLER: planificador, casos, comparador, debate, audio ═══════════
NAV.splice(2,0,['lab','🧩','Taller']);
const _go=go;
go=function(name,arg,noHist){_go(name,arg,noHist);if(name==='lab')renderLab();};
function renderLab(){
  const law=P.career==='a',subs=DV.careers[P.career].subjects.filter(s=>s.topics.length);
  const learned=allTopics().filter(t=>P.t[t.id]?.l).length;
  $('s-lab').innerHTML=`<h1>Taller</h1><div class="tx2 f14 mt4 mb24">Aplicar, comparar y defender lo aprendido.</div>
  ${!subs.length?'<div class="empty">Aún no hay contenido en esta carrera.</div>':`
  <div class="card mb16"><h3>🧩 Casos prácticos</h3><div class="f13 tx2 mb16">Responde con sus palabras y luego elige. Salen de las lecciones que ya leyó.</div><button class="btn btn-p btn-sm" ${learned?'':'disabled'} onclick="startQuiz('cases')">Resolver casos</button></div>
  ${law?`<div class="card mb16"><h3>⚖️ Comparador</h3><div class="f13 tx2 mb16">Conceptos que se confunden</div>${DV.compare.map((c,i)=>`<button class="btn btn-g btn-sm" style="margin:0 6px 6px 0" onclick="showCompare(${i})">${c[0]} / ${c[1]}</button>`).join('')}<div id="cmp"></div></div>
  <div class="card mb16"><h3>🗣️ Modo debate</h3><div class="f13 tx2 mb16">Defiende una postura y replica a la contraria</div><select class="input mb8" id="deb-s">${DV.debates.map((d,i)=>`<option value="${i}">${d[0]}</option>`).join('')}</select><button class="btn btn-p btn-sm" onclick="startDebate()">Entrar al estrado</button><div id="deb"></div></div>`:''}
  <div class="card mb16"><h3>🎧 Escuchar</h3><div class="f13 tx2 mb8">Lecciones seguidas de una materia</div><select class="input mb8" id="au-s">${subs.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select><button class="btn btn-p btn-sm" onclick="playAudio(DV.subject(P.career,$('au-s').value).topics.map(t=>t.id))">▶ Reproducir</button></div>
  <div class="card mb16"><h3>📅 Fechas de examen</h3><div class="f13 tx2 mb16">La sesión de hoy priorizará la más cercana</div>${subs.map(s=>{const p=plan(s.id);return`<div class="row mb8" style="gap:8px"><div class="grow f13">${s.emoji} ${esc(s.name)}${p?`<div class="f12 tx2">${p.days} día(s) · ${p.left} pendiente(s) · ${p.per}/día</div>`:''}</div><input type="date" class="input" style="width:150px" value="${(P.exams||{})[s.id]||''}" onchange="setExam('${s.id}',this.value)"></div>`;}).join('')}</div>`}`;
}
function showCompare(i){const c=DV.compare[i];$('cmp').innerHTML=`<div class="grid2 mt8"><div class="term"><b>${c[0]}</b>${c[2]}</div><div class="term"><b>${c[1]}</b>${c[3]}</div></div><div class="callout mem mt8"><span class="ci">🧠</span><div><b>La clave:</b> ${c[4]}</div></div>`;}
let DEB=null;
function startDebate(){
  const i=+$('deb-s').value,side=Math.random()<.5?1:2;DEB={i,side};
  $('deb').innerHTML=`<div class="callout tip mt16"><span class="ci">🎲</span><div>Le toca defender: <b>${side===1?'A FAVOR':'EN CONTRA'}</b></div></div>
  <textarea class="input ta mt8" id="deb1" placeholder="1. Tesis. 2. Razón. 3. Respaldo (norma, autor o caso)."></textarea><button class="btn btn-p btn-sm mt8" onclick="debateReply()">Escuchar a la contraparte</button><div id="deb2"></div>`;
}
function debateReply(){
  if($('deb1').value.trim().length<30){toast('Desarrolle un poco más su argumento');return;}
  const d=DV.debates[DEB.i];
  $('deb2').innerHTML=`<div class="callout ex mt8"><span class="ci">⚔️</span><div><b>La contraparte sostiene:</b> ${d[DEB.side===1?2:1]}</div></div>
  <textarea class="input ta mt8" placeholder="Su réplica: identifique, reconstruya y muestre el error."></textarea><button class="btn btn-p btn-sm mt8" onclick="debateEnd()">Evaluarme</button><div id="deb3"></div>`;
}
function debateEnd(){
  const d=DV.debates[DEB.i];
  $('deb3').innerHTML=`<div class="callout mem mt8"><span class="ci">📋</span><div><b>Un buen argumento de su lado:</b> ${d[DEB.side]}<br><br><b>Revise:</b>${['¿Dejó clara la tesis?','¿Citó un respaldo?','¿Respondió al punto fuerte contrario?','¿Evitó falacias (ataque personal, falso dilema, generalización)?'].map(x=>`<label style="display:block;margin-top:6px"><input type="checkbox"> ${x}</label>`).join('')}</div></div>`;
}

// ═══════════ AUDIO CONTINUO ═══════════
let AU=null;
const sentences=h=>strip(h.replace(/<\/(p|li|h2|h3|div)>/g,'. ')).match(/[^.!?]+[.!?]*/g)||[];
function playAudio(ids){
  if(!('speechSynthesis' in window)){toast('Su navegador no soporta lectura en voz alta');return;}
  const q=[];ids.forEach(id=>{const t=DV.T[id];q.push(t.title+'.');t.sections.forEach(s=>q.push(...sentences(s.h+'. '+s.b+(s.ex?' Ejemplo: '+s.ex:'')+(s.tip?' '+s.tip:''))));});
  stopSpeak();AU={q:q.map(x=>x.trim()).filter(x=>x.length>1),i:0,rate:1,paused:false,token:0};
  let bar=$('player');if(!bar){bar=document.createElement('div');bar.id='player';document.body.appendChild(bar);}
  speakNext();
}
function speakNext(){
  if(!AU)return;if(AU.i>=AU.q.length){stopAudio();return;}
  const tk=++AU.token,u=new SpeechSynthesisUtterance(AU.q[AU.i]);u.lang='es-ES';u.rate=AU.rate;
  u.onend=()=>{if(AU&&AU.token===tk&&!AU.paused){AU.i++;speakNext();}};
  speechSynthesis.speak(u);drawPlayer();
}
function drawPlayer(){$('player').innerHTML=`<span class="grow f13">🎧 ${AU.i+1}/${AU.q.length}</span><button class="btn btn-g btn-sm" onclick="pauseAudio()">${AU.paused?'▶':'⏸'}</button><button class="btn btn-g btn-sm" onclick="rateAudio()">${AU.rate}x</button><button class="btn btn-g btn-sm" onclick="stopAudio()">✕</button>`;}
function pauseAudio(){AU.paused=!AU.paused;if(AU.paused){AU.token++;stopSpeak();drawPlayer();}else speakNext();}
function rateAudio(){AU.rate=AU.rate>=1.5?1:AU.rate+.25;if(!AU.paused){AU.token++;stopSpeak();speakNext();}else drawPlayer();}
function stopAudio(){AU=null;stopSpeak();$('player')?.remove();}

// ═══════════ CONTENIDO DE COMPARADOR Y DEBATE ═══════════
DV.compare=[
['Buenos oficios','Mediación','El tercero solo acerca a las partes.','El tercero participa y propone soluciones.','¿Propone? Entonces es mediación.'],
['Ius gentium','Ius cogens','Derecho romano aplicable también a extranjeros.','Norma internacional imperativa, sin pacto en contrario.','Gentium es de las gentes; cogens obliga.'],
['Dolo eventual','Culpa consciente','Prevé el resultado como posible y lo acepta.','Lo prevé pero confía en evitarlo.','La diferencia es aceptar.'],
['CIJ','CPI','Resuelve litigios entre Estados.','Juzga penalmente a personas.','Estados contra individuos.'],
['Validez','Verdad','Propiedad de la forma del razonamiento.','Correspondencia de las premisas con los hechos.','Un argumento válido puede concluir algo falso.'],
['Nulidad','Anulabilidad','No produce efectos desde el origen.','Vale mientras no se impugne.','Nulo nace muerto; anulable puede morir.'],
['Derogación','Abrogación','Revocación parcial de la ley.','Revocación total.','Abrogar acaba con toda.'],
['Estado','Nación','Organización jurídico-política soberana.','Comunidad sociológica con tradiciones comunes.','Puede haber nación sin Estado.'],
['Relaciones diplomáticas','Relaciones consulares','Representación política; el jefe de misión requiere asentimiento.','Asistencia y trámites; requiere exequátur.','Romper las primeras no rompe las segundas.'],
['Status libertatis','Status civitatis','Ser libre o esclavo.','Ser ciudadano romano o no.','Libertad primero, ciudadanía después.']];
DV.debates=[
['El juez puede apartarse de la ley cuando su aplicación resulta injusta','La equidad corrige el rigor de la norma general en el caso concreto y los principios también son derecho.','Rompe la seguridad jurídica y el principio de legalidad; reformar la ley corresponde al legislador.'],
['El derecho válido depende de su contenido moral','Una norma gravemente injusta carece de fuerza obligatoria: hay conexión necesaria entre derecho y moral.','La existencia del derecho es una cosa y su mérito otra; mezclar ambas produce incertidumbre.'],
['La carga dinámica de la prueba es justa','Debe probar quien tiene mejor acceso a la prueba, para que la verdad no dependa del poder de una parte.','Altera la regla de que quien afirma prueba y puede sorprender a la defensa si no se advierte a tiempo.'],
['El ius cogens limita legítimamente la soberanía de los Estados','Hay intereses de toda la humanidad, como prohibir el genocidio, que ningún pacto puede derogar.','La soberanía exige consentimiento y el catálogo de normas imperativas es incierto.'],
['El derecho penal debe ser siempre el último recurso','La pena es la intervención más grave; antes existen vías civiles y administrativas menos lesivas.','Aplicado sin criterio deja impunes daños serios y desprotege bienes jurídicos colectivos.'],
['El poder de veto en el Consejo de Seguridad debe suprimirse','Contradice la igualdad soberana y paraliza la respuesta ante crisis graves.','Mantiene a las grandes potencias dentro del sistema y evita decisiones que no podrían ejecutarse.']];

// ═══════════ CASOS Y PREGUNTAS RESERVADAS ═══════════
DV.extra=function(txt){
  txt.trim().split('\n').forEach(line=>{
    const [tid,k,q,a,b,c,d,e]=line.split('|'),t=this.T[tid];
    const key=k==='C'?'cases':'reserved';t[key]=t[key]||[];
    const o={t:'mc',q,o:[a,b,c,d],e,id:tid+'_'+k+t[key].length,tid};t[key].push(o);this.Q[o.id]=o;
  });
};

// ═══════════ EXAMEN CON BANCO PROPIO ═══════════
const LVL={B:'Nivel básico',M:'Nivel medio',A:'Nivel avanzado'};
DV.exam=function(txt){
  txt.trim().split('\n').forEach(line=>{
    const [tid,lv,qa,qb,a,b,c,d,e]=line.split('|'),t=this.T[tid];
    t.exam=t.exam||[];t.exam.push({id:tid+'_E'+t.exam.length,tid,lv,stems:[qa,qb],o:[a,b,c,d],e});
  });
};
function examItem(c,n){
  const t=DV.T[c.tid],term=t.terms.find(x=>c.o[0].toLowerCase().includes(x[0].toLowerCase()));
  let q=c.stems[n%2],o=c.o;
  // tercera variante en adelante: definiciones y parejas trampa del mismo concepto
  if(term&&n%4>1){
    const others=shuffle(t.terms.filter(x=>x!==term)).slice(0,3);
    if(n%4===2){q=`¿Cuál de estas descripciones corresponde a <b>${term[0]}</b>?`;o=[term[1],...others.map(x=>x[1])];}
    else{q=`Solo una pareja está bien relacionada con lo que acaba de fallar. ¿Cuál?`;const all=[term,...others];o=all.map((x,i)=>x[0]+' → '+(i?all[i%3+1][1]:x[1]));}
  }
  return{c,n,t:'mc',kind:LVL[c.lv],q,opts:shuffle(o.map((txt,i)=>({txt,ok:i===0}))),e:c.e};
}
function examItems(list){
  const known=P.known||{},order={B:0,M:1,A:2};
  return list.filter(c=>!known[c.id]).sort((a,b)=>order[a.lv]-order[b.lv]).map(c=>examItem(c,0));
}
function examRecord(it,ok,chosen){
  if(it.n===0){QZ.log.push({it,ok,chosen});if(ok)QZ.correct++;P.stat=P.stat||{};const s=P.stat[it.c.tid]||(P.stat[it.c.tid]={r:0,w:0});ok?s.r++:s.w++;}
  if(ok){P.known=P.known||{};P.known[it.c.id]=1;QZ.combo++;QZ.maxCombo=Math.max(QZ.maxCombo,QZ.combo);}
  else{QZ.combo=0;QZ.items.splice(Math.min(QZ.i+3,QZ.items.length),0,examItem(it.c,it.n+1));}
}
