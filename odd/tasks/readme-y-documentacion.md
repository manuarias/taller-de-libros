# README de presentación y documentación ordenada

Feature: M19 — README que presente el producto (sin vender humo), cuente cómo surgió, muestre capturas reales, explique cómo levantarlo y usarlo, y reorganice la documentación en `docs/` con un índice enlazado desde el README.

## Specs

- S1: "vamos por M19 (aca mucho cuidado como lo presentamos, quiero que sea una presentación del producto. sin vender humo es una herramienta. Cómo surgió, si necesitas preguntame, creo que no tenes ese contexto, algunas capturas. en el readme quiero incluir data basica de como levantarlo y usarlo. y todo lo que es flujos de trabajo y demas data que esta en documentos armar un indice de la documetnación y ordenarla y colocarla a parte en su dir y linkearla desde el readme.)"
- S2 (origen, del usuario): "Surgió como necesidad para cerrar un proyecto anual de una Lic en Psicopedagogía con sus pacientes. Realizaron un proyecto literario donde varios de ellos escribieron sus primeros cuentos; estos cuentos eran de pocas hojas, entre 4 y 8 carillas, pero habría que lograr que parecieran libros reales para mejorar la presentación y experiencia de las niñas y niños. Esta herramienta nos permitió diseñar los libros e imprimirlos de forma simple en casa, con impresora hogareñas sin problemas y de forma super simple y rapida."
- S3: "podemos mejorar la redación sin bloat de IA porfa"
- S4 (créditos, del usuario): "tinku (sin link todavía)"
- S5: "evita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"

## Tasks

- T1 · S1 · inline · 1dd45b2: Capturas reales de la app (escritorio vista Páginas, escritorio Hojas para imprimir, móvil) en `docs/capturas/`.
- T2 · S1-S4 · inline · 1dd45b2: README de presentación: qué es (herramienta, sin humo), cómo surgió (texto del usuario pulido sin bloat), live, capturas, qué hace / qué no hace, cómo levantarla y usarla, estructura mínima, índice de documentación, licencia y créditos.
- T3 · S1 · inline · 1dd45b2: Documentación ordenada en `docs/`: `docs/README.md` (índice), `docs/guia-de-uso.md`, `docs/flujo-de-trabajo.md` (mover flujos de ramas/releases/CI/deploy que estaban en el README), enlaces cruzados, actualización de `AGENTS.md`, `docs/mejoras.md` y `docs/publicacion.md`.
- T4 · S1-S5 · inline · 1dd45b2: Verificación (links relativos, tests, revisión de capturas), commit y PR.

## Log

- L1: "vamos por M19 (aca mucho cuidado como lo presentamos, quiero que sea una presentación del producto. sin vender humo es una herramienta. Cómo surgió, si necesitas preguntame, creo que no tenes ese contexto, algunas capturas. en el readme quiero incluir data basica de como levantarlo y usarlo. y todo lo que es flujos de trabajo y demas data que esta en documentos armar un indice de la documetnación y ordenarla y colocarla a parte en su dir y linkearla desde el readme.)"
- L2 (origen): "Surgió como necesidad para cerrar un proyecto anual de una Lic en Psicopedagogía con sus pacientes. Realizaron un proyecto literario donde varios de ellos escribieron sus primeros cuentos; estos cuentos eran de pocas hojas, entre 4 y 8 carillas, pero habría que lograr que parecieran libros reales para mejorar la presentación y experiencia de las niñas y niños. Esta herramienta nos permitió diseñar los libros e imprimirlos de forma simple en casa, con impresora hogareñas sin problemas y de forma super simple y rapida."
- L3 (decisiones T3): la documentación queda en `docs/`: `README.md` (índice), `guia-de-uso.md` (uso de la app), `flujo-de-trabajo.md` (gitflow, commits, releases, hotfix, back-merge, CI, deploy/previews, tests y ODD), `publicacion.md` y `mejoras.md` (existentes, enlazados). `odd/tasks/` y `AGENTS.md` quedan en su lugar (el harness exige `odd/tasks/<feature>.md`) y se indexan desde `docs/README.md`. Créditos: «tinku» sin link. Sin comandos que borren nada.
- L4 (evidencia T1): capturas reales con Chrome headless a dpr 2 sobre la app local con las 9 imágenes de «Probar con ejemplos» (13 páginas): `docs/capturas/vista-previa.png` (1440×1000, 262 KB), `docs/capturas/hojas-para-imprimir.png` (1440×1000, 246 KB), `docs/capturas/movil.png` (390×844, 84 KB). Revisadas visualmente.
- L5 (evidencia T2/T3, commit 1dd45b2): README reescrito (presentación, «Cómo surgió» con el texto del usuario pulido, live, capturas, qué hace / qué no hace, cómo levantarla y usarla, estructura, índice de documentación, licencia y créditos «tinku»); `docs/README.md` (índice general con producto, desarrollo, ODD y video); `docs/guia-de-uso.md` (secciones 1-5, impresión en casa e imprenta, vista previa, privacidad/offline, problemas frecuentes); `docs/flujo-de-trabajo.md` (gitflow, Conventional Commits y bumps, release, back-merge, hotfix, CI y tests, CSP con hash, deploy Workers y guard de previews, ODD); `AGENTS.md` actualizado (estructura, marcadores nuevos, regla de hash CSP); `docs/mejoras.md` con M19 en Hechas. Verificación: 36 links relativos chequeados, 0 rotos; suite 73/73; 375 líneas autoradas en un commit (dentro de la guía).
