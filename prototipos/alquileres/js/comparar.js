/* Prototipo "Alquileres" - Comparar (V3b): tabla en desktop y secciones plegables en mobile, con espacio libre y Descartar con Deshacer.
   Depende de app.js (window.ALQ), de ficha.js (hoja "Para preguntar") y de milista.js (E.comparar la fija el botón Comparar). Medidas y textos: Figma COM-01 a COM-06. */
(function () {
  "use strict";
  var A = window.ALQ, E = A.E, esc = A.esc, ico = A.ico, P = A.P, moneda = A.moneda, precio = A.precio;
  var MAX = 3, LETRAS = ["A", "B", "C"];
  // Las condiciones guardadas las define condiciones.js (E.cond): Comparar nunca lee el borrador del panel.
  E.comparar = E.comparar || [];                  // ids que se están comparando, en orden
  E.cmpAbiertas = {};                             // mobile: secciones abiertas
  E.cmpFoco = null;                               // { ruta, foco }: foco que se pone al llegar a una pantalla (lo usa Descartar y su Deshacer)

  function pub(id) { return P.filter(function (p) { return p.id === id; })[0]; }
  function util(p) { return !!p && !!E.guardadas[p.id] && p.disponible; }
  function ruta() { return (location.hash || "").replace(/^#\/?/, "").split("/")[0]; }
  function pref() { return window.innerWidth >= 768 ? "d" : "m"; }                      // desktop y mobile se dibujan los dos: las claves de foco llevan el prefijo de la vista que se ve
  function ids() {
    var l = (E.comparar || []).filter(function (id) { return util(pub(id)); });
    if (!l.length) {                                                                  // se llegó sin elegir (dirección directa): las elegidas o, si no hay, las primeras guardadas
      l = P.filter(function (p) { return util(p) && E.elegidas[p.id]; });
      if (l.length < 2) l = P.filter(util).slice(0, MAX);
      l = l.map(function (p) { return p.id; });
    }
    E.comparar = l; return l;
  }
  function cantidad() { return ids().length; }
  function totalNum(p) { return p.expensas != null && p.moneda === "ARS" ? p.precio + p.expensas : null; }
  function lista(a) { return a.length > 1 ? a.slice(0, -1).join(", ") + " y " + a[a.length - 1] : a[0]; }

  function lower(t) { return String(t).toLowerCase(); }
  function garantiasTxt() { var g = E.cond.garantia.filter(function (x) { return x !== "Todavía no tengo garantía"; }).map(lower); return g.length ? lista(g) : "ninguna garantía"; }
  var EXTRA = { balcon: ["Balcón", "Con balcón"], mascotas: ["Mascotas", "Acepta mascotas"], gas: ["Gas", "Con gas natural"] };
  // Una fila de "Mis condiciones" por criterio guardado. Lo que la publicación no informa queda "No informado"; el alquiler en dólares no se compara con un tope en pesos.
  function filaCond(r, L) {
    var v = r.v, ev = window.DATOS.extrasValor;
    if (r.k === "max") return { label: "Alquiler hasta $ " + A.num(v), celdas: L(function (p) { return p.moneda !== "ARS" ? { na: "No se puede comparar", t: precio(p) } : { ok: p.precio <= v, t: precio(p) }; }) };
    if (r.k === "amb") return { label: A.cond.textoAmb(v), celdas: L(function (p) { return { ok: v.indexOf(String(Math.min(p.amb, 4))) >= 0, t: p.amb + (p.amb === 1 ? " ambiente" : " ambientes") }; }) };
    if (r.k === "orient") return { label: "Orientación " + v.join(" o "), celdas: L(function (p) { return p.orientacion == null ? nd() : { ok: v.indexOf(p.orientacion) >= 0, t: p.orientacion }; }) };
    if (r.k === "sup") return { label: "Superficie desde " + v + " m²", celdas: L(function (p) { return p.m2 == null ? nd() : { ok: p.m2 >= v, t: p.m2 + " m²" }; }) };
    if (r.k === "piso") return { label: "Piso " + A.cond.DEF.piso.ops.filter(function (o) { return v.indexOf(o[0]) >= 0; }).map(function (o) { return o[0] === "0" ? "planta baja" : o[1]; }).join(" o "), celdas: L(function (p) { return p.piso == null ? nd() : { ok: v.indexOf(String(Math.min(/planta/i.test(p.piso) ? 0 : parseInt(p.piso, 10), 5))) >= 0, t: p.piso }; }) };
    var x = EXTRA[r.k];
    return { label: x[1], celdas: L(function (p) { return p.extras.indexOf(x[0]) < 0 ? nd() : { ok: true, t: ev[x[0]] }; }) };
  }

  /* ---------- modelo: secciones y filas, iguales para desktop y mobile ---------- */
  // Celda: { t: texto, nd: no informado, ok: true/false (cumple o no una condición), na: no se puede evaluar, sub: texto chico, compat: forma de la caja }
  function nd() { return { nd: true }; }
  function txt(t) { return { t: t }; }
  function compatTexto(p) {
    if (p.compat === "compatible") return "Parece compatible con lo que podés presentar.";
    if (p.compat === "podria") return "Podría no encajar: pide garantía " + String(p.garantia || "").toLowerCase() + " y vos indicaste " + garantiasTxt() + ".";
    return "La publicación no informa los requisitos.";
  }
  function cuenta(filas, i) { return filas.filter(function (f) { return f.celdas[i].ok === true; }).length; }
  function secciones(ps) {
    var L = function (f) { return ps.map(f); }, S = [], c = E.cond.crit.length > 0;
    if (c) {
      var fc = E.cond.crit.map(function (r) { return filaCond(r, L); });
      S.push({ id: "cond", titulo: "Mis condiciones", marca: " (opcional)", filas: fc,
        resumen: ps.map(function (p, i) { return LETRAS[i] + (i === 0 ? " cumple " : " ") + cuenta(fc, i) + " de " + fc.length; }).join(", ") });
    }
    S.push({ id: "precio", titulo: "Precio", filas: [
      { label: "Alquiler", celdas: L(function (p) { return txt(precio(p)); }) },
      { label: "Expensas", celdas: L(function (p) { return p.expensas == null ? nd() : txt(p.expensas === 0 ? "Sin expensas" : moneda("ARS", p.expensas)); }) },
      { label: "Total", celdas: L(function (p) { var t = totalNum(p); return txt(t != null ? moneda("ARS", t) : "No se calcula"); }) }
    ], resumen: "Total: " + ps.map(function (p, i) { var t = totalNum(p); return LETRAS[i] + " " + (t != null ? moneda("ARS", t) : "no se calcula"); }).join(", ") });
    S.push({ id: "carac", titulo: "Características", filas: [
      { label: "Superficie", celdas: L(function (p) { return p.m2 == null ? nd() : txt(p.m2 + " m²"); }) },
      { label: "Ambientes", celdas: L(function (p) { return txt(String(p.amb)); }) },
      { label: "Piso", celdas: L(function (p) { return p.piso == null ? nd() : txt(p.piso); }) },
      { label: "Orientación", celdas: L(function (p) { return p.orientacion == null ? nd() : txt(p.orientacion); }) }
    ], resumen: "Superficie (m²): " + ps.map(function (p, i) { return LETRAS[i] + " " + (p.m2 == null ? "no informada" : p.m2); }).join(", ") });
    var con = ps.map(function (p, i) { return p.dir != null ? LETRAS[i] : null; }).filter(Boolean);
    S.push({ id: "ubic", titulo: "Ubicación", filas: [
      { label: "Ubicación exacta", celdas: L(function (p) { return p.dir == null ? nd() : txt(p.dir + ", " + p.zona); }) }
    ], resumen: !con.length ? "Ninguna informa la ubicación exacta" : con.length === ps.length ? "Las " + ps.length + " informan la ubicación exacta" : (con.length === 1 ? "Solo " + con[0] + " informa" : lista(con) + " informan") + " la ubicación exacta" });
    var fr = [
      { label: "Garantía aceptada", celdas: L(function (p) { return p.garantia == null ? nd() : txt(p.garantia); }) },
      { label: "Documentación requerida", celdas: L(function (p) { return p.documentacion == null ? nd() : txt(p.documentacion); }) },
      { label: "Fecha de disponibilidad", celdas: L(function (p) { return p.disponibilidad == null ? nd() : txt(p.disponibilidad); }) }
    ];
    var NOM = { compatible: "parece compatible", podria: "podría no encajar", incierto: "sin datos" };
    if (c) fr.push({ label: "Con lo que podés presentar", compat: true, celdas: L(function (p) { return { compat: p.compat, t: compatTexto(p) }; }) });
    S.push({ id: "req", titulo: "Requisitos de ingreso", filas: fr,
      resumen: c ? ps.map(function (p, i) { return LETRAS[i] + " " + NOM[p.compat]; }).join(", ") : ps.map(function (p, i) { return LETRAS[i] + " informa " + (3 - [p.garantia, p.documentacion, p.disponibilidad].filter(function (v) { return v == null; }).length) + " de 3"; }).join(", ") });
    S.push({ id: "notas", titulo: "Mis notas", marca: " (privadas)", filas: [
      { label: "Mi nota", celdas: L(function (p) { return (E.notas && E.notas[p.id]) ? { nota: E.notas[p.id] } : { sinNota: true }; }) }
    ], resumen: ps.map(function (p, i) { return LETRAS[i] + ((E.notas && E.notas[p.id]) ? " con nota" : " sin nota"); }).join(", ") });
    return S;
  }
  function sinInformar(s) { var n = 0; s.filas.forEach(function (f) { f.celdas.forEach(function (c) { if (c.nd) n++; }); }); return n; }

  /* ---------- celdas ---------- */
  function etNd() { return '<span class="etiqueta etiqueta--punteado">No informado</span>'; }
  function celda(c) {
    if (c.nd) return etNd();
    if (c.na) return '<div class="cmp-cond"><span class="etiqueta etiqueta--punteado">' + esc(c.na) + '</span><span class="cmp-cond__valor">' + esc(c.t) + "</span></div>";
    if (c.ok === true) return '<div class="cmp-cond"><span class="etiqueta etiqueta--relleno">' + ico("check") + 'Cumple</span><span class="cmp-cond__valor">' + esc(c.t) + "</span></div>";
    if (c.ok === false) return '<div class="cmp-cond"><span class="etiqueta etiqueta--no-cumple">' + ico("cerrar") + 'No cumple</span><span class="cmp-cond__valor">' + esc(c.t) + "</span></div>";
    if (c.compat) return '<div class="cmp-compat">' + esc(c.t) + "</div>";
    if (c.nota) return '<p class="cmp-nota-texto">' + esc(c.nota) + "</p>";
    if (c.sinNota) return '<span class="cmp-sin-nota">Sin nota</span>';
    return "<span>" + esc(c.t) + "</span>";
  }
  function dias(p) { return "Publicada hace " + p.dias + (p.dias === 1 ? " día" : " días"); }
  function vinculos(p, k) {
    return '<a class="btn btn-secundario" href="#/ficha/' + p.id + '" data-foco="' + k + "-vf:" + p.id + '">Ver ficha<span class="visually-hidden">: ' + esc(p.titulo) + '</span></a>' +
      '<button type="button" class="btn btn-texto" data-accion="cmp-descartar" data-id="' + p.id + '" data-foco="' + k + "-ds:" + p.id + '">Descartar<span class="visually-hidden">: ' + esc(p.titulo) + "</span></button>";
  }
  function contacto(p, k) {
    var n = p.faltan.length;
    return '<div class="cmp-contacto"><div class="cmp-contacto__acciones"><button type="button" class="btn btn-primario" data-accion="llamar">Llamar<span class="visually-hidden">: ' + esc(p.titulo) + '</span></button><button type="button" class="btn btn-secundario" data-accion="escribir">Escribir<span class="visually-hidden">: ' + esc(p.titulo) + "</span></button></div>" +
      (k === "d" ? A.ficha.preguntas(p) : n ? '<button type="button" class="btn btn-texto" data-accion="contactar" data-id="' + p.id + '" data-foco="' + k + "-pp:" + p.id + '">Para preguntar (' + n + ')<span class="visually-hidden">: ' + esc(p.titulo) + "</span></button>" : "") + "</div>";
  }

  /* ---------- espacio libre ---------- */
  function masGuardadas(ps) { return P.filter(function (p) { return util(p) && ps.indexOf(p) < 0; }).length; }
  function libre(ps) {
    var hay = masGuardadas(ps) > 0;
    return '<div class="cmp-libre"><h3 class="cmp-libre__titulo">' + (hay ? "Hay lugar para una más" : "No tenés más guardadas") + '</h3><p class="cmp-libre__texto">' +
      (hay ? "Comparás hasta " + MAX + " a la vez. Ahora tenés " + ps.length + "." : "Buscá y guardá otra para comparar.") + "</p>" +
      (hay ? '<button type="button" class="btn btn-secundario" data-accion="cmp-agregar" data-foco="' + pref() + '-agregar">' + ico("mas") + "Agregar de Mi lista</button>" : '<a class="btn btn-secundario" href="' + A.hrefBuscar() + '" data-foco="' + pref() + '-buscar">Buscar publicaciones</a>') + "</div>";
  }

  /* ---------- desktop: tabla ---------- */
  function tabla(ps, S) {
    var lib = ps.length < MAX, vacias = lib ? '<td class="tc-vacia"></td>' : "";
    var h = '<div class="cmp-tabla d-none d-md-block"><table class="tabla-cmp"><caption class="visually-hidden">Comparación de publicaciones</caption><colgroup><col class="tc-col0"><col><col><col></colgroup><thead><tr><th scope="col" class="tc-dato tc-dato--cab"><span class="tc-dato__t">Publicación</span><span class="tc-dato__s">Máx. ' + MAX + "</span></th>";
    ps.forEach(function (p) {
      h += '<th scope="col" class="tc-pub"><div class="encabezado-pub"><div class="encabezado-pub__foto" role="img" aria-label="Foto de la publicación">' + A.imgFoto(p) + '</div><h2 class="encabezado-pub__titulo">' + esc(p.titulo) + '</h2><p class="encabezado-pub__fecha">' + dias(p) + '</p><div class="encabezado-pub__acciones">' + vinculos(p, "d") + "</div></div></th>";
    });
    if (lib) h += '<th scope="col" class="tc-pub tc-pub--libre"><span class="visually-hidden">Espacio libre</span>' + libre(ps) + "</th>";
    h += '</tr></thead><tbody><tr><th scope="row" class="tc-dato">Datos informados</th>' + ps.map(function (p) { return "<td>" + p.informados + " de 10 datos informados</td>"; }).join("") + vacias + "</tr>";
    S.forEach(function (s) {
      h += '<tr class="tc-seccion"><th scope="colgroup" colspan="4">' + esc(s.titulo + (s.marca || "")) + "</th></tr>";
      s.filas.forEach(function (f) { h += '<tr><th scope="row" class="tc-dato">' + esc(f.label) + "</th>" + f.celdas.map(function (c) { return "<td>" + celda(c) + "</td>"; }).join("") + vacias + "</tr>"; });
    });
    h += '<tr class="tc-seccion"><th scope="colgroup" colspan="4">Contacto</th></tr><tr><th scope="row" class="tc-dato">Contactar</th>' + ps.map(function (p) { return "<td>" + contacto(p, "d") + "</td>"; }).join("") + vacias + "</tr>";
    return h + "</tbody></table></div>";
  }

  /* ---------- mobile: tarjetas resumen, secciones plegables y contacto ---------- */
  function chip(i) { return '<span class="chip-letra"><span class="visually-hidden">Publicación </span>' + LETRAS[i] + "</span>"; }
  function tarjetaM(p, i) {
    return '<article class="cmp-card" aria-label="Publicación ' + LETRAS[i] + ": " + esc(p.titulo) + '"><div class="cmp-card__sup"><div class="cmp-card__foto" role="img" aria-label="Foto de la publicación">' + A.imgFoto(p) + '</div><div class="cmp-card__info"><p class="cmp-card__titulo">' + chip(i) + "<span>" + esc(p.titulo) + '</span></p><p class="cmp-card__fecha">' + dias(p) + "</p></div></div>" +
      A.indicador(p.informados) + '<div class="cmp-card__acciones">' + vinculos(p, "m") + "</div></article>";
  }
  function filaM(f) {
    return '<div class="cmp-dato"><p class="cmp-dato__etiqueta">' + esc(f.label) + '</p><ul class="cmp-dato__lista">' +
      f.celdas.map(function (c, i) { return '<li class="cmp-dato__fila">' + chip(i) + '<span class="cmp-dato__valor">' + celda(c) + "</span></li>"; }).join("") + "</ul></div>";
  }
  function seccionM(s) {
    var ab = !!E.cmpAbiertas[s.id], sin = sinInformar(s), id = "cmp-s-" + s.id;
    return '<section class="cmp-sec' + (ab ? " is-abierta" : "") + '"><h3 class="cmp-sec__h"><button type="button" class="cmp-sec__boton" data-accion="cmp-seccion" data-sec="' + s.id + '" data-foco="m-sec:' + s.id + '" aria-expanded="' + ab + '" aria-controls="' + id + '">' + ico(ab ? "chevron-arriba" : "chevron-abajo") +
      '<span class="cmp-sec__texto"><span class="cmp-sec__titulo">' + esc(s.titulo + (s.marca || "")) + "</span>" + (ab ? "" : '<span class="cmp-sec__resumen">' + esc(s.resumen) + "</span>") + "</span>" +
      (sin ? '<span class="etiqueta etiqueta--borde">' + sin + " sin informar</span>" : "") + '</button></h3><div class="cmp-sec__cuerpo" id="' + id + '"' + (ab ? "" : " hidden") + ">" + (ab ? s.filas.map(filaM).join("") : "") + "</div></section>";
  }
  function contactoM(p, i) {
    return '<div class="cmp-contacto-card"><p class="cmp-card__titulo">' + chip(i) + "<span>" + esc(p.titulo) + "</span></p>" + contacto(p, "m") + "</div>";
  }
  function movil(ps, S) {
    var todas = S.every(function (s) { return E.cmpAbiertas[s.id]; });
    return '<div class="cmp-m d-md-none"><div class="cmp-resumen" id="cmp-resumen">' + ps.map(tarjetaM).join("") + (ps.length < MAX ? libre(ps) : "") + "</div>" +
      '<div class="cmp-m__cab"><h2 class="cmp-m__t">Comparación por sección</h2><button type="button" class="btn btn-texto" data-accion="cmp-todo" data-foco="m-todo">' + (todas ? "Contraer todo" : "Expandir todo") + "</button></div>" +
      '<div class="cmp-secciones">' + S.map(seccionM).join("") + "</div>" +
      '<h2 class="cmp-m__t">Contactar</h2><div class="cmp-contactos">' + ps.map(contactoM).join("") + "</div></div>";
  }
  function leyenda(ps) {
    return '<div class="cmp-leyenda" id="cmp-leyenda" aria-hidden="true">' + ps.map(function (p, i) { return '<span class="cmp-leyenda__item"><span class="chip-letra">' + LETRAS[i] + '</span><span class="cmp-leyenda__nombre">' + esc(p.titulo) + "</span></span>"; }).join("") + "</div>";
  }
  function ubicarLeyenda() {
    var l = document.getElementById("cmp-leyenda"), c = document.getElementById("cmp-resumen"), e = document.getElementById("encabezado");
    if (!l || !c || !e) return;
    var alto = e.offsetHeight; l.style.top = alto + "px";
    l.classList.toggle("is-visible", c.getBoundingClientRect().bottom < alto);
  }

  /* ---------- pantalla ---------- */
  function pantalla() {
    var ps = ids().map(pub);
    if (ps.length < 2) {
      return '<div class="fila-pagina cmp"><div class="cmp__cab"><a class="btn btn-texto ficha__volver" href="#/lista" data-foco="volver">' + ico("chevron-izquierda") + 'Volver a Mi lista</a><h1 class="t-titulo-pantalla" id="titulo" tabindex="-1">Comparar publicaciones</h1></div>' +
        '<section class="estado-vacio" aria-labelledby="t-vacio"><span class="estado-vacio__icono" aria-hidden="true">' + ico("estrella") + '</span><h2 class="estado-vacio__titulo" id="t-vacio">Comparar necesita 2 o más</h2><p class="estado-vacio__texto">Elegí al menos 2 publicaciones guardadas en Mi lista para ponerlas lado a lado.</p><a class="btn btn-primario" href="#/lista" data-foco="ir-lista">Ir a Mi lista</a></section></div>';
    }
    var S = secciones(ps);
    return '<div class="fila-pagina cmp">' + leyenda(ps) + '<div class="cmp__cab"><a class="btn btn-texto ficha__volver" href="#/lista" data-foco="volver">' + ico("chevron-izquierda") + 'Volver a Mi lista</a>' +
      '<div class="cmp__fila"><div class="cmp__titulo"><h1 class="t-titulo-pantalla" id="titulo" tabindex="-1">Comparar publicaciones</h1><p class="cmp__sub">' + ps.length + " de " + MAX + ' publicaciones. Lo que una publicación no informa figura como “No informado”.</p></div>' +
      '<button type="button" class="btn btn-texto cmp__editar d-none d-md-inline-flex" data-accion="condiciones" data-foco="editar-cond">' + (A.cond.hayAlgo() ? "Editar mis condiciones" : "Armar mis condiciones") + "</button></div></div>" +
      tabla(ps, S) + movil(ps, S) +
      '<p class="cmp-nota">“Datos informados” cuenta cuántos de los 10 datos clave tiene la publicación. No significa que la información haya sido verificada.</p></div>';
  }

  /* ---------- ciclo de vida ---------- */
  function alRender() { ubicarLeyenda(); }
  function alRuta(r) {
    if (E.avisoDe === "comparar" && r[0] !== "comparar") { A.cerrarAviso(); E.avisoDe = null; }
    if (E.cmpFoco && E.cmpFoco.ruta === r[0]) { E.focoLlegada = E.cmpFoco.foco; E.cmpFoco = null; }
  }

  /* ---------- acciones ---------- */
  function descartar(id) {
    var antes = ids().slice(), k = pref(), idx = antes.indexOf(id), el = !!E.elegidas[id], quedan = antes.filter(function (x) { return x !== id; });
    delete E.guardadas[id]; delete E.elegidas[id]; E.descartadas[id] = true; E.comparar = quedan;
    function deshacer() {
      delete E.descartadas[id]; E.guardadas[id] = true; if (el) E.elegidas[id] = true; E.comparar = antes;
      if (ruta() === "comparar") { E.foco = pref() + "-ds:" + id; E.verFoco = true; A.render(); }
      else { E.cmpFoco = { ruta: "comparar", foco: pref() + "-ds:" + id }; location.hash = "#/comparar"; }
    }
    if (quedan.length < 2) {                                                   // con una sola publicación ya no hay qué comparar: se vuelve a Mi lista con el aviso
      A.aviso("Descartaste esta publicación.", { texto: "Deshacer" }, { alHacer: deshacer }); E.avisoDe = "lista";
      E.cmpFoco = { ruta: "lista", foco: "titulo" }; location.hash = "#/lista"; return;
    }
    var sig = quedan[idx] || quedan[idx - 1];
    E.foco = k + "-vf:" + sig; E.verFoco = true; A.render();
    A.aviso("Descartaste esta publicación.", { texto: "Deshacer" }, { alHacer: deshacer }); E.avisoDe = "comparar";
  }
  document.addEventListener("click", function (e) {
    if (ruta() !== "comparar") return;
    var t = e.target.closest && e.target.closest("[data-accion]"), a = t && t.getAttribute("data-accion"); if (!a) return;
    if (a === "cmp-descartar") descartar(t.getAttribute("data-id"));
    else if (a === "cmp-seccion") { var s = t.getAttribute("data-sec"); E.cmpAbiertas[s] = !E.cmpAbiertas[s]; E.foco = "m-sec:" + s; A.render(); }
    else if (a === "cmp-todo") {
      var S = secciones(ids().map(pub)), abrir = !S.every(function (x) { return E.cmpAbiertas[x.id]; });
      S.forEach(function (x) { E.cmpAbiertas[x.id] = abrir; }); E.foco = "m-todo"; A.render();
    }
    else if (a === "cmp-agregar") {                                           // se vuelve a Mi lista con estas ya elegidas, para sumar una y volver a comparar
      E.elegidas = {}; ids().forEach(function (id) { E.elegidas[id] = true; }); E.cmpFoco = { ruta: "lista", foco: "titulo" }; location.hash = "#/lista";
    }
  });
  window.addEventListener("scroll", ubicarLeyenda, { passive: true });
  window.addEventListener("resize", ubicarLeyenda);

  A.comparar = { pantalla: pantalla, alRender: alRender, alRuta: alRuta, cantidad: cantidad };
})();
