# Editor de tapa más flexible — M9

Feature: controles de texto en la tapa y contratapa (posición vertical, alineación, tamaño del título) y un estilo de tapa nuevo «Banda» (M9). Sale de `docs/mejoras.md` y de la decisión de alcance del usuario.

## Specs

- S1: "Luego con M10 y M12\nLuego M9\nLuego vemos.\nevita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"
- S2 (M9, de `docs/mejoras.md`): "Editor de tapa más flexible | Posición/tamaño del texto y más estilos. Solo si la app consigue usuarios. | M | bajo"
- S3 (alcance elegido por el usuario): "Controles de tapa + estilo «banda»": posición vertical del texto (Abajo actual / Centro / Arriba), alineación (Izquierda / Centro / Derecha), tamaño del título (Normal / Grande / Chico) y estilo de tapa nuevo «Banda» (franja de color con el texto). Aplica a tapa y contratapa; la portadilla interior no cambia. Defaults idénticos al comportamiento actual.

## Tasks

- T1 · S2, S3 · worker · ba11ff0: Estado (`DEF`): `coverPos` (default = comportamiento actual), `coverAlign` (default = actual), `coverTitleSize` (`normal` | `large` | `small`, default `normal`) y `coverStyle` admite `'band'`; sumar las claves a `TEMPLATE_KEYS`/`TEMPLATE_ENUMS` (las plantillas guardan estos ajustes de formato).
- T2 · S2, S3 · worker · ba11ff0: `pageSpec` (bloque `page-spec`): tapa y contratapa respetan `coverPos`, `coverAlign` y `coverTitleSize`; estilo `band` = foto a sangre con franja sólida `coverBg` (según `coverPos`) que contiene el texto; paridad DOM/canvas reutilizando `spec.text`/`spec.shade`; defaults producen exactamente las cajas actuales.
- T3 · S2, S3 · worker · ba11ff0: UI sección 4: botón «Banda» en Estilo de tapa; grupos de botones «Posición del texto» (Arriba/Centro/Abajo), «Alineación» (Izquierda/Centro/Derecha) y «Tamaño del título» (Chico/Normal/Grande) con `role="group"`/`aria-labelledby`; hash CSP recalculado.
- T4 · S2, S3 · worker · ba11ff0: Tests: `pageSpec` cover/back con cada posición/alineación/tamaño y estilo band (caja de la franja, texto dentro, defaults iguales a hoy) en `tests/page-spec.test.mjs`; validación de las claves nuevas en `tests/templates.test.mjs`; verificación headless (controles → preview/PDF).
- T5 · S1-S3 · inline · ba11ff0: Verificación parent, docs (`AGENTS.md`, `docs/mejoras.md` M9), commit y PR encadenado.

## Log

- L1: "Luego con M10 y M12\nLuego M9\nLuego vemos." + reglas de entrega (sin borrados, encadenar PRs).
- L2 (decisión del usuario): alcance «Controles de tapa + estilo banda» — Estilo de tapa: Foto a sangre · Foto enmarcada · Banda; Posición del texto: Abajo (actual) · Centro · Arriba; Alineación: Izquierda · Centro · Derecha; Tamaño del título: Normal · Grande · Chico. Aplica a tapa y contratapa; la portadilla interior no cambia; los defaults reproducen el comportamiento actual.
- L3 (decisiones): las tres claves nuevas son parte del formato y por lo tanto se guardan en plantillas (`TEMPLATE_KEYS` + enums). El estilo `band` usa foto a sangre y una franja sólida en `coverBg` que se ubica según `coverPos` (arriba/centro/abajo) y contiene el bloque de texto alineado según `coverAlign`; el texto queda dentro de la franja. Para el resto de estilos, `coverPos` mueve verticalmente el bloque de texto dentro de la caja de tapa y `coverAlign` lo alinea horizontalmente. `coverTitleSize` escala solo el título (small 0.8, normal 1, large 1.25 del tamaño base). Contratapa: respeta estilo/posición/alineación; el autor conserva su tamaño. Sin campos nuevos, `pageSpec` debe devolver las mismas cajas que hoy. Rama encadenada sobre `feat/paginas-de-texto` (PR #24).
- L4 (evidencia T1-T4, commit ba11ff0): RED de `tests/page-spec.test.mjs`/`tests/templates.test.mjs` (faltaban claves/band) → GREEN. Suite completa 111/111 (102 previos + 9 nuevos: 8 page-spec + 1 templates); `node --check` del script inline OK; `tests/csp.test.mjs` verde con hash `sha256-a4rpSz/XzuRjA+PGaNFexobyqIYedfVE9QDdSSHWDKU=`. Headless con CSP real: tapa por defecto `.ctitle h1` 55.937px, alineación left, justify flex-end, sin `.band`; tras Banda + top + right + large + dpi 150: título 69.92px, align right, `.band` con `background rgb(28,25,21)`, `top: 0mm`, `height: 77.76mm`, `prepared: true` (13 caras, 7 hojas A4), 0 violaciones CSP y 0 errores de consola.
- L5 (consecuencia de defaults, a decidir): la tapa legacy alineaba a la izquierda y la contratapa centraba al autor. Al compartir `coverAlign` con default `left`, un estado nuevo deja al autor de la contratapa alineado a la izquierda (antes centrado); los `state()` viejos sin la clave conservan el fallback centrado y los tests legacy pasan. Si se prefiere que la contratapa siga centrada por defecto, hace falta una regla propia para la contratapa (fuera del alcance elegido).
- L6 (slice): cadena de 4 PRs encadenados (deuda #22 → M10 #23 → M12 #24 → M9); este PR se apoya en feat/paginas-de-texto y suma ~285 líneas autoradas sobre las ~773 de la cadena anterior.
