# PWA offline

Feature: M6 — manifest, íconos y service worker para que Taller de Libros sea instalable y usable sin conexión, reforzando la promesa de privacidad. M19 (README) queda para después.

## Specs

- S1: "mergeado, continuemos con M6. M19 lo tomamos luego"
- S2 (M6, de `docs/mejoras.md`): "PWA offline | `manifest` + íconos + service worker: instalable y usable sin conexión. Refuerza la promesa \"tus imágenes no salen del equipo\". | S-M | medio"

## Tasks

- T1 · S2 · worker · 43eb18d: `site/manifest.webmanifest` (name/short_name/description/lang/start_url/scope/display standalone/theme y background paper/íconos 192 y 512 + maskable) e íconos PNG (`site/icons/icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png` 180) con la identidad de la app; links en `site/index.html` (`manifest`, `apple-touch-icon`).
- T2 · S2 · worker · 43eb18d: `site/sw.js` (precache del shell + fuentes + íconos + manifest; navegación network-first con fallback a `/index.html`; assets cache-first con put; limpieza de cachés viejas; `skipWaiting`/`clients.claim`), registro desde el script inline de `index.html`, CSP en `site/_headers` con `manifest-src 'self'`, `worker-src 'self'` y `connect-src 'self'` (más `/sw.js` con `Cache-Control: no-cache`), hash de `script-src` recalculado.
- T3 · S2 · worker · 43eb18d: `tests/pwa.test.mjs` (manifest válido, íconos existen con dimensiones PNG reales, precache lista archivos existentes, links/registro en index.html, config SW y fallback offline) y `tests/csp.test.mjs` actualizado; verificación headless con service worker: registro OK, reload offline sirve la app con fuentes cargadas y sin violaciones CSP.
- T4 · S1, S2 · inline · —: Verificación final, docs (`docs/mejoras.md`, `docs/publicacion.md` si corresponde), commits y PR.

## Log

- L1: "mergeado, continuemos con M6. M19 lo tomamos luego"
- L2 (decisiones T2): la app es un archivo estático; el cache invalidation se apoya en estrategia mixta: navegación network-first con fallback offline a `/index.html`, resto de assets same-origin cache-first con put en miss, y un nombre de caché versionado (`taller-libros-vN`) que se limpia en `activate`. Registro del SW diferido a `load`, tolerante a errores. La CSP necesita `manifest-src 'self'` y `worker-src 'self'` (hoy `default-src 'none'` bloquearía manifest y SW), y el hash de `script-src` se recalcula porque el script inline cambia.
- L3 (evidencia T1, commit 43eb18d): íconos PNG generados con Chrome headless con la identidad (papel/hoja con pliegue rojo/marco tinta): icon-192 192×192 (5.090 B), icon-512 512×512 (16.838 B), maskable-512 512×512 (9.806 B, fondo a sangre, motivo en el 80% central), apple-touch-icon 180×180 (4.841 B); dimensiones verificadas leyendo IHDR. Manifest con name/short_name/description (igual a la meta description)/lang es/dir ltr/start_url `/`/scope `/`/display standalone/colores paper e íconos 192 any, 512 any y 512 maskable.
- L4 (decisión + evidencia T2, 43eb18d): el SW hereda la CSP de `_headers`; sin `connect-src 'self'` su `cache.addAll`/`fetch` quedaban bloqueados por `default-src 'none'` y la instalación fallaba. Se agregó `connect-src 'self'` además de `manifest-src 'self'` y `worker-src 'self'`, regla `/sw.js` con `Cache-Control: no-cache` y `script-src 'sha256-c+IxMm3TYMXZ8IvalSNFzc/TTdqoajEurtCi/CLqj5c='` recalculado.
- L5 (evidencia T3): RED de `tests/csp.test.mjs`/`tests/pwa.test.mjs` antes de implementar → GREEN. `tests/pwa.test.mjs` 8 tests (manifest, dimensiones IHDR, links/registro de SW, precache contra archivos existentes, fallback offline en `sw.js`); suite completa 73/73; `node --check` de `site/sw.js` y del script inline OK.
- L6 (verificación parent T4): headless independiente con HTTP local y CSP real de `_headers`: SW activo (`scope: /`, `active: activated`, `controller: true`), cache `taller-libros-v1` con 15 entradas; clic en «Probar con ejemplos» (9 imágenes) y espera de IndexedDB; `Network.emulateNetworkConditions offline` + reload → título y marca visibles, `document.fonts.status=loaded`, `document.fonts.check('16px "Bodoni Moda"')=true`, `images: 9`, `project.restored: true`, `navigator.onLine=false`, 0 violaciones CSP, 0 errores de consola.
