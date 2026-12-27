# Taller de Libros

App web de un solo archivo para armar un libro listo para imprimir: cargás imágenes, elegís tamaño de página, márgenes, sangrado, tapa y armado de hojas (1 por hoja, cuadernillo o cortar y apilar), y salís con un PDF y una guía de impresión y armado.

Es 100 % cliente: no hay backend y las imágenes nunca salen del navegador.

## Estructura

- `site/` — lo que se publica: `index.html` (la app) y `_headers` (headers de seguridad para Cloudflare Pages).
- `tests/` — tests de la imposición: `node --test tests/imposition.test.mjs`.
- `docs/publicacion.md` — revisión de producción/seguridad y plan de publicación.
- `docs/mejoras.md` — backlog de mejoras candidatas (producto, infraestructura y estructura del código).
- `odd/tasks/` — seguimiento ODD de las features (imposición A5→A4 y video horizontal).
- `video/` — fuentes del material de difusión (guiones, storyboard, scripts de render, demos HTML). Los renders generados (`*.mp4`, `*.png`, `*.wav`) no se versionan: se regeneran con los scripts y los finales se publican aparte (GitHub Releases / YouTube).

## Uso

Abrí `site/index.html` en un navegador moderno de escritorio. Para imprimir, seguí las instrucciones que da la propia app.

## Desarrollo

No hay build ni dependencias. Se edita `site/index.html` y se corren los tests:

    node --test tests/imposition.test.mjs

## Flujo de ramas (gitflow simplificado)

- `main` — producción. Es la única rama que deploya (Cloudflare Pages, production branch `main`). Solo recibe releases desde `develop` o `hotfix/*`; cada release se etiqueta (`vX.Y.Z`).
- `develop` — integración. Rama de trabajo diaria; recibe features y hotfixes.
- `feature/<nombre>` — una feature o tarea: sale de `develop` y vuelve con merge `--no-ff`.
- `hotfix/<nombre>` — urgencia en producción: sale de `main`, merge a `main` y de vuelta a `develop`.

Release (PR obligatorio a `main`):

1. Abrir un PR de `develop` → `main` y mergearlo (GitHub exige PR para `main`; el default branch del repo es `develop`).
2. El workflow `Release` corre en el push a `main`: calcula el próximo semver con los Conventional Commits desde el último tag (`feat` → minor, `fix`/`perf` → patch, `!` o `BREAKING CHANGE` → major; `docs`/`chore` no disparan release) y crea el tag `vX.Y.Z` más un GitHub Release con notas generadas.
3. Con Cloudflare Pages conectado al repo (production branch `main`, output `site/`), ese merge es el deploy; `develop` y las ramas de feature pueden generar previews si se activan.

Para forzar una versión puntual: Actions → Release → Run workflow (desde `main`) con el input `version`. Para probar el cálculo sin crear nada: `node scripts/release-tag.mjs --dry-run`.

## Publicación

Ver `docs/publicacion.md`: Cloudflare Pages (plan Free) con un subdominio de `tinku.ar`, sin exponer el VPS.

## Licencia

El código (`site/`, `tests/`) está bajo licencia MIT — ver `LICENSE`.
La documentación (`docs/`, `README.md`), las notas ODD (`odd/`) y el material de video (`video/`) quedan fuera de esa licencia: son contenido del autor.

## Estado

Ver `odd/tasks/`.
