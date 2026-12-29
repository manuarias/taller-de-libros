# Flujo de trabajo

Cómo se trabaja, se prueba y se publica en este repositorio. Los comandos locales están en la [guía para agentes](../AGENTS.md) y en el [README](../README.md).

## Ramas (gitflow simplificado)

- `main` — producción. Es la única rama que deploya. Solo recibe releases desde `develop` o `hotfix/*`; cada release se etiqueta (`vX.Y.Z`).
- `develop` — integración. Rama por defecto del repo; recibe features y hotfixes.
- `feature/<nombre>`, `chore/<nombre>`, `docs/<nombre>`, `fix/<nombre>` — una tarea o feature: sale de `develop` y vuelve por PR con merge commit.
- `hotfix/<nombre>` — urgencia en producción: sale de `main`, se mergea a `main` y el back-merge lo devuelve a `develop`.

**Todo cambio entra por PR**: `main` y `develop` exigen PR (también para administradores), no aceptan push directo, no permiten force-push ni borrado. Solo se mergea con **merge commit**: squash y rebase están deshabilitados, así `main` y `develop` conservan los commits convencionales que alimentan el cálculo de versión.

## Commits y versiones

Los mensajes siguen Conventional Commits, en inglés e imperativo (`feat: add ...`, `fix: ...`, `docs: ...`). Los tags siguen SemVer con prefijo `v`: `vMAJOR.MINOR.PATCH`. El número se calcula desde el último tag según los commits:

| Commit (header o footer) | Bump | Ejemplo desde `v0.2.1` |
| --- | --- | --- |
| `feat:`, `feat(scope):` | minor | `v0.3.0` |
| `fix:`, `perf:`, `hotfix:` | patch | `v0.2.2` |
| `tipo!:`, o footer `BREAKING CHANGE:` | major | `v1.0.0` |
| `docs:`, `chore:`, `style:`, `test:`, `ci:`, `refactor:`, `build:` | sin release | — |

Si hay varios commits, gana el bump más alto (major > minor > patch). En el primer release se parte de `0.0.0`.

Para ver el próximo tag sin crear nada: `node scripts/release-tag.mjs --dry-run`.

### Generar un major (`vX+1.0.0`)

1. **Automático**: marcá el cambio incompatible con `!` en el header (`feat!: cambiar el formato del PDF`) o con un footer `BREAKING CHANGE: ...` en el cuerpo.
2. **Manual**: Actions → Release → *Run workflow* desde `main` con `version` = `1.0.0` (o `gh workflow run release.yml --ref main -f version=1.0.0`).

## Flujo de un release

Ejemplo con `v0.3.0`:

1. Integrar features en `develop` por PR (el CI corre en cada PR).
2. Abrir el PR de release `develop` → `main` (obligatorio; el título es libre, p. ej. `release: v0.3.0`).
3. Mergearlo con merge commit.
4. El merge actualiza `main` → corre el workflow `Release`: `node scripts/release-tag.mjs` lee los commits desde el último tag, calcula la versión, crea y pushea el tag y publica el GitHub Release con notas generadas.
5. Verificar: `gh run list --workflow Release --limit 1`, `gh release view vX.Y.Z`, `git fetch --tags`.
6. El workflow `Back-merge main into develop` solo abre un PR si `main` tiene cambios de contenido que `develop` no tiene; un merge de release puro no necesita sincronización.

## Sincronización automática `main` → `develop`

Cada push a `main` dispara `Back-merge main into develop`:

- Si `develop` ya contiene `main`: no hace nada.
- Si `main` y `develop` tienen el mismo contenido (merge de release normal): no hace nada.
- Si `main` tiene cambios de contenido que `develop` no tiene (típico de un hotfix): abre o reutiliza un PR `main` → `develop` titulado `chore: back-merge main into develop` para mergear con merge commit. No pushea directo porque `develop` exige PR. El PR creado por el bot no relanza CI por sí mismo (los eventos con `GITHUB_TOKEN` no disparan workflows); su contenido ya pasó por CI en el PR a `main`.

## Hotfix

Un hotfix siempre genera un patch (`vX.Y.Z` → `vX.Y.(Z+1)`):

1. `git checkout main && git pull && git checkout -b hotfix/<nombre>`.
2. Arreglar y commitear con `fix: ...` o `hotfix: ...`.
3. PR `hotfix/<nombre>` → `main` con merge commit. El workflow `Release` crea el patch.
4. Devolver el arreglo a `develop`: lo hace el back-merge; o a mano, `git checkout -b backport/<nombre> develop && git merge main` y PR a `develop`.

## CI y pruebas

`.github/workflows/ci.yml` corre en cada push y PR:

- `node --test tests/*.test.mjs` — suite completa, sin dependencias.
- Chequeo de sintaxis de `site/core.mjs` (`node --check site/core.mjs`) y del script inline de `site/index.html` (extraer el `<script type="module">` a un `.mjs` y pasarle `node --check`).

Los tests son `node:test`. La lógica pura (geometría, page-spec, imposición, modelo de impresión, PDF, settings, plantillas, helpers) vive en `site/core.mjs` y los tests la importan directo (`import … from '../site/core.mjs'`). Lo que sigue como texto se valida con regex: `/* sw-config:start/end */` en `site/sw.js`, manifest/íconos/links del sitio y `_headers`/scripts. Si cambia la lista de precache de `sw.js`, hay que subir el nombre de caché (`taller-libros-vN`) para invalidar la anterior.

Verificación de comportamiento cuando hace falta: Chrome headless por CDP (patrón en `video/render-demo.mjs`), por ejemplo para offline/service worker, PDF o CSP. Para pruebas que usan IndexedDB o service worker, servir el sitio por HTTP (`python3 -m http.server -d site 8000`), no `file://` (el server sirve `.mjs` como `text/javascript`).

**CSP y hash del script**: `site/_headers` declara `script-src 'sha256-…' 'sha256-…' 'self'`: los hashes son los de los scripts inline de `site/index.html` y `site/404.html` (cualquier cambio en cualquiera exige recalcular su hash y actualizarlo en `_headers`; `tests/csp.test.mjs` lo verifica) y `'self'` es necesario para importar `core.mjs`/`i18n.mjs` del mismo origen. Las fuentes son propias (OFL, en `site/fonts/`) y no se permiten recursos de terceros.

## Deploy y previews (Cloudflare Workers)

- La app se publica con **Cloudflare Workers static assets** conectado por Git al repo (production branch `main`, assets `./site` vía `wrangler.jsonc`). Cada push a `main` (release) deploya; `site/_headers` se aplica nativo desde el directorio de assets.
- `wrangler.jsonc` declara `"previews": {}` (bloque requerido por `npx wrangler preview`) y `not_found_handling: "404-page"` para servir `site/404.html`.
- **Previews (prueba prerelease)**: en Cloudflare → Worker `taller-de-libros` → Settings → Build → Branch control, *Enable Preview Builds* y **Preview command** con guard por rama:

  ```sh
  if [ "$WORKERS_CI_BRANCH" = "develop" ]; then npx wrangler preview; else echo "Preview omitido: $WORKERS_CI_BRANCH"; fi
  ```

  Workers Builds no filtra por rama ni por PR destino: el Preview command corre en todo push a una rama ≠ `main`. El guard hace que solo `develop` (la cabeza del PR `develop → main`) cree o actualice un Preview; el resto de las ramas termina verde sin crear nada. El estado de las builds de rama vive en Workers Builds (dashboard o Builds API), no en `wrangler.jsonc`.
- Para probar el build sin publicar: `npx wrangler deploy --dry-run`.

Detalles de seguridad y estado del deploy en [publicacion.md](publicacion.md).

## Features y documentación (ODD)

- Cada feature deja un documento en `odd/tasks/<nombre>.md` con **Specs** (pedido textual y criterios), **Tasks** y **Log** (decisiones y evidencia: commits, tests, verificaciones). El índice está en [docs/README.md](README.md).
- Las decisiones de producto pendientes y la deuda técnica se anotan en [mejoras.md](mejoras.md).
- Al agregar una opción, comando o mensaje, se actualiza la documentación que lo describe ([guía de uso](guia-de-uso.md), [README](../README.md)).
