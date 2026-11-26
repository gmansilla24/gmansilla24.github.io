# Fotos del prototipo

El prototipo muestra rectángulos grises si no hay fotos cargadas. Hoy hay 12 de Unsplash (ver `CREDITOS.md`). Con fotos, el conjunto se reparte así: cada publicación toma una foto según su número (p01 usa la 01, p02 la 02, y así), y la galería de la ficha avanza por las siguientes. Con menos de 24 fotos algunas publicaciones comparten foto de portada.

## Cómo cargarlas
1. Poné las fotos en `img/fotos/originales/` (JPG, PNG o WebP). Se toman en orden alfabético: nombralas `01.jpg`, `02.jpg`, etc.
2. Desde `prototipos/alquileres/`: `npm run build:fotos`. Genera `img/fotos/NN.webp` (lado mayor de 1400 px) y escribe la cantidad en `js/fotos.js`.
3. Para volver al gris: vaciá `originales/`, corré el script de nuevo (deja `window.ALQ_FOTOS = 0`).

## Qué fotos conviene (mínimo 12; ideal 24)
- Interiores de departamentos corrientes, luz natural, sin personas ni marcas visibles, horizontales (3:2 o 4:3), de al menos 1600 px de ancho.
- Las 6 primeras son las de las publicaciones con pin y las que más se ven en el test. Orden sugerido según el título de cada una:
  1. p01 "Depto. luminoso en pleno centro": living luminoso
  2. p02 "Depto 2 amb. con balcón": balcón con vista al interior
  3. p03 "Monoambiente a estrenar": ambiente único, cocina integrada
  4. p04 "Depto con balcón al frente": fachada o balcón a la calle
  5. p05 "Depto de 2 ambientes cerca de plaza": living comedor
  6. p06 "Departamento en dólares, 2 amb.": ambiente más cuidado
  7. a 12: dormitorio, cocina, baño, patio (PH), terraza, edificio, pasillo
- Como la galería de una ficha toma las fotos siguientes de otras publicaciones, evitá fotos con rasgos muy distintivos (un mueble o un cuadro inconfundible) para que no se note la repetición.

## Licencia
Anotá en `CREDITOS.md` (en esta carpeta) el autor, la fuente y la licencia de cada foto. Con Unsplash o Pexels no es obligatorio citar, pero conviene dejarlo registrado y mencionarlo en el caso de estudio.
