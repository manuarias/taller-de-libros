# Móvil táctil y privacidad visible

Feature: M4 (reordenar imágenes en táctil + layout móvil usable para llegar a la vista previa) y M8 (etiqueta visible de privacidad). Sale de `docs/mejoras.md` y del hallazgo 7 de `docs/publicacion.md`.

## Specs

- S1: "abri PR develop -> main. y luego encaramos M4 y M8"
- S2 (M4, de `docs/mejoras.md`): "Móvil táctil | Reordenar con botones ↑/↓ o Pointer Events (hoy es drag & drop HTML5, no funciona en táctil, hallazgo 7); layout apilado usable para llegar a la vista previa."
- S3 (hallazgo 7, de `docs/publicacion.md`): "**Medio-bajo · UX — reordenar no funciona en táctil.** El reordenamiento es drag & drop HTML5 (`:915-925`). En celular quedan "Ordenar por nombre" e "Invertir". Además `window.print()` y `download` de blob en iOS Safari son limitados (conviene abrir el PDF y compartir)."
- S4 (M8, de `docs/mejoras.md`): "Etiqueta visible de privacidad | Una línea en el aside o footer: "Las imágenes no salen de tu navegador". Diferencial frente a competencia y no cuesta nada."

## Tasks

- T1 · S2, S3 · inline · —: Botones ↑/↓ por miniatura (visibles en táctil y al hover/focus, accesibles por teclado) con helper puro `moveBy` y tests; el drag & drop HTML5 se mantiene en escritorio.
- T2 · S2 · inline · —: Vista previa usable en móvil: spreads y hojas escalan al ancho disponible con `fitZoom` (la base se ajusta y el slider multiplica encima), `.top` deja de ser sticky en ≤900px, link "Ver vista previa ↓" en el brand y re-render al cambiar el ancho.
- T3 · S4 · inline · —: Línea de privacidad visible en el footer del aside: "Las imágenes no salen de tu navegador".
- T4 · S1-S4 · inline · —: Verificación (tests, node --check, capturas headless móvil/escritorio, smoke) y marcar M4/M8 como hechas en `docs/mejoras.md` y `docs/publicacion.md`.

## Log

- L1: "abri PR develop -> main. y luego encaramos M4 y M8"
- L2 (decisiones T1): reordenar con botones ↑/↓ (no Pointer Events): funcionan en táctil, mouse y teclado; el drag HTML5 queda como atajo de escritorio. El helper `moveBy(list, i, delta)` vive en un bloque marcado `/* reorder:start/end */` y el botón no hace nada en los bordes (primero no sube, último no baja).
- L3 (decisiones T2): en pantallas angostas la vista previa escala al ancho con `fitZoom(z, anchoSinZoom, disponible)`: la base de zoom a slider=1 se ajusta al ancho y el zoom del slider multiplica encima (así el slider sigue sirviendo para acercar). En escritorio donde entra el spread no cambia nada del render. `.top` pasa a `position:static` en el media query de ≤900px y se re-renderiza la vista (`renderMain`) con debounce al cambiar el ancho de la ventana.
- L4 (evidencia, commit 5aed76d): `node --test` 40/40 (4 nuevos en `tests/movil.test.mjs`: `moveBy` y `fitZoom`, RED antes de implementar); `node --check` del script inline OK. Headless móvil 390×844 (touch, `hover:none`): `clientWidth` 390 sin scroll horizontal (`scrollWidth` 390), spread de 374 px (8..382), página 262 px de alto, botones ↑/↓ visibles por miniatura (primero sin ↑, último sin ↓), click en ↓ de la primera miniatura deja `foto-2,foto-1,foto-3,foto-4`, vista Hojas con face de 342 px dentro del ancho, `.top` static, link «Ver vista previa ↓» visible. Escritorio 1280×900: página 420 px y spread 600 px (idéntico a antes), botones con opacidad 0 hasta hover/focus, link oculto, `.top` sticky. Sin errores de consola.
