/* Prototipo "Alquileres" - Ficha de publicación y hoja/modal "Contactar" (con el checklist "Para preguntar").
   Depende de app.js, que expone window.ALQ. Medidas y textos: Figma FIC-01 a FIC-09. */
(function () {
  "use strict";
  var A = window.ALQ, E = A.E, esc = A.esc, ico = A.ico, moneda = A.moneda, precio = A.precio;

  E.foto = {};              // foto visible por publicación (1 a 6)
  E.notas = {};             // nota guardada por publicación
  E.borrador = {};          // texto que se está escribiendo (null = igual a la guardada)
  E.errorNota = null;       // id de la publicación cuya nota no se pudo guardar
  E.fallaNota = false;      // la herramienta "Probar estados" lo activa para forzar el error de red al guardar
  E.contactar = null;       // id de la publicación con la hoja/modal abierta
  E.volverFoco = null;      // elemento que abrió la hoja, para devolverle el foco
  E.retorno = null;         // pantalla de la que se vino (ruta, scroll y tarjeta), para volver igual a como se dejó

  var PREGUNTAS = {
    "Expensas": "¿Cuánto son las expensas?", "Superficie": "¿Cuántos m² tiene?", "Piso": "¿En qué piso está?", "Orientación": "¿Qué orientación tiene?",
    "Ubicación exacta": "¿Cuál es la dirección exacta?", "Garantía aceptada": "¿Qué garantía aceptan?", "Documentación requerida": "¿Qué documentación piden?",
    "Fecha de disponibilidad": "¿Desde cuándo está disponible?"          // copy provisional: el de Figma cubre los 6 datos del caso D
  };
  var SECCIONES = ["Costos", "Inmueble", "Ubicación", "Requisitos de ingreso"];

  function pub(id) { return A.P.filter(function (p) { return p.id === id; })[0]; }
  function $(s) { return document.querySelector(s); }
  function volver() { var h = E.retorno ? E.retorno.hash : "#/resultados"; return { hash: h, texto: /#\/lista/.test(h) ? "Volver a Mi lista" : /#\/comparar/.test(h) ? "Volver a Comparar" : "Volver a resultados" }; }
  function totalNum(p) { return p.expensas != null && p.moneda === "ARS" ? p.precio + p.expensas : null; }
  function expLinea(p) { return p.expensas == null ? "Expensas no informadas" : p.expensas === 0 ? "Sin expensas" : "Expensas " + moneda("ARS", p.expensas); }
  function precios(p) {
    var t = totalNum(p);
    return '<span class="precios__valor">' + precio(p) + ' / mes</span><span class="precios__expensas">' + expLinea(p) + "</span>" + (t != null ? '<span class="precios__total">Total ' + moneda("ARS", t) + " / mes</span>" : "");
  }
  function lista(a) { return a.length > 1 ? a.slice(0, -1).join(", ") + " y " + a[a.length - 1] : a[0]; }

  /* ---------- bloques ---------- */
  function galeria(p) {
    var i = E.foto[p.id] || 1;
    return '<div class="galeria ficha__galeria" role="group" aria-label="Fotos de la publicación"><div class="galeria__foto" role="img" aria-label="Foto ' + i + " de " + p.fotos + '">' + (A.imgFoto(p, i - 1) || "Foto") + "</div>" +
      '<button type="button" class="btn btn-secundario btn-icono galeria__btn galeria__btn--ant" data-accion="foto" data-dir="-1" data-id="' + p.id + '" data-foco="foto-ant" aria-label="Foto anterior">' + ico("chevron-izquierda") + "</button>" +
      '<button type="button" class="btn btn-secundario btn-icono galeria__btn galeria__btn--sig" data-accion="foto" data-dir="1" data-id="' + p.id + '" data-foco="foto-sig" aria-label="Foto siguiente">' + ico("chevron-derecha") + "</button>" +
      '<span class="galeria__contador" aria-hidden="true">' + i + " de " + p.fotos + '</span><span class="visually-hidden" id="galeria-estado" aria-live="polite"></span></div>';
  }
  function filas(p) {
    var ex = function (d) { return p.extras.indexOf(d) >= 0 ? window.DATOS.extrasValor[d] : null; };
    var total = p.expensas == null ? "No se calcula: falta informar las expensas" : p.moneda !== "ARS" ? "No se calcula: el alquiler está en dólares y las expensas en pesos" : moneda("ARS", p.precio + p.expensas) + " / mes (alquiler más expensas)";
    return [
      ["Costos", [["Alquiler", precio(p) + " / mes"], ["Expensas", p.expensas == null ? null : p.expensas === 0 ? "Sin expensas" : moneda("ARS", p.expensas)], ["Total", total], ["Servicios incluidos", ex("Servicios incluidos")], ["Costos de ingreso", ex("Costos de ingreso")]]],
      ["Inmueble", [["Superficie", p.m2 == null ? null : p.m2 + " m²"], ["Ambientes", String(p.amb)], ["Piso", p.piso], ["Orientación", p.orientacion], ["Plano", ex("Plano")], ["Balcón", ex("Balcón")], ["Gas", ex("Gas")], ["Mascotas", ex("Mascotas")]]],
      ["Ubicación", [["Ubicación exacta", p.dir == null ? null : p.dir + ", " + p.zona]]],
      ["Requisitos de ingreso", [["Garantía aceptada", p.garantia], ["Documentación requerida", p.documentacion], ["Fecha de disponibilidad", p.disponibilidad]]]
    ];
  }
  // Solo se muestran los datos informados; lo que falta va en "Qué falta" y los datos extra sin informar en una línea al pie (decisión del 24/10).
  function datos(p) {
    var h = '<section class="datos" aria-labelledby="t-datos"><h2 class="visually-hidden" id="t-datos">Datos de la publicación</h2>';
    filas(p).forEach(function (s) {
      var f = s[1].filter(function (r) { return r[1] != null; });
      if (!f.length) return;
      h += '<div class="datos__seccion"><h3 class="datos__titulo t-etiqueta">' + esc(s[0]) + '</h3><dl class="datos__lista">' +
        f.map(function (r) { return '<div class="dato"><dt class="dato__nombre">' + esc(r[0]) + '</dt><dd class="dato__valor">' + esc(r[1]) + "</dd></div>"; }).join("") + "</dl></div>";
    });
    if (p.extrasSinInformar.length) h += '<p class="datos__sin-informar">Sin informar: ' + esc(lista(p.extrasSinInformar)) + ". " + (p.extrasSinInformar.length > 1 ? "No cuentan" : "No cuenta") + " en el indicador.</p>";
    return h + "</section>";
  }
  function queFalta(p) {
    if (!p.faltan.length) return "";                                  // con 10 de 10 no se muestra: lo dice el indicador (decisión del 23/11)
    var muchos = p.faltan.length >= 3;                                // propuesta: desde 3 datos sin informar se muestra la variante "muchos"
    var grupos = SECCIONES.map(function (s) { return [s, p.faltan.filter(function (d) { return window.DATOS.grupos[d] === s; })]; }).filter(function (g) { return g[1].length; });
    return '<section class="que-falta' + (muchos ? " que-falta--muchos" : "") + '" aria-labelledby="t-falta"><div class="que-falta__encabezado"><h2 class="que-falta__titulo" id="t-falta">Qué falta</h2><span class="que-falta__contador">' + p.faltan.length + (p.faltan.length === 1 ? " dato clave" : " datos clave") + "</span></div>" +
      grupos.map(function (g) {
        return '<div class="que-falta__grupo"><h3 class="que-falta__grupo-titulo">' + esc(g[0]) + '</h3><div class="que-falta__etiquetas">' + g[1].map(function (d) { return '<span class="etiqueta etiqueta--punteado">' + esc(d) + "</span>"; }).join("") + "</div></div>";
      }).join("") + "</section>";
  }
  function compatDetalle(p) { return p.compat === "compatible" ? "Parece compatible con lo que podés presentar." : p.compat === "podria" ? "Podría no encajar: pide garantía propietaria." : "Esta publicación no dice qué garantía ni documentación pide, así que no podemos saber si encajás."; }
  function compatBloque(p, caja) {
    var k = caja ? "m" : "d";
    return '<section class="compat-bloque' + (caja ? " compat-bloque--caja" : "") + '" aria-label="Compatibilidad con tus condiciones"><h2 class="compat-bloque__titulo">Con lo que podés presentar</h2>' +
      (E.condiciones ? '<p class="compat-bloque__detalle">' + compatDetalle(p) + "</p>" :
        '<p class="compat-bloque__detalle">Armá tus condiciones para ver si estos requisitos encajan con lo que podés presentar.</p><button type="button" class="btn btn-secundario" data-accion="condiciones" data-foco="armar-' + k + '">Armar mis condiciones</button>') + "</section>";
  }
  function bloque(clase, id, titulo, aclaracion, cuerpo) {
    return '<section class="ficha-bloque' + clase + '" aria-labelledby="' + id + '"><h2 class="ficha-bloque__titulo" id="' + id + '">' + titulo + "</h2>" + (aclaracion || "") + cuerpo + "</section>";
  }

  /* ---------- nota privada ---------- */
  function notaEstado(id) { var g = E.notas[id] || "", b = E.borrador[id] != null ? E.borrador[id] : g; return { g: g, b: b, sucio: b.trim() !== g, error: E.errorNota === id }; }
  function claveNota(s) { return s.error ? "error" : s.sucio ? "editando" : s.g ? "guardada" : "vacia"; }
  function notaEstadoHtml(s) {
    if (s.error) return '<div class="nota__estado nota__estado--error" role="alert">' + ico("error") + "<span>No se pudo guardar la nota. Revisá tu conexión e intentá de nuevo.</span></div>";
    if (s.sucio) return '<div class="nota__estado"><span>Guardando...</span></div>';
    if (s.g) return '<div class="nota__estado nota__estado--guardada">' + ico("check") + "<span>Nota guardada</span></div>";
    return '<div class="nota__estado"><span>Se guarda sola mientras escribís.</span></div>';
  }
  function notaAccionesHtml(s) {
    return s.error ? '<button type="button" class="btn btn-primario" data-accion="nota-guardar" data-foco="nota-g">Reintentar</button>' : "";   // se guarda sola: el único botón es Reintentar, si falla
  }
  function bloqueNota(p) {
    var s = notaEstado(p.id);
    return bloque(" ficha-bloque--nota", "t-nota", "Mi nota privada", '<p class="ficha-bloque__aclaracion" id="nota-ayuda">Solo vos la ves. Acá va lo que no es un dato: la luz, el ruido, cómo te pareció.</p>',
      '<div class="nota"><textarea class="nota__caja" id="nota-caja" rows="1" data-id="' + p.id + '" data-foco="nota" aria-labelledby="t-nota" aria-describedby="nota-ayuda" placeholder="Escribí una nota solo para vos">' + esc(s.b) + "</textarea>" +
      '<div class="nota__pie"><div id="nota-estado" role="status" data-clave="' + claveNota(s) + '">' + notaEstadoHtml(s) + '</div><div class="nota__acciones" id="nota-acciones">' + notaAccionesHtml(s) + "</div></div></div>");
  }
  function pintarNota(id) {
    var s = notaEstado(id), w = document.getElementById("nota-estado"), a = document.getElementById("nota-acciones");
    if (!w || !a) return;
    if (w.getAttribute("data-clave") === claveNota(s)) return;           // el mismo estado no se vuelve a escribir: evita que el lector lo repita en cada tecla
    w.setAttribute("data-clave", claveNota(s)); w.innerHTML = notaEstadoHtml(s); a.innerHTML = notaAccionesHtml(s);
  }
  function ajustar(ta) { ta.style.height = "auto"; ta.style.height = (ta.scrollHeight + 2) + "px"; }
  // Autoguardado: se guarda a los 800 ms sin escribir, al salir del campo y al cambiar de pantalla. No mueve el foco ni toca el texto mientras se escribe.
  var pend = null;
  function programarNota(id) { if (pend) clearTimeout(pend.t); pend = { id: id, t: setTimeout(function () { pend = null; guardarNota(id, true); }, 800) }; }
  function guardarPendiente() { if (!pend) return; clearTimeout(pend.t); var id = pend.id; pend = null; guardarNota(id, true); }
  function guardarNota(id, auto) {
    if (!id) return;
    var s = notaEstado(id), ta = document.getElementById("nota-caja");
    if (E.fallaNota) { E.errorNota = id; pintarNota(id); if (!auto) { var r = $('[data-foco="nota-g"]'); if (r) r.focus(); } return; }
    E.notas[id] = s.b.trim(); E.borrador[id] = null; E.errorNota = null;
    pintarNota(id);
    if (!auto && ta) ta.focus();                                       // al reintentar, el botón desaparece: el foco vuelve al campo
  }

  /* ---------- pantalla ---------- */
  function guardarBtn(p, extra, clase) {
    var g = !!E.guardadas[p.id];
    return '<button type="button" class="btn btn-secundario ' + clase + '" data-accion="guardar" data-id="' + p.id + '" data-foco="g:' + p.id + extra + '">' + ico(g ? "estrella-llena" : "estrella") + (g ? "Guardada" : "Guardar") + "</button>";
  }
  // Lista fija de preguntas (sin casillas: tildar no tenía ninguna consecuencia). Va en el panel lateral y en la tabla de Comparar (desktop); en mobile está dentro de la hoja "Contactar".
  function preguntas(p) {
    if (!p.faltan.length) return "";
    return '<div class="preguntas"><p class="preguntas__titulo">Para preguntar</p><p class="preguntas__ayuda">Estos datos no figuran en la publicación.</p><ul class="preguntas__lista">' +
      p.faltan.map(function (d) { return "<li>" + esc(PREGUNTAS[d]) + "</li>"; }).join("") + "</ul></div>";
  }
  function panel(p) {
    return '<aside class="panel-ficha ficha__panel" aria-label="Precio y contacto"><div class="panel-ficha__precio">' + precios(p) + "</div>" + compatBloque(p, false) +
      '<div class="panel-ficha__contacto"><p class="panel-ficha__anunciante">' + esc(p.anunciante) + '</p><div class="panel-ficha__acciones"><button type="button" class="btn btn-secundario" data-accion="llamar">Llamar</button><button type="button" class="btn btn-secundario" data-accion="escribir">Escribir</button></div>' +
      preguntas(p) + "</div>" +
      guardarBtn(p, ":p", "panel-ficha__guardar") + "</aside>";
  }
  /* ---------- estados de la ficha (Figma FIC-08 cargando y FIC-10 error al cargar) ---------- */
  function estadoFicha(est) {
    var v = volver(), volverA = '<a class="btn btn-texto ficha__volver" href="' + v.hash + '" data-foco="volver">' + ico("chevron-izquierda") + v.texto + "</a>";
    if (est === "cargando") {
      return '<div class="fila-pagina"><div class="ficha-cargando">' + volverA + '<h1 class="visually-hidden" id="titulo" tabindex="-1">Cargando la publicación</h1><p class="ficha-cargando__texto" role="status">Cargando la publicación...</p>' +
        '<div class="ficha-cargando__cuerpo" aria-hidden="true"><div class="esqueleto esqueleto--ficha"><div class="esqueleto__foto"></div><div class="esqueleto__texto"><i></i><i></i><i></i><i></i><i></i></div></div>' +
        '<div class="esqueleto-panel"><i></i><i></i><i></i><i></i></div></div></div></div>';
    }
    return '<div class="fila-pagina"><div class="ficha-cargando">' + volverA + '<section class="estado-vacio estado-vacio--ficha" aria-labelledby="titulo"><span class="estado-vacio__icono estado-vacio__icono--error estado-vacio__icono--solo" aria-hidden="true">' + ico("error") + "</span>" +
      '<h1 class="estado-vacio__titulo" id="titulo" tabindex="-1">No pudimos cargar esta publicación</h1><p class="estado-vacio__texto">Revisá tu conexión y volvé a intentar. Tus publicaciones guardadas y tus notas siguen como estaban.</p>' +
      '<button type="button" class="btn btn-primario" data-accion="reintentar-ficha" data-foco="reintentar-ficha">Reintentar</button></section></div></div>';
  }
  function pantalla(id) {
    if (E.estadoFic) return estadoFicha(E.estadoFic);
    var p = pub(id);
    if (!p) return '<div class="fila-pagina ficha"><h1 class="ficha__h1" id="titulo" tabindex="-1">No encontramos esta publicación</h1><p><a class="btn btn-secundario" href="#/resultados">Volver a resultados</a></p></div>';
    var v = volver();
    var cabecera = '<a class="btn btn-texto ficha__volver" href="' + v.hash + '" data-foco="volver">' + ico("chevron-izquierda") + v.texto + '</a><h1 class="ficha__h1" id="titulo" tabindex="-1">' + esc(p.titulo) + "</h1>" + (p.disponible ? '<p class="ficha__direccion">' + A.direccion(p) + "</p>" : "");
    if (!p.disponible) return noDisponible(p, cabecera);
    return '<div class="fila-pagina"><div class="ficha">' + galeria(p) +
      '<div class="ficha__titulo">' + cabecera + '<p class="ficha__meta">Publicada hace ' + p.dias + (p.dias === 1 ? " día" : " días") + " por " + esc(p.anunciante) + '</p><div class="ficha__precios d-md-none">' + precios(p) + "</div>" + A.indicador(p.informados) + "</div>" +
      panel(p) +
      '<div class="ficha__resto">' + compatBloque(p, true) + datos(p) + queFalta(p) +
      bloque("", "t-desc", "Descripción del anunciante", '<p class="ficha-bloque__aclaracion">Texto escrito por el anunciante. La plataforma no lo verifica.</p>', '<p class="ficha-bloque__texto">' + esc(p.descripcion) + "</p>") +
      bloqueNota(p) +
      bloque(" ficha-bloque--anunciante", "t-anun", "Anunciante", "", '<p class="ficha-bloque__texto">' + esc(p.anunciante) + "</p>") +
      "</div></div></div>";
  }
  function noDisponible(p, cabecera) {
    var g = !!E.guardadas[p.id];
    return '<div class="fila-pagina"><div class="ficha ficha--baja"><div class="ficha__titulo">' + cabecera + '</div><div class="ficha__resto">' +
      '<section class="aviso-baja" aria-labelledby="t-baja"><h2 class="aviso-baja__titulo" id="t-baja">' + ico("error") + "Esta publicación ya no está disponible</h2>" +
      '<p class="aviso-baja__texto">Mostramos solo el título y tu nota: ya no podemos asegurar que los datos sigan vigentes.</p><div class="aviso-baja__acciones">' +
      (g ? '<button type="button" class="btn btn-secundario" data-accion="quitar-baja" data-id="' + p.id + '" data-foco="quitar">Quitar de Mi lista</button>' : "") + '<a class="btn btn-texto" href="#/lista" data-foco="a-lista">Volver a Mi lista</a></div></section>' +
      bloqueNota(p) + "</div></div></div>";
  }
  function barraFija(id) {
    var p = pub(id); if (!p || !p.disponible) return "";
    var g = !!E.guardadas[p.id], t = totalNum(p);
    return '<div class="barra-ficha barra-ficha--fija d-md-none"><div class="barra-ficha__precio"><span class="barra-ficha__valor">' + precio(p) + ' / mes</span><span class="barra-ficha__total">' + (t != null ? "Total " + moneda("ARS", t) : expLinea(p)) + "</span></div>" +
      '<button type="button" class="btn btn-texto btn-icono" data-accion="guardar" data-id="' + p.id + '" data-foco="g:' + p.id + ':b" aria-pressed="' + g + '" aria-label="' + (g ? "Quitar de Mi lista" : "Guardar en Mi lista") + '">' + ico(g ? "estrella-llena" : "estrella") + "</button>" +
      '<button type="button" class="btn btn-primario" data-accion="contactar" data-id="' + p.id + '" data-foco="contactar-m">Contactar</button></div>';
  }

  /* ---------- hoja "Contactar" (solo mobile; en desktop las preguntas van en el panel y en la tabla de Comparar) ---------- */
  function dialogo() {
    if (!E.contactar) return "";
    var p = pub(E.contactar); if (!p) return "";
    var q = p.faltan;
    var cuerpo = '<p class="dialogo__anunciante">' + esc(p.anunciante) + "</p>";
    if (q.length) {
      cuerpo += '<div class="dialogo__ayuda"><h3 class="dialogo__subtitulo">Para preguntar</h3><p class="dialogo__texto">Estos datos no figuran en la publicación.</p></div><ul class="preguntas__lista preguntas__lista--hoja">' +
        q.map(function (d) { return "<li>" + esc(PREGUNTAS[d]) + "</li>"; }).join("") + "</ul>";
    } else cuerpo += '<p class="dialogo__texto">La publicación informa los datos clave. No hay nada para preguntar.</p>';
    return '<div class="velo velo--dialogo d-md-none" data-accion="cerrar-dialogo"></div><div class="dialogo d-md-none" role="dialog" aria-modal="true" aria-labelledby="dlg-titulo"><div class="dialogo__asa" aria-hidden="true"></div>' +
      '<div class="dialogo__encabezado"><h2 class="dialogo__titulo" id="dlg-titulo" tabindex="-1" data-foco="dlg-titulo">Contactar</h2>' +
      '<button type="button" class="btn btn-texto btn-icono" data-accion="cerrar-dialogo" data-foco="dlg-cerrar" aria-label="Cerrar">' + ico("cerrar") + "</button></div>" +
      '<div class="dialogo__cuerpo">' + cuerpo + '</div><div class="dialogo__pie"><button type="button" class="btn btn-primario" data-accion="llamar">Llamar</button><button type="button" class="btn btn-secundario" data-accion="escribir">Escribir</button></div></div>';
  }
  function cerrarDialogo() { if (!E.contactar) return false; E.contactar = null; E.foco = E.volverFoco; A.render(); return true; }

  /* ---------- después de cada render ---------- */
  function alRender() {
    if (E.contactar && window.matchMedia("(min-width: 768px)").matches) { E.contactar = null; E.foco = E.volverFoco; A.render(); return; }   // la hoja es solo mobile
    var abierto = !!E.contactar;
    ["encabezado", "principal", "pestanas"].forEach(function (id) { var n = document.getElementById(id); if (n) { if (abierto) n.setAttribute("inert", ""); else n.removeAttribute("inert"); } });
    document.documentElement.classList.toggle("dialogo-abierto", abierto);
    var ta = document.getElementById("nota-caja"); if (ta) ajustar(ta);
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", function (e) {
    var enlace = e.target.closest && e.target.closest('a[href^="#/ficha/"]');
    if (enlace) E.retorno = { hash: location.hash, y: window.scrollY, foco: enlace.getAttribute("data-foco") };
    var t = e.target.closest && e.target.closest("[data-accion]"), a = t && t.getAttribute("data-accion");
    if (!a) { if (e.target.closest && e.target.closest(".galeria") && !e.target.closest("button")) A.aviso("La foto no se agranda en el prototipo."); return; }   // tocar la foto no abre nada: se avisa (25/11)
    if (a === "foto") {
      var id = t.getAttribute("data-id"), p = pub(id), i = (E.foto[id] || 1) + Number(t.getAttribute("data-dir"));
      i = i < 1 ? p.fotos : i > p.fotos ? 1 : i; E.foto[id] = i;
      var g = $(".galeria__foto"), c = $(".galeria__contador"), s = $("#galeria-estado");
      if (g) { g.setAttribute("aria-label", "Foto " + i + " de " + p.fotos); g.innerHTML = A.imgFoto(p, i - 1) || "Foto"; } if (c) c.textContent = i + " de " + p.fotos; if (s) s.textContent = "Foto " + i + " de " + p.fotos;
    }
    else if (a === "nota-guardar") { var caja = $("#nota-caja"); guardarNota(caja ? caja.getAttribute("data-id") : null, false); }
    else if (a === "contactar") { E.contactar = t.getAttribute("data-id"); E.volverFoco = t.getAttribute("data-foco"); E.foco = "dlg-titulo"; A.render(); }
    else if (a === "cerrar-dialogo") cerrarDialogo();
    else if (a === "reintentar-ficha") { E.estadoFic = "cargando"; E.foco = "titulo"; A.render(); setTimeout(function () { E.estadoFic = E.fallaFic ? "error" : null; E.foco = E.fallaFic ? "reintentar-ficha" : "titulo"; A.render(); }, A.TCARGA); }
    else if (a === "llamar") A.fueraDeAlcance("Llamar");
    else if (a === "escribir") A.fueraDeAlcance("Escribir un mensaje");
    else if (a === "quitar-baja") { delete E.guardadas[t.getAttribute("data-id")]; location.hash = "#/lista"; }
  });
  document.addEventListener("input", function (e) {
    var t = e.target; if (!t.classList || !t.classList.contains("nota__caja")) return;
    var id = t.getAttribute("data-id"); E.borrador[id] = t.value; E.errorNota = null; ajustar(t); pintarNota(id); programarNota(id);
  });
  document.addEventListener("focusout", function (e) { if (e.target.classList && e.target.classList.contains("nota__caja")) guardarPendiente(); });
  window.addEventListener("hashchange", guardarPendiente);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cerrarDialogo()) e.preventDefault(); });
  window.addEventListener("resize", alRender);

  var qf = /[?&]fic=([a-z]+)/.exec(location.search);          // ?fic=cargando | error | falla (el error se repite al reintentar)
  if (qf) { if (qf[1] === "falla") { E.fallaFic = true; E.estadoFic = "error"; } else if (qf[1] === "cargando" || qf[1] === "error") E.estadoFic = qf[1]; }
  A.estadoFic = function (v, falla) { E.estadoFic = v || null; E.fallaFic = !!falla; A.render(); };
  A.ficha = { pantalla: pantalla, barraFija: barraFija, dialogo: dialogo, volver: volver, alRender: alRender, preguntas: preguntas };
})();
