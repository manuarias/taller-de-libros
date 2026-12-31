# Guía de uso

Todo corre en el navegador. La app publicada está en [taller-de-libros.tinku.ar](https://taller-de-libros.tinku.ar); para correrla local, ver «[Cómo levantarla](../README.md#cómo-levantarla)».

## Plantillas

Arriba de todo en el panel está **Plantillas**: guarda la configuración actual y reutilizala en otros libros.

- Escribí un nombre (hasta 40 caracteres) y **Guardar actual**. Guarda formato, diseño interior, tapa e impresión; **no** guarda los textos (título, subtítulo, autor/a, dedicatoria, epígrafes), el zoom ni el idioma.
- **Aplicar** carga esa configuración en todos los controles y en la vista previa (si el armado de hojas no entra en el papel elegido, la app lo ajusta).
- **Eliminar** la borra. Si guardás con un nombre existente, pregunta si querés reemplazarla.
- Se guardan en el navegador (`localStorage`), hasta 50. Si el navegador no permite guardarlas, la app lo avisa.

## Idioma

En el encabezado del panel está el selector **Español / English**. Cambia todos los textos de la interfaz (controles, avisos, plantillas, guías de armado, hojas para imprimir) y se guarda con la configuración del navegador; las plantillas no cambian el idioma.

Lo que escribís vos (título, subtítulo, autor/a, dedicatoria, epígrafes) y los metadatos del PDF no se traducen. La página 404 usa el idioma guardado de la app (o el del navegador si no hay) y el manifest se sirve en español o inglés según el idioma elegido.

## 1. Imágenes

- Soltá los archivos en el recuadro punteado o hacé clic para elegirlos. Acepta JPG, PNG y WebP, varias imágenes a la vez.
- **Ordenar por nombre**, **Invertir** y **Vaciar** están debajo del recuadro. Cada miniatura tiene:
  - **↑ / ↓** para moverla un lugar (funciona en táctil, mouse y teclado);
  - **×** para quitarla;
  - en escritorio también se puede arrastrar y soltar una miniatura sobre otra;
  - un punto rojo si la resolución alcanza para imprimir a menos de 150 ppp.
- Si un archivo no se puede cargar (por ejemplo un HEIC en Chrome o un archivo corrupto), aparece un aviso con los nombres descartados.
- La etiqueta **TAPA** marca la imagen que se usa como tapa cuando está activa la opción de la sección 4.
- El orden, las imágenes y los epígrafes se guardan en el navegador (IndexedDB). Si el navegador no permite el guardado local, aparece un aviso en el panel izquierdo.
- **Vaciar** quita todas las imágenes y borra el proyecto guardado.

## 2. Formato

- **Tamaño de página**: A5 (148 × 210 mm), A4 (210 × 297 mm), Carta (216 × 279 mm), Trade 6 × 9 in (152 × 229 mm), cuadrados de 210, 200 y 150 mm.
- **Orientación**: vertical o apaisado.
- **Márgenes** (mm) y **sangrado** (mm): el sangrado es el sobrante que se recorta después de imprimir.
- **Completar a múltiplo de 4 páginas**: agrega páginas en blanco al final si hace falta. En cuadernillo o cortar y apilar las páginas se completan solas a múltiplo de 4. El armado de hojas se elige en **Imprimir**.

## 3. Diseño interior

- **Imágenes por página**: a sangre (la foto ocupa toda la página), 1, 2, 4 o 6.
- **Encuadre**: «Imagen entera» (se ve completa, puede quedar con margen) o «Recortar y llenar» (ocupa todo el espacio y se recorta lo que sobra).
- **Espacio entre fotos**, **fondo de página**, **epígrafes** (se editan haciendo clic sobre el texto en la vista previa), **números de página** y **guías de corte y margen** (solo para la vista previa; no salen en el PDF).

## 4. Tapa y portadilla

- **Incluir tapa y contratapa**; **Usar la primera imagen como tapa**.
- **Estilo de tapa**: foto a sangre, foto enmarcada o **banda** (foto a sangre con una franja del color de tapa que contiene el texto).
- **Posición del texto**: arriba, centro o abajo. En banda mueve la franja; en el resto mueve el bloque de texto dentro de la tapa.
- **Alineación**: izquierda, centro o derecha. Aplica a tapa y contratapa (con el valor por defecto, izquierda, el autor de la contratapa queda alineado a la izquierda).
- **Tamaño del título**: chico (0.8), normal o grande (1.25). Solo afecta al título de la tapa.
- **Título**, **subtítulo** y **autor/a**: se usan en la tapa, la portadilla y la contratapa. También son los metadatos `Title` y `Author` del PDF.
- **Dedicatoria / página de texto**: texto libre multilínea opcional que se agrega como una página después de la portadilla (o al principio si no hay tapa ni portadilla). Respeta los saltos de línea; si queda vacío, no se agrega la página. El color del texto se adapta al fondo de página.
- **Tipografía**: Bodoni Moda (títulos), EB Garamond (cuerpo) o Jost (UI). Las tres van incluidas en el sitio: la vista previa y el PDF se ven iguales en cualquier máquina.
- **Color de tapa**, **portadilla interior con el título** y **guardas en blanco tras la tapa**.
- Las plantillas guardan estos ajustes de formato y tapa, pero no los textos.

## 5. Imprimir

- **¿Dónde lo vas a imprimir?**
  - **Mi impresora**: elegí el **papel** (A4, Carta, Oficio/Legal o A3), el **margen mínimo** de tu impresora y si querés **marcas de corte** (solo con una página por hoja). La app centra la página y la escala solo si no entra.
  - **Imprenta**: el PDF sale al tamaño de corte con el sangrado elegido, sin ajustes de impresora.
- **Armado de hojas**:
  - **1 página por hoja**: una página del libro por hoja, centrada.
  - **Cuadernillo**: dos páginas por cara para doblar y abrochar; el orden de las páginas lo calcula la app.
  - **Cortar y apilar**: dos páginas por cara para recortar y apilar en orden.
- **Calidad del PDF**: 300 ppp (imprenta) o 150 ppp (liviano). Si una imagen no alcanza, se avisa en la vista previa y en el contador de «baja resolución».
- **Preparar libro**: arma el PDF y habilita **Guardar PDF**, **Imprimir** y **Abrir el PDF en otra pestaña**. Si el navegador bloquea la pestaña nueva o `Imprimir`, usá Guardar PDF.

### Impresión en casa

1. Con **Mi impresora** elegí papel, margen mínimo y, si querés, marcas de corte.
2. **Preparar libro** → **Guardar PDF** o **Imprimir**.
3. En el diálogo de impresión: escala **100 % / tamaño real**, márgenes **ninguno** y, si el armado es de dos caras, impresión **doble faz** (la guía indica qué va en cada cara).
4. Seguí la vista **Hojas para imprimir** y su guía paso a paso: cada hoja muestra la cara A (frente) y la cara B (dorso) y el orden en que se apilan o se doblan.
5. Con marcas de corte, recortá por las marcas. En **cuadernillo**, doblá cada hoja al medio, anidalas en orden y abrochá por el lomo. En **cortar y apilar**, recortá las mitades y apilalas en orden.

### Imprenta

1. Elegí destino **Imprenta**, el sangrado (3 mm es lo habitual) y calidad **300 ppp**.
2. Generá el PDF y envialo a la imprenta.
3. El PDF es **RGB** (no PDF/X ni CMYK): confirmá con la imprenta que acepta RGB o que hace la conversión. Las fuentes ya están aplicadas al PDF (cada página es una imagen).

## Vista previa

- Pestañas **Páginas** (el libro armado, de a pliegos) y **Hojas para imprimir** (cada hoja física con sus caras y la guía de armado).
- **Zoom** para acercar o alejar la vista previa; en el celular la vista se ajusta al ancho de la pantalla.
- En el celular (≤ 900 px) la vista previa es un **panel lateral** que entra de costado y se va del viewport: se abre desde el botón **Abrir vista previa** de la barra fija de abajo (o desde **Ver vista previa ↓**, arriba del panel). Las pestañas **Páginas / Hojas para imprimir** y el **Zoom** están dentro del panel, así que cambiás de vista o de zoom sin cerrarlo; el libro y las hojas se ajustan al ancho del panel. Se cierra con la **×** del encabezado, tocando la franja oscura de afuera o con **Esc**; mientras está abierto la página de atrás no scrollea y al cerrarlo volvés al mismo lugar. **Plantillas** queda al final del panel (después de Imprimir) y los botones de las miniaturas son más grandes.
- En escritorio (más de 900 px) todo queda igual que siempre: las pestañas y el zoom en la barra de arriba y la vista previa debajo de las estadísticas.
- **Probar con ejemplos** carga imágenes de muestra para ver el flujo completo sin tener fotos a mano; en el celular, el estado vacío (Elegir imágenes / Probar con ejemplos) se ve dentro del panel de vista previa.

## Privacidad, guardado y modo offline

- Nada sale del navegador: no hay servidor, cuentas, analíticas ni pedidos a terceros (la CSP lo bloquea).
- El proyecto se guarda en IndexedDB y se restaura al recargar. Si el navegador no puede guardar, se avisa; la app sigue funcionando en memoria.
- La app es instalable (PWA): desde Chrome/Edge «Instalar app» o desde Safari «Agregar a pantalla de inicio». Después de la primera carga funciona sin conexión, con las fuentes incluidas.

## Problemas frecuentes

- **No aparece una foto**: el formato puede no ser compatible (HEIC en Chrome) o el archivo estar dañado; convertilo a JPG/PNG/WebP.
- **Aviso de baja resolución**: la imagen no llega a 150 ppp para el tamaño en que se imprime; usá una imagen más grande, achicá la página o elegí menos imágenes por página.
- **El PDF tarda o falla con muchas imágenes**: probá con calidad 150 ppp o en una computadora de escritorio; el tope de canvas es de 16,7 MP y la app avisa la calidad efectiva.
- **No imprime desde el celular**: conviene Guardar PDF y abrirlo en una computadora o compartirlo a la impresora.
