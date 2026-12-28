# Páginas de texto / dedicatoria — M12

Feature: páginas con texto libre (dedicatoria, nota, etc.) además de título y epígrafes (M12). Sale de `docs/mejoras.md`.

## Specs

- S1: "Luego con M10 y M12\nLuego M9\nLuego vemos.\nevita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"
- S2 (M12, de `docs/mejoras.md`): "Páginas de texto / dedicatoria | Páginas con texto libre además de título y epígrafes. | M | bajo"

## Tasks

- T1 · S2 · worker · f1b1ed0: Estado y modelo: `dedication: ''` en `DEF`; `buildPages()` inserta `{type:'text'}` después de la portadilla (o al inicio del contenido si no hay tapa/portadilla) solo si `s.dedication.trim()` no está vacío; `label()` agrega `n TEXTO`; plantillas no lo guardan (ya excluido de `TEMPLATE_KEYS`).
- T2 · S2 · worker · f1b1ed0: `pageSpec` (bloque `page-spec`) rama `text`: caja con márgenes, centrado vertical/horizontal, color según fondo, bloque `kind:'text'` con `family:'body'` y tamaño relativo al ancho; DOM (`textBlockHtml`) con clase `.tx` y `white-space:pre-wrap`; canvas (`wrapLines`/`cTextBlock`) respeta `\n` con paridad de líneas; UI: textarea «Dedicatoria / página de texto» en sección 4, debounce de texto y CSS de textarea; hash CSP recalculado.
- T3 · S2 · worker · f1b1ed0: Tests: `pageSpec` text page en `tests/page-spec.test.mjs`; `buildPages` con/sin dedicatoria en `tests/print.test.mjs`; `wrapLines` con `\n` en `tests/text-page.test.mjs` (bloque marcado `/* text-wrap:start/end */`, stub de `ctx.measureText`).
- T4 · S1, S2 · inline · f1b1ed0: Verificación headless (preview DOM y PDF canvas con dedicatoria multilínea, comparación de líneas), docs (`AGENTS.md` marcador `text-wrap`, `docs/mejoras.md` M12), commit y PR encadenado.

## Log

- L1: "Luego con M10 y M12\nLuego M9\nLuego vemos." + reglas de entrega (sin borrados, encadenar PRs).
- L2 (decisiones T1): la dedicatoria es un string en `s` (`dedication`, default `''`); vacío o solo espacios = no se emite página. Se inserta después de la portadilla (`titlePage`) y antes del contenido; si no hay tapa ni portadilla, queda como primera página. No toca imposición: `imposePages` y el relleno a múltiplo de 4 operan por índices.
- L3 (decisiones T2): se reutiliza el pipeline existente de bloques de texto (`spec.text` → `renderTextBlock`/`textBlockHtml` en DOM y `cTextBlock` en canvas). El bloque de la dedicatoria es `kind:'text'`, familia body, centrado; la caja usa los márgenes de página (con sangrado) y el color sigue la regla de fondo claro/oscuro de `pageSpec`. Para respetar saltos de línea en ambos renderers: DOM con `white-space:pre-wrap` y `wrapLines` parte por `\n` (párrafos) manteniendo líneas vacías; sin `\n` el comportamiento es idéntico al anterior. En iOS/teclado táctil el textarea permite varias líneas; usa el debounce de texto (refreshTextSoon) para no re-renderizar por tecla.
- L4 (decisión de entrega): rama encadenada sobre `feat/plantillas` (PR #23) porque ambas tocan el handler `[data-k]`; el PR de M12 va contra esa rama y se retargetea cuando mergee #23.
- L5 (evidencia T1-T3, commit f1b1ed0): RED de `tests/print.test.mjs`, `tests/page-spec.test.mjs` y `tests/text-page.test.mjs` (faltaba `text` en buildPages, rama en pageSpec y bloque `text-wrap`) → GREEN. Suite completa 102/102 (93 previos + 9 nuevos: 4 buildPages, 1 pageSpec, 4 wrapLines; más el ajuste de `tests/templates.test.mjs` para excluir `dedication` de las claves de plantilla). `node --check` del script inline OK; `tests/csp.test.mjs` verde con hash `sha256-TLoGu5fT4ysfsRWaS2ha3XZPl3mVN7RVvuR3WckrNpM=`. Headless con CSP real: con «Probar con ejemplos» 13 páginas base → 14 con dedicatoria multilínea, etiqueta `TEXTO`, `.ctitle .tx` con texto exacto y `white-space: pre-wrap`, PDF a 150 ppp con `prepared: true` y 14 páginas; vaciar la dedicatoria vuelve a 13 sin `.tx`; 0 violaciones CSP y 0 errores de consola.
- L6 (slice): segundo PR encadenado (sobre #23, que se apoya en #22); la cadena completa de deuda+M10+M12 suma ~870 líneas autoradas en commits separados por tarea. Pendiente de retargeteo al mergear las bases.
