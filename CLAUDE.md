# ¡Qué lucha!! — notas para seguir trabajando

Web de regalos personalizados (calendarios y cojines) de Manuel, celador. Habla siempre en **español**, sencillo y sin tecnicismos: Manuel no es programador.

## Cómo se publica
- Web estática (HTML + JS sin compilar) en **Cloudflare Pages**, conectada a este repositorio: cada `git push` a `main` se publica solo en unos minutos. GitHub Pages está desactivado.
- Manuel quiere que los cambios se suban directamente a `main` cuando los pide (así ha trabajado siempre).
- Datos en **Supabase** (proyecto `yrwxxdhkivbooabbsxdi`): tabla `pedidos`, bucket `fotos` (fotos de clientes) y bucket privado `plantillas` (archivos de imprenta).
- Pendiente: Manuel va a comprar un dominio **.es** en OVHcloud (solo dominio, sin hosting). Habrá que conectarlo en Cloudflare Pages (cambiar servidores de nombres y añadir los registros de correo de OVH) y revisar el inicio de sesión del panel en Supabase.

## Páginas
- `index.html` portada: 6 productos al azar (2 calendarios + 4 cojines) y botón a `productos.html`.
- `productos.html` categorías (calendarios, cojines, llaveros y tazas próximamente).
- `cojines.html` cuadrícula de todos los cojines con filtros: Todos · Nacimiento · Hospital (subfiltros Jubilación y Corazón de Hospital; `GRUPOS`) · Parejas · Con tus fotos (también `#categoria`, `#hospital`).
- `personalizar.html?d=<id>` cojines con textos (y foto si el diseño tiene `ventana`).
- `cojin-fotos.html` cojín con fotos (una grande o collage), usa `fotocojin.js`.
- `foto-carne.html` foto de carné (DNI, pasaporte...), usa `fotocarne.js`. Ver sección propia más abajo.
- `pedir.html` calendarios: Que Lucha!, Póster Premium (raton, nido, conejo, colores) y «Calendario de portada y 12 páginas» (id `12hojas`). Acepta `?p=producto&v=diseño`.
- `admin.html` panel de pedidos (con sesión). Genera los archivos de imprenta a 200 ppp.
- `menu.js` menú común · `visor.js` visor «ver en grande» (copia reducida a 760 px, nunca calidad de imprenta) · `config.js` claves públicas.

## Cojines con textos (`textos.js`)
- Cada diseño en `DISENOS`: `id, producto:"cojin", cat (nacimiento|jubilacion|corazon|parejas), foto (img/cojines/<id>.jpg, vista en el cojín 640 px), base (webp 1100), baseFull (imprenta), mini (300 px), mockup:MOCKUP_COJIN, campos, zonas`.
- Zonas en milésimas del diseño (0–1000). Estilo `"libre"`: `fuente`, `peso`, `color`, `grosor` (trazo extra), `sep` (espacio entre palabras; con Great Vibes usar `"  "`).
- Letras disponibles (todas gratuitas, en `fuentes/`): `QL Elegante` = Great Vibes, `QL Script` = Dancing Script (400–700), `QL Mano` = Patrick Hand, `QL Titulo` = Lilita One, `QL Destacado` = Luckiest Guy. No hay internet para descargar otras.
- Diseño con foto del cliente: propiedad `ventana` (zona del hueco, máscara, capa del marco coloreable, foto de ejemplo, colores). El cliente sube foto, la encuadra, elige blanco y negro / color y color del marco. Ejemplo: `pareja_marco`.
- Vista «en el cojín»: foto real `disenos/cojin_jubilacion/mockup4.jpg` (fondo verde menta). El diseño se curva y se multiplica sobre la tela (el blanco del diseño desaparece).
- Precio de todos los cojines: 19,50 €. Impresión 29 × 29 cm a 200 ppp (2283 px).

## Cojines «Corazón de Hospital» (cat `corazon`)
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

## Versión 2.0 (rama `v2`, aún no en `main`)
- Se trabaja en la rama **`v2`**; `main` sigue siendo la web 1.0 publicada. Cloudflare publica la rama como vista previa. Cuando Manuel la dé por buena, se fusiona en `main`.
- Catálogo que Manuel maneja solo desde **`admin-catalogo.html`** (misma sesión que `admin.html`, enlace «Catálogo» en su menú): categorías y productos (crear, editar, ordenar, ocultar, duplicar, borrar).
- Base de datos: `supabase_catalogo.sql` (tablas `categorias` y `productos`, almacén público `catalogo` para sus fotos). Hay que ejecutarlo una vez en Supabase (el conector de Supabase falló al conectar el 22-11-2026).
- Una categoría con `enlace` (Calendarios → `pedir.html`, Cojines → `cojines.html`) lleva a su página hecha a medida; las demás usan `categoria.html?c=<slug>` y `producto.html?p=<id>`. Sin productos sale «Próximamente».
- `productos.campos` (jsonb) = lo que se pide al cliente: `tipo` texto | parrafo | opcion | fotos, `etiqueta`, `ayuda`, `obligatorio`, `max`, `min`, `opciones`.
- Pedidos de la tienda: `pedidos.producto = "tienda"`, `modelo` = id del producto, y en `datos.tienda` se guardan nombre, precio, categoría y respuestas (así el pedido se entiende aunque se borre el producto). Fotos del cliente en el bucket `fotos` como siempre.
- Borrar categoría con productos: el panel obliga a elegir a qué otra categoría pasan. Borrar producto: avisa si tiene pedidos y ofrece ocultarlo.
- Portada: los productos con «Destacado» salen primero entre los seis de `index.html`.
- Archivos nuevos: `catalogo.js` (lectura común), `producto.js`, `categoria.html`, `producto.html`, `admin-catalogo.html`. `categoria.html` y `producto.html` comparten cabecera y pie con `productos.html`: si se cambian allí, cambiarlos también aquí.

## Foto de carné (DNI, pasaporte, carné de conducir...)
- Página propia `foto-carne.html` (no pasa por `producto.html`, porque necesita cámara en vivo y comprobación automática, que el motor genérico de `producto.js` no hace). Para que salga en la web, Manuel crea una categoría en `admin-catalogo.html` con el enlace `foto-carne.html` (igual que Calendarios → `pedir.html` o Cojines → `cojines.html`): no hace falta crear ningún producto dentro.
- `fotocarne.js`: carga MediaPipe (gratis, de internet: `@mediapipe/face_mesh` y `@mediapipe/selfie_segmentation`) para comprobar que la foto vale (una sola cara, derecha, de frente, con luz, nítida y con sitio para la cabeza) y recortarla a 32×26 mm con fondo blanco automático. Si no hay internet o MediaPipe falla, se avisa y se deja seguir sin comprobar (Manuel la revisa de todas formas). Los avisos nunca bloquean el pedido (salvo «no se ve ninguna cara» o «hay más de una persona»): el cliente puede seguir igual, como con `calidad.js`.
- El pedido llega como cualquier otro de la tienda: `producto:"tienda"`, sin `modelo` (no hay fila en `productos`), con dos fotos en `datos.fotos`: la recortada (lista para imprimir) y la original del cliente (por si hay que recortarla a mano). Se ve en `admin.html` igual que cualquier pedido de tienda. En «Fotos recibidas», si el pedido tiene 2 fotos o más, el botón «Comparar lado a lado» las abre en grande una junto a otra (función `comparar()`; sirve para cualquier pedido).
- Precios en `fotocarne.js` (`PRECIOS`): solo digital 5,90 €, digital + 8 copias impresas 8 €. Fácil de cambiar ahí.
- Pago y entrega en persona en la tienda, como el resto de productos.
- La original del cliente se envía a tamaño completo y JPG al 100 % (`originalCompleto`), no con `MAX_PX`/`CALIDAD` de `config.js`. La cámara de la web usa `ImageCapture.takePhoto()` (resolución del sensor) donde existe; si no, un fotograma del vídeo.
- En `admin.html`, los pedidos de foto de carné (`esCarne`) tienen la caja «Hoja para imprimir»: genera un JPG de 10 × 15 cm apaisado a 200 ppp (1181 × 787 px, `HOJA_CARNE`, fondo gris neutro #BEBEBE) con 8 copias de 26 × 32 mm en 2 filas de 4 y marcas de corte, con la foto recortada; se ve en grande y se descarga (`carne_<pedido>_10x15.jpg`).

## Cosas a tener en cuenta
- No crear productos con personajes protegidos (Disney, etc.): ya se rechazó un diseño de Mickey y Minnie; ofrecer la misma idea sin los personajes.
- Textos de cara al cliente: «páginas» (no «hojas») en el calendario de portada y 12 páginas, salvo cuando se habla del papel físico («7 hojas a dos caras»).
- `herramientas/` guarda los scripts usados para preparar imágenes. `LEEME.txt` tiene notas antiguas más detalladas.
