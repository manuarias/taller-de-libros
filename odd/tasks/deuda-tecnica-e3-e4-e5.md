# Deuda técnica: E3, E4 y E5

Feature: las tres tareas de deuda técnica elegidas del backlog: E3 (estado y re-render), E4 (notas y tests del escritor de PDF) y E5 (detalles varios).

## Specs

- S1: "Luego seguís con lo que creas necesario de deuda tecnica (3 tareas)"
- S2 (E3, de `docs/mejoras.md`): "Estado y re-render | `s`, `images`, `prepared*`, `wiz*` son globales mutados por todas las funciones, y cada `input` (título, zoom, etc.) dispara `refresh()` → `renderPages` + `renderThumbs` completos sin debounce. Con libros grandes el tipeo puede lagunear. Debounce en textos y re-render dirigido. | S-M | medio"
- S3 (E4, de `docs/mejoras.md`): "Tests y notas del escritor de PDF | `buildPDF` (~1097-1120) es artesanal, sin tests, y asume que cada string es de 1 byte por char (`charCodeAt(0)`). Conviene testear offsets/xref y documentar el supuesto. | S | medio"
- S4 (E5, de `docs/mejoras.md`): "Detalles varios | `esc()` no escapa comilla simple (hoy OK porque los atributos usan comillas dobles); `localStorage` sin campo de versión para migraciones (un `v` ayudaría al sumar M1); `_low` como expando en el nodo DOM; mezcla de 25 `innerHTML` con `createElement` (inconsistente para revisar XSS); handlers inline. | S | bajo"
- S5: "evita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"

## Tasks

- T1 · S2 · worker · 527e307: E3. Debounce puro en bloque `/* debounce:start/end */` con test; inputs de texto (`title`, `subtitle`, `author`) con re-render dirigido debounced (sin `renderThumbs`); zoom que re-renderiza solo la vista sin recrear `#top`; resto de controles sigue con `refresh()`.
- T2 · S3 · worker · 527e307: E4. Documentar los invariantes del escritor de PDF (latin1 1 byte por char en el cuerpo, texto de usuario por `pdfText` UTF-16BE, longitudes y offsets en bytes) y ampliar `tests/print.test.mjs` (MediaBox/BleedBox/TrimBox, objetos y recursos, stream de contenido, `pdfText` directo, PDF sin páginas); quitar el ternario redundante de `push`.
- T3 · S4 · worker · 527e307: E5. `esc()` escapa `'` (`&#39;`, bloque `/* escape:start/end */`) con test; versión de settings (`SETTINGS_VER = 1`, `settingsPayload()` con `v`, `delete s.v` en el arranque antes de `delete s.booklet`) con tests; `_low` deja de ser expando (acumulador `lowRef` en `renderPage`); `esc(im.src)` en miniaturas.
- T4 · S1-S5 · inline · 527e307: Verificación final (suite, `node --check`, headless: tipeo no recrea miniaturas, zoom no recrea `#top`), docs (`AGENTS.md` convención `esc()`/hash CSP ya está; `docs/mejoras.md` E3/E4/E5 hechas), commit y PR.

## Log

- L1: "Luego seguís con lo que creas necesario de deuda tecnica (3 tareas)"
- L2 (decisiones E3): el debounce vive en un bloque marcado para poder testearlo (colapsa llamadas y ejecuta con los últimos argumentos, con `cancel`). Los inputs `type=text` de `[data-k]` (título, subtítulo, autor) disparan `save()` inmediato y un refresh dirigido debounced que hace `validateState()`, `invalidate()` y `renderMain()` sin `renderThumbs()`. El zoom usa `renderView(pages, lowRef)` extraído de `renderMain()` para no reescribir `#top` (que es donde vive el propio slider) y no perder el arrastre. Los demás controles mantienen `refresh()` completo. No hay tests que hagan regex sobre esos handlers.
- L3 (decisiones E4): el formato del PDF no cambia. Se documenta el contrato del escritor (strings del cuerpo latin1/ASCII de 1 byte por char, `Title`/`Author` por `pdfText` UTF-16BE hex con BOM, longitudes y offsets en bytes, JPEG por `/DCTDecode`) y se cubren con tests la geometría (mm→pt), los objetos/recursos, el stream de contenido, `pdfText` y el caso de cero páginas.
- L4 (decisiones E5): `esc()` pasa a escapar también `'` como `&#39;` y queda en bloque marcado testeable; el `im.src` de las miniaturas pasa por `esc()`. Los settings se guardan con `v: SETTINGS_VER` mediante `settingsPayload()` y el arranque descarta `v` antes de `delete s.booklet;` (así los tests existentes que extraen ese bloque siguen funcionando). `_low` desaparece: `renderPage` recibe `lowRef` y suma ahí. La convención de escapar todo dato dinámico que vaya a `innerHTML` queda anotada en `AGENTS.md`.
- L5 (evidencia T1-T3, commit 527e307): RED capturado en `tests/deuda.test.mjs`/`tests/robustness.test.mjs` (bloque `debounce` ausente, `SETTINGS_VER` inexistente, arranque conservaba `v`) → GREEN. Suite completa 83/83 (73 previos + 10 nuevos: 5 en `tests/deuda.test.mjs`, 4 en `tests/print.test.mjs`, 1 neto en `tests/robustness.test.mjs`); `node --check` del script inline OK; `tests/csp.test.mjs` verde con el hash actualizado `sha256-Da1jMJsw4sYjQuYCnKHdkGF7qVMjD8CnUPjstd7Li2g=`. Headless con CSP real: tras tipear en `#k-title` el título cambia a los ~300 ms (debounce) y el nodo `.th` marcado sigue conectado (no se re-renderizaron miniaturas); el nodo `#zoomR` capturado sigue conectado tras `input` y el zoom de `.pp` cambia; 9 miniaturas, sin errores. `git diff --check` OK.
- L6 (slice): E3+E4+E5 en un commit de 215 líneas autoradas (`527e307`), más el commit de docs; dentro de la guía.
