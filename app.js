const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const C=n=>'₡'+Math.round(n||0).toLocaleString('es-CR'),today=()=>new Date().toLocaleDateString('en-CA'),sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
let db,dl,P=[],O=[],G=[],view='Estadísticas',from=today().slice(0,8)+'01',to=today(),q='',lines=[],ready={};
const say=t=>{$('#msg').textContent=t;setTimeout(()=>$('#msg').textContent='',4000)};
const prod=id=>P.find(p=>p.id===id)||{nombre:id};
const counts=o=>o.estado!=='Anulado'&&o.estado!=='Cotizado'&&!(o.tipo==='compra'&&o.estado!=='Recibida');
const delta=(o,l)=>o.tipo==='venta'?-l.cant:l.cant;
const stock=id=>sum(O.filter(counts),o=>sum(o.lineas.filter(l=>l.id===id),l=>delta(o,l)));
const total=o=>o.tipo==='encargo'?o.total:sum(o.lineas,l=>l.cant*l.precio)-(o.desc||0)+(o.envio||0);
const inR=x=>x.fecha>=from&&x.fecha<=to;
const table=(h,r)=>r.length?`<div class="w"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.map(c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p>Todavía no hay registros.</p>';
const btn=(t,a,id='')=>`<button class="s" data-a="${a}" data-id="${esc(id)}">${t}</button>`;
const kpi=a=>`<div class="k">${a.map(([t,v])=>`<div>${t}<span class="n">${v}</span></div>`).join('')}</div>`;
const bars=o=>{const e=Object.entries(o),m=Math.max(1,...e.map(x=>x[1]));return table(['','Monto',''],e.map(([k,v])=>[esc(k),C(v),`<div class="bar" style="width:${v/m*200}px"></div>`]))};
const group=(a,k,v)=>a.reduce((o,x)=>(o[k(x)]=(o[k(x)]||0)+v(x),o),{});

const gan=o=>o.tipo==='encargo'?(o.flete===''||o.ent===''?null:o.total-o.prodC-o.flete-o.ent):total(o)-sum(o.lineas,l=>l.cant*l.costo);
const cobr=o=>o.pago==='Pagado'?total(o):o.pago==='Reembolsado'?0:(o.abono||0),saldo=o=>o.pago==='Reembolsado'?0:Math.max(0,total(o)-cobr(o));
const V={
'Estadísticas'(){const all=O.filter(o=>(o.tipo==='venta'||o.tipo==='encargo')&&counts(o)),R=all.filter(inR),vs=R.filter(o=>o.tipo==='venta'),es=R.filter(o=>o.tipo==='encargo'),ls=vs.flatMap(o=>o.lineas);
const ing=sum(R,total),g=sum(R,o=>gan(o)||0),gast=sum(G.filter(inR),x=>x.monto),inc=es.filter(o=>gan(o)===null).length,sold=group(ls,l=>l.id,l=>l.cant);
const res=(k)=>table(['','Pedidos','Vendido','Ganancia'],Object.entries(R.reduce((a,o)=>{(a[k(o)]||=[]).push(o);return a},{})).sort().map(([n,a])=>[esc(n),a.length,C(sum(a,total)),C(sum(a,o=>gan(o)||0))]));
return `<div class="row">${btn('Este mes','per','m')}${btn('Este año','per','a')}${btn('Todo','per','t')} Desde <input type="date" id="from" value="${from}" style="width:auto">hasta <input type="date" id="to" value="${to}" style="width:auto"></div>`+
'<h2>Dinero del período</h2>'+kpi([['Total vendido',C(ing)],['Ya cobrado',C(sum(R,cobr))],['Por cobrar',C(sum(R,saldo))],['Ganancia antes de gastos',C(g)],['Gastos',C(gast)],['Ganancia neta',C(g-gast)],['Pedido promedio',C(R.length?ing/R.length:0)]])+
(inc?`<p><span class="tag">${inc} pedido(s) sin costos completos</span> No suman a la ganancia. Completalos en Pedidos.</p>`:'')+
'<h2>Por mes</h2>'+res(o=>o.fecha.slice(0,7))+
'<h2>Por origen</h2>'+res(o=>o.tipo==='encargo'?o.plat:'Inventario propio')+
'<h2>Encargos por zona</h2>'+bars(group(es,o=>o.zona,total))+
'<h2>Productos propios más vendidos</h2>'+table(['Producto','Unidades'],Object.entries(sold).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([i,n])=>[esc(prod(i).nombre),n]))+
'<h2>Inventario hoy</h2>'+kpi([['Unidades',sum(P,p=>stock(p.id))],['Valor a costo',C(sum(P,p=>stock(p.id)*p.costo))],['Valor a venta',C(sum(P,p=>stock(p.id)*p.precio))]])+
table(['Por reponer','Quedan','Mínimo'],P.filter(p=>p.estado!=='Descontinuado'&&stock(p.id)<=p.min).map(p=>[esc(p.nombre),stock(p.id),p.min]))},
Pedidos(){return `<div class="row">${btn('Nuevo pedido','enc')}</div><p>Temu: ₡2.500 por pedido. Amazon, SHEIN y AliExpress: $8,99 por libra. Entrega: ₡5.000 en GAM y ₡6.900 fuera.</p>`+
table(['Pedido','Cliente','Detalle','Total a cobrar','Ganancia','Estado',''],O.filter(o=>o.tipo==='encargo').sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(o=>{const an=o.estado==='Anulado',x=gan(o);
const msg=`¡Hola ${o.cliente}! Tu pedido ${o.id} de Q! Outlet (${o.plat}): ${o.detalle}\nProducto: ${C(o.prodC)}\n${o.plat==='Temu'?'Cargo por pedido':'Peso ('+o.peso+' lb)'}: ${C(o.cargo)}\nEnvío a la casa: ${C(o.envio)}${o.extra?'\nOtros cargos: '+C(o.extra):''}\nTotal: ${C(o.total)}\nRecibido: ${C(cobr(o))}\nSaldo pendiente: ${C(saldo(o))}\nEl precio del producto puede variar de un dispositivo a otro.`;
return [esc(o.id)+'<br><small>'+esc(o.fecha)+'</small>',esc(o.cliente)+'<br><small>'+esc(o.tel)+'</small>',esc(o.plat)+': '+esc(o.detalle),`<span class="tag">${C(o.total)}</span><br><small>Adelanto ${C(o.abono)} · Saldo ${C(saldo(o))}</small>`,x===null?'Faltan costos':C(x),
an?'Anulado':sel(['Cotizado','Confirmado','Comprado','En camino','En bodega','Entregado'],o.estado,['estado',o.id])+sel(['Pendiente','Parcial','Pagado','Reembolsado'],o.pago,['pago',o.id]),
an?btn('Eliminar','delOp',o.id):`<a target="_blank" rel="noopener" style="color:inherit" href="https://wa.me/506${String(o.tel).replace(/\D/g,'').slice(-8)}?text=${encodeURIComponent(msg)}">WhatsApp</a> `+btn('Editar','enc',o.id)+btn('Anular','anular',o.id)]}))},
Inventario(){const l=P.filter(p=>[p.id,p.nombre,p.marca,p.cat].join(' ').toLowerCase().includes(q.toLowerCase()));
return `<div class="row">${btn('Nuevo producto','prod')}${btn('Exportar CSV','csvP')}<input id="q" placeholder="Buscar código, nombre, marca o categoría; Enter" value="${esc(q)}"></div>`+
table(['Foto','Código','Producto','Precio','Stock',''],l.map(p=>[p.foto?.startsWith('data:image/')?`<img alt="" src="${esc(p.foto)}">`:'',esc(p.id),esc(p.nombre)+'<br><small>'+esc(p.marca)+' '+esc(p.cat)+' · '+esc(p.estado)+'</small>',`<span class="tag">${C(p.precio)}</span><br><small>margen ${p.precio?Math.round((p.precio-p.costo)/p.precio*100):0} %</small>`,stock(p.id)+(stock(p.id)<=0?' (agotado)':stock(p.id)<=p.min?' (bajo)':''),btn('Editar','prod',p.id)+btn('Ajustar','ajuste',p.id)+btn('Historial','hist',p.id)+btn('Eliminar','delProd',p.id)]))},
Ventas(){return `<div class="row">${btn('Registrar venta','venta')}${btn('Exportar CSV','csvV')}</div>`+ops('venta')},
Compras(){return `<div class="row">${btn('Registrar compra','compra')}</div>`+ops('compra')},
Gastos(){return `<div class="row">${btn('Registrar gasto','gasto')}</div>`+table(['Fecha','Categoría','Descripción','Monto',''],G.map(g=>[esc(g.fecha),esc(g.cat),esc(g.desc),C(g.monto),btn('Eliminar','delGasto',g.id)]))},
Clientes(){const c={};O.filter(o=>o.tipo!=='compra'&&o.tipo!=='ajuste'&&counts(o)&&o.tel).forEach(o=>{const x=c[o.tel]||={n:o.cliente,p:0,t:0,u:''};x.p++;x.t+=total(o);if(o.fecha>x.u)x.u=o.fecha});
return table(['Cliente','Teléfono','Pedidos','Total','Última compra',''],Object.entries(c).map(([t,x])=>[esc(x.n),esc(t),x.p+(x.p>1?' (recurrente)':''),C(x.t),esc(x.u),btn('Eliminar','delCli',t)]))}};
const sel=(a,v,d)=>`<select data-s="${d[0]}" data-id="${esc(d[1])}">${a.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`;
function ops(t){return table(['Número','Fecha',t==='venta'?'Cliente':'Proveedor','Detalle','Total','Estado',''],O.filter(o=>o.tipo===t).sort((a,b)=>b.ts-a.ts).map(o=>{const an=o.estado==='Anulado';
return [esc(o.id),esc(o.fecha),esc(o.cliente),o.lineas.map(l=>l.cant+' × '+esc(prod(l.id).nombre)).join('<br>'),C(total(o)),
an?'Anulado':t==='venta'?sel(['Pendiente','Confirmado','En preparación','Empacado','Enviado','Entregado'],o.estado,['estado',o.id])+sel(['Pendiente','Parcial','Pagado','Reembolsado'],o.pago,['pago',o.id]):esc(o.estado),
an?btn('Eliminar','delOp',o.id):(t==='venta'?`<a target="_blank" rel="noopener" style="color:inherit" href="https://wa.me/506${String(o.tel).replace(/\D/g,'').slice(-8)}?text=${encodeURIComponent(`¡Hola ${o.cliente}! Tu pedido ${o.id} de Q! Outlet (${C(total(o))}) está: ${o.estado}.`)}">Abrir WhatsApp</a> `:o.estado==='Pendiente'?btn('Marcar recibida','recibir',o.id):'')+btn('Anular','anular',o.id)]}))}
function render(){if(!db)return;$('#nav').innerHTML='<h1>Q! Manager</h1>'+Object.keys(V).map(k=>`<button class="${k===view?'on':''}" data-v="${k}">${k}</button>`).join('')+'<small>¡Qué precios, qué ahorro!</small>';
if(ready.productos&&ready.ops&&ready.gastos)$('#main').innerHTML=`<h2>${view}</h2>`+V[view]()}

const F=(n,t,v='',x='required')=>`<label>${t}<input name="${n}" value="${esc(v)}" ${x}></label>`,num='type="number" min="0" step="1" required';
const S=(n,t,a,v)=>`<label>${t}<select name="${n}">${a.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select></label>`;
const CATS=['Tecnología y accesorios','Hogar','Moda y accesorios','Cuidado personal','Papelería y oficina','Novedades'];
function sugerir(f){const uni=a=>[...new Set(a.filter(Boolean))].sort();
const cli=O.filter(o=>o.tipo==='venta'||o.tipo==='encargo').sort((a,b)=>b.ts-a.ts),esCli=!!f.elements.tel;
const L={cat:uni([...CATS,...P.map(p=>p.cat),...(f.elements.marca?[]:G.map(g=>g.cat))]),marca:uni(P.map(p=>p.marca)),prov:uni(P.map(p=>p.prov)),ubic:uni(P.map(p=>p.ubic)),
cliente:uni(esCli?cli.map(o=>o.cliente).filter(n=>n!=='Cliente eliminado'):[...O.filter(o=>o.tipo==='compra').map(o=>o.cliente),...P.map(p=>p.prov)]),
detalle:uni(O.map(o=>o.detalle)),desc:f.elements.monto?uni(G.map(g=>g.desc)):[]};
for(const[n,v]of Object.entries(L)){const i=f.elements[n];if(!i||i.tagName!=='INPUT'||!v.length)continue;i.setAttribute('list','dl-'+n);i.autocomplete='off';f.insertAdjacentHTML('beforeend',`<datalist id="dl-${n}">${v.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}
if(esCli)f.addEventListener('change',e=>{if(e.target.name!=='cliente')return;const c=cli.find(o=>o.cliente===e.target.value);if(c)for(const k of['tel','correo','dir'])if(f.elements[k]&&!f.elements[k].value)f.elements[k].value=c[k]||''})}
function open(title,body,save){const d=$('#dlg');d.innerHTML=`<h2>${title}</h2><form>${body}<div class="row">${save?'<button>Guardar</button>':''}<button type="button" class="s" id="x">Cerrar</button></div></form>`;d.showModal();$('#x').onclick=()=>d.close();
const f=d.querySelector('form');sugerir(f);f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button');b.disabled=true;try{if(await save(Object.fromEntries(new FormData(f)),f)!==false){d.close();say('Guardado')}}catch(err){say('No se guardó: '+err.message)}b.disabled=false}}
const newId=p=>p+'-'+today().replace(/-/g,'').slice(2)+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
const put=o=>db.doc('ops/'+o.id).set({...o,ts:Date.now()});
const shrink=file=>createImageBitmap(file).then(i=>{const c=document.createElement('canvas'),k=Math.min(1,360/Math.max(i.width,i.height));c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.7)});
function trade(t){lines=[];const v=t==='venta';if(!P.length)return say('Primero registrá un producto.');
open(v?'Registrar venta':'Registrar compra',F('cliente',v?'Nombre del cliente':'Proveedor')+(v?F('tel','Teléfono','','required pattern="[0-9 +-]{8,}"')+F('correo','Correo','','type="email"')+F('dir','Provincia, cantón, distrito y dirección'):'')+
`<label>Producto<select id="lp">${P.filter(p=>p.estado==='Activo'||!v).map(p=>`<option value="${esc(p.id)}">${esc(p.id+' · '+p.nombre)} (${stock(p.id)})</option>`).join('')}</select></label><div class="row"><input id="lc" type="number" min="1" value="1" style="width:90px">${v?'':'<input id="lu" type="number" min="0" placeholder="Costo unitario" style="width:150px">'}<button type="button" class="s" id="add">Agregar</button></div><div id="ls"></div>`+
(v?F('desc','Descuento ₡',0,num)+F('envio','Envío ₡',0,num)+S('metodo','Método de pago',['Efectivo','SINPE Móvil','Transferencia','Tarjeta','Otro'])+S('pago','Estado de pago',['Pendiente','Parcial','Pagado']):S('estado','Estado',['Pendiente','Recibida'])+S('pago','Pago',['Pendiente','Parcial','Pagado']))+F('nota','Observaciones','',''),
async d=>{if(!lines.length){say('Agregá al menos un producto.');return false}
if(v&&lines.some(l=>l.cant>stock(l.id))){say('No hay existencias suficientes.');return false}
const o={...d,id:newId(v?'QV':'QC'),tipo:t,fecha:today(),lineas:lines,desc:+d.desc||0,envio:+d.envio||0,estado:v?'Pendiente':d.estado};
if(o.desc>sum(lines,l=>l.cant*l.precio)){say('El descuento supera los productos.');return false}
await put(o);if(o.estado==='Recibida')await setCost(o)});
$('#add').onclick=()=>{const p=prod($('#lp').value),c=Math.floor(+$('#lc').value),u=v?(p.promo||p.precio):+$('#lu').value;if(!(c>0)||(!v&&!$('#lu').value))return say('Revisá cantidad y costo.');
const have=sum(lines.filter(l=>l.id===p.id),l=>l.cant);if(v&&have+c>stock(p.id))return say('Solo hay '+stock(p.id)+' disponibles.');
lines.push({id:p.id,cant:c,precio:u,costo:v?p.costo:u});$('#ls').innerHTML=lines.map(l=>`<p>${l.cant} × ${esc(prod(l.id).nombre)}: ${C(l.cant*l.precio)}</p>`).join('')+`<b>Subtotal ${C(sum(lines,l=>l.cant*l.precio))}</b>`}}
const setCost=o=>Promise.all(o.lineas.map(l=>db.doc('productos/'+l.id).update({costo:l.costo})));
const csv=(name,rows)=>{if(!dl)return say('Descarga no disponible.');dl.save({filename:name,data:'\ufeff'+rows.map(r=>r.map(x=>{x=String(x??'');if(/^[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'}).join(',')).join('\n')}).catch(()=>say('Descarga cancelada.'))};
const A={
per(k){const t=today();from=k==='m'?t.slice(0,8)+'01':k==='a'?t.slice(0,4)+'-01-01':'2000-01-01';to=t;render()},
enc(id){const o=id?O.find(x=>x.id===id):{plat:'Temu',moneda:'Colones',tc:445,cant:1,zona:'GAM',peso:0,extra:0,flete:'',ent:''},dec='type="number" min="0" step="any"';
const calc=d=>{const tc=+d.tc,prodC=Math.round(d.precio*d.cant*(d.moneda==='Dólares'?tc:1)),cargo=d.plat==='Temu'?2500:Math.round(d.peso*8.99*tc),envio=d.zona==='GAM'?5000:6900,extra=+d.extra||0;return{prodC,cargo,envio,extra,total:prodC+cargo+envio+extra}};
open(id?'Editar pedido':'Nuevo pedido',F('cliente','Cliente',o.cliente)+F('tel','Teléfono',o.tel,'required pattern="[0-9 +-]{8,}"')+F('dir','Dirección',o.dir,'')+S('plat','Plataforma',['Temu','Amazon','SHEIN','AliExpress'],o.plat)+F('detalle','Producto (nombre, talla, color o enlace)',o.detalle)+F('cant','Cantidad',o.cant,'type="number" min="1" step="1" required')+S('moneda','Moneda del precio',['Colones','Dólares'],o.moneda)+F('precio','Precio costo por unidad',o.precio,dec+' required')+F('tc','Tipo de cambio ₡ por $',o.tc,dec+' required')+F('peso','Peso total en libras (no aplica a Temu)',o.peso,dec)+S('zona','Zona de entrega',['GAM','Fuera de GAM'],o.zona)+F('extra','Otros cargos al cliente ₡',o.extra,dec)+F('abono','Adelanto recibido ₡ (total abonado)',o.abono||0,dec)+F('flete','Lo que NOS cuesta el flete e impuestos ₡',o.flete,dec)+F('ent','Lo que NOS cuesta la entrega ₡',o.ent,dec)+'<p id="pv" class="tag"></p>',
async d=>{const num=v=>v===''?'':+v;const t=calc(d).total,a=+d.abono||0;let pago=o.pago||'Pendiente';if(!(pago==='Reembolsado'||(pago==='Pagado'&&t===o.total)))pago=a>=t?'Pagado':a>0?'Parcial':pago==='Parcial'?'Pendiente':pago;await db.doc('ops/'+(id||newId('QP'))).set({estado:'Cotizado',pago:'Pendiente',fecha:today(),...o,...d,...calc(d),abono:a,pago,id:id||'',tipo:'encargo',lineas:[],flete:num(d.flete),ent:num(d.ent),ts:Date.now()})});
const f=$('#dlg form'),pv=()=>{const c=calc(Object.fromEntries(new FormData(f)));$('#pv').textContent=`Producto ${C(c.prodC)} + cargo ${C(c.cargo)} + envío ${C(c.envio)} + otros ${C(c.extra)} = ${C(c.total)}`};f.oninput=pv;pv()},
async delProd(id){const usa=O.filter(o=>o.lineas.some(l=>l.id===id));if(usa.some(o=>o.tipo!=='ajuste'))return say('Tiene ventas o compras. Anulalas y eliminalas primero, o marcá el producto como Descontinuado.');for(const o of usa)await db.doc('ops/'+o.id).delete();await db.doc('productos/'+id).delete();say('Producto eliminado')},
async delOp(id){await db.doc('ops/'+id).delete();say('Registro eliminado')},
async delGasto(id){await db.doc('gastos/'+id).delete();say('Gasto eliminado')},
async delCli(tel){for(const o of O.filter(o=>o.tel===tel))await db.doc('ops/'+o.id).update({cliente:'Cliente eliminado',tel:'',correo:'',dir:'',nota:''});say('Datos del cliente eliminados')},
venta:()=>trade('venta'),compra:()=>trade('compra'),
prod(id){const p=id?prod(id):{estado:'Activo',min:2};
open(id?'Editar '+esc(id):'Nuevo producto',F('nombre','Nombre',p.nombre)+F('marca','Marca',p.marca,'')+F('cat','Categoría',p.cat)+F('desc','Descripción',p.desc,'')+F('prov','Proveedor y referencia',p.prov,'')+F('barras','Código de barras',p.barras,'')+F('ubic','Ubicación física',p.ubic,'')+F('costo','Costo ₡',p.costo,num)+F('precio','Precio de venta ₡',p.precio,num)+F('promo','Precio promocional ₡ (opcional)',p.promo||'','type="number" min="0"')+F('min','Stock mínimo',p.min,num)+(id?'':F('ini','Cantidad inicial',0,num))+S('estado','Estado',['Activo','Inactivo','Descontinuado'],p.estado)+'<label>Fotografía<input type="file" id="foto" accept="image/*"></label>',
async d=>{const file=$('#foto').files[0],{ini,...r}=d;let code=id;
if(!code){let n=P.length;do{code='QO-'+String(++n).padStart(4,'0')}while((await db.doc('productos/'+code).get()).exists)}
await db.doc('productos/'+code).set({...r,costo:+r.costo,precio:+r.precio,promo:+r.promo||0,min:+r.min,foto:file?await shrink(file):p.foto||'',ingreso:p.ingreso||today()});
if(+ini>0)await put({id:newId('QA'),tipo:'ajuste',fecha:today(),cliente:'Cantidad inicial',lineas:[{id:code,cant:+ini,precio:0,costo:+r.costo}]})})},
ajuste(id){open('Ajustar '+esc(prod(id).nombre),`<p>Sistema: ${stock(id)}</p>`+F('real','Cantidad contada',stock(id),num)+S('motivo','Motivo',['Conteo físico','Pérdida','Producto dañado','Devolución de cliente','Devolución a proveedor']),
async d=>{const c=+d.real-stock(id);if(c)await put({id:newId('QA'),tipo:'ajuste',fecha:today(),cliente:d.motivo,lineas:[{id,cant:c,precio:0,costo:prod(id).costo}]})})},
hist(id){let n=0;open('Historial de '+esc(prod(id).nombre),table(['Fecha y hora','Movimiento','Antes','Cambio','Queda'],[...O].sort((a,b)=>a.ts-b.ts).filter(counts).flatMap(o=>o.lineas.filter(l=>l.id===id).map(l=>{const a=n,c=delta(o,l);n+=c;return [new Date(o.ts).toLocaleString('es-CR'),esc(o.id+' '+o.tipo+' '+o.cliente),a,c,n]}))))},
gasto(){open('Registrar gasto',F('fecha','Fecha',today(),'type="date" required')+S('cat','Categoría',['Publicidad','Transporte','Empaques','Servicios','Administrativos','Comisiones','Otros'])+F('desc','Descripción')+F('monto','Monto ₡','',num),async d=>{await db.doc('gastos/'+newId('QG')).set({...d,monto:+d.monto})})},
async recibir(id){const o=O.find(x=>x.id===id);await db.doc('ops/'+id).update({estado:'Recibida',ts:Date.now()});await setCost(o)},
async anular(id){const o=O.find(x=>x.id===id);if(o.tipo==='compra'&&counts(o)&&o.lineas.some(l=>stock(l.id)<l.cant))return say('No se puede anular: parte de esa mercadería ya salió.');await db.doc('ops/'+id).update({estado:'Anulado',anulado:Date.now()});say('Anulado. El registro se conserva.')},
csvP:()=>csv('inventario-q-outlet.csv',[['Código','Producto','Marca','Categoría','Costo','Precio','Stock'],...P.map(p=>[p.id,p.nombre,p.marca,p.cat,p.costo,p.precio,stock(p.id)])]),
csvV:()=>csv('ventas-q-outlet.csv',[['Pedido','Fecha','Cliente','Teléfono','Total','Estado','Pago'],...O.filter(o=>o.tipo==='venta').map(o=>[o.id,o.fecha,o.cliente,o.tel,total(o),o.estado,o.pago])])};
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v){view=b.dataset.v;return render()}const a=b.dataset.a;if(!a)return;
if((a==='anular'||a==='recibir'||a.startsWith('del'))&&!b.dataset.ok){b.dataset.ok=1;b.textContent='Confirmar';return}
try{await A[a](b.dataset.id)}catch(err){say('No se pudo completar: '+err.message)}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='from'){from=t.value;render()}else if(t.id==='to'){to=t.value;render()}else if(t.id==='q'){q=t.value;render()}else if(t.dataset.s){try{await db.doc('ops/'+t.dataset.id).update({[t.dataset.s]:t.value,['cambio_'+Date.now()]:t.dataset.s+': '+t.value})}catch(x){say('No se guardó el cambio.');render()}}});
const cfg=window.QCFG,sb=supabase.createClient(cfg.url,cfg.key),subs={};
const ok=r=>{if(r.error)throw r.error;return r.data};
async function load(n){let all=[],i=0,p;do{p=ok(await sb.from('docs').select('id,data').eq('coll',n).order('id').range(i,i+999));all=all.concat(p);i+=1000}while(p.length===1000);subs[n]({docs:all.map(r=>({id:r.id,data:()=>r.data}))})}
const refresh=()=>Promise.all(Object.keys(subs).map(load)).catch(()=>say('No se pudieron leer los datos.'));
const adapter={collection:n=>({onSnapshot:f=>{subs[n]=f}}),doc:path=>{const[coll,id]=path.split('/');return{
get:async()=>({exists:!!ok(await sb.from('docs').select('id').match({coll,id})).length}),
set:async data=>{ok(await sb.from('docs').upsert({coll,id,data}));await refresh()},
delete:async()=>{const d=ok(await sb.from('docs').delete().match({coll,id}).select('id'));if(!d.length)throw new Error('Solo el administrador puede eliminar.');await refresh()},
update:async p=>{ok(await sb.rpc('merge_doc',{c:coll,i:id,patch:p}));await refresh()}}}};
dl={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a.download=filename;a.click()}};
function login(){$('#nav').innerHTML='<h1>Q! Manager</h1>';$('#main').innerHTML='<h2>Iniciar sesión</h2><form id="lg" style="max-width:320px"><label>Correo<input name="email" type="email" required></label><label>Contraseña<input name="password" type="password" required></label><button>Entrar</button></form>';
$('#lg').onsubmit=async e=>{e.preventDefault();const r=await sb.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));if(r.error)say('Correo o contraseña incorrectos.');else location.reload()}}
(async()=>{const{data:{session}}=await sb.auth.getSession();if(!session)return login();
db=adapter;const N=v=>Number.isFinite(+v)&&v!==''&&v!==null?+v:0,norm=(x,n)=>{for(const k of['costo','precio','promo','min','monto','total','prodC','cargo','envio','extra','desc','abono','peso','tc','cant'])if(k in x)x[k]=N(x[k]);for(const k of['flete','ent'])if(k in x&&x[k]!=='')x[k]=N(x[k]);if(Array.isArray(x.lineas))x.lineas=x.lineas.map(l=>({id:String(l.id),cant:N(l.cant),precio:N(l.precio),costo:N(l.costo)}));else if(n==='ops')x.lineas=[];return x};
const sub=(n,set)=>db.collection(n).onSnapshot(s=>{set(s.docs.map(d=>norm({...d.data(),id:d.id},n)));ready[n]=1;render()});
sub('productos',x=>P=x);sub('ops',x=>O=x);sub('gastos',x=>G=x);await refresh();
const out=document.createElement('button');out.textContent='Cerrar sesión';out.className='s';out.style.cssText='position:fixed;top:8px;right:8px';out.onclick=async()=>{await sb.auth.signOut();location.reload()};document.body.append(out);
addEventListener('focus',refresh)})();
