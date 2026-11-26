/* Datos de prueba del prototipo. Todo es ficticio: direcciones, precios y publicaciones inventados.
   Los datos "informados" son los 10 datos clave del indicador; cada publicación informa n y no informa el resto (faltan). */
(function () {
  // Los 10 datos clave del indicador (Arquitectura-y-Flujo/00-ia-y-flujo.md): alquiler, expensas, superficie, ambientes, piso,
  // orientación, ubicación exacta, garantía aceptada, documentación requerida y fecha de disponibilidad.
  var DATOS10 = ["Alquiler", "Expensas", "Superficie", "Ambientes", "Piso", "Orientación", "Ubicación exacta", "Garantía aceptada", "Documentación requerida", "Fecha de disponibilidad"];
  var GRUPOS = { "Alquiler": "Costos", "Expensas": "Costos", "Superficie": "Inmueble", "Ambientes": "Inmueble", "Piso": "Inmueble", "Orientación": "Inmueble", "Ubicación exacta": "Ubicación", "Garantía aceptada": "Requisitos de ingreso", "Documentación requerida": "Requisitos de ingreso", "Fecha de disponibilidad": "Requisitos de ingreso" };
  // Alquiler y ambientes siempre figuran. Los otros 8 pueden faltar. Si falta garantía o documentación, la compatibilidad es "no se puede saber".
  var LIBRES = ["Expensas", "Superficie", "Piso", "Orientación", "Ubicación exacta", "Fecha de disponibilidad"];
  var REQUISITOS = ["Garantía aceptada", "Documentación requerida"];
  var EXTRAS = ["Servicios incluidos", "Costos de ingreso", "Plano", "Balcón", "Gas", "Mascotas"];   // datos de la ficha que no cuentan en el indicador
  var EXTRA_VALOR = { "Servicios incluidos": "Agua", "Costos de ingreso": "Depósito de 1 mes y adelanto de 1 mes", "Plano": "Disponible", "Balcón": "Sí", "Gas": "Natural", "Mascotas": "Se aceptan" };
  // [titulo, zona, ambientes, m2, baños, días desde publicada, precio, moneda, expensas, informados, compat, desplazamiento de "faltan"]
  var base = [
    ["Depto. luminoso en pleno centro", "Centro", 2, 45, 1, 3, 480000, "ARS", 90000, 7, "compatible", 1],
    ["Depto 2 amb. con balcón", "Centro", 2, 48, 1, 1, 520000, "ARS", 85000, 7, "compatible", 2],
    ["Monoambiente a estrenar", "Plaza Paso", 1, 30, 1, 2, 380000, "ARS", 60000, 8, "podria", 3],
    ["Depto con balcón al frente", "Casco Urbano", 2, 52, 1, 5, 450000, "ARS", 70000, 6, "incierto", 3],
    ["Depto de 2 ambientes cerca de plaza", "Centro", 2, 50, 1, 4, 590000, "ARS", 110000, 9, "compatible", 4],
    ["Departamento en dólares, 2 amb.", "Plaza Moreno", 2, 55, 1, 6, 450, "USD", 40000, 10, "podria", 0],
    ["PH al fondo con patio", "Ringuelet", 2, 60, 1, 7, 430000, "ARS", null, 4, "incierto", 5],
    ["Depto interno, silencioso", "Centro", 2, 42, 1, 8, 410000, "ARS", 55000, 8, "compatible", 6],
    ["Depto 2 amb. con cochera", "City Bell", 2, 58, 2, 9, 560000, "ARS", 95000, 9, "podria", 1],
    ["Depto luminoso, piso alto", "Gonnet", 2, 47, 1, 10, 470000, "ARS", 80000, 7, "compatible", 2],
    ["Depto reciclado a metros de la facultad", "Centro", 2, 40, 1, 11, 400000, "ARS", 50000, 10, "compatible", 3],
    ["2 ambientes con terraza", "Villa Elisa", 2, 62, 1, 12, 520000, "ARS", 65000, 3, "incierto", 4],
    ["Depto amplio, sin expensas", "Tolosa", 2, 54, 1, 13, 500000, "ARS", 0, 8, "compatible", 5],
    ["Depto 2 amb. a estrenar", "Los Hornos", 2, 46, 1, 14, 540000, "ARS", 90000, 9, "podria", 6],
    ["Depto con vista despejada", "Centro", 2, 49, 1, 15, 495000, "ARS", 75000, 6, "compatible", 7],
    ["Depto tipo casa, entrada independiente", "Ringuelet", 2, 58, 1, 16, 460000, "ARS", 30000, 5, "incierto", 8],
    ["Depto céntrico, edificio con ascensor", "Centro", 2, 44, 1, 17, 515000, "ARS", 100000, 10, "compatible", 9],
    ["2 amb. con lavadero", "Gonnet", 2, 51, 1, 18, 440000, "ARS", 60000, 7, "compatible", 0],
    ["Depto luminoso, apto profesional", "Centro", 2, 48, 1, 19, 580000, "ARS", 105000, 8, "podria", 2],
    ["Depto 2 amb. contrafrente", "Tolosa", 2, 43, 1, 20, 395000, "ARS", 45000, 6, "incierto", 4],
    ["Depto con balcón corrido", "City Bell", 2, 56, 1, 21, 555000, "ARS", 85000, 9, "compatible", 6],
    ["Depto 2 amb. a 5 cuadras de la estación", "Centro", 2, 46, 1, 22, 465000, "ARS", 70000, 7, "compatible", 8],
    ["Depto antiguo con mucho carácter", "Meridiano V", 2, 65, 1, 23, 420000, "ARS", 40000, 3, "incierto", 1],
    ["Depto a estrenar, amenities", "Villa Elisa", 2, 53, 1, 24, 595000, "ARS", 120000, 10, "podria", 3]
  ];
  // Posición de los pins en el mapa (esquina superior izquierda, x e y en px sobre 850 x 751 en desktop y 390 x 602 en mobile); solo las 6 primeras con pin. Repartidos por todo el mapa y cerca de la zona de cada publicación sobre la captura de Google (centro de La Plata); si la ventana del pin tapa otros pines, se acepta. En mobile la publicación 2 (la de la ventana de ejemplo del Figma) va arriba para que su pin quede visible con la ventana abierta.
  var PINES = [
    { d: [563, 244], m: [223, 384] }, { d: [513, 504], m: [243, 144] }, { d: [253, 199], m: [33, 154] },
    { d: [633, 584], m: [103, 484] }, { d: [183, 374], m: [63, 334] }, { d: [393, 314], m: [168, 239] }
  ];
  // Direcciones ficticias con la numeración de La Plata: el casco usa calles 1-31 y 32-72; los barrios siguen la misma grilla más allá (Tolosa ~520-530, Ringuelet ~510-515, Gonnet ~500, City Bell ~470, Villa Elisa ~415, Los Hornos ~140). Son aproximadas: la zona y la calle deben ser coherentes, no exactas.
  var BARRIOS = { "Tolosa": [524, 3], "Ringuelet": [513, 2], "Gonnet": [501, 14], "City Bell": [470, 12], "Villa Elisa": [416, 5], "Los Hornos": [141, 66] };
  function direccion(zona, i) {
    var z = BARRIOS[zona];
    if (!z) return "Calle " + (3 + i * 2) + " e/ " + (40 + i) + " y " + (41 + i);
    return "Calle " + (z[1] + (i % 7)) + " e/ " + (z[0] + (i % 5)) + " y " + (z[0] + (i % 5) + 1);   // calle corta entre dos calles largas (ej. Calle 14 e/ 502 y 503)
  }
  var ORIENT = ["Norte", "Sur", "Este", "Oeste", "Noreste", "Noroeste"];
  var ANUNC = ["Inmobiliaria Del Parque", "Inmobiliaria Centro", "Administración Plaza"];
  var DESC = "Departamento luminoso, a dos cuadras de la plaza. Cocina separada y placard en el dormitorio. Contrato de 2 años.";
  function ordenar(l) { return l.slice().sort(function (x, y) { return DATOS10.indexOf(x) - DATOS10.indexOf(y); }); }
  var pubs = base.map(function (b, i) {
    var n = b[9], k = 10 - n, compat = b[10], faltan;
    var rot = LIBRES.slice(b[11] % 6).concat(LIBRES.slice(0, b[11] % 6));
    faltan = compat === "incierto" ? REQUISITOS.concat(rot).slice(0, k) : rot.slice(0, k);
    // Casos de la baja: ficha A (9 de 10, falta la orientación) y ficha D (4 de 10, 6 datos clave sin informar, anunciante particular).
    var ficha = null;
    if (i === 1) { n = 9; faltan = ["Orientación"]; }
    if (i === 5) { n = 4; compat = "incierto"; faltan = ["Expensas", "Superficie", "Orientación", "Ubicación exacta", "Garantía aceptada", "Documentación requerida"]; }
    faltan = ordenar(faltan);
    var inf = function (d) { return faltan.indexOf(d) < 0; };
    var nExtras = n >= 9 ? 6 : Math.max(0, n - 4);
    var anunciante = i === 5 || i % 4 === 3 ? "Particular" : ANUNC[i % 3];
    if (i === 1) anunciante = "Inmobiliaria Del Parque";
    return {
      id: "p" + (i < 9 ? "0" : "") + (i + 1), titulo: b[0], zona: b[1], amb: b[2], m2: inf("Superficie") ? b[3] : null, banos: b[4], dias: b[5],
      precio: b[6], moneda: b[7], expensas: inf("Expensas") ? b[8] : null, informados: n, faltan: faltan, compat: compat,
      pin: PINES[i] || null, disponible: true,
      // detalle de la ficha
      fotos: 6, anunciante: anunciante,
      piso: inf("Piso") ? (i === 5 ? "4°" : i === 1 ? "3°" : i === 2 || i === 8 ? "Planta baja" : ((i % 5) + 1) + "°") : null,
      orientacion: inf("Orientación") ? ORIENT[i % 6] : null,
      dir: inf("Ubicación exacta") ? (i === 1 ? "Calle 12 e/ 60 y 61" : direccion(b[1], i)) : null,
      garantia: inf("Garantía aceptada") ? (compat === "podria" ? "Propietaria" : "Propietaria o seguro de caución") : null,
      documentacion: inf("Documentación requerida") ? "Recibo de sueldo y DNI" : null,
      disponibilidad: inf("Fecha de disponibilidad") ? (i === 5 ? "Desde el 1/12" : "Inmediata") : null,
      extras: EXTRAS.slice(0, nExtras), extrasSinInformar: EXTRAS.slice(nExtras),
      descripcion: i === 5 ? "Depto 2 ambientes, 4° piso. Consultar por detalles." : DESC
    };
  });
  window.DATOS = { publicaciones: pubs, datos10: DATOS10, grupos: GRUPOS, extrasValor: EXTRA_VALOR };
})();
