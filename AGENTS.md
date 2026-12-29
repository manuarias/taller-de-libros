# AGENTS.md — Taller de Libros

Guía corta para agentes que trabajen en este repo. El proyecto es una app web estática 100 % cliente para armar libros listos para imprenta (imposición A5→A4, cuadernillo, cortar y apilar, tapa y PDF). Las imágenes nunca salen del navegador.

## Estructura

- `site/index.html` — la app (HTML + CSS + JS de DOM, eventos e IndexedDB, con `<script type="module">`). `site/core.mjs` — núcleo puro ESM (geometría, imposición, modelo de impresión, PDF, settings/plantillas/helpers), sin DOM ni globals; `site/i18n.mjs` — diccionarios ES/EN y `t(lang, key, vars)` puros; los tests los importan directo. `site/_headers` — headers de seguridad/CSP para Cloudflare Workers static assets.
- `site/` además: `404.html`, `fonts/` (woff2 OFL propias), `icons/`, `manifest.webmanifest`, `sw.js` (modo offline), `og.png` y favicons.
- `tests/` — suites `node:test` sin dependencias: `imposition`, `page-spec`, `robustness`, `project-store`, `print`, `movil`, `deuda`, `templates`, `text-page`, `i18n`, `pwa`, `csp`, `release-tag`.
- `scripts/release-tag.mjs` — calcula/crea el próximo tag semver desde los Conventional Commits.
- `README.md` — presentación del producto. `docs/README.md` — índice de la documentación: `guia-de-uso.md`, `flujo-de-trabajo.md` (ramas, releases, CI, deploy, previews), `publicacion.md` (seguridad y deploy), `mejoras.md` (backlog) y `capturas/`.
- `odd/tasks/` — documento por feature con Specs/Tasks/Log y evidencia (una línea `L#` por decisión o evidencia); indexados en `docs/README.md`.
- `video/` — fuentes del material de difusión; los renders (`*.mp4`, `*.png`, `*.wav`) están ignorados en git.
- `.github/workflows/` — `ci.yml` (tests + sintaxis del script inline en push/PR), `release.yml` (tag + GitHub Release en push a `main`), `back-merge.yml` (sincroniza `develop` desde `main`).

## Comandos

```bash
node --test tests/*.test.mjs        # suite completa (debe quedar verde)
node scripts/release-tag.mjs --dry-run   # próximo tag sin crear nada
python3 -m http.server -d site 8000 # servir la app (usar http, no file://, para IndexedDB)
```

Chequeo de sintaxis que corre el CI: extraer el `<script type="module">` de `site/index.html` a un `.mjs` y pasarle `node --check`; `site/core.mjs` se chequea directo con `node --check site/core.mjs`. Para verificación de comportamiento usar Chrome headless + CDP (hay patrón en `video/render-demo.mjs`); `video/render-demo.mjs` también sirve de ejemplo de WebSocket nativo de Node 24.

## Reglas de edición

- **Cero dependencias, cero build.** La app es `site/index.html` + `site/core.mjs` (ESM nativo, sin bundler); no agregar frameworks ni llamadas de red. Nada de analytics/CDN/terceros: el diferencial es que las imágenes no salen del dispositivo.
- **Núcleo puro y tests.** La lógica pura vive en `site/core.mjs` y los tests la importan directo (`import … from '../site/core.mjs'`), sin `new Function`. Lo que sigue como texto se valida con regex: `/* sw-config:start/end */` en `site/sw.js` (precache y nombre de caché `taller-libros-vN`), manifest/íconos/links en `tests/pwa.test.mjs` y headers/scripts en `tests/csp.test.mjs`. No renombrar sin actualizar los tests.
- **CSP con hash de script.** `site/_headers` declara `script-src 'sha256-…' 'sha256-…' 'self'`: los hashes son los de los scripts inline de `site/index.html` y `site/404.html` (recalculalos si cambiás cualquiera; `tests/csp.test.mjs` lo exige) y `'self'` habilita importar `core.mjs`/`i18n.mjs` del mismo origen. `style-src` mantiene `'unsafe-inline'` por los atributos `style`. Nada de recursos de terceros: fuentes OFL propias en `site/fonts/`.
- **Una sola fuente de verdad por página.** `pageSpec()` define cajas, colores y tipografía para la vista previa DOM y el PDF canvas. No duplicar constantes de geometría/tipografía en los renderers.
- **Persistencia (IndexedDB `taller-libros`).** Stores `meta` (orden + epígrafes) e `images` (id, name, blob). Toda falla de IndexedDB degrada a memoria sin romper la app. Revocar blob URLs al quitar/vaciar/invalidar.
- **Límites.** Canvas capeado a 16.777.216 px (Safari/iOS) con DPI efectivo informado; inputs numéricos clampeados a `min`/`max`; settings corruptos caen a defaults.
- **Idioma.** UI, docs y notas ODD en español; commits con Conventional Commits en inglés (`feat:`, `fix:`, `docs:`…), imperativo.
- **Tests primero** para lógica pura nueva: helper en un bloque marcado + test que lo extraiga; después implementación.
- **HTML seguro.** Todo dato dinámico que vaya a `innerHTML` (textos, `src`) pasa por `esc()`, que escapa `& < > " '`; los listeners se asignan por propiedad, sin atributos `on*=` inline (`tests/csp.test.mjs` lo verifica).
- **Textos de UI (i18n).** Todo texto visible de la interfaz sale de `t(s.lang, 'clave')` en JS o de atributos `data-i18n*` en el HTML (nada de literales fijos en español en la UI); `site/i18n.mjs` mantiene ES y EN con las mismas claves y `tests/i18n.test.mjs` verifica paridad y que toda clave usada exista. `lang` va en `s` y no se guarda en plantillas.

## Ramas, releases y merges

- `develop` es la rama por defecto e integración; `main` es producción (Única rama que deploya; Cloudflare Pages, production branch `main`, output `site/`).
- **Todo cambio va por PR**: features, docs, CI, hotfixes, releases y back-merges entran por PR con merge commit. No se pushea directo a `main` ni a `develop` (ambas protegidas: PR obligatorio, incluido administradores; sin force-push ni borrado).
- Features y tareas: rama corta (`feature/<nombre>`, o `chore/<nombre>`, `docs/<nombre>`) desde `develop` → PR a `develop` → merge commit. **Solo merge commit**: squash y rebase están deshabilitados en el repo.
- Release: PR `develop` → `main` con merge commit (obligatorio PR en `main`; 0 aprobaciones). El push a `main` dispara `Release`: `scripts/release-tag.mjs` calcula `vX.Y.Z` desde los commits convencionales desde el último tag y publica GitHub Release con notas generadas.
  - Bumps: `feat` → minor; `fix`/`perf`/`hotfix` → patch; `!` o footer `BREAKING CHANGE:` → major; `docs`/`chore`/`style`/`test`/`ci`/`refactor`/`build` → sin release. Gana el mayor. Primer release: desde `0.0.0` (`feat` → `v0.1.0`).
  - Versión manual: Actions → Release → Run workflow desde `main` con input `version` (`gh workflow run release.yml --ref main -f version=1.0.0`).
- Hotfix: rama `hotfix/<nombre>` desde `main`, commits `fix:`/`hotfix:` → PR a `main` (patch automático) → el workflow `Back-merge` abre un PR `main → develop` si hay diferencia de contenido (un release normal no requiere sincronización).
- No pushear directo a `main` ni a `develop`, y nunca force-push: ambas ramas exigen PR (también para administradores).
- Evidencia: cada feature deja su documento en `odd/tasks/<feature>.md` con evidencia de tests/verificación en el Log.

## Publicación

Plan y headers en `docs/publicacion.md`. Deploy automático pendiente (M15): conectar el repo en Cloudflare Pages con production branch `main` y output `site/`.
