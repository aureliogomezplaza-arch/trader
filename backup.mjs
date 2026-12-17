const maxBytes=3*1024*1024;
const bookKeys=['agent','ref','cash'];
const signals=['Entrar','Salir','Mantener','Datos insuficientes','Sin dato','Cierre del piloto'];
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const number=x=>typeof x==='number'&&Number.isFinite(x);
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const stamp=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(x)&&date(x.slice(0,10))&&Number.isFinite(Date.parse(x));
const book=x=>object(x)&&number(x.value)&&number(x.costs)&&number(x.maxDrop);
const validPrice=x=>Number.isSafeInteger(x)&&x>0;
const invalid=()=>new Error('La copia de Tr@der contiene datos incompletos o no válidos.');
export function readTraderBackup(raw){
 if(typeof raw!=='string')throw invalid();
 let data;
 try{data=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{throw new Error('El fichero no contiene un JSON válido.');}
 if(!object(data)||data.schema!=='trader.paper.v1')throw new Error('No es una copia compatible de Tr@der. Elige un JSON descargado desde Tr@der.');
 if(data.simulation!==true||!stamp(data.exportedAt)||!object(data.protocol)||data.protocol.currency!=='EUR'||!object(data.anchor)||!date(data.anchor.sessionDay)||!validPrice(data.anchor.priceCents)||!Array.isArray(data.periods)||data.periods.length<1||data.periods.length>52||!data.periods.every((p,i)=>date(p)&&(i===0||p>data.periods[i-1]))||!Array.isArray(data.rows)||data.rows.length>data.periods.length||!object(data.current)||!bookKeys.every(k=>book(data.current[k])))throw invalid();
 let last='';
 for(const row of data.rows){
  if(!object(row)||!data.periods.includes(row.period)||row.period<=last||!signals.includes(row.signal)||![null,'Entrar','Salir'].includes(row.applied))throw invalid();
  if(row.priceCents===null){
   if(row.signal!=='Sin dato'||row.sessionDay!==''||row.applied!==null||bookKeys.some(k=>row[k]!==null))throw invalid();
  }else if(!validPrice(row.priceCents)||row.signal==='Sin dato'||!date(row.sessionDay)||row.sessionDay>=row.period||(row.variation!==null&&!number(row.variation))||!bookKeys.every(k=>book(row[k])))throw invalid();
  last=row.period;
 }
 return data;
}
const el=(tag,text)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;return a;};
export function wireTraderBackup({rowItem,money,fmtDay}){
 const panel=document.getElementById('backup-loader'),input=document.getElementById('backup-file'),notice=document.getElementById('backup-file-notice'),output=document.getElementById('backup-file-output'),clear=document.getElementById('backup-file-clear');
 const by=id=>document.getElementById(id);
 const confirm=by('backup-file-confirm'),save=by('backup-file-save-current'),skip=by('backup-file-skip'),cancel=by('backup-file-cancel'),list=by('manual-backup-list'),entries=by('manual-backup-list-items');
 const formatStamp=x=>new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Madrid'}).format(new Date(x));
 const validId=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
 const path=id=>'api/manual-backups/'+id;
 const fingerprint=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const localHash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
 const servedLink=(id,label)=>{const a=el('a',label);a.href=path(id);a.download='';a.className='text-link';return a;};
 let version=0,pending=null;
 function reset(){version++;pending=null;input.value='';notice.textContent='';output.replaceChildren();output.hidden=clear.hidden=confirm.hidden=true;}
 clear.addEventListener('click',()=>{reset();input.focus();});
 cancel.addEventListener('click',()=>{reset();notice.textContent='Carga cancelada. El registro actual no ha cambiado.';input.focus();});
 panel.addEventListener('toggle',()=>{if(!panel.open){reset();list.open=false;}});
 async function refreshList(){
  entries.textContent='Consultando copias manuales…';
  try{
   const r=await fetch('api/manual-backups',{cache:'no-store',redirect:'error'});if(!r.ok)throw Error();
   const a=await r.json();if(!Array.isArray(a)||!a.every(x=>validId(x.id)&&stamp(x.created)&&fingerprint(x.sha256)))throw Error();
   if(!a.length){entries.textContent='No hay copias manuales guardadas.';return;}
   const l=el('ul');
   for(const x of a){const li=el('li');li.append(servedLink(x.id,'Descargar copia del '+formatStamp(x.created)));l.append(li);}
   entries.replaceChildren(el('p','Últimas 20 copias, si las hay.'),l);
  }catch{entries.textContent='No pude consultar las copias guardadas.';}
 }
 list.addEventListener('toggle',()=>{if(list.open)void refreshList();});
 function loadPreview(receipt=null){
  if(!pending)return;
  const data=pending.data;pending=null;confirm.hidden=true;
  const hour=formatStamp(data.exportedAt);
  const summary=el('h3','Copia del '+hour),balances=el('dl');
  summary.tabIndex=-1;
  for(const [key,name] of [['agent','Agente'],['ref','Referencia'],['cash','Efectivo']])balances.append(el('dt',name),el('dd',money.format(data.current[key].value)));
  const anchor=el('p','Precio inicial: '+money.format(data.anchor.priceCents/100)+' · '+fmtDay(data.anchor.sessionDay)+'.');
  const cuts=el('div');cuts.className='rules';
  const status=el('p',data.rows.length+' de '+data.periods.length+' cortes en esta copia.');
  if(data.rows.length)cuts.append(...[...data.rows].reverse().map(rowItem));
  else cuts.append(el('p','Esta copia no contiene cortes registrados.'));
  output.replaceChildren(summary,el('p','Solo lectura · Simulación · No es el registro actual.'),balances,anchor,status,cuts);
  if(receipt){const reference=el('p');reference.append(servedLink(receipt.id,'Descargar la copia de seguridad guardada'));output.append(reference);}
  output.hidden=clear.hidden=false;notice.textContent=receipt?'Copia de seguridad guardada y verificada. El fichero elegido se abrió sin cambiar el registro actual.':'Copia abierta. El registro actual no ha cambiado.';summary.focus();
 }
 skip.addEventListener('click',()=>loadPreview());
 save.addEventListener('click',async()=>{
  if(!pending||save.disabled)return;
  const current=version,selection=pending;
  save.disabled=cancel.disabled=input.disabled=skip.disabled=true;notice.textContent='Guardando y verificando el registro actual…';
  try{
   selection.id??=crypto.randomUUID();
   const r=await fetch('api/manual-backups',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',body:JSON.stringify({id:selection.id})});
   if(!r.ok)throw Error();
   const receipt=await r.json();if(receipt.id!==selection.id||!stamp(receipt.created)||!fingerprint(receipt.sha256))throw Error();
   const readback=await fetch(path(receipt.id),{cache:'no-store',redirect:'error'});
   if(!readback.ok||readback.headers.get('X-Backup-SHA256')!==receipt.sha256)throw Error();
   const file=await readback.text();
   if(await localHash(file)!==receipt.sha256||readTraderBackup(file).exportedAt!==receipt.created)throw Error();
   if(current===version){loadPreview(receipt);if(list.open)void refreshList();}
  }catch{if(current===version)notice.textContent='No se pudo guardar o verificar la copia de seguridad. No se cargó el fichero elegido. Puedes reintentar o cancelar.';}
  finally{save.disabled=cancel.disabled=input.disabled=skip.disabled=false;}
 });
 input.addEventListener('change',async()=>{
  const file=input.files?.[0];reset();const current=version;
  if(!file)return;
  try{
   if(file.size>maxBytes)throw new Error('El fichero supera el límite de 3 MB.');
   const raw=await file.text();if(current!==version)return;
   pending={data:readTraderBackup(raw)};confirm.hidden=false;notice.textContent='Fichero compatible de Tr@der. Elige cómo continuar.';save.focus();
  }catch(e){if(current===version)notice.textContent=e.name==='NotReadableError'?'No se pudo leer el fichero. Elígelo de nuevo.':e.message||'No se pudo leer la copia.';}
 });
}
