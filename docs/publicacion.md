# Publicación y seguridad

Revisión de producción de **Taller de Libros** (`site/index.html`) y plan de publicación recomendado.

## Qué es

`site/index.html` es una app de un solo archivo (≈75 KB): imposición de páginas, tapa, guías, PDF armado en canvas y `window.print()`. Sin build, sin dependencias, sin backend.

## Veredicto

Riesgo bajo. Es 100 % cliente:

- Cero llamadas de red: sin `fetch`/XHR/WebSocket, sin URLs externas, sin CDN ni fuentes remotas.
- Las imágenes viven en memoria (blob URLs): no se suben ni se persisten.
- El único estado guardado es `localStorage['taller-libros']` (preferencias: título, colores, tamaño…).
- Todo lo que entra a `innerHTML` pasa por `esc()`; los epígrafes van por `textContent`.
- No hay auth, base de datos ni cookies → no hace falta banner de cookies.

La única integridad real es el HTML servido: publicar siempre por HTTPS. Con TLS y sin scripts de terceros, el riesgo es mínimo.

## Hallazgos

Ordenados por impacto. Las líneas son las de `site/index.html` a la fecha de esta revisión.

1. **Alto · Deploy — no servir el repo entero.** `video/` (15 MB), `odd/`, `tests/` y `.git` no son parte del sitio. Publicar solo `site/`. *(Resuelto por estructura: `site/` es lo único que se despliega.)*
2. **Alto · Deploy — HTTPS y headers de seguridad.** Sin TLS un MITM inyecta JS y se lleva las imágenes que la persona suelte. Los headers recomendados están en `site/_headers` (Cloudflare Pages los aplica solo): `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options`/`frame-ancestors: none`, `Permissions-Policy`, HSTS y una CSP cerrada (`default-src 'none'`, sin conexiones salientes).
3. **Medio · Código — `localStorage` corrupto rompe la app** (`:348`). `JSON.parse` está a nivel top-level sin `try/catch`: un valor inválido deja todo el script muerto y los controles sin funcionar, sin mensaje.
4. **Medio · Móvil — límite de canvas de Safari/iOS.** A 300 ppp: A4 = 9.1 MP (OK), A3 o 2-up en A3 = 17.4 MP (por encima del tope de Safari iOS ≈16.8 MP) → `toBlob` puede devolver `null` y el error es críptico ("Cannot read properties of null"). Bajar a 150 ppp en Safari/iOS o validar el tamaño antes de dibujar.
5. **Medio · Memoria — libros grandes en el tab.** `preparedOut` guarda por cara el JPEG y además el data URL base64 (+33 %) (`:1179`), y los blob URLs de las imágenes originales nunca se revocan (`:943`). Un libro grande a 300 ppp puede comerse cientos de MB; en celular revienta.
6. **Medio-bajo · UX — archivos descartados en silencio.** `addFiles` filtra `image/*` y `loadImg` resuelve `null` en `onerror` (`:941-945`): un HEIC de iPhone en Chrome o un archivo corrupto desaparece sin aviso.
7. **Medio-bajo · UX — reordenar no funciona en táctil.** El reordenamiento es drag & drop HTML5 (`:915-925`). En celular quedan "Ordenar por nombre" e "Invertir". Además `window.print()` y `download` de blob en iOS Safari son limitados (conviene abrir el PDF y compartir).
8. **Bajo · Prolijidad —** sin favicon, `meta description`/Open Graph ni `<noscript>`; `/favicon.ico` da 404 en los logs.
9. **Bajo · Accesibilidad —** 29 `<label>` y ninguno con `for=`; los lectores de pantalla no asocian campos.
10. **Bajo · Producto — fuentes del sistema.** El PDF usa Didot en Mac y Georgia en Windows/Linux: la vista previa de una máquina y el PDF de otra no coinciden. Si se promete "listo para imprenta", conviene embeber fuentes locales por `@font-face`.
11. **Bajo · Robustez — inputs numéricos sin tope superior.** El `max` del HTML es solo hint y `Math.max(0, …)` no limita arriba (ej. margen 999).
12. **Opcional · CSP más estricta —** hay dos `onclick` inline (`:577-578`); pasarlos a `addEventListener` permitiría CSP con hash en vez de `'unsafe-inline'`.

## Publicación (implementada)

**Publicado en Cloudflare Workers (static assets) + dominio `taller-de-libros.tinku.ar`.** El VPS no aparece en ningún lado: ni en DNS, ni en tráfico, ni en firewall.

- Live: `https://taller-de-libros.tinku.ar` (también `https://taller-de-libros.arias-emanuel.workers.dev`).
- Repo conectado por Git (Workers Builds): production branch `main`, build command vacío, deploy command `npx wrangler deploy`; `wrangler.jsonc` con `assets.directory: ./site` y `previews: {}` (bloque requerido por `wrangler preview`). Cada push a `main` (release) deploya; `site/_headers` se aplica nativo desde el directorio de assets.
- Previews (prueba prerelease de `develop`): en Settings → Build → Branch control, *Enable Preview Builds* activo y Preview command `if [ "$WORKERS_CI_BRANCH" = "develop" ]; then npx wrangler preview; else echo "Preview omitido: $WORKERS_CI_BRANCH"; fi`. Workers Builds no filtra por rama ni por PR destino: el Preview command corre en todo push a una rama ≠ `main`, así que el guard deja que solo `develop` (la cabeza del PR `develop → main`) cree o actualice un Preview; el resto de las ramas termina verde sin crear nada. El estado de las builds de rama no se guarda en `wrangler.jsonc` (vive en Workers Builds, dashboard o Builds API).
- DNS: `taller-de-libros` es un registro explícito en Cloudflare DNS (IPs de Cloudflare) que pisa el wildcard `*.tinku.ar → 167.126.11.180` del VPS solo para ese subdominio; el resto de los subdominios queda intacto.
- Verificado: HTML servido byte-idéntico al `site/index.html` local, headers de `_headers` presentes (HSTS, CSP, nosniff, frame-ancestors, permissions-policy, referrer-policy), `_headers` no se sirve como archivo (404) y smoke de la app en headless Chrome sin errores.
- Resuelto: `http://` redirige con 301 (**Always Use HTTPS** activo en Cloudflare) y `favicon.svg`/`favicon.ico` sirven 200 (M5).
- PWA (M6, `odd/tasks/pwa-offline.md`): `site/manifest.webmanifest`, íconos en `site/icons/` y service worker `site/sw.js` (precache del shell + fuentes + íconos; navegación network-first con fallback offline a `/index.html`; assets cache-first; caché versionada `taller-libros-vN` y `Cache-Control: no-cache` para `/sw.js`). La CSP suma `manifest-src 'self'`, `worker-src 'self'` y `connect-src 'self'` (el SW hereda la CSP y necesita `connect-src` para precachear).
- **No agregar** analytics, ads ni CDN de terceros: el diferencial es "las imágenes no salen del dispositivo".

> Nota histórica: la alternativa Cloudflare Pages (build command vacío + output `site/`) también sirve; el wizard nuevo de Git usa Workers Builds (static assets), que es lo que quedó conectado.

### Alternativa: VPS de Oracle (solo si se quiere todo en infra propia)

- **Caddy** es la vía más simple: `file-server` sirviendo solo `site/`, TLS automático, un binario.
- **EasyPanel**: servicio App con `nginx:alpine` + Dockerfile de dos líneas copiando `site/`, dominio con el TLS de Traefik. Evitar que Nixpacks agregue un runtime de Node que no se usa.
- Gotchas de Oracle: abrir 80/443 en el Security List del VCN **y** en el firewall de la instancia (las imágenes traen iptables/firewalld bloqueando); reservar la IP pública; activar parches automáticos (`unattended-upgrades` / `dnf-automatic`).
- En nginx/Caddy los headers de `site/_headers` hay que replicarlos en la configuración del server.

## Hardening (estado)

Hecho en `odd/tasks/confiabilidad-y-geometria.md` (M1, M2, M3) y `odd/tasks/fidelidad-impresion-y-endurecimiento.md` (M7, M17, M18 y asesorativos):

- [x] Envolver el `JSON.parse` de `localStorage` en `try/catch` con fallback a `{}`.
- [x] Avisar cuando `addFiles` descarta archivos no soportados o corruptos.
- [x] Tope superior en los inputs numéricos (según `min`/`max` del campo).
- [x] Safari/iOS: tope de canvas de 16.777.216 px con reducción automática de ppp informada y error claro.
- [x] Revocar los `URL.createObjectURL` al quitar imágenes y no retener el `dataUrl` (blob URLs para imprimir, revocadas en `invalidate`).
- [x] Persistencia del proyecto en IndexedDB (imágenes, orden y epígrafes).

Pendiente (fuera de esa feature):

- [x] Favicon (SVG/ICO), `meta description`, Open Graph y `<noscript>` (M5).
- [x] `for=`/`id` en los `<label>` (M5).
- [x] (Opcional) fuentes embebidas para que el PDF sea igual en todas las plataformas (M7).
- [x] (Opcional) sacar los `onclick` inline y endurecer la CSP con hash (M18).
