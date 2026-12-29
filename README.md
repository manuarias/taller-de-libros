# Taller de Libros

Herramienta web para armar un libro listo para imprenta desde imágenes. Cargás las fotos o ilustraciones, definís tamaño de página, márgenes, sangrado, tapa y armado de hojas, y la app genera el PDF para imprimir —en casa o en imprenta— junto con la guía de armado.

Funciona entera en el navegador: no hay backend, no hay cuentas y las imágenes no salen del dispositivo.

[**Usarla online**](https://taller-de-libros.tinku.ar)

![Vista previa de las páginas del libro con la tapa y una portadilla](docs/capturas/vista-previa.png)

## Cómo surgió

Surgió para cerrar un proyecto anual de una Licenciatura en Psicopedagogía con sus pacientes. En ese proyecto, varios de ellos escribieron sus primeros cuentos: textos cortos, de 4 a 8 carillas. La idea era que el resultado pareciera un libro de verdad, para mejorar la presentación y la experiencia de las niñas y niños. Con esta herramienta pudieron diseñar los libros e imprimirlos en casa, con impresoras hogareñas, de forma simple y rápida.

## Qué hace

- **Imposición**: páginas A5, A4, Carta, Trade 6×9 o cuadradas, impresas en papel A4, Carta, Oficio o A3.
- **Armado de hojas**: una página por hoja, cuadernillo (doblar y abrochar, 2 por cara) o cortar y apilar (2 por cara).
- **Contenido**: imágenes a sangre o 1, 2, 4 o 6 por página; encuadre «imagen entera» o «recortar y llenar»; espacio entre fotos; fondo de página; epígrafes editables; números de página; guías de corte y margen; página de dedicatoria o texto libre multilínea.
- **Tapa y portadilla**: tapa y contratapa con foto a sangre, enmarcada o **banda** de color; posición del texto (arriba, centro o abajo), alineación y tamaño del título; primera imagen como tapa; título, subtítulo, autor/a, tipografía y color; portadilla interior, dedicatoria y guardas.
- **Plantillas**: guardá la configuración de formato, diseño, tapa e impresión con un nombre y reutilizala en otros libros (no guarda textos ni zoom).
- **Impresión**: PDF a 300 ppp (imprenta) o 150 ppp (liviano); destino «mi impresora» (margen mínimo, papel y marcas de corte) o «imprenta» (sangrado); vista **Hojas para imprimir** con las caras frente/dorso y la guía de armado paso a paso.
- **Privacidad**: las imágenes nunca salen del navegador. El proyecto (imágenes, orden y epígrafes) se guarda localmente en IndexedDB.
- **Sin conexión**: es instalable como app (PWA) y, después de la primera carga, funciona offline con las fuentes incluidas en el sitio.
- **Idioma**: español o inglés con selector en el panel; se guarda con la configuración y los textos que cargás no se traducen.

## Qué no hace

- No edita fotos (recortes, color, retoque): eso se hace antes de cargarlas.
- No genera PDF/X ni CMYK: el PDF es RGB, pensado para impresoras hogareñas o imprentas que acepten RGB.
- No tiene backend, cuentas, nube ni sincronización entre dispositivos.
- La interfaz está en español e inglés; la página 404 y el manifest quedan solo en español.

## Cómo levantarla

No hay build ni dependencias. La app publicada está en [taller-de-libros.tinku.ar](https://taller-de-libros.tinku.ar).

Para correrla local:

```bash
python3 -m http.server -d site 8000
# abrir http://localhost:8000
```

Usá `http://localhost`, no `file://`: el guardado del proyecto (IndexedDB) y el modo offline (service worker) necesitan un origen HTTP.

## Cómo usarla

1. **Imágenes**: soltá o elegí JPG, PNG o WebP (varias a la vez). Ordená con *Ordenar por nombre*, *Invertir*, los botones ↑/↓ de cada miniatura o arrastrando en escritorio. Lo que no se pueda cargar se avisa.
2. **Formato**: tamaño de página, orientación, márgenes, sangrado y si se completa a múltiplo de 4 páginas.
3. **Diseño interior**: imágenes por página, encuadre, espacio entre fotos, fondo, epígrafes, números de página y guías.
4. **Tapa y portadilla**: estilo (a sangre, enmarcada o banda), posición y alineación del texto, tamaño del título, tapa y contratapa, título, subtítulo, autor/a, dedicatoria, tipografía, color, portadilla interior y guardas.
5. **Imprimir**: destino (mi impresora o imprenta), armado de hojas y calidad; *Preparar libro* genera el PDF y habilita *Guardar PDF* / *Imprimir*. La pestaña **Hojas para imprimir** muestra cada hoja con sus caras y el orden de armado.

La sección **Plantillas** (arriba del panel) guarda la configuración de formato, diseño, tapa e impresión con un nombre y la aplica a otros libros; no guarda los textos ni el zoom.

La guía completa está en [docs/guia-de-uso.md](docs/guia-de-uso.md).

| Hojas para imprimir | En el celular |
| --- | --- |
| ![Vista de hojas para imprimir con las caras frente y dorso](docs/capturas/hojas-para-imprimir.png) | ![Vista móvil con la vista previa del libro](docs/capturas/movil.png) |

## Estructura del repositorio

- `site/` — lo que se publica: `index.html` (la app), `core.mjs` (núcleo puro: geometría, imposición, PDF, plantillas) e `i18n.mjs` (diccionarios ES/EN), `404.html`, fuentes OFL propias en `fonts/`, íconos, `manifest.webmanifest`, `sw.js` (modo offline), `_headers` (CSP y headers de seguridad) y `og.png`.
- `tests/` — pruebas con `node:test`, sin dependencias.
- `docs/` — documentación: [índice completo](docs/README.md).
- `odd/tasks/` — decisiones y evidencia por feature.
- `scripts/` — `release-tag.mjs` (cálculo de versión).
- `video/` — fuentes del material de difusión.

## Documentación

- [Índice de la documentación](docs/README.md)
- [Guía de uso](docs/guia-de-uso.md)
- [Flujo de trabajo, ramas, releases y deploy](docs/flujo-de-trabajo.md)
- [Publicación y seguridad](docs/publicacion.md)
- [Backlog y estado](docs/mejoras.md)

## Licencia y créditos

El código (`site/`, `tests/`) está bajo licencia MIT — ver [LICENSE](LICENSE). La documentación, las notas ODD y el material de video quedan fuera de esa licencia.

Hecho por **tinku**.
