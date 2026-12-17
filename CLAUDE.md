# ¡Qué lucha!! — notas para seguir trabajando

Web de regalos personalizados (calendarios y cojines) de Manuel, celador. Habla siempre en **español**, sencillo y sin tecnicismos: Manuel no es programador.

## Cómo se publica
- Web estática (HTML + JS sin compilar) en **Cloudflare Pages**, conectada a este repositorio: cada `git push` a `main` se publica solo en unos minutos. GitHub Pages está desactivado.
- Manuel quiere que los cambios se suban directamente a `main` cuando los pide (así ha trabajado siempre).
- Datos en **Supabase** (proyecto `yrwxxdhkivbooabbsxdi`): tabla `pedidos`, bucket `fotos` (fotos de clientes) y bucket privado `plantillas` (archivos de imprenta).
- Pendiente: Manuel va a comprar un dominio **.es** en OVHcloud (solo dominio, sin hosting). Habrá que conectarlo en Cloudflare Pages (cambiar servidores de nombres y añadir los registros de correo de OVH) y revisar el inicio de sesión del panel en Supabase.

## Páginas
- `index.html` portada: 6 productos. **Por ahora el Calendario Que Lucha! siempre va el primero** (Manuel los regala); los otros 5 al azar (1 calendario + 4 cojines). Botón a `productos.html`.
- `productos.html` categorías (calendarios, cojines, llaveros y tazas próximamente).
- `cojines.html` cuadrícula de todos los cojines con filtros: Todos · Nacimiento · Jubilación · Parejas · Con tus fotos (también `#categoria`).
- `personalizar.html?d=<id>` cojines con textos (y foto si el diseño tiene `ventana`).
- `cojin-fotos.html` cojín con fotos (una grande o collage), usa `fotocojin.js`.
- `pedir.html` calendarios: Que Lucha!, Póster Premium (raton, nido, conejo, colores) y «Calendario de portada y 12 páginas» (id `12hojas`). Acepta `?p=producto&v=diseño`.
- `admin.html` panel de pedidos (con sesión). Genera los archivos de imprenta a 200 ppp.
- **Tarjetas regalo** (Calendario Que Lucha! gratis): tabla `regalos` (código de 6 caracteres, un solo uso, `caduca`, `lote`). El QR lleva a `https://quelucha.es/regalo?c=CODIGO` → `regalo.html` lo comprueba (`comprobar_regalo`) y abre `pedir.html?p=quelucha&regalo=CODIGO` (sin código de la lista). El disparador `antes_pedido` marca el código como usado. En el panel, pestaña «🎁 Regalos»: crear códigos y sacar el PDF (hoja de 32 × 45 cm a 200 ppp con 21 por hoja —3 × 7—, separadas 8 mm y cada una con sus marcas de corte, que es como imprime Manuel; o tarjeta a tarjeta de 94 × 64 mm con marcas de corte, como la plantilla de Manuel). Dibujo de la tarjeta en `tarjetas.js` (QR con `lib/qrcode.js`, licencia MIT).
- `menu.js` menú común · `visor.js` visor «ver en grande» (copia reducida a 760 px, nunca calidad de imprenta) · `config.js` claves públicas.

## Cojines con textos (`textos.js`)
- Cada diseño en `DISENOS`: `id, producto:"cojin", cat (nacimiento|jubilacion|parejas), foto (img/cojines/<id>.jpg, vista en el cojín 640 px), base (webp 1100), baseFull (imprenta), mini (300 px), mockup:MOCKUP_COJIN, campos, zonas`.
- Zonas en milésimas del diseño (0–1000). Estilo `"libre"`: `fuente`, `peso`, `color`, `grosor` (trazo extra), `sep` (espacio entre palabras; con Great Vibes usar `"  "`).
- Letras disponibles (todas gratuitas, en `fuentes/`): `QL Elegante` = Great Vibes, `QL Script` = Dancing Script (400–700), `QL Mano` = Patrick Hand, `QL Titulo` = Lilita One, `QL Destacado` = Luckiest Guy. No hay internet para descargar otras.
- Diseño con foto del cliente: propiedad `ventana` (zona del hueco, máscara, capa del marco coloreable, foto de ejemplo, colores). El cliente sube foto, la encuadra, elige blanco y negro / color y color del marco. Ejemplo: `pareja_marco`.
- Vista «en el cojín»: foto real `disenos/cojin_jubilacion/mockup4.jpg` (fondo verde menta). El diseño se curva y se multiplica sobre la tela (el blanco del diseño desaparece).
- Precio de todos los cojines: 19,50 €. Impresión 29 × 29 cm a 200 ppp (2283 px).

## Cojines «Corazón de Hospital» (cat `hospital`)
- `corazon_urgencias`, `corazon_rayos`, `corazon_laboratorio`: profesión en curva arriba y nombre en curva sobre la franja morada (estilo `"curvo"` en `textos.js`: `arco` = círculo {cx,cy,r,desde,hasta,letra} en unidades, `escala`, `util`, `grosor`, `corazones` a los lados que se quitan si el nombre es largo). Letras `QL Curva` = Chewy (Apache 2.0) y `QL Redonda` = Fredoka 600 (OFL).
- Personaje opcional: propiedad `figura` del diseño {cx, pie, alto} y lista `FIGURAS` (personajes, gorros, gafas) en `textos.js`. Cada personaje: imagen sin gorro + una por gorro (ya puesto) y posición de los ojos; las gafas se colocan solas por el centro de los cristales. Imágenes en `disenos/figuras/` (1300 px de alto, valen para vista y para imprenta, son públicas). El pedido guarda `datos.figura = {personaje, gorro, gafas}` y el panel lo dibuja en el archivo.
- Personajes nuevos: Manuel genera con Nano Banana el personaje sin gorro y con gorro **magenta liso** (mismo encuadre); el estampado de cada gorro se pone por código sobre la zona magenta conservando las sombras. Ampliar ×4 con Real-ESRGAN anime (convertido a ONNX, se ejecuta con onnxruntime).

## Añadir un cojín nuevo (lo más habitual)
1. Manuel manda el diseño con texto y, a ser posible, sin texto. Si solo hay versión con texto: borrar el texto (inpainting / rellenar fondo) con Python + OpenCV.
2. Guardar en `disenos/cojin_<id>/`: `base_full.jpg` (imprenta), `base.webp`, `miniatura.jpg`.
3. Medir las zonas de texto (diferencia entre versión con y sin texto) y añadir el diseño en `textos.js` con su `cat`.
4. Añadir `baseFull` (y capas `_full`) a `ARCH_IMPRENTA` en `admin.html`. **Si se cambia un archivo de imprenta que ya existía, ponerle otro nombre (`_v2`)**: el panel no vuelve a copiar uno que ya tiene.
5. Subir el `?v=` de `textos.js` en `admin.html`, `personalizar.html`, `pedir.html`, `cojines.html` e `index.html`.
6. Generar `img/cojines/<id>.jpg` (vista en el cojín) renderizando con Chrome headless (`/usr/bin/google-chrome` + Playwright, servidor local `python3 -m http.server`).
7. Probar con textos largos, subir a `main` y recordar a Manuel que **abra el panel una vez** para que guarde los archivos de imprenta en el almacén privado (luego se puede comprobar en `storage.objects`, bucket `plantillas`).

## Cosas a tener en cuenta
- No crear productos con personajes protegidos (Disney, etc.): ya se rechazó un diseño de Mickey y Minnie; ofrecer la misma idea sin los personajes.
- Textos de cara al cliente: «páginas» (no «hojas») en el calendario de portada y 12 páginas, salvo cuando se habla del papel físico («7 hojas a dos caras»).
- `herramientas/` guarda los scripts usados para preparar imágenes. `LEEME.txt` tiene notas antiguas más detalladas.
