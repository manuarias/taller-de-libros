# Experiencia mobile

Feature: mejoras de uso en celular tras la auditoría de v0.9.0 (390×844): Plantillas fuera del camino principal, botones táctiles grandes en miniaturas, inputs de 16px y áreas táctiles cómodas, y barra de Páginas/Hojas/Zoom sticky con «Ver vista previa» como botón.

## Specs

- S1: "Luego de esto revisaremos la experiencia mobile. no se si es la mejor."
- S2 (respuesta del usuario a la auditoría): "todo" — reordenar Plantillas en móvil, botones táctiles grandes en miniaturas, inputs 16px + áreas táctiles ≥40px, y barra de vista previa sticky en móvil + «Ver vista previa» como botón visible.
- S3: "evita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"

## Tasks

- T1 · S2 · worker · —: En móvil (`@media (max-width:900px)`), Plantillas (`#tplBox`) pasa al final del panel (después de «5 Imprimir»), sin cambiar el orden ni el diseño de escritorio: `.side-scroll` flex column + order en `#tplBox` (y verificar que los saltos/anclas y el layout sigan bien).
- T2 · S2 · worker · —: Miniaturas táctiles: en `@media (hover:none)` botones `×`/`↑`/`↓` de ≥26px (fuente y line-height acordes, reposicionados para no pisar la etiqueta TAPA ni el punto de baja resolución) y miniaturas de 3 columnas en pantallas ≤600px para más área; en escritorio quedan como hoy (16px, aparecen al hover/focus).
- T3 · S2 · worker · —: Inputs/selects/textarea a `font-size:16px` en móvil (evita el zoom automático de iOS) con altura cómoda; áreas táctiles ≥40px de alto en `.seg button`, `.chk` (fila del label clicable), links `.mini a`, `input[type=color]` y el link «Ver vista previa ↓» (`jump`), que pasa a estilo de botón visible en móvil. Nada de textos nuevos sin claves i18n (`tests/i18n.test.mjs` debe seguir verde).
- T4 · S2 · worker · —: Barra de vista previa sticky en móvil: separar en `renderStats` el bloque de stats (`#top`) de los controles (pestañas Páginas/Hojas + Zoom) en `#ctlbar`, ambos dentro de un wrapper `.topwrap` en `<main>`; en escritorio `.topwrap` mantiene el aspecto actual en una fila (stats a la izquierda, controles a la derecha, sticky como hoy con su borde/fondo) y en móvil `.topwrap{display:contents}` deja `#ctlbar` sticky `top:0` (fondo opaco, borde inferior, z-index) mientras las stats quedan en el flujo; los listeners (`#zoomR`, `.tabs button`) siguen funcionando desde `#ctlbar`; `href="#top"` del jump sigue apuntando al inicio de main.
- T5 · S1-S3 · inline · —: Verificación parent: suite completa, `node --check`, CSP hash recalculado (`_headers`), headless 390×844 (orden de secciones, tamaños táctiles, font-size 16px, sin scroll horizontal, sticky de `#ctlbar` al scrollear Páginas/Hojas, zoom y tabs funcionando, capturas), escritorio sin regresiones visibles; docs (`docs/guia-de-uso.md` si hace falta) y PR.

## Log

- L1: "Luego de esto revisaremos la experiencia mobile. no se si es la mejor."
- L2 (decisiones, a partir de la auditoría): Plantillas al final solo en móvil (en escritorio queda arriba); botones de miniatura 26px en táctil y grilla de 3 columnas bajo 600px; 16px en campos y 40px de alto en controles táctiles; `renderStats` se parte en stats (`#top`) y controles (`#ctlbar`) con `.topwrap` (`display:contents` en móvil) para que `#ctlbar` sea sticky real y las stats no ocupen la pantalla al scrollear. El desktop conserva la fila única y la apariencia actual. Sin textos nuevos visibles (los existentes ya tienen i18n).
- L3 (evidencia T1-T4, commit 88767bf): suite 117/117; `node --check` del inline OK; `_headers` con hash `sha256-t6TBCA6uYaIWGbxgsA7o0ykEaEy45g8CrgtaP6EFgjQ=` (tests/csp y pwa verdes). Headless 390×844 (CSP real): `#tplBox` última en el aside; `.thumbs` 3 columnas (111px); `.th .x/.mv` 26×26 visibles; inputs/selects/textarea 16px (13/13), color 40px, `.seg button`/`.chk`/`.mini a`/`.jump` ≥40px; `.jump` botón visible; sin scroll horizontal; con 9 muestras y scroll a la vista previa `#ctlbar.top === 0` (scrollY 4251) y sticky al scrollear más; tabs y zoom funcionan desde la barra (zoom 1.15 cambia `face.zoom` y persiste); tag TAPA y warn no se solapan con los botones; 0 violaciones CSP y 0 errores. Escritorio 1440×1000: `.topwrap` sticky en una fila (stats y ctlbar misma fila; gap de `.top` ajustado a 16px para que entren los 5 stats), `.jump` oculto, 4 columnas, botones 16px solo en hover; sin overflow. Capturas revisadas (mobile top con Plantillas al final + botón; barra sticky sobre la vista previa; desktop fila única).
