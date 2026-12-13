// Tarjetas regalo del Calendario Que Lucha!: dibuja la parte de atrás (85 × 55 mm) con el QR y el código.
// Lo usa admin.html para sacar los PDF de impresión. Necesita lib/qrcode.js.
(function(){
"use strict";
const W=85, H=55;                         // tamaño de la tarjeta en mm
const WEB="quelucha.es";                  // dirección que se escribe en la tarjeta
const URL_QR="https://quelucha.es/regalo?c=";
const WHATSAPP="684 712 841";
const NAVY="#0C2B4B", TURQ="#13A4AA", TURQ_D="#0B7C82", GRIS="#4B5866";
const SANS="'Segoe UI',Arial,Helvetica,sans-serif";
const MESES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];

// "K7P3QX" -> "K7P-3QX" (más fácil de leer y de escribir)
const bonito=c=>String(c||"").replace(/^(.{3})(.{3})$/,"$1-$2");
// "2027-01-31" -> "31 de enero de 2027"
function fechaLarga(iso){ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||""); return m?(+m[3])+" de "+MESES[+m[2]-1]+" de "+m[1]:""; }

let fuentes=null;
function cargarFuentes(){
  if(!fuentes) fuentes=new FontFace("QLT Titulo","url(fuentes/LilitaOne-Regular.ttf)").load().then(f=>{ document.fonts.add(f); }).catch(e=>{ fuentes=null; throw e; });
  return fuentes;
}

// Texto que se ajusta a un ancho máximo (reduce la letra si no cabe)
function texto(g,t,x,y,max,tam,peso,color,fam,alin){
  let s=tam; g.font=(peso||"")+" "+s+"px "+(fam||SANS);
  while(g.measureText(t).width>max&&s>tam*0.6){ s*=0.96; g.font=(peso||"")+" "+s+"px "+(fam||SANS); }
  g.fillStyle=color; g.textAlign=alin||"left"; g.fillText(t,x,y);
}
// Párrafo partido en líneas
function parrafo(g,t,x,y,max,tam,lh,peso,color){
  g.font=(peso||"")+" "+tam+"px "+SANS; g.fillStyle=color; g.textAlign="left";
  const pal=t.split(" "); let l="", yy=y;
  pal.forEach(p=>{ const prueba=l?l+" "+p:p; if(g.measureText(prueba).width>max&&l){ g.fillText(l,x,yy); yy+=lh; l=p; } else l=prueba; });
  if(l) g.fillText(l,x,yy);
  return yy;
}
function circulo(g,cx,cy,r,color){ g.beginPath(); g.arc(cx,cy,r,0,Math.PI*2); g.fillStyle=color; g.fill(); }

// Dibuja una tarjeta con su esquina de arriba a la izquierda en (x0,y0) px; k = px por mm
function dibujar(g,x0,y0,k,codigo,caduca){
  const X=mm=>x0+mm*k, Y=mm=>y0+mm*k, S=mm=>mm*k;
  g.save();
  g.fillStyle="#fff"; g.fillRect(X(0),Y(0),S(W),S(H));
  g.textBaseline="alphabetic";
  // Título
  texto(g,"Tienes un calendario",X(5),Y(10.2),S(50),S(5.0),"",NAVY,"'QLT Titulo'");
  g.font=S(5.0)+"px 'QLT Titulo'"; g.fillStyle=TURQ_D; g.textAlign="left"; g.fillText("¡Qué lucha!!",X(5),Y(16));
  const wq=g.measureText("¡Qué lucha!! ").width; g.fillStyle=NAVY; g.fillText("de regalo",X(5)+wq,Y(16));
  // Pasos
  const pasos=["Escanea el código QR con la cámara del móvil.","Sube tus fotos y pon tus datos.","Envía tu pedido. ¡Así de fácil!"];
  let y=20.4;
  pasos.forEach((p,i)=>{
    circulo(g,X(6.6),Y(y+1.6),S(1.55),TURQ);
    g.font="bold "+S(2.0)+"px "+SANS; g.fillStyle="#fff"; g.textAlign="center"; g.fillText(String(i+1),X(6.6),Y(y+2.33));
    const ult=parrafo(g,p,X(9.3),Y(y+2.45),S(43.5),S(2.4),S(2.85),"600",NAVY);
    y=(ult-y0)/k+1.9;
  });
  texto(g,"Te avisamos cuando esté listo y quedamos para dártelo.",X(5),Y(y+2.0),S(50),S(2.15),"",GRIS);
  // Separador, alternativa sin QR y pie (líneas a todo el ancho, con la misma letra)
  g.fillStyle="#E1E7EC"; g.fillRect(X(5),Y(40.6),S(75),S(0.25));
  const fl=fechaLarga(caduca), a1="¿No te funciona el QR? Entra en ", b1=WEB+"/regalo", c1=" y escribe tu código.";
  const pie=[(fl?"Válido hasta el "+fl+" para un calendario. ":"Válido para un calendario. ")+"Solo se puede usar una vez.","¿Dudas? WhatsApp "+WHATSAPP+" (no se admiten llamadas)"];
  let t=S(2.15); const anchoDe=()=>{ g.font=t+"px "+SANS; let w=Math.max(g.measureText(a1+c1).width,...pie.map(x=>g.measureText(x).width)); g.font="bold "+t+"px "+SANS; w=Math.max(w,0); return Math.max(w, (()=>{ g.font=t+"px "+SANS; const wa=g.measureText(a1).width+g.measureText(c1).width; g.font="bold "+t+"px "+SANS; return wa+g.measureText(b1).width; })()); };
  while(anchoDe()>S(75)&&t>S(1.6)) t*=0.97;
  g.textAlign="left"; let xx=X(5);
  g.font=t+"px "+SANS; g.fillStyle=GRIS; g.fillText(a1,xx,Y(44.2)); xx+=g.measureText(a1).width;
  g.font="bold "+t+"px "+SANS; g.fillStyle=TURQ_D; g.fillText(b1,xx,Y(44.2)); xx+=g.measureText(b1).width;
  g.font=t+"px "+SANS; g.fillStyle=GRIS; g.fillText(c1,xx,Y(44.2));
  g.fillText(pie[0],X(5),Y(47.6)); g.fillText(pie[1],X(5),Y(51));
  // QR (a la derecha)
  const q=qrcode(0,"M"); q.addData(URL_QR+codigo); q.make();
  const n=q.getModuleCount(), lado=22, qx=58.5, qy=4.5, m=S(lado)/n;
  g.fillStyle="#000";
  for(let r=0;r<n;r++) for(let cc=0;cc<n;cc++) if(q.isDark(r,cc)) g.fillRect(Math.floor(X(qx)+cc*m),Math.floor(Y(qy)+r*m),Math.ceil(m),Math.ceil(m));
  // Código debajo del QR
  g.font="bold "+S(1.9)+"px "+SANS; g.fillStyle=GRIS; g.textAlign="center"; g.fillText("TU CÓDIGO",X(qx+lado/2),Y(30.4));
  g.strokeStyle=TURQ; g.lineWidth=S(0.35); g.beginPath(); g.roundRect(X(qx),Y(31.6),S(lado),S(7),S(1.4)); g.stroke();
  texto(g,bonito(codigo),X(qx+lado/2),Y(36.6),S(lado-3),S(4.0),"bold",NAVY,SANS,"center");
  g.restore();
}

// Marcas de corte alrededor de un rectángulo (x,y,w,h en px), por fuera, sin tocarlo
function marcas(g,x,y,w,h,k){
  const sep=1.5*k, lar=3*k; g.save(); g.strokeStyle="#000"; g.lineWidth=Math.max(1,0.2*k); g.beginPath();
  [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(([px,py])=>{
    const dx=px===x?-1:1, dy=py===y?-1:1;
    g.moveTo(px,py+dy*sep); g.lineTo(px,py+dy*(sep+lar));   // vertical
    g.moveTo(px+dx*sep,py); g.lineTo(px+dx*(sep+lar),py);   // horizontal
  });
  g.stroke(); g.restore();
}

// Una tarjeta suelta con marcas de corte (94 × 64 mm, como la plantilla de Manuel). dpi por defecto 600
function suelta(codigo,caduca,dpi){
  const k=(dpi||600)/25.4, M=4.5, cv=document.createElement("canvas");
  cv.width=Math.round((W+2*M)*k); cv.height=Math.round((H+2*M)*k);
  const g=cv.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,cv.width,cv.height);
  dibujar(g,M*k,M*k,k,codigo,caduca); marcas(g,M*k,M*k,W*k,H*k,k);
  return {cv, wcm:(W+2*M)/10, hcm:(H+2*M)/10};
}
// Hoja con tarjetas juntas (sin separación, centradas) y marcas de corte por fuera.
// Por defecto: hoja de 32 × 45 cm a 200 ppp con 3 columnas × 7 filas = 21 tarjetas (deja sitio a las marcas y a los márgenes de la impresora).
const HOJAS={
  sra3:{n:"32 × 45 cm",wmm:320,hmm:450,cols:3,rows:7,dpi:200},
  a4:{n:"A4",wmm:210,hmm:297,cols:2,rows:5,dpi:300}
};
function hoja(codigos,caduca,tipo){
  const T=HOJAS[tipo]||HOJAS.sra3, k=T.dpi/25.4, cv=document.createElement("canvas");
  cv.width=Math.round(T.wmm*k); cv.height=Math.round(T.hmm*k);
  const g=cv.getContext("2d"); g.fillStyle="#fff"; g.fillRect(0,0,cv.width,cv.height);
  const ox=(T.wmm-T.cols*W)/2, oy=(T.hmm-T.rows*H)/2;
  codigos.slice(0,T.cols*T.rows).forEach((c,i)=>dibujar(g,(ox+(i%T.cols)*W)*k,(oy+Math.floor(i/T.cols)*H)*k,k,c,caduca));
  // marcas de corte en el borde exterior de la rejilla (las líneas de corte son comunes a las tarjetas)
  g.save(); g.strokeStyle="#000"; g.lineWidth=Math.max(1,0.2*k); g.beginPath();
  for(let c=0;c<=T.cols;c++){ const x=(ox+c*W)*k; g.moveTo(x,(oy-1.5)*k); g.lineTo(x,(oy-6)*k); g.moveTo(x,(oy+T.rows*H+1.5)*k); g.lineTo(x,(oy+T.rows*H+6)*k); }
  for(let r=0;r<=T.rows;r++){ const y=(oy+r*H)*k; g.moveTo((ox-1.5)*k,y); g.lineTo((ox-6)*k,y); g.moveTo((ox+T.cols*W+1.5)*k,y); g.lineTo((ox+T.cols*W+6)*k,y); }
  g.stroke(); g.restore();
  return cv;
}
const hojaA4=(codigos,caduca)=>hoja(codigos,caduca,"a4");

// Códigos nuevos: 6 letras/números sin los que se confunden (0/O, 1/I/L)
function nuevoCodigo(){ const a="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; const r=new Uint8Array(6); crypto.getRandomValues(r); return Array.from(r,x=>a[x%a.length]).join(""); }

window.QLTarjeta={W,H,WEB,URL_QR,HOJAS,bonito,fechaLarga,cargarFuentes,dibujar,suelta,hoja,hojaA4,nuevoCodigo};
})();
