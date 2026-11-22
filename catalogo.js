// ¡Qué lucha!! 2.0 · Catálogo: lee las categorías y productos que se crean desde el panel (admin-catalogo.html).
// Lo usan productos.html, categoria.html, producto.html e index.html. Necesita config.js antes.
(function(){
  var C=window.CONFIG||{};
  var BASE=C.SUPABASE_URL, KEY=C.SUPABASE_KEY;

  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
  // Fotos: las de la web (img/, disenos/) tal cual; las subidas desde el panel, del almacén "catalogo".
  function foto(r){ if(!r) return ""; return /^(https?:|data:|img\/|disenos\/|logo\/)/.test(r)?r:BASE+"/storage/v1/object/public/catalogo/"+r; }
  function precio(n){ n=Number(n)||0; return (Math.round(n*100)%100? n.toFixed(2).replace(".",","): String(Math.round(n)))+" €"; }
  async function leer(ruta){
    var r=await fetch(BASE+"/rest/v1/"+ruta,{headers:{apikey:KEY}});
    if(!r.ok) throw new Error("HTTP "+r.status);
    return r.json();
  }
  var _cats=null, _prods=null;
  function categorias(){ return _cats||(_cats=leer("categorias?select=*&visible=is.true&order=orden.asc,creado.asc")); }
  function productos(){ return _prods||(_prods=leer("productos?select=*&visible=is.true&order=orden.asc,creado.asc")); }
  async function producto(id){ var l=await leer("productos?select=*&visible=is.true&id=eq."+encodeURIComponent(id)); return l[0]||null; }

  var ICONO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8M2 7h20v5H2zM12 21V7M12 7H7.500a2.500 2.500 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.500a2.500 2.500 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';

  // Tarjeta de categoría (mismo aspecto que las de productos.html)
  function tarjetaCategoria(c,prods){
    var mios=prods.filter(function(p){return p.categoria===c.id;});
    var fotos=(c.fotos||[]).slice();
    if(!fotos.length) mios.forEach(function(p){ if(p.fotos&&p.fotos[0]) fotos.push(p.fotos[0]); });
    var hay=!!c.enlace||mios.length>0;
    var href=c.enlace||("categoria.html?c="+encodeURIComponent(c.slug));
    var pt=c.precio_texto;
    if(!pt&&mios.length){ var min=Math.min.apply(null,mios.map(function(p){return Number(p.precio)||0;})), igual=mios.every(function(p){return Number(p.precio)===min;}); pt=(igual?"":"Desde ")+precio(min); }
    var est=c.foto_entera?"":' style="object-fit:cover;padding:0"';
    var fh=fotos.length
      ? '<div class="foto alto'+(fotos.length>1?" rota":"")+'">'+fotos.map(function(f,i){return '<img'+(i===0?' class="on"':'')+' src="'+esc(foto(f))+'" alt="'+esc(c.nombre)+'" loading="lazy"'+est+'>';}).join("")+'<span class="etq'+(hay?" ok":"")+'">'+(hay?"Disponible":"Próximamente")+'</span></div>'
      : '<div class="foto">'+ICONO+'<span class="etq'+(hay?" ok":"")+'">'+(hay?"Disponible":"Próximamente")+'</span></div>';
    return '<article class="prod">'+fh+'<div class="cuerpo"><h3>'+esc(c.nombre)+'</h3><p>'+esc(c.descripcion)+'</p>'+
      (hay&&pt?'<div class="precios">'+esc(pt)+' <span class="iva">IVA incluido</span></div>':'')+
      (hay?'<a class="boton peq" href="'+esc(href)+'">'+esc(c.boton||"Ver productos")+' <span aria-hidden="true">→</span></a>':'<div class="pronto">Próximamente</div>')+
      '</div></article>';
  }
  // Tarjeta de producto
  function tarjetaProducto(p){
    var fotos=p.fotos||[], est=p.foto_entera?"":' style="object-fit:cover;padding:0"';
    var etq=p.agotado?'<span class="etq">Agotado</span>':(p.etiqueta?'<span class="etq ok">'+esc(p.etiqueta)+'</span>':'');
    var fh=fotos.length
      ? '<div class="foto alto'+(fotos.length>1?" rota":"")+'">'+fotos.map(function(f,i){return '<img'+(i===0?' class="on"':'')+' src="'+esc(foto(f))+'" alt="'+esc(p.nombre)+'" loading="lazy"'+est+'>';}).join("")+etq+'</div>'
      : '<div class="foto">'+ICONO+etq+'</div>';
    var corta=String(p.descripcion||"").split("\n")[0];
    return '<article class="prod">'+fh+'<div class="cuerpo"><h3>'+esc(p.nombre)+'</h3><p>'+esc(corta.length>110?corta.slice(0,107)+"…":corta)+'</p>'+
      '<div class="precios">'+precio(p.precio)+' <span class="iva">IVA incluido</span></div>'+
      '<a class="boton peq" href="producto.html?p='+encodeURIComponent(p.id)+'">'+(p.agotado?"Ver":"Lo quiero")+' <span aria-hidden="true">→</span></a></div></article>';
  }
  // Fotos que van cambiando en las tarjetas (cada 4 s; se paran con el ratón encima)
  function rotar(raiz){
    (raiz||document).querySelectorAll('.foto.rota').forEach(function(f,n){
      if(f._rota) return; f._rota=true;
      var fotos=f.querySelectorAll('img'); if(fotos.length<2) return;
      var i=0, quieto=false, t=f.closest('.prod');
      if(t){ t.addEventListener('mouseenter',function(){quieto=true}); t.addEventListener('mouseleave',function(){quieto=false}); }
      setTimeout(function(){ setInterval(function(){ if(quieto||document.hidden) return; fotos[i].classList.remove('on'); i=(i+1)%fotos.length; fotos[i].classList.add('on'); },4000); },n*2000);
    });
  }
  window.QLCatalogo={esc:esc,foto:foto,precio:precio,categorias:categorias,productos:productos,producto:producto,leer:leer,
    tarjetaCategoria:tarjetaCategoria,tarjetaProducto:tarjetaProducto,rotar:rotar};
})();
