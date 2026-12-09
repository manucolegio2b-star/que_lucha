// Foto de carné (DNI, pasaporte, carné de conducir...): comprobación automática y recorte.
// Lo usa foto-carne.html. Carga MediaPipe (gratis, de internet) para:
//  1) comprobar que la foto vale (una sola cara, derecha, de frente, con luz y nítida)
//  2) recortarla al tamaño de carné (32×26 mm) con fondo blanco automático
// Si no hay internet o MediaPipe falla, se avisa y se deja seguir sin comprobación
// automática: Manuel revisa la foto de todas formas antes de imprimir.
(function(){
"use strict";

// ---------- Medidas y precios (fácil de ajustar) ----------
const MM_ALTO=32, MM_ANCHO=26;              // tamaño oficial de la foto de carné en España
const OUT_H=1200, OUT_W=Math.round(OUT_H*MM_ANCHO/MM_ALTO);  // lienzo de salida (975×1200)
const CABEZA_FRAC=0.72;      // la cabeza (coronilla a barbilla) ocupa este % del alto de la foto
const MARGEN_SUP=0.08;       // aire desde arriba de la foto hasta la coronilla
const TRAMOS_PPP=[300,220,150];  // calidad.js: alta/media/baja (foto pequeña y muy detallada, exige más que un cojín)
const PRECIOS={digital:5.90, impresas:8.00};   // "impresas" incluye el archivo digital también
const CM_HOJA=10;  // hoja de impresión 10×15 cm con varias copias (de momento no se genera sola; sirve para el futuro)

// Umbrales de los avisos (no bloquean el pedido, solo avisan; Manuel revisa luego)
const LIM={tilt:11, yaw:.24, margenX:.045, margenYsup:.05, margenYinf:.05, brillo:[58,222], contraste:16, nitidez:13};

// ---------- Cargar MediaPipe (una vez) ----------
let cargando=null;
function cargarScript(src){
  return new Promise((ok,mal)=>{
    const s=document.createElement("script"); s.src=src; s.crossOrigin="anonymous";
    s.onload=()=>ok(); s.onerror=()=>mal(new Error("No se pudo cargar "+src));
    document.head.appendChild(s);
  });
}
let faceMesh=null, selfieSeg=null;
function cargar(){
  if(cargando) return cargando;
  cargando=(async()=>{
    const BASE="https://cdn.jsdelivr.net/npm/";
    await Promise.all([
      cargarScript(BASE+"@mediapipe/face_mesh/face_mesh.js"),
      cargarScript(BASE+"@mediapipe/selfie_segmentation/selfie_segmentation.js")
    ]);
    faceMesh=new window.FaceMesh({locateFile:f=>BASE+"@mediapipe/face_mesh/"+f});
    faceMesh.setOptions({maxNumFaces:2, refineLandmarks:false, minDetectionConfidence:0.5});
    selfieSeg=new window.SelfieSegmentation({locateFile:f=>BASE+"@mediapipe/selfie_segmentation/"+f});
    selfieSeg.setOptions({modelSelection:1});
  })().catch(e=>{ cargando=null; throw e; });
  return cargando;
}
function una(sol,imagen){
  return new Promise(res=>{ sol.onResults(r=>res(r)); sol.send({image:imagen}); });
}

// ---------- Abrir una foto (cámara o archivo) en un canvas, respetando la orientación EXIF ----------
async function aCanvas(origen){
  let bmp;
  if(origen instanceof File || origen instanceof Blob) bmp=await createImageBitmap(origen,{imageOrientation:"from-image"});
  else bmp=origen; // ya es un <video> o ImageBitmap
  const w=bmp.videoWidth||bmp.width, h=bmp.videoHeight||bmp.height;
  const cv=document.createElement("canvas"); cv.width=w; cv.height=h;
  cv.getContext("2d").drawImage(bmp,0,0,w,h);
  if(bmp.close) bmp.close();
  return cv;
}

// ---------- Medidas de calidad de imagen (luz, contraste, nitidez) sobre la zona de la cara ----------
function calidadImagen(cv,caja){
  const g=cv.getContext("2d");
  const x=Math.max(0,Math.round(caja.x)), y=Math.max(0,Math.round(caja.y));
  const w=Math.min(cv.width-x,Math.round(caja.w)), h=Math.min(cv.height-y,Math.round(caja.h));
  if(w<4||h<4) return {brillo:0,contraste:0,nitidez:0};
  const d=g.getImageData(x,y,w,h).data;
  const n=w*h, gris=new Float32Array(n);
  let suma=0;
  for(let i=0,p=0;i<n;i++,p+=4){ const l=0.2126*d[p]+0.7152*d[p+1]+0.0722*d[p+2]; gris[i]=l; suma+=l; }
  const media=suma/n;
  let var2=0; for(let i=0;i<n;i++) var2+=(gris[i]-media)*(gris[i]-media);
  const contraste=Math.sqrt(var2/n);
  // Nitidez: varianza del laplaciano (kernel simple), sobre una rejilla para que sea rápido
  let s=0,s2=0,k=0;
  for(let yy=1;yy<h-1;yy+=2) for(let xx=1;xx<w-1;xx+=2){
    const i=yy*w+xx, lap=4*gris[i]-gris[i-1]-gris[i+1]-gris[i-w]-gris[i+w];
    s+=lap; s2+=lap*lap; k++;
  }
  const nitidez=k?Math.sqrt(Math.max(0,s2/k-(s/k)*(s/k))):0;
  return {brillo:media,contraste,nitidez};
}

// ---------- Geometría de la cara a partir de los puntos de MediaPipe ----------
function geometria(lm,w,h){
  const P=i=>({x:lm[i].x*w,y:lm[i].y*h});
  const barbilla=P(152), entrecejo=P(10);
  const ojoI={x:(P(33).x+P(133).x)/2,y:(P(33).y+P(133).y)/2};   // ojo de la izquierda de la imagen
  const ojoD={x:(P(263).x+P(362).x)/2,y:(P(263).y+P(362).y)/2}; // ojo de la derecha de la imagen
  const nariz=P(1);
  const distOjos=Math.hypot(ojoD.x-ojoI.x,ojoD.y-ojoI.y);
  const tiltDeg=Math.abs(Math.atan2(ojoD.y-ojoI.y,ojoD.x-ojoI.x)*180/Math.PI);
  const yawRatio=distOjos?Math.abs(nariz.x-(ojoI.x+ojoD.x)/2)/distOjos:1;
  // La malla llega hasta lo alto de la frente (punto 10), no al pelo. Estimación de reserva de la coronilla
  // (si la silueta de la persona está disponible, analizar() la sustituye por el punto real más alto del pelo):
  // de la barbilla a lo alto de la frente suele ser ~80 % de la cabeza entera.
  const barbillaFrente=barbilla.y-entrecejo.y;
  const coronilla=barbilla.y-barbillaFrente/0.80;
  const altoCabeza=barbilla.y-coronilla;
  let minX=Infinity,maxX=-Infinity;
  lm.forEach(pt=>{ const x=pt.x*w; if(x<minX)minX=x; if(x>maxX)maxX=x; });
  return {barbilla,frente:entrecejo.y,coronilla,altoCabeza,centroX:(minX+maxX)/2,minX,maxX,tiltDeg,yawRatio,distOjos};
}

// ---------- Lo alto del pelo a partir de la silueta de la persona ----------
// Busca, en una franja vertical centrada en la cara, la primera fila (de arriba abajo) donde ya hay persona.
function coronillaReal(mascara,geo){
  const w=mascara.width, h=mascara.height;
  const anchoCara=geo.maxX-geo.minX, x0=Math.max(0,Math.round(geo.centroX-anchoCara*.22)), x1=Math.min(w,Math.round(geo.centroX+anchoCara*.22));
  const yMax=Math.round(geo.frente); if(x1-x0<4||yMax<2) return null;
  const d=mascara.getContext("2d").getImageData(x0,0,x1-x0,yMax).data, ancho=x1-x0;
  // el valor de la silueta va en el canal alfa (y a veces en el rojo): se usa el mayor
  const val=i=>Math.max(d[i+3]<255?d[i+3]:0,d[i]);
  let fila=null;
  for(let y=0;y<yMax;y++){
    let n=0; for(let x=0;x<ancho;x++){ if(val((y*ancho+x)*4)>140) n++; }
    if(n>ancho*.35){ fila=y; break; }
  }
  if(fila==null) return null;
  // Comprobación de sentido común: la coronilla debe quedar entre 5 % y 60 % de la distancia barbilla-frente por encima de la frente
  const bf=geo.barbilla.y-geo.frente, sobre=geo.frente-fila;
  if(sobre<bf*.05||sobre>bf*.6) return null;
  return fila;
}

// ---------- Analizar una foto y preparar el recorte ----------
// Añade un control a la lista, con el mismo formato que se pinta en pantalla:
// {nombre, ok, mensaje, bloquea}. bloquea=true impide seguir (solo "Rostro único").
function nuevosChecks(){
  const checks=[];
  return {checks, add:(nombre,ok,bien,mal,bloquea)=>checks.push({nombre,ok,mensaje:ok?bien:mal,bloquea:!!bloquea&&!ok})};
}

async function analizar(origen){
  const shot=await aCanvas(origen);
  const {checks,add}=nuevosChecks();
  let mediapipe=true;
  try{ await cargar(); }catch(e){ mediapipe=false; }

  if(!mediapipe){
    add("Comprobación automática",false,"","No se ha podido comprobar la foto automáticamente (sin conexión). La revisaremos nosotros a mano antes de imprimir.",false);
    return {bloqueado:false, checks, canvas:recortarCentro(shot), original:shot, ppp:null, geom:null};
  }

  const r=await una(faceMesh,shot);
  const caras=(r.multiFaceLandmarks||[]);
  const nCaras=caras.length;
  add("Rostro único", nCaras===1,
    "Se ha detectado una persona.",
    nCaras===0?"No se ha detectado ninguna cara. Ponte más cerca, con más luz y mirando de frente.":"Se ha detectado más de una persona. Hazte la foto tú solo/a.",
    true);
  if(nCaras!==1){
    // Sin una sola cara no se puede medir el resto: se deja constancia y se devuelve sin recorte.
    add("Rostro completo",false,"","No se puede comprobar sin ver bien tu cara.",false);
    add("Mirada de frente",false,"","No se puede comprobar sin ver bien tu cara.",false);
    add("Cabeza recta",false,"","No se puede comprobar sin ver bien tu cara.",false);
    const q=calidadImagen(shot,{x:0,y:0,w:shot.width,h:shot.height});
    add("Luz adecuada", q.brillo>=LIM.brillo[0]&&q.brillo<=LIM.brillo[1], "Hay buena luz.", q.brillo<LIM.brillo[0]?"La foto se ve algo oscura.":"La foto se ve algo quemada por el flash o la luz.", false);
    add("Contraste suficiente", q.contraste>=LIM.contraste, "El contraste es correcto.", "La foto tiene poco contraste (luz muy plana).", false);
    add("Nitidez", q.nitidez>=LIM.nitidez, "La foto está nítida.", "La foto parece poco nítida. Limpia la cámara, quédate quieto y repite.", false);
    return {bloqueado:true, checks, canvas:recortarCentro(shot), original:shot, ppp:null, geom:null};
  }

  const geo=geometria(caras[0],shot.width,shot.height);
  add("Rostro completo", true, "Se ve la cabeza entera.", "", false); // los márgenes se comprueban más abajo, tras calcular el recorte
  add("Mirada de frente", geo.yawRatio<=LIM.yaw, "Mirando de frente.", "Parece que la cara no está del todo de frente. Mira directamente a la cámara.", false);
  add("Cabeza recta", geo.tiltDeg<=LIM.tilt, "La cabeza está recta.", "Parece que la cabeza está algo ladeada. Endereza la cabeza, sin inclinarla.", false);

  // Silueta de la persona: sirve para el fondo blanco y para encontrar lo alto del pelo
  let mascara=null, limpio=shot;
  try{
    const rs=await una(selfieSeg,shot);
    if(rs.segmentationMask){
      const mk=document.createElement("canvas"); mk.width=shot.width; mk.height=shot.height;
      mk.getContext("2d").drawImage(rs.segmentationMask,0,0,mk.width,mk.height);
      mascara=mk;
      const tmp=document.createElement("canvas"); tmp.width=shot.width; tmp.height=shot.height;
      const tg=tmp.getContext("2d");
      tg.drawImage(mk,0,0);
      tg.globalCompositeOperation="source-in";
      tg.drawImage(shot,0,0,tmp.width,tmp.height);
      tg.globalCompositeOperation="destination-over";
      tg.fillStyle="#ffffff"; tg.fillRect(0,0,tmp.width,tmp.height);
      limpio=tmp;
    }
  }catch(e){ add("Fondo blanco",false,"","No se ha podido poner el fondo en blanco automáticamente.",false); }
  if(mascara){
    const c=coronillaReal(mascara,geo);
    if(c!=null){ geo.coronilla=c; geo.altoCabeza=geo.barbilla.y-c; }
  }

  const q=calidadImagen(shot,{x:geo.minX,y:geo.coronilla,w:geo.maxX-geo.minX,h:geo.altoCabeza});
  add("Luz adecuada", q.brillo>=LIM.brillo[0]&&q.brillo<=LIM.brillo[1],
    "Hay buena luz.", q.brillo<LIM.brillo[0]?"La foto se ve algo oscura. Busca una luz suave de frente.":"La foto se ve algo quemada por el flash o la luz.", false);
  add("Contraste suficiente", q.contraste>=LIM.contraste, "El contraste es correcto.", "La foto tiene poco contraste; evita contraluces.", false);
  add("Nitidez", q.nitidez>=LIM.nitidez, "La foto está nítida.", "La foto parece poco nítida. Limpia la cámara, quédate quieto y repite.", false);

  // Recorte: la cabeza (coronilla a barbilla) ocupa CABEZA_FRAC del alto final, con MARGEN_SUP de aire arriba
  const escala=(OUT_H*CABEZA_FRAC)/geo.altoCabeza;
  const altoFuente=OUT_H/escala, anchoFuente=OUT_W/escala;
  const arribaFuente=geo.coronilla-altoFuente*MARGEN_SUP;
  const izqFuente=geo.centroX-anchoFuente/2;
  // ¿La foto original llega a cubrir el recorte? Si no, faltaría hueco alrededor de la cabeza (o los hombros)
  const cabe=!(izqFuente<-shot.width*LIM.margenX || izqFuente+anchoFuente>shot.width*(1+LIM.margenX) ||
               arribaFuente<-shot.height*LIM.margenYsup || arribaFuente+altoFuente>shot.height*(1+LIM.margenYinf));
  if(!cabe){ const c=checks.find(c=>c.nombre==="Rostro completo"); c.ok=false; c.mensaje="Falta hueco alrededor de la cabeza o no se ven los hombros; aléjate un poco y repite."; }

  const out=document.createElement("canvas"); out.width=OUT_W; out.height=OUT_H;
  const og=out.getContext("2d"); og.imageSmoothingEnabled=true; og.imageSmoothingQuality="high";
  og.fillStyle="#fff"; og.fillRect(0,0,OUT_W,OUT_H);
  // Se dibuja la foto entera escalada y desplazada; el lienzo recorta lo que sobra (sin deformar nunca)
  og.drawImage(limpio,-izqFuente*escala,-arribaFuente*escala,shot.width*escala,shot.height*escala);

  const ppp=Math.round((anchoFuente)/(MM_ANCHO/25.4));
  add("Resolución suficiente", ppp>=TRAMOS_PPP[1], "Tiene calidad para imprimir.",
    "La foto tiene poca resolución y puede salir borrosa al imprimir. Hazla con la cámara de atrás o súbela sin recortar ni reenviar por WhatsApp.", false);
  return {bloqueado:false, checks, canvas:out, original:shot, ppp, geom:geo};
}

// Recorte simple de reserva (centrado) cuando no hay comprobación automática disponible
function recortarCentro(shot){
  const out=document.createElement("canvas"); out.width=OUT_W; out.height=OUT_H;
  const og=out.getContext("2d"), destR=OUT_W/OUT_H, srcR=shot.width/shot.height;
  let sw=shot.width, sh=shot.height, sx=0, sy=0;
  if(srcR>destR){ sw=shot.height*destR; sx=(shot.width-sw)/2; } else { sh=shot.width/destR; sy=(shot.height-sh)/2; }
  og.drawImage(shot,sx,sy,sw,sh,0,0,OUT_W,OUT_H);
  return out;
}

window.QLFotoCarne={MM_ALTO,MM_ANCHO,OUT_W,OUT_H,TRAMOS_PPP,PRECIOS,analizar,cargar};
})();
