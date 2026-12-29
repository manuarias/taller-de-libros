# 404 y manifest en inglés

Feature: página 404 y manifest web bilingües (ES/EN), cerrando los dos límites de idioma que quedaban tras M11.

## Specs

- S1: "el ingles del 404/manifest toma ahora y l;uego si cerraos"
- S2 (reglas de entrega): "evita comandos que eliminen cosas así no me preguntas, dale gas lo que puedas avanzar y si es necesario encadena PRs"

## Tasks

- T1 · S1 · worker · fe74325: Claves `e404.*` en `site/i18n.mjs` (es/en) y `site/404.html` con `data-i18n*`, script inline `<script type="module">` que importa `t` de `/i18n.mjs` (ruta absoluta, igual que `/fonts/...`), lee `lang` de `localStorage['taller-libros']` y, si no hay, usa `navigator.language` (`en` si empieza con `en`, si no `es`); aplica idioma a `html lang`, `document.title` y textos; agrega `.sr-only` si falta en la 404; `@font-face` con rutas absolutas `/fonts/...`.
- T2 · S1 · worker · fe74325: `site/manifest.en.webmanifest` (misma estructura que el español con `lang:"en"` y descripción en inglés) y en `site/index.html` `<link id="manifestLink" rel="manifest" href="manifest.webmanifest">`; `applyI18n()` cambia el `href` según `s.lang` (`manifest.en.webmanifest` en inglés).
- T3 · S1 · worker · fe74325: CSP/SW/tests: `_headers` con `script-src` incluyendo el hash del inline de `index.html`, el hash del inline de `404.html` y `'self'`; `sw.js` precachea `/manifest.en.webmanifest` y sube a `taller-libros-v4`; `tests/csp.test.mjs` valida ambos hashes y ausencia de handlers inline también en 404; `tests/pwa.test.mjs` valida ambos manifests (lang es/en, íconos existentes, descripciones distintas); `tests/i18n.test.mjs` escanea también `site/404.html` (claves `data-i18n*` y `t('…')` existen en ambos diccionarios).
- T4 · S1, S2 · inline · fe74325: Verificación parent (suite, `node --check`, headless 404 en ES/EN en raíz y en ruta anidada con CSP real; manifest link cambia con el idioma en la app; SW v4), docs (README/guía: quitar el límite «404 y manifest en español», `docs/mejoras.md`), commit y PR.

## Log

- L1: "el ingles del 404/manifest toma ahora y l;uego si cerraos"
- L2 (decisiones): la 404 es estática y standalone; reutiliza `site/i18n.mjs` como módulo (`import` con ruta absoluta `/i18n.mjs` para que funcione en cualquier ruta anidada; `@font-face` también a `/fonts/...`). Idioma de la 404: `lang` guardado en `localStorage['taller-libros']` y, si no hay, `navigator.language`. El manifest se resuelve con dos archivos (`manifest.webmanifest` es por defecto y `manifest.en.webmanifest` en) y el `href` del `<link rel="manifest">` se actualiza en `applyI18n()` según `s.lang`; ambos comparten íconos y colores. CSP suma el hash del script inline de la 404 (los hashes de script-src aplican a cada página) y SW sube a `taller-libros-v4` con el manifest en inglés en precache.
- L3 (evidencia T1-T3, commit fe74325): suite 117/117 (tests csp/i18n/pwa ampliados en el lugar: ambos hashes CSP, sin `on*=` en index y 404, ambos manifests con lang es/en y descripciones distintas, precache con manifest.en, `manifestLink` + referencia en el script, escaneo de claves en 404); `node --check` de `i18n.mjs` y de ambos scripts inline extraídos a `.mjs` OK; `_headers` con `script-src` = hash index `sha256-uLY5eiU7wKkGUuRMOY2iRMiFdrQHb6tzSLHNvRSJ7oI=` + hash 404 `sha256-RbkeqBDI5dUXAwTQaXPYNNOB1zbevBVkPm3gFQ8Q7G0=` + `'self'`; SW `taller-libros-v4` con 18 recursos. Headless con CSP real: `/no-existe` y `/a/b/c` devuelven 404 con fuentes `loaded` (rutas absolutas `/fonts/...`), sin violaciones CSP ni errores de script; con `lang:'es'` → título ES y html lang es; con `lang:'en'` → «404 · Lost page — Taller de Libros», textos EN y html lang en; sin storage con navigator en-US → EN; en la app `#manifestLink` pasa a `manifest.en.webmanifest` (200 application/manifest+json) en EN y vuelve a `manifest.webmanifest` en ES.
