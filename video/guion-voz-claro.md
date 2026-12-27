# Guion de voz · demo “A5 → A4” (7,2 s)

Video: `video/demo-a5-a4-claro.mp4` · 1080×1920 · 30 fps · 7,2 s
Ritmo: short publicitario, ~4 palabras por segundo. Empezar a hablar en 0,15 s.

## Versión principal (28 palabras)

| Tiempo | Voz en off | En pantalla |
|---|---|---|
| 0,00–1,20 | **A5 en A4, doble faz.** | Entra la app; “A5 → A4” |
| 1,20–2,45 | **Cuadernillo: dos páginas por cara.** | Clic en Cuadernillo; la hoja se abre en 2 páginas |
| 2,45–3,65 | **Cien por ciento, tamaño real.** | “100 % TAMAÑO REAL”; corchetes en la hoja |
| 3,65–5,05 | **Girala de izquierda a derecha.** | “GIRÁ LA HOJA”; clic en Cara A y flecha de giro |
| 5,05–6,15 | **Guía hoja por hoja.** | Clic en Cara B; se completan los OK |
| 6,15–7,20 | **Listo para imprimir.** | “LISTO PARA IMPRIMIR” y checklist completo |

### Marcas de énfasis
- “**A5** en A4, **doble faz**.”
- “Cuadernillo: **dos páginas por cara**.”
- “**Cien por ciento**, tamaño real.”
- “**Girala** de izquierda a derecha.”
- “**Listo para imprimir**.”

## Variante más explicativa (30 palabras, un poco más rápida)

| Tiempo | Voz en off |
|---|---|
| 0,00–1,35 | Tu libro es A5; lo imprimís en A4. |
| 1,35–2,65 | Dos páginas por cara. |
| 2,65–3,85 | Tamaño real, sin escalar. |
| 3,85–5,20 | Doble faz: girala de izquierda a derecha. |
| 5,20–6,20 | Hoja por hoja. |
| 6,20–7,20 | Listo para imprimir. |

## Cómo grabarlo
- Grabá una toma de corrido, tono cercano y entusiasta, sin arrastrar las palabras.
- Micrófono a un palmo, ligeramente de costado; evitá golpes de aire en las “p”.
- Entrada de voz suave: nada de música fuerte; si ponés base, que quede por debajo de la voz.
- Audio recomendado: WAV 48 kHz o M4A; normalizá a roughly −14 LUFS para redes.
- Si una línea no entra, acortá la pausa pero no agregues palabras: el video está cortado a 7,2 s.
- Efectos opcionales para sumar al audio: clic seco en 1,06 s, whoosh en 3,98 s, chime en 5,10 s y golpe suave en 6,15 s.

## Para pegar la voz al video
Cuando tengas el audio (`voz.wav` o `voz.m4a`):

```bash
ffmpeg -i video/demo-a5-a4-claro.mp4 -i voz.m4a \
  -c:v copy -c:a aac -b:a 192k -shortest \
  video/demo-a5-a4-claro-con-voz.mp4
```
