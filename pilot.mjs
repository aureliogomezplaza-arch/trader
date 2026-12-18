'use strict';
/* Piloto propio de Mus@ · Tr@der v2.0
   Datos de apertura: registro local del piloto (cierre 17/12/2026).
   Todo es simulación en papel: sin dinero real, sin bróker, sin servidor. */
const $=id=>document.getElementById(id);
const eur=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
const num=(n,d=2)=>new Intl.NumberFormat('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d}).format(n);
const costOf=(type,amount)=> (type==='compra'||type==='venta') ? 2+amount*0.001 : 0;

export const POSITIONS=[
 {name:'Banco Sabadell',tick:'SAB · BME',qty:75,entry:3.31,stop:3.14,target:3.51,cost:2.25,sector:'Banca española',
  thesis:'Dividendo a cuenta de 0,07 €/acción: fecha ex 24/12, pago 29/12; último día con derecho, 23/12. Si se mantiene al cierre del 23/12, dividendo bruto simulado: 5,25 €. Ojo: el 24/12 la acción descuenta el dividendo. Revisión 18/12: importe y pago confirmados por el banco; la fecha ex consta en calendarios pero pendiente de corroboración oficial (ver Noticias).',
  invalid:'Cierre por debajo de 3,20 € antes del 23/12 o cambio del dividendo.'},
 {name:'iShares STOXX Europe 600 Technology',tick:'EXV3 · Xetra',qty:2,entry:92.02,stop:87.42,target:97.54,cost:2.18,sector:'Tecnología europea (ETF)',
  thesis:'Sector líder del rebote europeo del 17/12 (+3,74 % en el día). Se cierra por tiempo el 23/12: Xetra cierra el 24.',
  invalid:'Cierre del 18/12 por debajo de 88,70 € (cierre del 16/12): el rebote ha fallado.'},
 {name:'Repsol',tick:'REP · BME',qty:7,entry:26.82,stop:25.48,target:28.43,cost:2.19,sector:'Energía',
  thesis:'Brent a 87,42 $ (+3,33 % el 17/12) por los ataques a petroleros en Ormuz y la caída de inventarios de EE. UU.',
  invalid:'Brent de vuelta bajo ~85 $ o desescalada en Ormuz: salir aunque no toque stop.'}
];
export const AGENTS=[
 {role:'Analista de bolsa española y europea',state:'En vigilancia · sesión del 18/12',tone:'ok',
  fn:'Catalizadores fechados y precios de BME: dividendos, resultados, hechos de mercado español y europeo.',
  now:'Sostiene Sabadell (dividendo ex 24/12) y Repsol (Brent). Merlin Properties quedó en su lista de vigilancia, sin operar.',
  last:'17/12/2026 · Apertura: propuso Sabadell y Repsol con precio y fuente; su cartera de 4 valores fue recortada por la parrilla.'},
 {role:'Analista de ETFs globales',state:'En vigilancia · sesión del 18/12',tone:'ok',
  fn:'Núcleo y satélites en ETFs, benchmarks y costes de réplica: qué ETF representa mejor cada idea y contra qué se compara.',
  now:'Sostiene EXV3 como satélite tecnológico del rebote. EXW1 no se compró: es el benchmark principal del piloto.',
  last:'17/12/2026 · Apertura: propuso EXV3 a 92,02 € (Xetra, 17:35:26 CET); su cartera de ETFs fue recortada por la parrilla (489 € por posición).'},
 {role:'Gestor de riesgo',state:'Parrilla activa · manda sobre tamaños',tone:'boss',
  fn:'Dueño de la parrilla: tamaños, stops, objetivos, reserva y parada total. Veta cualquier propuesta que la rompa, venga de quien venga.',
  now:'Semáforo en verde en la apertura: peor caso con los tres stops, −44,25 €, dentro de la parada total de −50 €. Próxima revisión: hoy 18/12 a las 16:30.',
  last:'17/12/2026 · Apertura: prevaleció sobre los dos analistas y dejó la cartera en 3 posiciones (620,03 € invertidos, 373,35 € de reserva).'}
];
export const RISK=[
 ['Reserva de efectivo ≥ 250 €','373,35 € (37,3 %)','ok'],
 ['Invertido ≤ 750 € · máx. 4 posiciones','620,03 € · 3 posiciones','ok'],
 ['Tamaño por posición 150–250 €','184,04 € – 248,25 €','ok'],
 ['Peor caso si saltan los 3 stops ≥ −50 €','−44,25 €','ok'],
 ['Alerta de cartera −30 € (equity 970 €)','Equity 993,38 €','ok'],
 ['Costes del piloto ≤ 30 €','6,62 € acumulados','ok'],
 ['Entradas de hoy 18/12: ninguna (fase 1)','Revisión 16:30 · corte 18:00','warn']
];
export const SEED_OPS=[
 {date:'2026-12-17',label:'Apertura de la cuenta simulada',price:null,amount:1000,cost:0,equity:1000},
 {date:'2026-12-17',label:'Compra simulada Banco Sabadell (SAB) ×75 · 3,31 € (mundotrading, 17/12 18:19)',price:3.31,amount:248.25,cost:2.25,equity:null},
 {date:'2026-12-17',label:'Compra simulada EXV3 ×2 · 92,02 € (Xetra vía finnhub, 17/12 17:35:26 CET)',price:92.02,amount:184.04,cost:2.18,equity:null},
 {date:'2026-12-17',label:'Compra simulada Repsol (REP) ×7 · 26,82 € (pcbolsa, cierre 17/12, registro 17:50)',price:26.82,amount:187.74,cost:2.19,equity:null},
 {date:'2026-12-17',label:'Valoración de apertura (a precios de entrada)',price:null,amount:993.38,cost:6.62,equity:993.38}
];
const CUTS=['2026-12-18T18:00:00+01:00','2026-12-21T18:00:00+01:00','2026-12-22T18:00:00+01:00','2026-12-23T18:00:00+01:00','2026-12-24T13:00:00+01:00'];
const CUT_LABELS=['hoy 18/12 a las 18:00','el 21/12 a las 18:00','el 22/12 a las 18:00','el 23/12 a las 18:00','la liquidación del 24/12 a las 13:00'];

function renderPositions(){
 const host=$('pos-list'); if(!host)return;
 host.replaceChildren(...POSITIONS.map(p=>{
  const amount=p.qty*p.entry, pl=-p.cost;
  const dStop=(p.entry-p.stop)/p.entry*100, dTgt=(p.target-p.entry)/p.entry*100;
  const card=document.createElement('article');card.className='card pos-card';
  card.innerHTML='';
  const head=document.createElement('div');head.className='pos-head';
  head.innerHTML=`<div><span class="over"></span><h3></h3></div><strong class="amount"></strong>`;
  head.querySelector('.over').textContent=p.tick+' · '+p.sector;
  head.querySelector('h3').textContent=p.name;
  head.querySelector('.amount').textContent=eur.format(amount);
  const meta=document.createElement('p');meta.className='meta';
  meta.textContent=`${p.qty} títulos × ${num(p.entry)} € de entrada · P/L a precio de entrada: ${eur.format(pl)} (coste de compra)`;
  const bars=document.createElement('div');bars.className='pos-bars';
  bars.innerHTML=`<p>Stop ${num(p.stop)} € <span class="bar"><i class="bar-stop"></i></span> a −${num(dStop,1)} %</p><p>Objetivo ${num(p.target)} € <span class="bar"><i class="bar-tgt"></i></span> a +${num(dTgt,1)} %</p>`;
  bars.querySelector('.bar-stop').style.width=Math.min(100,dStop*10)+'%';
  bars.querySelector('.bar-tgt').style.width=Math.min(100,dTgt*10)+'%';
  const det=document.createElement('details');det.className='pos-det';
  const sum=document.createElement('summary');sum.textContent='Tesis e invalidación';
  const t=document.createElement('p');t.innerHTML='<b>Tesis:</b> ';t.append(document.createTextNode(p.thesis));
  const inv=document.createElement('p');inv.innerHTML='<b>Invalidación:</b> ';inv.append(document.createTextNode(p.invalid));
  det.append(sum,t,inv);
  card.append(head,meta,bars,det);
  return card;
 }));
}
function renderRisk(){
 const host=$('risk-grid'); if(!host)return;
 host.replaceChildren(...RISK.map(([label,value,tone])=>{
  const d=document.createElement('div');d.className='risk-item '+tone;
  const s=document.createElement('span');s.className='risk-dot';s.setAttribute('aria-hidden','true');
  const b=document.createElement('p');b.innerHTML='<strong></strong><br>';
  b.querySelector('strong').textContent=label;
  b.append(document.createTextNode(value));
  d.append(s,b);return d;
 }));
}
function renderAgents(){
 const host=$('agent-list'); if(!host)return;
 host.replaceChildren(...AGENTS.map(a=>{
  const card=document.createElement('article');card.className='card agent-card'+(a.tone==='boss'?' boss':'');
  const over=document.createElement('span');over.className='over';over.textContent=a.role;
  const st=document.createElement('p');st.className='agent-state';st.textContent='● '+a.state;
  const fn=document.createElement('p');fn.innerHTML='<b>Función:</b> ';fn.append(document.createTextNode(a.fn));
  const now=document.createElement('p');now.innerHTML='<b>Ahora:</b> ';now.append(document.createTextNode(a.now));
  const last=document.createElement('p');last.className='meta';last.innerHTML='<b>Última aportación:</b> ';last.append(document.createTextNode(a.last));
  card.append(over,st,fn,now,last);return card;
 }));
}
function countdown(){
 const el=$('countdown'); if(!el)return;
 const now=Date.now();
 const i=CUTS.findIndex(c=>new Date(c).getTime()>now);
 if(i===-1){el.textContent='piloto cerrado';const n=$('next');if(n)n.innerHTML='Los cinco cortes del piloto ya han pasado. Liquidación registrada o pendiente de registrar en el diario.';return;}
 const ms=new Date(CUTS[i]).getTime()-now;
 const h=Math.floor(ms/3.6e6),m=Math.floor(ms%3.6e6/6e4),s=Math.floor(ms%6e4/1e3);
 el.textContent=`${h} h ${String(m).padStart(2,'0')} min ${String(s).padStart(2,'0')} s`;
 const n=$('next');
 if(n)n.innerHTML=`Próximo corte: ${CUT_LABELS[i]} · faltan <strong id="countdown">${el.textContent}</strong>`;
 const c=$('count'); if(c)c.textContent=`${i} / 5 cortes`;
 const pr=$('progress'); if(pr)pr.value=i;
 const ph=$('phase'); if(ph)ph.textContent=i===0?'Piloto en marcha · sesión 1 de 5 (18/12)':'Piloto en marcha · corte '+i+' de 5 ya vencido (ver Diario)';
}
/* ---------- Diario ---------- */
const OPS_KEY='trader.musa.ops.v1';
function loadOps(){try{const raw=localStorage.getItem(OPS_KEY);if(raw){const arr=JSON.parse(raw);if(Array.isArray(arr))return arr;}}catch{}return [...SEED_OPS];}
function saveOps(ops){try{localStorage.setItem(OPS_KEY,JSON.stringify(ops));}catch{}}
let ops=loadOps();
function renderOps(){
 const body=$('ops-body'); if(!body)return;
 body.replaceChildren(...ops.map(o=>{
  const tr=document.createElement('tr');
  const cells=[o.date,o.label,o.price==null?'—':num(o.price)+' €',eur.format(o.amount),eur.format(o.cost),o.equity==null?'—':eur.format(o.equity)];
  cells.forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});
  return tr;
 }));
}
function download(name,text,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}
function wireDiary(){
 const form=$('op-form'); if(!form)return;
 const qty=$('op-qty'),price=$('op-price'),type=$('op-type'),prev=$('op-preview'),msg=$('op-msg');
 const upd=()=>{const amount=(parseFloat(qty.value)||0)*(parseFloat(price.value)||0);prev.textContent=`Importe ${eur.format(amount)} · coste ${eur.format(costOf(type.value,amount))}`;};
 [qty,price,type].forEach(el=>el.addEventListener('input',upd));upd();
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const q=parseFloat(qty.value)||0,p=parseFloat(price.value)||0,amount=q*p;
  const t=type.value, name=$('op-name').value.trim(), note=$('op-note').value.trim();
  const verb={compra:'Compra simulada',venta:'Venta simulada',valoracion:'Valoración',nota:'Nota'}[t];
  const label=`${verb} ${name}${q?` ×${q}`:''}${p?` · ${num(p)} €`:''}${note?` (${note})`:''}`;
  ops.push({date:$('op-date').value||'2026-12-18',label,price:p||null,amount:amount,cost:costOf(t,amount),equity:t==='valoracion'?amount:null});
  saveOps(ops);renderOps();msg.textContent='Añadido al diario y guardado en este dispositivo.';form.reset();$('op-date').value='2026-12-18';qty.value=0;price.value=0;upd();
 });
 $('op-export').addEventListener('click',()=>{download('trader-musa-diario.json',JSON.stringify({schema:'trader.musa.v1',kind:'diario',exportedAt:new Date().toISOString(),ops},null,2),'application/json');msg.textContent='Diario exportado en JSON.';});
 $('op-import').addEventListener('change',async e=>{
  const f=e.target.files[0]; if(!f)return;
  try{const data=JSON.parse(await f.text());const arr=Array.isArray(data)?data:data.ops;if(!Array.isArray(arr))throw Error('formato');
   ops=arr.filter(o=>o&&typeof o.label==='string').map(o=>({date:String(o.date||''),label:String(o.label),price:o.price==null?null:Number(o.price),amount:Number(o.amount)||0,cost:Number(o.cost)||0,equity:o.equity==null?null:Number(o.equity)}));
   saveOps(ops);renderOps();msg.textContent='Diario importado: '+ops.length+' filas.';}catch{msg.textContent='No he podido importar ese fichero: no es un diario JSON válido.';}
  e.target.value='';
 });
}
/* ---------- Informe ---------- */
const REP_KEY='trader.musa.reports.v1';
function loadReps(){try{const arr=JSON.parse(localStorage.getItem(REP_KEY));if(Array.isArray(arr))return arr;}catch{}return[];}
function saveReps(r){try{localStorage.setItem(REP_KEY,JSON.stringify(r));}catch{}}
let reps=loadReps();
function repFromForm(){
 return {cut:$('rep-cut').value,equity:parseFloat($('rep-equity').value)||0,result:parseFloat($('rep-result').value)||0,cash:parseFloat($('rep-cash').value)||0,invested:parseFloat($('rep-invested').value)||0,decisions:$('rep-decisions').value,why:$('rep-why').value,next:$('rep-next').value,savedAt:new Date().toISOString()};
}
function fillForm(r){$('rep-cut').value=r.cut;$('rep-equity').value=r.equity;$('rep-result').value=r.result;$('rep-cash').value=r.cash;$('rep-invested').value=r.invested;$('rep-decisions').value=r.decisions;$('rep-why').value=r.why;$('rep-next').value=r.next;}
function repToMd(r){
 return `# Informe del piloto Tr@der de Mus@ — ${r.cut}\n\nSIMULACIÓN EN PAPEL · sin dinero real · sin bróker\n\n- Equity: ${eur.format(r.equity)}\n- Resultado neto de costes: ${eur.format(r.result)}\n- Efectivo: ${eur.format(r.cash)}\n- Invertido: ${eur.format(r.invested)}\n\n## Decisiones\n${r.decisions}\n\n## Porqués\n${r.why}\n\n## Próximos pasos\n${r.next}\n\nGuardado: ${r.savedAt}\n`;
}
function renderReps(){
 const host=$('rep-list'); if(!host)return;
 if(!reps.length){host.innerHTML='<p class="notice">Todavía no has guardado ningún informe con el formulario.</p>';return;}
 host.replaceChildren(...reps.slice().reverse().map((r,i)=>{
  const d=document.createElement('details');d.className='rep-item';
  const s=document.createElement('summary');s.textContent=`${r.cut} · equity ${eur.format(r.equity)} · resultado ${eur.format(r.result)}`;
  const p=document.createElement('p');p.textContent=r.decisions;
  const b=document.createElement('button');b.type='button';b.className='btn-ghost';b.textContent='Cargar en el formulario';
  b.addEventListener('click',()=>{fillForm(r);$('rep-msg').textContent='Informe cargado en el formulario.';});
  d.append(s,p,b);return d;
 }));
}
function wireReport(){
 const form=$('rep-form'); if(!form)return;
 form.addEventListener('submit',e=>{e.preventDefault();const r=repFromForm();reps.push(r);saveReps(reps);renderReps();$('rep-msg').textContent='Informe guardado en este dispositivo. Queda congelado: guardar el mismo corte otra vez añade una nueva versión, no sobrescribe la anterior.';});
 $('rep-download').addEventListener('click',()=>{const r=repFromForm();download('informe-trader-'+r.cut.replace(/[^0-9A-Za-z]+/g,'-')+'.md',repToMd(r),'text/markdown');$('rep-msg').textContent='Informe descargado en Markdown.';});
 $('rep-export').addEventListener('click',()=>{download('trader-musa-informes.json',JSON.stringify({schema:'trader.musa.v1',kind:'informes',exportedAt:new Date().toISOString(),reports:reps.length?reps:[repFromForm()]},null,2),'application/json');$('rep-msg').textContent='Informes exportados en JSON.';});
 $('rep-import').addEventListener('change',async e=>{
  const f=e.target.files[0]; if(!f)return;
  try{const data=JSON.parse(await f.text());const arr=Array.isArray(data)?data:data.reports;if(!Array.isArray(arr)||!arr.length)throw Error('formato');
   reps=arr;saveReps(reps);renderReps();fillForm(reps[reps.length-1]);$('rep-msg').textContent='Informes importados: '+reps.length+'.';}catch{$('rep-msg').textContent='No he podido importar ese fichero: no es un JSON de informes válido.';}
  e.target.value='';
 });
}
export function initPilot(){
 renderPositions();renderRisk();renderAgents();renderOps();renderReps();
 wireDiary();wireReport();countdown();setInterval(countdown,1000);
}
