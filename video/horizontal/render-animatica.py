#!/usr/bin/env python3
"""Genera la animática 90 s: frames del storyboard + voz sintética de referencia (macOS `say`) + ffmpeg."""
import os, subprocess, tempfile, wave, shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
STORY = HERE / "storyboard"
OUT = HERE / "animatica"
OUT.mkdir(exist_ok=True)
FFMPEG = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or "/private/tmp/video-tools/node_modules/ffmpeg-static/ffmpeg"
RATE_HZ = 22050
TOTAL = 90.0
LEAD = 0.12

# start, durée de la scène, texte, débit `say` (palier pour tenir dans la fenêtre)
BLOCKS = [
    (0.0, 6.0, "Tus fotos. Un libro A5. Una impresora A4. ¿Cómo lo imprimís sin perder el orden?", 197),
    (6.0, 13.0, "Si imprimís una página por hoja, desperdiciás papel. Si va doble faz, ¿qué página cae del otro lado? ¿Se dobla o se corta? ¿Cómo se apila para que quede en orden?", 152),
    (19.0, 11.0, "Para eso hice Taller de Libros: una app en el navegador que convierte tus imágenes en un PDF listo para imprimir, con la imposición y el armado ya resueltos.", 172),
    (30.0, 20.0, "Empezás soltando tus fotos. Las ordenás arrastrando y la app te avisa si alguna tiene baja resolución. Elegís A5, papel A4, márgenes y sangrado. Podés usar una foto a sangre, dos, cuatro o seis por página; cambiar el encuadre, editar los epígrafes y sumar tapa, portadilla y números de página.", 204),
    (50.0, 16.0, "Ahora, la parte clave: el armado. En Cuadernillo, cada A4 lleva dos A5 por cara, se pliega y se anida. En Cortar y apilar, se corta y se apila en orden. La app muestra qué páginas van en la Cara A y en la Cara B, y arma el PDF a tamaño real.", 212),
    (66.0, 16.0, "Después, la guía hoja por hoja te acompaña en la doble faz manual: te dice qué cara imprimir, cómo girar la hoja y cómo cargarla de nuevo. Y al final te muestra el orden para doblar y anidar, o cortar y apilar. Sin adivinar.", 154),
    (82.0, 8.0, "Elegís las fotos. La app resuelve la imposición. Vos doblás, apilás y abrochás. Taller de Libros: A5 en A4, sin vueltas.", 235),
]
# frame, durée (F04 et F05 se partagent le bloc 30–50 s)
FRAMES = [("frame-01.png", 6.0), ("frame-02.png", 13.0), ("frame-03.png", 11.0),
          ("frame-04.png", 10.0), ("frame-05.png", 10.0), ("frame-06.png", 16.0),
          ("frame-07.png", 16.0), ("frame-08.png", 8.0)]
assert abs(sum(d for _, d in FRAMES) - TOTAL) < .01

def read_wav(path):
    with wave.open(str(path), "rb") as w:
        assert w.getnchannels() == 1 and w.getsampwidth() == 2, "Se esperaba WAV mono 16-bit"
        return w.getframerate(), w.readframes(w.getnframes())

tmp = Path(tempfile.mkdtemp(prefix="libros-animatica-"))
clips = []
for i, (start, win, text, rate) in enumerate(BLOCKS, 1):
    wav = tmp / f"b{i}.wav"
    subprocess.run(["say", "-v", "Paulina", "-r", str(rate), "--file-format=WAVE",
                    f"--data-format=LEI16@{RATE_HZ}", "-o", str(wav), text], check=True)
    sr, pcm = read_wav(wav)
    if sr != RATE_HZ:
        raise SystemExit(f"Frecuencia inesperada en bloque {i}: {sr}")
    dur = len(pcm) / 2 / sr
    if dur + LEAD > win:
        raise SystemExit(f"Bloque {i} no entra: {dur:.2f}s + {LEAD}s > {win}s")
    clips.append((start, pcm, dur))
    print(f"bloque {i}: inicio {start:.1f}s · voz {dur:.2f}s · ventana {win:.0f}s")

silence = b"\x00\x00" * int(TOTAL * RATE_HZ)
track = bytearray(silence)
for start, pcm, _ in clips:
    pos = int(round((start + LEAD) * RATE_HZ)) * 2
    track[pos:pos + len(pcm)] = pcm
voice = OUT / "voz-scratch.wav"
with wave.open(str(voice), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE_HZ)
    w.writeframes(bytes(track))

# Liste concat pour ffmpeg (image fixe + durée)
listfile = tmp / "frames.txt"
with listfile.open("w", encoding="utf-8") as f:
    for name, dur in FRAMES:
        f.write(f"file '{STORY / name}'\nduration {dur}\n")
    f.write(f"file '{STORY / FRAMES[-1][0]}'\n")

out = OUT / "animatica-v0.mp4"
subprocess.run([FFMPEG, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(listfile),
                "-i", str(voice), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium",
                "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", str(out)],
               check=True)
print("Listo:", out)
shutil.rmtree(tmp, ignore_errors=True)
