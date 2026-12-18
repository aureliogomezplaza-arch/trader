import {markets,regionReading,chartUrl} from './markets.mjs';
import {wireTraderBackup} from './backup.mjs';
import {initPilot} from './pilot.mjs';
'use strict';
const by=id=>document.getElementById(id);
const money=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}), pc=new Intl.NumberFormat('es-ES',{style:'percent',maximumFractionDigits:2});
const fmtDay=day=>new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
const tabs=Array.from(document.querySelectorAll('[role=tab]'));
const scopes=Array.from(document.querySelectorAll('[data-news-filter]')),topic=by('news-topic');
let scope='all';
function filterNews(){
  scopes.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.newsFilter===scope)));
  let total=0;
  document.querySelectorAll('[data-news-scope]').forEach(card=>{
    const yes=(scope==='all'||card.dataset.newsScope===scope)&&(topic.value==='all'||card.dataset.newsTopic===topic.value);
    card.hidden=!yes;
    if(yes)total++;
    else card.open=false;
  });
  by('news-count').textContent=total+(total===1?' noticia':' noticias');
  by('news-empty').hidden=total!==0;
}
scopes.forEach(b=>b.addEventListener('click',()=>{scope=b.dataset.newsFilter;filterNews();}));
topic.addEventListener('change',filterNews);
const help=by('help-toggle'),faq=by('ayuda');
function setHelp(open,restore=false){
  faq.hidden=!open;help.setAttribute('aria-expanded',String(open));
  const label=(open?'Ocultar':'Mostrar')+' ayuda de Tr@der';
  help.setAttribute('aria-label',label);help.title=label;
  if(!open)faq.querySelectorAll('details').forEach(item=>item.open=false);
  if(restore)help.focus();
}
help.addEventListener('click',()=>setHelp(faq.hidden));
by('help-close').addEventListener('click',()=>setHelp(false,true));
faq.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setHelp(false,true);}});
const brand=by('brand'),wordmark=brand.querySelector('.genda-wordmark');
function fitWordmark(){
  wordmark.style.fontSize='';
  if(!matchMedia('(max-width:530px)').matches)return;
  const r=wordmark.getBoundingClientRect(), space=brand.getBoundingClientRect().right-r.left-2;
  const size=Number.parseFloat(getComputedStyle(wordmark).fontSize);
  if(r.width>0&&space>0)wordmark.style.fontSize=Math.min(48,Math.floor(size*space/r.width*10)/10)+'px';
}
if(typeof ResizeObserver==='function')new ResizeObserver(fitWordmark).observe(brand);
document.fonts?.ready.then(fitWordmark);
fitWordmark();
const marketButtons=[...document.querySelectorAll('[data-market]')],marketHost=by('market-chart-host');
let activeMarket='es';
function showMarket(){
 const m=markets.find(x=>x.id===activeMarket);
 marketButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.market===activeMarket)));
 by('market-chart-title').textContent=m.index;
 const read=regionReading[m.id];
 by('market-region-stamp').textContent='14/12/2026 · Lectura de las 20:10 · '+read.state;
 by('market-direction').textContent=read.direction;
 by('market-magnitude').textContent=read.size;
 by('market-unknown').textContent=read.unknown;

 by('market-chart-note').textContent='Último mes · '+m.fund+' · Fondo de referencia, no el índice. '+(m.id==='es'?'En euros.':'En dólares.');
 if(marketHost.firstChild?.dataset.market===m.id)return;
 const frame=document.createElement('iframe');
 frame.className='market-graph';frame.title='Gráfica mensual de '+m.fund;frame.loading='lazy';frame.referrerPolicy='no-referrer';
 frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups');
 frame.dataset.market=m.id;frame.src=chartUrl(m.id);marketHost.replaceChildren(frame);
}
marketButtons.forEach(b=>b.addEventListener('click',()=>{activeMarket=b.dataset.market;showMarket();}));
function show(tab,focus=false){setHelp(false);tabs.forEach(t=>{const sel=t===tab;t.setAttribute('aria-selected',String(sel));t.tabIndex=sel?0:-1;const pane=by(t.getAttribute('aria-controls'));pane.hidden=!sel;if(!sel)pane.querySelectorAll('details').forEach(e=>e.open=false);});if(tab.id==='tab-bolsas')showMarket();else marketHost.replaceChildren();if(focus)tab.focus();}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>show(tab));tab.addEventListener('keydown',e=>{let j;if(e.key==='ArrowRight')j=(i+1)%tabs.length;else if(e.key==='ArrowLeft')j=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')j=0;else if(e.key==='End')j=tabs.length-1;else return;e.preventDefault();show(tabs[j],true);});});
if(location.hash==='#bolsas')show(by('tab-bolsas'));
function rowItem(row){const node=document.createElement('details'), title=document.createElement('summary');title.textContent=fmtDay(row.period)+' · '+row.signal;node.append(title);if(row.priceCents===null){const p=document.createElement('p');p.textContent='Sin precio verificado para este corte. No se simula ninguna operación.';node.append(p);return node;}const facts=[['Sesión observada',fmtDay(row.sessionDay)],['Precio de referencia',money.format(row.priceCents/100)],['Variación semanal',row.variation===null?'No calculada':pc.format(row.variation)],['Movimiento del agente',row.applied??'Ninguno'],['Valor agente',money.format(row.agent.value)],['Valor referencia',money.format(row.ref.value)],['Coste acumulado agente',money.format(row.agent.costs)],['Peor caída semanal observada',pc.format(row.agent.maxDrop)]];const dl=document.createElement('dl');facts.forEach(([n,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=n;dd.textContent=v;dl.append(dt,dd);});node.append(dl);return node;}
wireTraderBackup({rowItem,money,fmtDay});
function render(d){const first=!d.rows.length;by('link').dataset.ok=String(Boolean(d.linkVerifiedAt));by('link').textContent=d.linkVerifiedAt?'Enlace con el agente verificado':'Enlace pendiente de verificar';by('count').textContent=d.rows.length+' / '+d.periods.length;by('progress').value=d.rows.length;by('progress').max=d.periods.length;by('phase').textContent=first?'Esperando el primer corte':d.next?'Piloto en marcha':'Piloto terminado';by('next').textContent=d.next?'Próxima revisión: '+fmtDay(d.next):'Se han registrado los ocho cortes del piloto.';by('anchor').textContent='VWCE · '+money.format(d.anchor.priceCents/100)+' · '+fmtDay(d.anchor.sessionDay)+' (punto de partida)';by('asof').textContent=d.lastObserved?'Datos hasta el '+fmtDay(d.lastObserved)+(d.rows.at(-1)?.priceCents===null?' · último corte sin precio':''):'Capital inicial ficticio. Sin valoración semanal registrada.';for(const k of ['agent','ref','cash']){by(k).textContent=money.format(d.current[k].value);by(k).dataset.tone=d.current[k].value<1000?'down':'neutral';}if(!first)by('agent-note').textContent=d.current.agent.ops+' operaciones ficticias · '+money.format(d.current.agent.costs)+' de coste acumulado.';if(d.rows.length)by('rows').replaceChildren(...d.rows.slice().reverse().map(rowItem));}
let loading=false;
async function sync(){if(loading)return;loading=true;const b=by('refresh');b.setAttribute('aria-busy','true');by('error').hidden=true;try{const r=await fetch('api/pilot.json',{cache:'no-store'});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error();render(await r.json());}catch{by('link').dataset.ok='false';by('link').textContent='No se pudo comprobar el enlace';by('error').hidden=false;if(by('phase').textContent.includes('Cargando'))by('phase').textContent='Registro no disponible';}finally{loading=false;b.setAttribute('aria-busy','false');}}
by('refresh').addEventListener('click',sync);
/* Copia estática: el registro vivo vive en el servidor privado del original.
   Sin api/pilot.json propio no se inventan valores: el panel queda en su
   estado inicial y «Actualizar panel» reproduce el aviso de error del original. */
by('phase').textContent='Piloto en marcha · sesión 1 de 5 (18/12)';
filterNews();
initPilot();

if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
/* Autoactualización del paquete Mus@ (sin equivalente visible en el original):
   si assets/version.json publica una versión mayor, se recarga en ella. */
const PKG_VERSION='2.0';
function pkgNewer(a,b){const pa=String(a).split('.'),pb=String(b).split('.');for(let i=0;i<Math.max(pa.length,pb.length);i++){const x=parseInt(pa[i],10)||0,y=parseInt(pb[i],10)||0;if(x!==y)return x>y;}return false;}
if(/^https?:$/.test(location.protocol))fetch('assets/version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.version&&pkgNewer(d.version,PKG_VERSION)){const u=new URL(location.href);u.searchParams.set('v',d.version);u.searchParams.set('t',Date.now());location.replace(u.toString());}}).catch(()=>{});
