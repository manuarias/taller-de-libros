# Plantillas (presets) guardadas — M10

Feature: guardar configuraciones del libro con nombre y reutilizarlas en otros libros (M10). Sale de `docs/mejoras.md`.

## Specs

- S1: "Luego con M10 y M12\nLuego M9\nLuego vemos.\nevita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"
- S2 (M10, de `docs/mejoras.md`): "Plantillas y presets guardados | Guardar configuraciones con nombre ("libro de fotos A5", "zine A4"). Hoy solo hay una config en `localStorage`. | M | bajo"

## Tasks

- T1 · S2 · worker · e79ff5c: Helpers puros en bloque marcado `/* templates:start/end */`: claves de plantilla (todo el formato, sin `title`/`subtitle`/`author`/`zoom`), `templateConfig(st)`, `normalizeTemplates(raw)`, `applyTemplateConfig(st, cfg, def)` con validación (tipos, numéricos en rango, opciones en allowlist, colores hex); tests en `tests/templates.test.mjs`.
- T2 · S2 · worker · e79ff5c: UI sección «Plantillas» en el aside: nombre + «Guardar actual», lista de plantillas con «Aplicar» y «Eliminar» (confirm al reemplazar/eliminar), persistencia en `localStorage` key `taller-libros-templates` con try/catch y aviso si no se puede guardar; `syncControls()` extraída del binding `[data-k]`/`[data-seg]` para reflejar `s` en todos los controles al aplicar; nombres con `textContent`, listeners por propiedad (CSP); hash de `script-src` recalculado.
- T3 · S2 · worker · e79ff5c: Verificación headless con CSP real: guardar plantilla, recargar, aplicar (controles y preview actualizados), reemplazar/eliminar (confirm), 0 violaciones CSP.
- T4 · S1, S2 · inline · e79ff5c: Verificación parent, docs (`AGENTS.md` marcador `templates`, `docs/mejoras.md` M10), commit y PR encadenado.

## Log

- L1: "Luego con M10 y M12\nLuego M9\nLuego vemos." + reglas de entrega (sin borrados, encadenar PRs).
- L2 (decisiones T1): las plantillas guardan solo **formato**: `TEMPLATE_KEYS` = todas las claves de `DEF` menos `title`, `subtitle`, `author` y `zoom` (los textos y el zoom son del libro/vista, no de la plantilla). Viven en `localStorage` bajo `taller-libros-templates` (fuera de `s`, así no se duplican en cada guardado del estado ni tocan el bloque de arranque). Formato guardado: array de `{name, config}`; nombre recortado, máximo 40 caracteres; dedupe por nombre (gana el último); máximo 50 plantillas. La aplicación valida cada clave (tipos de `DEF`, rangos numéricos de los inputs, allowlists de selects/segments, color `#rrggbb`) e ignora lo inválido sin mutar `s`.
- L3 (decisiones T2): sección «Plantillas» arriba de todo en el aside (`<section class="box"><h2>Plantillas</h2>`), con input de nombre + botón «Guardar actual», lista con «Aplicar»/«Eliminar» y una nota aclarando que no guarda textos ni zoom. Al aplicar una plantilla: `s = applyTemplateConfig(...)`, `syncControls()`, `save()`, `refresh()`. `validateState()` sigue reparando imposición si la plantilla no encaja. PR encadenado sobre la rama de deuda técnica (E3-E5) porque ambas tocan el binding `[data-k]`.
- L4 (evidencia T1-T3, commit e79ff5c): RED de `tests/templates.test.mjs` (10 tests fallando por bloque ausente) → GREEN 10/10. Suite completa 93/93 (83 previos + 10 nuevos); `node --check` del script inline OK; `tests/csp.test.mjs` verde con hash `sha256-FfB6ttZncfCfUPlPDgbp3iujl6RKNEKQtWOy6MWdlp4=`. Headless con CSP real: estado vacío; cambio de ajustes (dpi 150, fit cover, gap 17, margin 20, pad4) y guardado «Zine A4» en `localStorage['taller-libros-templates']` sin `title`/`subtitle`/`author`/`zoom`; recarga y lista con Aplicar/Eliminar; aplicar restaura `s`, controles y preview (HTML 7889 → 8829 chars); reemplazo con confirm actualiza config sin duplicar; eliminar con confirm deja lista y storage vacíos; 0 violaciones CSP y 0 errores de consola.
- L5 (slice): rama encadenada sobre `chore/deuda-tecnica-e3-e4-e5` (PR #22) para no pisar el binding `[data-k]`; el PR de M10 va contra esa rama y se retargetea a `develop` cuando mergee #22. Suma ~364 líneas autoradas sobre las 244 de #22 (608 totales de la cadena).
