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

## Publicación

Ver `docs/publicacion.md`: Cloudflare Pages (plan Free) con un subdominio de `tinku.ar`, sin exponer el VPS.

## Licencia

El código (`site/`, `tests/`) está bajo licencia MIT — ver `LICENSE`.
La documentación (`docs/`, `README.md`), las notas ODD (`odd/`) y el material de video (`video/`) quedan fuera de esa licencia: son contenido del autor.

## Estado

Ver `odd/tasks/`.
