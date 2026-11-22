// ¡Qué lucha!! 2.0 · Ficha de un producto del catálogo y su pedido (producto.html?p=<id>).
// Lo que se pide al cliente (textos, fotos, opciones) se decide en el panel: Catálogo > producto > «Qué pide al cliente».
(function(){
"use strict";
const C=window.CONFIG, Q=window.QLCatalogo, esc=Q.esc;
const $=(s,r)=>(r||document).querySelector(s);
const app=$("#app");
const id=new URLSearchParams(location.search).get("p")||"";
const ICONO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8M2 7h20v5H2zM12 21V7M12 7H7.500a2.500 2.500 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.500a2.500 2.500 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';

let P=null, CAT=null;
// Estado del pedido
const S={foto:0, resp:{}, fotos:{}, datos:{nombre:"",servicio:"",categoria:"",movil:""}, E:{}, aviso:"", consent:false, enviado:null};

function camposDe(p){ return Array.isArray(p.campos)?p.campos:[]; }

// ---------- Fotos del cliente: se reducen antes de enviar ----------
function reducir(file){
  return new Promise((ok,mal)=>{
    const url=URL.createObjectURL(file), im=new Image();
    im.onload=()=>{
      const max=C.MAX_PX||3000, k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
      const cv=document.createElement("canvas"); cv.width=Math.round(im.naturalWidth*k); cv.height=Math.round(im.naturalHeight*k);
      cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);
      cv.toBlob(b=>{ URL.revokeObjectURL(url); b?ok({blob:b,url:URL.createObjectURL(b),w:cv.width,h:cv.height}):mal(new Error("foto")); },"image/jpeg",C.CALIDAD||.85);
    };
    im.onerror=()=>{ URL.revokeObjectURL(url); mal(new Error("No se pudo abrir la foto")); };
    im.src=url;
  });
}

// ---------- Pintar ----------
function galeria(){
  const f=P.fotos||[];
  if(!f.length) return '<div class="galeria"><div class="grande">'+ICONO+'</div></div>';
  return '<div class="galeria"><div class="grande'+(P.foto_entera?" entera":"")+'" id="grande"><img src="'+esc(Q.foto(f[S.foto]))+'" alt="'+esc(P.nombre)+'"></div>'+
    (f.length>1?'<div class="miniaturas">'+f.map((x,i)=>'<button type="button" data-f="'+i+'" aria-current="'+(i===S.foto)+'" aria-label="Foto '+(i+1)+'"><img src="'+esc(Q.foto(x))+'" alt=""></button>').join("")+'</div>':'')+'</div>';
}
function campoHTML(c){
  const e=S.E["c_"+c.id]||"", ob=c.obligatorio?"":'<span>(opcional)</span>';
  const ayuda=c.ayuda?'<div class="ayuda">'+esc(c.ayuda)+'</div>':'';
  if(c.tipo==="texto"||c.tipo==="parrafo"){
    const v=S.resp[c.id]||"", max=+c.max||(c.tipo==="texto"?40:300);
    const inp=c.tipo==="texto"
      ? '<input type="text" id="c_'+esc(c.id)+'" data-c="'+esc(c.id)+'" maxlength="'+max+'" value="'+esc(v)+'" class="'+(e?"err":"")+'" autocomplete="off">'
      : '<textarea id="c_'+esc(c.id)+'" data-c="'+esc(c.id)+'" maxlength="'+max+'" class="'+(e?"err":"")+'">'+esc(v)+'</textarea>';
    return '<div class="campo"><label for="c_'+esc(c.id)+'">'+esc(c.etiqueta)+ob+'</label>'+ayuda+inp+'<div class="cuenta" data-cuenta="'+esc(c.id)+'">'+v.length+' / '+max+'</div><div class="errmsg">'+esc(e)+'</div></div>';
  }
  if(c.tipo==="opcion"){
    const v=S.resp[c.id]||"";
    return '<div class="campo"><div class="lab">'+esc(c.etiqueta)+ob+'</div>'+ayuda+'<div class="chips" role="group" aria-label="'+esc(c.etiqueta)+'">'+(c.opciones||[]).map(o=>'<button type="button" data-op="'+esc(c.id)+'" data-v="'+esc(o)+'" aria-pressed="'+(v===o)+'">'+esc(o)+'</button>').join("")+'</div><div class="errmsg">'+esc(e)+'</div></div>';
  }
  if(c.tipo==="fotos"){
    const l=S.fotos[c.id]||[], max=Math.max(1,+c.max||1), min=c.obligatorio?Math.max(1,+c.min||1):0;
    const txt=max===1?"una foto":(min>1&&min<max?"de "+min+" a "+max+" fotos":(min===max?max+" fotos":"hasta "+max+" fotos"));
    return '<div class="campo"><div class="lab">'+esc(c.etiqueta)+ob+'</div>'+ayuda+'<div class="ayuda">Sube '+txt+'. Mejor fotos originales del móvil (no capturas ni fotos de WhatsApp).</div>'+
      (l.length<max?'<label class="subir">📷 '+(l.length?"Añadir más fotos":(max===1?"Elegir foto":"Elegir fotos"))+'<input type="file" accept="image/*" data-fo="'+esc(c.id)+'"'+(max>1?" multiple":"")+'></label>':'')+
      (l.length?'<div class="fotos-cli">'+l.map((f,i)=>'<div><img src="'+f.url+'" alt="Foto '+(i+1)+'"><button type="button" data-quita="'+esc(c.id)+'" data-i="'+i+'" aria-label="Quitar foto '+(i+1)+'">×</button></div>').join("")+'</div>':'')+
      '<div class="errmsg">'+esc(e)+'</div></div>';
  }
  return "";
}
function dat(k,lab,extra,tipo,attrs){
  return '<div class="campo"><label for="d_'+k+'">'+lab+(extra?'<span>'+extra+'</span>':'')+'</label><input id="d_'+k+'" type="'+(tipo||"text")+'" '+(attrs||"")+' value="'+esc(S.datos[k])+'" class="'+(S.E[k]?"err":"")+'"><div class="errmsg">'+esc(S.E[k]||"")+'</div></div>';
}
function pintar(){
  if(S.enviado) return pintarGracias();
  const campos=camposDe(P);
  const volver=CAT?'<a class="volver" href="'+(CAT.enlace?esc(CAT.enlace):"categoria.html?c="+encodeURIComponent(CAT.slug))+'">← '+esc(CAT.nombre)+'</a>':'<a class="volver" href="productos.html">← Todos los productos</a>';
  app.innerHTML='<div class="wrap">'+volver+'<div class="ficha">'+galeria()+
    '<div class="info"><h1 class="display">'+esc(P.nombre)+'</h1>'+
    (P.agotado?'<span class="etq2">Agotado</span>':(P.etiqueta?'<span class="etq2 ok">'+esc(P.etiqueta)+'</span>':''))+
    '<div class="precio">'+Q.precio(P.precio)+'<span class="iva">IVA incluido</span></div>'+
    (P.descripcion?'<div class="texto">'+esc(P.descripcion)+'</div>':'')+
    (P.agotado?'<div class="agotado">Ahora mismo está agotado. Escríbenos por WhatsApp y te avisamos cuando vuelva.</div>':
    (campos.length?'<div class="caja"><h2>Personalízalo</h2>'+campos.map(campoHTML).join("")+'</div>':'')+
    '<div class="caja"><h2>Tus datos</h2>'+
      dat("nombre","Nombre","(sin apellidos)","text",'autocomplete="given-name" maxlength="40"')+
      dat("servicio","Servicio","","text",'autocomplete="off" maxlength="60"')+
      dat("categoria","Categoría profesional","","text",'autocomplete="off" maxlength="60"')+
      dat("movil","Teléfono móvil","(para avisarte cuando esté listo)","tel",'inputmode="tel" placeholder="6XX XXX XXX" autocomplete="tel" maxlength="20"')+
      '<input class="hp" type="text" id="web" tabindex="-1" autocomplete="off" aria-hidden="true">'+
      (S.aviso?'<div class="bad">'+esc(S.aviso)+'</div>':'')+
      '<label class="consent"><input type="checkbox" id="consent"'+(S.consent?" checked":"")+'><span>He revisado lo que he escrito y quiero hacer el pedido.</span></label>'+
      '<button type="button" class="enviar" id="enviar"'+(S.consent?"":" disabled")+'>Confirmar y enviar pedido</button></div>')+
    '</div></div></div>';
  enlazar();
}
function enlazar(){
  app.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{ S.foto=+b.dataset.f; guardarDatos(); pintar(); });
  const g=$("#grande"); if(g) g.onclick=()=>window.QLVisor&&QLVisor.abrir({items:(P.fotos||[]).map(f=>({nombre:P.nombre,src:Q.foto(f)})),idx:S.foto,elegido:-1});
  app.querySelectorAll("[data-c]").forEach(el=>el.oninput=()=>{ S.resp[el.dataset.c]=el.value; const k=app.querySelector('[data-cuenta="'+el.dataset.c+'"]'); if(k) k.textContent=el.value.length+" / "+el.maxLength; });
  app.querySelectorAll("[data-op]").forEach(b=>b.onclick=()=>{ guardarDatos(); S.resp[b.dataset.op]=S.resp[b.dataset.op]===b.dataset.v?"":b.dataset.v; delete S.E["c_"+b.dataset.op]; pintar(); });
  app.querySelectorAll("[data-fo]").forEach(inp=>inp.onchange=async()=>{
    const cid=inp.dataset.fo, c=camposDe(P).find(x=>x.id===cid), max=Math.max(1,+c.max||1);
    const files=Array.from(inp.files||[]).filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name));
    guardarDatos(); const l=S.fotos[cid]=S.fotos[cid]||[]; let fallo=0, sobran=0;
    const lab=inp.closest("label"); if(lab) lab.firstChild.textContent="⏳ Preparando fotos… ";
    for(const f of files){ if(l.length>=max){ sobran++; continue; } try{ l.push(await reducir(f)); }catch(e){ fallo++; } }
    S.E["c_"+cid]=fallo?"Alguna foto no se ha podido abrir. Prueba con otra (JPG o PNG).":(sobran?"Solo caben "+max+" fotos: se han añadido las primeras.":"");
    pintar();
  });
  app.querySelectorAll("[data-quita]").forEach(b=>b.onclick=()=>{ guardarDatos(); const l=S.fotos[b.dataset.quita]||[]; const x=l.splice(+b.dataset.i,1)[0]; if(x) URL.revokeObjectURL(x.url); pintar(); });
  const cs=$("#consent"); if(cs) cs.onchange=()=>{ S.consent=cs.checked; $("#enviar").disabled=!cs.checked; };
  const en=$("#enviar"); if(en) en.onclick=enviar;
}
function guardarDatos(){ ["nombre","servicio","categoria","movil"].forEach(k=>{ const el=$("#d_"+k); if(el) S.datos[k]=el.value; }); }

// ---------- Enviar ----------
function codigoPedido(){ const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s=""; const r=new Uint8Array(4); crypto.getRandomValues(r); r.forEach(x=>s+=a[x%a.length]); return s; }
async function http(url,opts){ const r=await fetch(url,opts); if(!r.ok){ let t=""; try{t=await r.text();}catch(e){} throw new Error("HTTP "+r.status+" "+t.slice(0,200)); } return r; }
function validar(){
  S.E={}; S.aviso="";
  camposDe(P).forEach(c=>{
    if(c.tipo==="fotos"){ const n=(S.fotos[c.id]||[]).length, min=c.obligatorio?Math.max(1,+c.min||1):0; if(n<min) S.E["c_"+c.id]=min===1?"Falta la foto.":"Faltan fotos: sube al menos "+min+"."; }
    else if(c.obligatorio&&!String(S.resp[c.id]||"").trim()) S.E["c_"+c.id]=c.tipo==="opcion"?"Elige una opción.":"Rellena este dato.";
  });
  const d=S.datos; ["nombre","servicio","categoria","movil"].forEach(k=>d[k]=String(d[k]||"").trim());
  if(d.nombre.length<2) S.E.nombre="Escribe tu nombre.";
  if(d.servicio.length<2) S.E.servicio="Escribe tu servicio.";
  if(d.categoria.length<2) S.E.categoria="Escribe tu categoría profesional.";
  const tel=d.movil.replace(/[\s.\-()]/g,"").replace(/^(\+34|0034)/,"");
  if(!/^[6-9]\d{8}$/.test(tel)) S.E.movil="Escribe un móvil de 9 cifras.";
  if(Object.keys(S.E).length) S.aviso="Revisa los datos marcados en rojo.";
  return !Object.keys(S.E).length;
}
let envio=null;
async function enviar(){
  guardarDatos();
  if(!S.consent||($("#web")&&$("#web").value)) return;
  if(!validar()){ pintar(); const f=app.querySelector(".err,.campo .errmsg:not(:empty)"); if(f){ f.scrollIntoView({block:"center"}); if(f.focus) f.focus(); } return; }
  if(!envio) envio={id:crypto.randomUUID(), codigo:codigoPedido(), subidas:{}};
  const ov=document.createElement("div"); ov.className="over"; document.body.appendChild(ov);
  const est=(msg,pct,err)=>{ ov.innerHTML='<div style="font-size:19px;font-weight:800;color:#0C2B4B">'+esc(msg)+'</div>'+(err?'<div class="bad">'+esc(err)+'</div><button class="enviar" style="max-width:320px" id="reint">Reintentar</button><button class="b2" id="cancel">Volver</button>':'<div class="barra"><i style="width:'+pct+'%"></i></div><div style="color:#5B6B7A;font-size:14px">No cierres esta pantalla.</div>');
    if(err){ $("#reint").onclick=()=>{ ov.remove(); enviar(); }; $("#cancel").onclick=()=>ov.remove(); } };
  try{
    est("Enviando tu pedido…",10);
    const campos=camposDe(P), rutas=[], etiquetas=[], respuestas=[];
    const todas=[]; campos.forEach(c=>{ if(c.tipo==="fotos") (S.fotos[c.id]||[]).forEach((f,i,l)=>todas.push({c,f,i,n:l.length})); });
    for(let k=0;k<todas.length;k++){
      const t=todas[k], ruta=envio.id+"/"+String(k+1).padStart(2,"0")+".jpg";
      est("Subiendo fotos ("+(k+1)+" de "+todas.length+")…",10+Math.round(70*k/todas.length));
      if(!envio.subidas[ruta]){ await http(C.SUPABASE_URL+"/storage/v1/object/"+C.BUCKET+"/"+ruta,{method:"POST",headers:{apikey:C.SUPABASE_KEY,"Content-Type":"image/jpeg","Cache-Control":"3600"},body:t.f.blob}); envio.subidas[ruta]=true; }
      rutas.push(ruta); etiquetas.push(t.c.etiqueta+(t.n>1?" "+(t.i+1):""));
    }
    campos.forEach(c=>{
      if(c.tipo==="fotos") respuestas.push({etiqueta:c.etiqueta,tipo:"fotos",valor:(S.fotos[c.id]||[]).length+" foto"+((S.fotos[c.id]||[]).length===1?"":"s")});
      else respuestas.push({etiqueta:c.etiqueta,tipo:c.tipo,valor:String(S.resp[c.id]||"").trim()});
    });
    est("Guardando tu pedido…",85);
    const d=S.datos;
    const fila={id:envio.id,producto:"tienda",modelo:P.id,anio:null,fotos:rutas,
      datos:{nombre:d.nombre,servicio:d.servicio,categoria:d.categoria,movil:d.movil,codigo:envio.codigo,n_fotos:rutas.length,etiquetas,
        tienda:{producto:P.nombre,precio:Number(P.precio)||0,categoria:CAT?CAT.nombre:"",foto:(P.fotos||[])[0]||"",respuestas}}};
    for(let t=0;;t++){
      try{ await http(C.SUPABASE_URL+"/rest/v1/pedidos",{method:"POST",headers:{apikey:C.SUPABASE_KEY,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(fila)}); break; }
      catch(er){ if(t<5&&/pedidos_codigo_unico/.test(String(er.message))){ envio.codigo=codigoPedido(); fila.datos.codigo=envio.codigo; continue; } throw er; }
    }
    S.enviado={nombre:d.nombre,codigo:envio.codigo,respuestas};
    envio=null; ov.remove(); pintar(); window.scrollTo(0,0);
  }catch(e){ console.error(e); est("No se ha podido enviar",0,"Revisa tu conexión e inténtalo de nuevo. Tu pedido no se ha perdido: pulsa Reintentar."); }
}
function pintarGracias(){
  const e=S.enviado;
  app.innerHTML='<div class="wrap"><div class="gracias2"><div class="ok">✓</div><h1 class="display" style="margin:12px 0 0;font-size:clamp(28px,6vw,40px)">¡Gracias, '+esc(e.nombre)+'!</h1>'+
    '<p style="font-size:17px;margin:8px 0 0">Hemos recibido tu pedido. Lo revisaremos y te escribiremos por WhatsApp.</p>'+
    '<p style="margin:16px 0 0;font-size:14px;color:#5B6B7A">Tu código de pedido</p><div class="codigo">'+esc(e.codigo)+'</div>'+
    '<div class="resumen"><div><span>Producto</span><span>'+esc(P.nombre)+'</span></div>'+e.respuestas.map(r=>'<div><span>'+esc(r.etiqueta)+'</span><span>'+(esc(r.valor)||"—")+'</span></div>').join("")+'<div><span>Precio</span><span>'+Q.precio(P.precio)+' (IVA incluido)</span></div></div>'+
    '<a class="boton" href="productos.html">Ver más productos</a></div></div>';
}

// ---------- Cargar ----------
Promise.all([Q.producto(id),Q.categorias()]).then(([p,cats])=>{
  if(!p){ app.innerHTML='<div class="wrap"><p class="vacio">Este producto ya no está disponible.</p><p style="text-align:center"><a class="boton" href="productos.html">Ver todos los productos</a></p></div>'; return; }
  P=p; CAT=cats.find(c=>c.id===p.categoria)||null; document.title=p.nombre+" · ¡Qué lucha!!"; pintar();
}).catch(()=>{ app.innerHTML='<div class="wrap"><p class="vacio">No se ha podido cargar el producto. Revisa tu conexión y recarga la página.</p></div>'; });
})();
