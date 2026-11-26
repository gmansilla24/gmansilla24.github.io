#!/usr/bin/env python3
"""Convierte las fotos de img/fotos/originales/ en img/fotos/NN.webp y escribe js/fotos.js.

Uso: npm run build:fotos
- Acepta .jpg, .jpeg, .png y .webp; las toma en orden alfabético (01, 02, ...).
- Reduce el lado mayor a 1400 px y guarda en WebP (calidad 80).
- Escribe la cantidad en js/fotos.js (window.ALQ_FOTOS). Sin fotos, queda en 0 y el prototipo muestra el gris.
"""
import glob, os, sys
from PIL import Image, ImageOps

base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
orig = os.path.join(base, "img", "fotos", "originales")
dest = os.path.join(base, "img", "fotos")
archivos = sorted(f for f in glob.glob(os.path.join(orig, "*")) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")))
for viejo in glob.glob(os.path.join(dest, "[0-9][0-9].webp")):
    os.remove(viejo)
n = 0
for f in archivos:
    n += 1
    im = ImageOps.exif_transpose(Image.open(f)).convert("RGB")
    im.thumbnail((1400, 1400))
    im.save(os.path.join(dest, "%02d.webp" % n), "WEBP", quality=80, method=6)
    print("%02d.webp <- %s (%dx%d)" % (n, os.path.basename(f), im.width, im.height))
with open(os.path.join(base, "js", "fotos.js"), "w", encoding="utf-8") as fh:
    fh.write("/* Cantidad de fotos del conjunto img/fotos/NN.webp. La escribe `npm run build:fotos`. 0 = sin fotos (queda el gris). */\nwindow.ALQ_FOTOS = %d;\n" % n)
print("Listo: %d fotos." % n)
if n and n < 12:
    print("Aviso: con menos de 12 fotos se repiten entre publicaciones de la lista.", file=sys.stderr)
