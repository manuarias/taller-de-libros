# Documentación

Índice de la documentación de Taller de Libros. La presentación del producto está en el [README principal](../README.md).

## Producto

- [Guía de uso](guia-de-uso.md) — paso a paso de la app: imágenes, formato, diseño interior, tapa, PDF, impresión en casa o imprenta, modo offline y persistencia.
- [Capturas](capturas/) — imágenes usadas en el README y la guía: `vista-previa.png`, `hojas-para-imprimir.png`, `movil.png`.

## Desarrollo

- [Flujo de trabajo](flujo-de-trabajo.md) — ramas, PRs, Conventional Commits, releases, hotfix, back-merge, CI, deploy y previews.
- [Publicación y seguridad](publicacion.md) — revisión de seguridad, headers/CSP, deploy en Cloudflare Workers y estado del hardening.
- [Backlog y estado](mejoras.md) — mejoras hechas y candidatas (producto, infraestructura y estructura del código).
- [Guía para agentes](../AGENTS.md) — reglas de edición, comandos y marcadores que extraen los tests.

## Seguimiento de features (ODD)

Cada feature deja su documento con Specs, Tasks y Log de decisiones y evidencia:

| Documento | Feature |
| --- | --- |
| [a5-a4-imposition.md](../odd/tasks/a5-a4-imposition.md) | Imposición A5→A4, guía de armado y doble faz manual. |
| [confiabilidad-y-geometria.md](../odd/tasks/confiabilidad-y-geometria.md) | Persistencia IndexedDB, robustez/Safari, geometría única (`pageSpec`), CI y licencia. |
| [video-horizontal-a5-a4.md](../odd/tasks/video-horizontal-a5-a4.md) | Video horizontal de presentación (fuentes y plan). |
| [movil-tactil-y-privacidad.md](../odd/tasks/movil-tactil-y-privacidad.md) | M4 y M8: reordenar en táctil, vista previa móvil y línea de privacidad. |
| [fidelidad-impresion-y-endurecimiento.md](../odd/tasks/fidelidad-impresion-y-endurecimiento.md) | M7, M17, M18 y asesorativos: fuentes embebidas, metadata del PDF, tests, CSP con hash. |
| [pwa-offline.md](../odd/tasks/pwa-offline.md) | M6: manifest, íconos y service worker offline. |
| [readme-y-documentacion.md](../odd/tasks/readme-y-documentacion.md) | M19: README de presentación y esta documentación ordenada. |
| [vista-previa-movil-panel.md](../odd/tasks/vista-previa-movil-panel.md) | M20: vista previa como panel lateral en móvil, con Páginas/Hojas y zoom dentro del panel. |

## Video

- [Guion de voz (demo claro)](../video/guion-voz-claro.md)
- [Plan del video horizontal](../video/horizontal/PLAN.md)
- [Guion técnico horizontal](../video/horizontal/guion-tecnico.md)
