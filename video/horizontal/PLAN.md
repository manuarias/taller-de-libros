# Plan de producción · Video horizontal “Taller de Libros”

## Idea central

**Tema:** “El problema no es imprimir: es armar el libro”.
**Promesa:** mostrar cómo Taller de Libros convierte fotos sueltas en un libro A5 impreso en A4 a doble faz, con la imposición y el orden de armado ya resueltos.

- **Formato:** horizontal 16:9, 1920×1080.
- **Duración objetivo:** 1:30 (90 s). Techo: 1:45.
- **Estilo:** taller editorial / imprenta casera, con la paleta clara de la app: papel `#f2ece0`, tinta `#1c1915`, rojo `#d2452b`, azul `#2c4a7a`, línea `#cfc5b3`.
- **Recursos visuales:** UI recreada de la app, diagramas animados de imposición (Cara A / Cara B, pliegue, giro, anidado), tipografía cinética.
- **Sin filmación real por defecto:** no hay B-roll de papel filmado por cámara; si querés papel real, lo grabás vos y lo integro. Todo lo demás se genera por código (HTML/CSS/JS + Chrome headless + ffmpeg).
- **Voz:** la graba el usuario. La animática usa una voz sintética de referencia solo para validar tiempos.
- **Música y SFX:** pista original sintetizada por código (sin problemas de licencia), con opción de reemplazar la música por una pista elegida por el usuario.

## Estructura y duración

| # | Parte | Tiempo | Duración | Objetivo |
|---|---|---|---:|---|
| 1 | Hook | 0:00–0:06 | 6 s | “Tus fotos. Un libro A5. Una impresora A4. ¿Cómo lo imprimís sin perder el orden?” |
| 2 | El problema | 0:06–0:19 | 13 s | Desperdicio de papel, dudas de doble faz y páginas desordenadas. Frase eje: “El problema no es la foto: es la imposición”. |
| 3 | Presentación de la app | 0:19–0:30 | 11 s | Aparece Taller de Libros y su promesa: PDF listo para imprimir con imposición y armado resueltos. |
| 4 | Demo: fotos y diseño | 0:30–0:50 | 20 s | Carga/orden, aviso de baja resolución, A5 en A4, márgenes/sangrado, layouts de 1/2/4/6, encuadre, epígrafes, tapa, portadilla y números de página. |
| 5 | Demo: la imposición | 0:50–1:06 | 16 s | Cuadernillo vs. Cortar y apilar; Cara A/Cara B; mapa de páginas; 100 % tamaño real; “Preparar libro”. |
| 6 | Prueba: imprimir y armar | 1:06–1:22 | 16 s | Guía hoja por hoja: botones por cara, giro de la hoja, doblez/anidado o corte/apilado. |
| 7 | Cierre | 1:22–1:30 | 8 s | Recapitulación, marca y llamada a la acción. |

## Fases y entregables

| Fase | Hace | Entrega | Estado |
|---|---|---|---|
| 0 | Acordar plan, formato, tono y estructura | Este documento + `odd/tasks/video-horizontal-a5-a4.md` | Hecho |
| 1 | Guion técnico con tiempos, voz y pantalla | `guion-tecnico.md` | En curso |
| 2 | Storyboard 16:9 de 8 frames clave | `storyboard/` + contact sheet | En curso |
| 3 | Animática de 90 s con voz sintética de referencia | `animatica/animatica-v0.mp4` | Pendiente |
| 4 | Aprobación del guion/animática + grabación de voz real | Audio del usuario (WAV/M4A) | Espera al usuario |
| 5 | Escena final 1920×1080 sincronizada a la voz real | `demo-horizontal.mp4` | Pendiente |
| 6 | Música original, SFX y mezcla (ducking, EQ, niveles) | Pista + video con audio | Pendiente |
| 7 | Render final, QA de frames y entrega | MP4 final + póster | Pendiente |

## Decisiones abiertas para el usuario

1. **Título y miniatura:** opciones provisionales:
   - “Tu libro A5 en una A4 (sin perder el orden)”
   - “Cómo imprimir un libro A5 en A4 a doble faz”
   - “A5 en A4: el cuaderno que se arma en orden”
2. **CTA final:** ¿va URL de la app publicada, un usuario/repo, o solo la marca “Taller de Libros”?
3. **Voz real:** grabar cuando esté aprobado el guion. Formato ideal: WAV 48 kHz mono o estéreo; M4A también sirve.
4. **B-roll de papel real:** opcional; si no, se resuelve con mockups animados.
5. **Música:** por defecto original sintetizada; si preferís una pista propia/royalty-free, la pasás y la mezclo.

## Costo estimado (para decidir alcance)

- Trabajo de modelo estimado: **150k–300k tokens** en una sesión nueva; puede bajar a ~80–150k reutilizando el pipeline y aprobando primero la animática.
- Render local: sin tokens. 90 s a 1080p/30 fps = 2.700 frames, ~10–20 min de captura/encode y unos GB temporales de disco que se limpian.
- El proveedor actual de esta sesión es `opencode-go` (`deepseek-v4.1-flash`); el saldo/cuota del plan se ve en el panel del usuario.

## Criterios de aceptación

- Duración final 90 s (±2 s) y relación 16:9 (1920×1080).
- Se entienden las tres ideas: qué problema resuelve, qué funcionalidades tiene y cómo se imprime/arma sin perder el orden.
- Paleta clara de la app, legible en pantalla grande y en móvil horizontal.
- Voz sincronizada, música por debajo de la voz y SFX que no compitan con la locución.
- MP4 H.264 reproducible en YouTube (audio AAC, faststart).
- Todos los textos en pantalla verificados contra la app real; sin controles o funciones inventadas.
