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

## Plan de publicación recomendado (costo cero)

**Cloudflare Pages (plan Free) + subdominio de `tinku.ar`.** El VPS no aparece en ningún lado: ni en DNS, ni en tráfico, ni en firewall.

- Free: tráfico y requests ilimitados para estáticos, 500 builds/mes (Direct Upload no es build), hasta 20.000 archivos y 25 MiB por archivo, dominio propio con TLS automático, sin tarjeta.
- **Pasos (deploy automático conectado al repo público, M15)**
  1. Pages → *Create project* → *Connect to Git* → repo `manuarias/taller-de-libros` → build command vacío, output directory `site/` (incluye `index.html` y `_headers`). Cada push a `main` deploya. Alternativa manual: *Direct Upload* de la carpeta `site/`.
  2. Pages → *Custom domains* → agregar `libros.tinku.ar` (o el subdominio que se prefiera).
  3. DNS:
     - Si `tinku.ar` está en Cloudflare: Pages crea el CNAME y el certificado solo.
     - Si está en otro proveedor: no migrar nameservers; agregar **un CNAME** `libros` → `<proyecto>.pages.dev`. Los otros subdominios (los del VPS) quedan intactos.
  4. Verificar: `dig +short libros.tinku.ar` → IPs de Cloudflare (o CNAME a `pages.dev`), nunca la IP de Oracle.
- El proyecto también queda accesible en `<proyecto>.pages.dev` (no se puede apagar fácilmente en Free; inofensivo: es la misma app pública).
- **No agregar** analytics, ads ni CDN de terceros: el diferencial es "las imágenes no salen del dispositivo".

### Alternativa: VPS de Oracle (solo si se quiere todo en infra propia)

- **Caddy** es la vía más simple: `file-server` sirviendo solo `site/`, TLS automático, un binario.
- **EasyPanel**: servicio App con `nginx:alpine` + Dockerfile de dos líneas copiando `site/`, dominio con el TLS de Traefik. Evitar que Nixpacks agregue un runtime de Node que no se usa.
- Gotchas de Oracle: abrir 80/443 en el Security List del VCN **y** en el firewall de la instancia (las imágenes traen iptables/firewalld bloqueando); reservar la IP pública; activar parches automáticos (`unattended-upgrades` / `dnf-automatic`).
- En nginx/Caddy los headers de `site/_headers` hay que replicarlos en la configuración del server.

## Hardening (estado)

Hecho en `odd/tasks/confiabilidad-y-geometria.md` (M1, M2, M3):

- [x] Envolver el `JSON.parse` de `localStorage` en `try/catch` con fallback a `{}`.
- [x] Avisar cuando `addFiles` descarta archivos no soportados o corruptos.
- [x] Tope superior en los inputs numéricos (según `min`/`max` del campo).
- [x] Safari/iOS: tope de canvas de 16.777.216 px con reducción automática de ppp informada y error claro.
- [x] Revocar los `URL.createObjectURL` al quitar imágenes y no retener el `dataUrl` (blob URLs para imprimir, revocadas en `invalidate`).
- [x] Persistencia del proyecto en IndexedDB (imágenes, orden y epígrafes).

Pendiente (fuera de esa feature):

- [ ] Favicon (SVG inline), `meta description`, Open Graph y `<noscript>` (M5).
- [ ] `for=`/`id` en los `<label>` (M5).
- [ ] (Opcional) fuentes embebidas para que el PDF sea igual en todas las plataformas (M7).
- [ ] (Opcional) sacar los `onclick` inline y endurecer la CSP con hash (M18).
