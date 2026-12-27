# Video horizontal de presentación · Taller de Libros

Demuestra el problema y las funcionalidades de la app en un video horizontal 16:9 de ~90 s, con foco en la imposición A5 en A4 y el armado sin perder el orden.

## Specs

- S1: "che y si armar un video en horizontal (como los videos de youtube).
ojetivo: Mostrar las funcionalidades de la app y que problema resuelve. en parte a modo de Demo / presentación.

Para explorar:
Como planearias este video, dame una idea (tema o ideas, no script completo) del script, que paertes tendría el video y cuanto podría durar."
- S2: "ok, me gusta la idea. 
Vamos por ahí. Pero antes de avanzar:
- El video sería enteramente generado por vos, tenes capacidad para hacer eso?
- Que costo a nivel de token y de mi sub de opencode-go tendría?
- la grabación de la voz la haría yo, me falta una musica quizás de fondo? o quizás algunos efectos sonoros? esa pista vos la podes hacer?

Seguimos explorando, no ejecutando nada aun"
- S3: "me encanta el plan.
baja esto a un plan que vos y yo podamos seguir. y comencemos."

## Tasks

- T1 · S1, S3 · inline · ya: Plan de producción y guion técnico de 90 s con voz y pantalla.
- T2 · S1, S3 · inline · ya: Storyboard 16:9 de 8 frames clave + contact sheet.
- T3 · S1, S3 · inline · ya: Animática de 90 s con voz sintética de referencia para validar ritmo.
- T4 · S2, S3 · blocked (usuario) · —: Aprobar guion/animática y grabar voz real.
- T5 · S1 · inline · —: Escena final 1920×1080 sincronizada a la voz real.
- T6 · S2 · inline · —: Música original y SFX + mezcla con voz.
- T7 · S1, S2, S3 · inline · —: Render final, QA y entrega del MP4.

## Log

- L1: "che y si armar un video en horizontal (como los videos de youtube).
ojetivo: Mostrar las funcionalidades de la app y que problema resuelve. en parte a modo de Demo / presentación.

Para explorar:
Como planearias este video, dame una idea (tema o ideas, no script completo) del script, que paertes tendría el video y cuanto podría durar."
- L2: "ok, me gusta la idea. 
Vamos por ahí. Pero antes de avanzar:
- El video sería enteramente generado por vos, tenes capacidad para hacer eso?
- Que costo a nivel de token y de mi sub de opencode-go tendría?
- la grabación de la voz la haría yo, me falta una musica quizás de fondo? o quizás algunos efectos sonoros? esa pista vos la podes hacer?

Seguimos explorando, no ejecutando nada aun"
- L3: "me encanta el plan.
baja esto a un plan que vos y yo podamos seguir. y comencemos."
- L4 (decisiones acordadas por el usuario al aprobar el plan): video horizontal 16:9, 1920×1080, 90 s objetivo (techo 1:45); tema “El problema no es imprimir: es armar el libro”; recorrido caso práctico de fotos a cuaderno; paleta clara de la app; estética taller editorial; voz grabada por el usuario; música/SFX originales generados por código; sin filmación real por defecto; checkpoint de aprobación de guion/animática antes de la escena final; entrega reproducible con Chrome headless + ffmpeg. Proveedor de la sesión: opencode-go / deepseek-v4.1-flash.
- L5 (evidencia checkpoint 1): `video/horizontal/PLAN.md`, `video/horizontal/guion-tecnico.md` (~245 palabras, 90 s), `video/horizontal/storyboard/frame-01..08.png` + `contact-sheet.png`, `video/horizontal/animatica/animatica-v0.mp4` (90.03 s, 1920×1080, 30 fps, H.264+AAC, voz sintética Paulina de referencia, guion por bloques con duraciones 6/13/11/20/16/16/8 s), `render-storyboard.mjs`, `render-animatica.py`. Decodificación completa OK. Queda esperando aprobación del guion/animática y audio de voz del usuario.
