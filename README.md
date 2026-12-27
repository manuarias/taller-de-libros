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

**Todo cambio entra por PR**: `main` y `develop` exigen PR (también para administradores) y no aceptan push directo. Todos los PR se mergean con **merge commit**: en el repo están deshabilitados squash y rebase, así `main` y `develop` conservan los commits convencionales que alimentan el cálculo de versión.

### Nomenclatura de versiones

Los tags siguen SemVer con prefijo `v`: `vMAJOR.MINOR.PATCH` (ej. `v0.1.0`, `v1.2.4`). El número se calcula solo a partir de los Conventional Commits desde el último tag:

| Commit (header o footer) | Bump | Ejemplo desde `v0.2.1` |
| --- | --- | --- |
| `feat:`, `feat(scope):` | minor | `v0.3.0` |
| `fix:`, `perf:`, `hotfix:` | patch | `v0.2.2` |
| `tipo!:`, o footer `BREAKING CHANGE:` | major | `v1.0.0` |
| `docs:`, `chore:`, `style:`, `test:`, `ci:`, `refactor:`, `build:` | sin release | — |

Si hay varios commits, gana el bump más alto (major > minor > patch). En el primer release (sin tags previos) se parte de `0.0.0`: `feat` → `v0.1.0`, `fix`/`hotfix` → `v0.0.1`, breaking → `v1.0.0`.

### Flujo de un release (ejemplo: `v0.3.0`)

1. Integrar features en `develop` por PR (el CI corre en cada PR).
2. Abrir el PR de release `develop` → `main` (obligatorio; el título es libre, p. ej. `release: v0.3.0`):

   ```bash
   gh pr create --base main --head develop --title "release: v0.3.0" --body "..."
   ```

3. Mergearlo con merge commit:

   ```bash
   gh pr merge <N> --merge
   ```

4. Ese merge actualiza `main` → corre el workflow `Release`: `node scripts/release-tag.mjs` lee los commits desde el último tag, calcula la versión, crea y pushea el tag `v0.3.0` y publica el GitHub Release con notas generadas.
5. Verificar: `gh run list --workflow Release --limit 1`, `gh release view v0.3.0`, `git fetch --tags`.
6. El workflow `Back-merge main into develop` solo abre un PR si `main` tiene cambios de contenido que `develop` no tiene (ver más abajo); un merge de release puro no necesita sincronización.

Con Cloudflare Pages conectado (production branch `main`, output `site/`), el paso 4 también deploya.

### Sincronización automática `main` → `develop`

Cada push a `main` dispara el workflow `Back-merge main into develop`:

- Si `develop` ya contiene `main`: no hace nada.
- Si `main` y `develop` tienen el mismo contenido (merge de release normal): no hace nada; no hay cambios que sincronizar (la diferencia de historia no afecta el próximo release).
- Si `main` tiene cambios de contenido que `develop` no tiene (típico de un hotfix): abre (o reutiliza) un PR `main` → `develop` titulado `chore: back-merge main into develop` para mergear con merge commit. No pushea directo porque `develop` exige PR; si hay conflicto con trabajo nuevo en `develop`, se resuelve ahí.

El PR de back-merge creado por el bot no dispara CI por sí mismo (los eventos creados con `GITHUB_TOKEN` no relanzan workflows); su contenido ya pasó por CI en el PR a `main`.

### Hotfix (patch automático)

Un hotfix siempre genera un **patch** (`vX.Y.Z` → `vX.Y.(Z+1)`):

1. `git checkout main && git pull && git checkout -b hotfix/<nombre>`.
2. Arreglar y commitear con `fix: ...` o `hotfix: ...`.
3. PR `hotfix/<nombre>` → `main` y merge con merge commit. El workflow `Release` detecta el commit y crea el patch (ej. `v0.2.1` → `v0.2.2`).
4. Devolver el arreglo a `develop`: lo hace el workflow de back-merge (como el contenido difiere de `develop`, abre un PR `main` → `develop`; mergealo con merge commit). Manual: `git checkout -b backport/<nombre> develop && git merge main && git push -u origin backport/<nombre>` y PR a `develop`.

### Versión manual

Para fijar un número puntual, corré el workflow a mano **desde `main`**:

- UI: Actions → **Release** → *Run workflow* → branch **`main`** (desde `develop` se saltea) → input `version` sin `v` (ej. `0.4.0`) → *Run workflow*.
- CLI: `gh workflow run release.yml --ref main -f version=0.4.0`.

Crea el tag `v0.4.0` y su Release aunque no haya `feat`/`fix` nuevos; si el tag ya existe no hace nada. Para probar el cálculo local sin crear nada: `node scripts/release-tag.mjs --dry-run` (o `--dry-run --version 1.0.0`).

### Generar un major (`vX+1.0.0`)

Dos caminos:

1. **Automático con breaking change**: marcá el cambio incompatible con `!` en el header (`feat!: cambiar el formato del PDF`) o con un footer `BREAKING CHANGE: ...` en el cuerpo del commit. El cálculo ve `major` y desde `v0.3.0` saca `v1.0.0` (gana sobre `feat`/`fix`).

   ```
   feat!: cambiar el formato del proyecto guardado

   BREAKING CHANGE: los proyectos guardados con la versión anterior ya no se restauran.
   ```

2. **Manual**: Actions → Release → Run workflow desde `main` con `version` = `1.0.0` (o `gh workflow run release.yml --ref main -f version=1.0.0`), sin marcar breaking en los commits.

El `!` y el footer `BREAKING CHANGE:` se detectan en cualquier tipo (`feat!`, `fix!`, etc.).

## Publicación

Live: https://taller-de-libros.tinku.ar — Cloudflare Workers static assets conectado por Git (production branch `main`, assets en `./site` vía `wrangler.jsonc`); cada release deploya solo y `site/_headers` se aplica nativo. Detalles en `docs/publicacion.md`.

## Licencia

El código (`site/`, `tests/`) está bajo licencia MIT — ver `LICENSE`.
La documentación (`docs/`, `README.md`), las notas ODD (`odd/`) y el material de video (`video/`) quedan fuera de esa licencia: son contenido del autor.

## Estado

Ver `odd/tasks/`.
