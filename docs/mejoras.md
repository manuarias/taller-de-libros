# Mejoras candidatas (backlog)

Lista completa de mejoras sugeridas para Taller de Libros. **Son candidatas, no compromisos**: se eligen algunas y el resto queda acá. Cuando una se elige, pasa a una feature de ODD en `odd/tasks/`.

Esfuerzo: **S** (< 1 h), **M** (unas horas), **L** (día o más).
Impacto: **alto / medio / bajo**.

Los hallazgos numerados de la revisión de seguridad están en `docs/publicacion.md`.

## Estado

- **Hechas**: M1, M2, M3, E1 (feature `odd/tasks/confiabilidad-y-geometria.md`); M14 y M16 (CI y licencia); M15 (deploy automático en Cloudflare Workers static assets, live en `https://taller-de-libros.tinku.ar`; ver `docs/publicacion.md`); M5 (meta description, Open Graph con `og.png`, `<noscript>` y labels accesibles); M4 y M8 (feature `odd/tasks/movil-tactil-y-privacidad.md`: reordenar con botones ↑/↓ en táctil, vista previa escalada al ancho en móvil y línea de privacidad en el aside); M7, M17 y M18 + asesorativos de la revisión nativa (feature `odd/tasks/fidelidad-impresion-y-endurecimiento.md`: fuentes OFL embebidas y metadata Title/Author en el PDF, tests de geometría y PDF, CSP con hash de script sin `onclick` inline, persistencia visible y restore paralelo); M6 (feature `odd/tasks/pwa-offline.md`: manifest, íconos y service worker con precache del shell y fuentes para uso offline e instalable); M19 (feature `odd/tasks/readme-y-documentacion.md`: README de presentación y documentación ordenada en `docs/`).
- **Candidatas**: el resto.
- **Revisión nativa de la feature de confiabilidad (aprobada)**: los hallazgos asesorativos no bloqueantes quedaron resueltos (pinar GitHub Actions por SHA en su momento, y en la feature `odd/tasks/fidelidad-impresion-y-endurecimiento.md`: whitelist de `fontVar`, legibilidad en `isLight`/`renderTextBlock`/restore, avisos de persistencia/restauración, restore paralelo y tests de comportamiento en lugar de regex sobre el fuente). Detalle original en `odd/tasks/confiabilidad-y-geometria.md` (L11).
- **Deuda técnica resuelta**: E3, E4 y E5 (feature `odd/tasks/deuda-tecnica-e3-e4-e5.md`: debounce y re-render dirigido de textos/zoom, contrato y tests del escritor de PDF, `esc()` con comilla simple, versión en los settings y sin `_low` como expando).
- **Plantillas (M10)**: feature `odd/tasks/plantillas.md` (guardar/aplicar/eliminar configuraciones de formato con nombre en `localStorage` `taller-libros-templates`; no guarda textos ni zoom).
- **Página de texto / dedicatoria (M12)**: feature `odd/tasks/paginas-de-texto.md` (campo `dedication` en `s`, página `text` opt-in después de la portadilla, render DOM con `pre-wrap` y canvas con `wrapLines` que respeta `\n`, textarea en la sección 4).
- **Editor de tapa (M9)**: feature `odd/tasks/editor-de-tapa.md` (posición vertical, alineación y tamaño del título en tapa/contratapa + estilo «Banda» con franja de color; todo guardable en plantillas).
- **Núcleo puro en módulo ES (E2)**: feature `odd/tasks/core-module.md` (`site/core.mjs` ESM importado por `index.html`; los tests importan directo; CSP con `'self'` + hash del inline; service worker v2 con `/core.mjs`).
- **i18n ES/EN (M11)**: feature `odd/tasks/i18n.md` (`site/i18n.mjs` con diccionarios ES/EN y `t()`; selector de idioma persistente en el panel; textos estáticos y dinámicos traducidos; 404 y manifest quedan en español).
- **Experiencia mobile**: feature `odd/tasks/experiencia-mobile.md` (Plantillas al final en móvil, miniaturas táctiles de 26px en 3 columnas, campos de 16px y áreas táctiles ≥40px, barra Páginas/Hojas/Zoom sticky en móvil).
- **404 y manifest en inglés**: feature `odd/tasks/404-manifest-en.md` (404 bilingüe con `/i18n.mjs`, manifest en inglés y `manifest.en.webmanifest` seleccionado por idioma, CSP con hash del script de la 404, SW v4).
- **Vista previa lateral en móvil (M20)**: feature `odd/tasks/vista-previa-movil-panel.md` (panel off-canvas desde la derecha en ≤900 px con Páginas/Hojas y zoom dentro del panel, apertura desde la barra fija de abajo o «Ver vista previa», cierre con ×, scrim o Esc, scroll bloqueado y sin cambios en escritorio).

## 1. Antes de publicar la app

| ID | Mejora | Detalle | Esf. | Impacto |
| --- | --- | --- | --- | --- |
| M1 | Persistencia del proyecto en IndexedDB | Hoy las imágenes viven solo en memoria: refrescar o cerrar el tab pierde fotos, orden y epígrafes. Guardar blobs localmente y restaurar al volver. Misma privacidad: nada sale del equipo. | M | alto |
| M2 | Robustez del pipeline | `try/catch` del `JSON.parse` de `localStorage` (hallazgo 3), aviso cuando se descartan archivos no soportados o corruptos (hallazgo 6, ej. HEIC en Chrome), tope superior en inputs numéricos (hallazgo 11). | S | alto |
| M3 | Safari/iOS y memoria | Límite de canvas (~16.8 MP: A3 a 300 ppp = 17.4 MP → bajar a 150 ppp o validar tamaño, hallazgo 4), revocar blob URLs y no retener el `dataUrl` base64 duplicado (hallazgo 5). | S-M | medio |
| M4 | Móvil táctil | Reordenar con botones ↑/↓ o Pointer Events (hoy es drag & drop HTML5, no funciona en táctil, hallazgo 7); layout apilado usable para llegar a la vista previa. | M | medio |
| M5 | Prolijidad y accesibilidad | Favicon, `meta description`, Open Graph, `<noscript>` (hallazgo 8); `for=`/`id` en los `<label>` (hallazgo 9). | S | bajo |

## 2. Producto

| ID | Mejora | Detalle | Esf. | Impacto |
| --- | --- | --- | --- | --- |
| M6 | PWA offline | `manifest` + íconos + service worker: instalable y usable sin conexión. Refuerza la promesa "tus imágenes no salen del equipo". | S-M | medio |
| M7 | Fidelidad de impresión | Embeber fuentes (`site/fonts/` + `@font-face`, `font-src 'self'` en `_headers`): hoy el PDF usa Didot en Mac y Georgia en Windows/Linux (hallazgo 10). Sumar metadata Title/Author al PDF y opción de calidad. | M | medio |
| M8 | Etiqueta visible de privacidad | Una línea en el aside o footer: "Las imágenes no salen de tu navegador". Diferencial frente a competencia y no cuesta nada. | S | medio |
| M9 | Editor de tapa más flexible | Posición/tamaño del texto y más estilos. Solo si la app consigue usuarios. | M | bajo |
| M10 | Plantillas y presets guardados | Guardar configuraciones con nombre ("libro de fotos A5", "zine A4"). Hoy solo hay una config en `localStorage`. | M | bajo |
| M11 | i18n ES/EN | Ampliar alcance fuera de Argentina. Hoy todos los textos están embebidos en el HTML/JS. | M | bajo |
| M12 | Páginas de texto / dedicatoria | Páginas con texto libre además de título y epígrafes. | M | bajo |
| M13 | PDF/X, CMYK, backend | **No hacer ahora**: sin una imprenta concreta que lo pida, no compensa la complejidad (perfiles ICC, gestión de color). | L | bajo |
| M20 | Vista previa lateral en móvil | En móvil la vista previa apilada queda al final de la página y obliga a scrollear lejos de los controles. Pasarla a un panel off-canvas que entra de costado y sale del viewport, con Páginas/Hojas y zoom dentro del panel y apertura desde un botón en la barra fija inferior, para ver los cambios cerca de donde se editan. | M | medio |
| M21 | Header sticky y selector de idioma compacto | Revisar el header: que quede sticky y que el selector Español/English sea más chico o funcione como un toggle. Pedido textual: «Header sticky, lo boton de español ingles as pequeños o como un toggle.» | S | bajo |
| M22 | Estadísticas fuera de lugar en móvil | En móvil el contador de hojas y demás estadísticas (imágenes, páginas, hojas, medida, baja resolución) aparecen debajo del footer del aside, cuando en realidad son parte de la vista previa; reubicarlas (encabezado del panel de vista previa / barra) o quitarlas de ahí. Pedido textual: «Cuando pasa a mobile el contador de hojas y demas aparecen por debajo del footer y eso esta raro, es parte de la vista previa no?» | S-M | medio |

## 3. Repo e infraestructura

| ID | Mejora | Detalle | Esf. | Impacto |
| --- | --- | --- | --- | --- |
| M14 | CI con GitHub Actions | `node --test` + chequeo de sintaxis JS en push/PR (~15 líneas, gratis). Hoy no hay ningún gate automático. | S | alto |
| M15 | Deploy automático | Cloudflare Pages conectado al repo público: build command vacío, output directory `site/`; cada push a `main` deploya. Se termina el upload manual. | S | alto |
| M16 | LICENSE | Un repo público sin licencia es "todos los derechos reservados". Si se quiere que se reusen o contribuyan: MIT para el código y nota aparte para docs/videos. | S | medio |
| M17 | Tests más amplios | Cubrir `paperLayout`, `layoutInfo`, `buildPages` y validez del PDF (offsets/xref). Ver E2 para cómo hacerlos importables. | M | medio |
| M18 | CSP más estricta | Sacar los dos `onclick` inline (`site/index.html:577-578`) y pasar a hash de script, eliminando `'unsafe-inline'` (hallazgo 12). | S | bajo |
| M19 | README de presentación | Link a la app online, screenshot/GIF y licencia cuando esté publicada. | S | bajo |

## 4. Estructura del código

### Diagnóstico actual

`site/index.html` (1245 líneas): ~180 de CSS (8–187), ~140 de HTML (189–328) y ~913 de JS (330–1243), dividido en 8 secciones con banners (`page sequence`, `page renderer`, `views`, `thumbnails`, `loading images`, `print`, `PDF`, `controls`).

**Veredicto: bien ordenado para una app de un archivo; no reescribir.** Fortalezas: constantes agrupadas arriba, controles data-driven (`data-k`, `data-seg`), secciones claras, nombres descriptivos y tests del núcleo de imposición. Debilidades: E1–E6.

| ID | Mejora | Detalle | Esf. | Impacto |
| --- | --- | --- | --- | --- |
| E1 | Unificar geometría y tipografía de página | La página se dibuja dos veces: DOM (`renderPage`/`coverText`, ~473-564) y canvas (`cDrawPage`, ~1028-1095), con las mismas constantes repetidas (`W*.075`, `.032`, `.08`, `.05`, `.02`, `.1`, `.038`, `.022`, `.04`, `.035`, `capH`, número de página). Un solo cálculo de cajas/estilos consumido por ambos renderers elimina el riesgo de que vista previa y PDF se separen. | M | alto |
| E2 | Extraer el núcleo puro a un módulo ES | Imposición, geometría y escritor de PDF son funciones puras hoy embebidas en el script global; los tests las extraen con regex + `new Function` (frágil, cobertura parcial). Un `site/core.js` importado con `<script type="module">` mantiene cero build y permite tests directos. Alternativa mínima si se prefiere archivo único: ampliar el bloque marcado `/* imposition:start/end */`. | M | medio |
| E3 | Estado y re-render | `s`, `images`, `prepared*`, `wiz*` son globales mutados por todas las funciones, y cada `input` (título, zoom, etc.) dispara `refresh()` → `renderPages` + `renderThumbs` completos sin debounce. Con libros grandes el tipeo puede lagunear. Debounce en textos y re-render dirigido. | S-M | medio |
| E4 | Tests y notas del escritor de PDF | `buildPDF` (~1097-1120) es artesanal, sin tests, y asume que cada string es de 1 byte por char (`charCodeAt(0)`). Conviene testear offsets/xref y documentar el supuesto. | S | medio |
| E5 | Detalles varios | `esc()` no escapa comilla simple (hoy OK porque los atributos usan comillas dobles); `localStorage` sin campo de versión para migraciones (un `v` ayudaría al sumar M1); `_low` como expando en el nodo DOM; mezcla de 25 `innerHTML` con `createElement` (inconsistente para revisar XSS); handlers inline. | S | bajo |
| E6 | Evaluar dividir el archivo | `site/index.html` tiene ~180 líneas de CSS, ~140 de HTML y ~913 de JS. Para lo que es, un archivo único es defendible (portabilidad); dividir en `index.html` + `app.js` + `core.js` sin build es opcional si crece. No hacerlo por moda. | M | bajo |

## Lo que ya está bien y no tocaría

- Cero dependencias, cero build, cero red: el archivo único es una fortaleza real.
- Constantes (`SIZES`, `PAPERS`, `DEF`) agrupadas arriba y controladores data-driven (`data-k`, `data-seg`) que simplifican el binding.
- Secciones del JS con banners claros y nombres de funciones descriptivos.
- Tests de imposición existentes (orden, límites de papel, espejo de Cara B, migración).
- CSS con custom properties y una paleta coherente.

## Prioridad sugerida (a confirmar)

1. **M1 · Persistencia del proyecto (IndexedDB)** — hoy refrescar o cerrar el tab pierde fotos, orden y epígrafes.
2. **M2 + M3 · Robustez y compatibilidad** — `localStorage` corrupto mata el script, los archivos no soportados desaparecen en silencio, Safari/iOS falla a 300 ppp en A3 y la memoria del PDF está duplicada.
3. **E1 · Geometría de página única** — la página se dibuja dos veces (DOM y canvas) con constantes duplicadas: riesgo de que la vista previa y el PDF se separen.

Complemento barato: M14 + M15 (CI y deploy automático) y M16 (licencia).
