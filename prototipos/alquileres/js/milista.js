/* Prototipo "Alquileres" - Mi lista: tarjetas con casilla para comparar, nota, Descartar y Quitar (con Deshacer), grupo "Descartadas",
   barra de comparar y estado vacío. Depende de app.js (window.ALQ) y de ficha.js (notas). Medidas y textos: Figma LIS-01 a LIS-05. */
(function () {
  "use strict";
  var A = window.ALQ, E = A.E, esc = A.esc, ico = A.ico, P = A.P;
  var MAX = 3;                                   // máximo de publicaciones para comparar
  E.descartadasAbierta = false;                  // grupo "Descartadas" abierto o cerrado
  E.avisoDe = null;                              // pantalla dueña del aviso temporal que está a la vista

  function pub(id) { return P.filter(function (p) { return p.id === id; })[0]; }
  function en(obj) { return P.filter(function (p) { return obj[p.id]; }); }                       // en el orden de la lista de datos (estable: Deshacer vuelve al mismo lugar)
  function guardadas() { return en(E.guardadas); }                                                // incluye las no disponibles
  function disponibles() { return guardadas().filter(function (p) { return p.disponible; }); }
  function elegidas() { return disponibles().filter(function (p) { return E.elegidas[p.id]; }); }
  function descartadas() { return en(E.descartadas); }
  function plural(n, uno, varios) { return n + " " + (n === 1 ? uno : varios); }
  function nota(id) { return (E.notas && E.notas[id]) || ""; }

  /* ---------- anuncio para lector de pantalla (fuera de lo que se vuelve a dibujar) ---------- */
  var elAnuncio = null;
  function anunciar(t) {
    if (!elAnuncio) { elAnuncio = document.createElement("div"); elAnuncio.className = "visually-hidden"; elAnuncio.setAttribute("role", "status"); document.body.appendChild(elAnuncio); }
    elAnuncio.textContent = ""; setTimeout(function () { elAnuncio.textContent = t; }, 50);
  }

  /* ---------- escenarios de prueba (los usa la herramienta "Probar estados" y la dirección ?escenario=) ---------- */
  var NOTAS = { p02: "Luminoso a la mañana. Llamar antes de las 18 h.", p03: "Preguntar por la dirección exacta.", p04: "Pedían $ 640.000 sin expensas.", p05: "preguntar por la humedad del balcón", p07: "Pedían garantía propietaria." };
  var ESCENARIOS = {
    // T5 del plan de testeo: tres guardadas, una de ellas no disponible
    t5: { g: ["p01", "p02", "p03"], nd: ["p03"], d: [], n: ["p02", "p03"] },
    // el estado de LIS-01 en Figma: 4 guardadas, 1 no disponible, 1 descartada y 3 elegidas
    completo: { g: ["p01", "p02", "p03", "p05", "p07"], nd: ["p07"], d: ["p04"], e: ["p01", "p02", "p03"], n: ["p02", "p03", "p04", "p05", "p07"] },
    // LIS-03: queda una guardada y una descartada
    una: { g: ["p02"], nd: [], d: ["p04"], n: ["p02", "p04"] },
    // LIS-05
    vacia: { g: [], nd: [], d: [], n: [] }
  };
  function escenario(nombre) {
    var s = ESCENARIOS[nombre]; if (!s) return false;
    P.forEach(function (p) { p.disponible = s.nd.indexOf(p.id) < 0; });
    E.guardadas = {}; E.descartadas = {}; E.elegidas = {};
    s.g.forEach(function (id) { E.guardadas[id] = true; }); s.d.forEach(function (id) { E.descartadas[id] = true; }); (s.e || []).forEach(function (id) { E.elegidas[id] = true; });
    E.notas = E.notas || {}; s.n.forEach(function (id) { if (NOTAS[id]) E.notas[id] = NOTAS[id]; });
    A.cerrarAviso(); E.descartadasAbierta = false;
    return true;
  }
  var m = /[?&]escenario=([a-z0-9]+)/.exec(location.search); if (m) escenario(m[1]);

  /* ---------- tarjeta ---------- */
  function tarjeta(p, n) {
    var nd = !p.disponible, el = !nd && !!E.elegidas[p.id], tope = !nd && !el && n >= MAX, t = nota(p.id);
    var h = '<article class="tarjeta-lista' + (el ? " is-elegida" : "") + (tope ? " is-tope" : "") + (nd ? " is-baja" : "") + '" data-id="' + p.id + '"><div class="tarjeta-res__foto" role="img" aria-label="Foto de la publicación">' + A.imgFoto(p) + '</div>';
    if (!nd) h += '<div class="tarjeta-lista__seleccion"><label class="casilla"><input type="checkbox" class="casilla__input" data-accion="elegir" data-id="' + p.id + '" data-foco="ch:' + p.id + '" aria-label="Elegir para comparar: ' + esc(p.titulo) + '"' + (tope ? ' aria-describedby="tope-' + p.id + '"' : "") + (el ? " checked" : "") + (tope ? " disabled" : "") + '><span class="casilla__caja">' + ico("check") + "</span></label></div>";
    h += '<div class="tarjeta-res__contenido"><div class="tarjeta-lista__info"><h3 class="tarjeta-res__titulo"><a href="#/ficha/' + p.id + '" data-foco="lt:' + p.id + '">' + esc(p.titulo) + "</a></h3>";
    if (!nd) h += '<p class="tarjeta-res__direccion">' + A.direccion(p) + '</p><p class="tarjeta-res__espec">' + p.amb + " amb - " + (p.m2 != null ? p.m2 + " m² - " : "") + p.banos + (p.banos > 1 ? " baños" : " baño") + "</p>";
    h += '<p class="tarjeta-res__antiguedad">Publicada hace ' + p.dias + (p.dias === 1 ? " día" : " días") + "</p>";
    if (nd) h += '<div class="aviso-tarjeta aviso-tarjeta--error">' + ico("error", "icono--16") + "<span>Esta publicación ya no está disponible.</span></div>";
    else {
      if (tope) h += '<div class="aviso-tarjeta" id="tope-' + p.id + '">' + ico("info", "icono--16") + "<span>Ya elegiste " + MAX + ", que es el máximo. Quitá una para elegir esta.</span></div>";
      h += '<div class="tarjeta-res__precio"><div class="tarjeta-res__precio-fila"><span class="tarjeta-res__precio-valor">' + A.precioMes(p) + '</span><span class="tarjeta-res__expensas">' + A.expensasTxt(p) + "</span></div>" + A.total(p) + "</div>" + A.indicador(p.informados) + A.etiquetas(p, 3) + A.compat(p);
    }
    if (t) h += '<p class="tarjeta-lista__nota"><span class="visually-hidden">Tu nota: </span><span aria-hidden="true">Nota: </span>' + esc(t) + "</p>";
    h += '</div><div class="tarjeta-lista__acciones">';
    if (!nd) h += '<a class="btn btn-secundario" href="#/ficha/' + p.id + '" data-foco="vf:' + p.id + '">Ver ficha<span class="visually-hidden">: ' + esc(p.titulo) + '</span></a><button type="button" class="btn btn-texto" data-accion="descartar" data-id="' + p.id + '" data-foco="ds:' + p.id + '">Descartar<span class="visually-hidden">: ' + esc(p.titulo) + "</span></button>";
    h += '<button type="button" class="btn btn-texto-neutro" data-accion="quitar" data-id="' + p.id + '" data-foco="qt:' + p.id + '">Quitar<span class="visually-hidden">: ' + esc(p.titulo) + "</span></button></div></div></article>";
    return h;
  }

  /* ---------- grupo "Descartadas" ---------- */
  function grupoDescartadas() {
    var d = descartadas(); if (!d.length) return "";
    var ab = E.descartadasAbierta;
    var h = '<section class="grupo-desc' + (ab ? " is-abierto" : "") + '" aria-labelledby="t-desc"><h2 class="grupo-desc__encabezado" id="t-desc"><button type="button" class="grupo-desc__boton" data-accion="desc-abrir" data-foco="desc-cab" aria-expanded="' + ab + '" aria-controls="desc-cuerpo">' + ico(ab ? "chevron-arriba" : "chevron-abajo") +
      '<span class="grupo-desc__texto"><span class="grupo-desc__titulo">Descartadas (' + d.length + ")</span>" + (ab ? "" : '<span class="grupo-desc__vista">' + d.map(function (p) { return esc(p.titulo); }).join(", ") + "</span>") + "</span></button></h2>";
    h += '<div class="grupo-desc__cuerpo" id="desc-cuerpo"' + (ab ? "" : " hidden") + ">";
    if (ab) d.forEach(function (p) {
      var t = nota(p.id);
      h += '<div class="descartada" data-id="' + p.id + '"><p class="descartada__titulo">' + esc(p.titulo) + "</p>" + (t ? '<p class="descartada__nota">Nota: “' + esc(t) + "”</p>" : "") +
        '<div class="descartada__acciones"><button type="button" class="btn btn-texto" data-accion="reconsiderar" data-id="' + p.id + '" data-foco="rc:' + p.id + '">Volver a considerar<span class="visually-hidden">: ' + esc(p.titulo) + '</span></button><button type="button" class="btn btn-texto-neutro" data-accion="quitar" data-id="' + p.id + '" data-foco="qd:' + p.id + '">Quitar<span class="visually-hidden">: ' + esc(p.titulo) + "</span></button></div></div>";
    });
    return h + "</div></section>";
  }

  /* ---------- pantalla ---------- */
  function resumen(g, nd, d) {
    var partes = []; if (g) partes.push(plural(g, "guardada", "guardadas")); if (nd) partes.push(plural(nd, "no disponible", "no disponibles")); if (d) partes.push(plural(d, "descartada", "descartadas"));
    var t = partes.length > 1 ? partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1] : partes[0] || "";
    return t + ". " + (g >= 2 ? "Elegí hasta " + MAX + " para comparar." : "Para comparar necesitás al menos 2.");
  }
  function pantalla() {
    var gs = guardadas(), disp = disponibles(), nd = gs.length - disp.length, d = descartadas().length, n = elegidas().length;
    var vacia = !gs.length;
    var h = '<div class="fila-pagina lista"><div class="lista__titulo"><h1 class="t-titulo-pantalla lista__h1" id="titulo" tabindex="-1" data-foco="titulo">Mi lista</h1><p class="lista__resumen" id="lista-resumen">' + (vacia ? "Todavía no guardaste publicaciones." : resumen(disp.length, nd, d)) + "</p></div>";
    if (vacia) {
      h += '<section class="estado-vacio" aria-labelledby="t-vacio"><span class="estado-vacio__icono" aria-hidden="true">' + ico("estrella") + '</span><h2 class="estado-vacio__titulo" id="t-vacio">Tu lista está vacía</h2><p class="estado-vacio__texto">Guardá con la estrella las publicaciones que te interesen. Desde acá vas a poder compararlas y anotar lo que averigües.</p><a class="btn btn-primario" href="' + A.hrefBuscar() + '" data-foco="buscar-v">Buscar publicaciones</a></section>';
    } else {
      if (disp.length < 2) h += '<div class="aviso-con-accion"><div class="aviso-linea">' + ico("info", "icono--16") + "<span>" + (disp.length === 1 ? "Guardá otra publicación para poder comparar." : "Guardá al menos 2 publicaciones para poder comparar.") + ' Podés buscarla desde Resultados.</span></div><a class="btn btn-texto" href="' + A.hrefBuscar() + '" data-foco="buscar-a">Buscar publicaciones</a></div>';
      h += '<div class="grilla-lista">' + gs.map(function (p) { return tarjeta(p, n); }).join("") + "</div>";
    }
    return h + grupoDescartadas() + "</div>";
  }

  /* ---------- barra de comparar (fija, sobre las pestañas en mobile) ---------- */
  function barra() {
    var gs = guardadas(); if (!gs.length) return "";                                  // lista vacía: sin barra (LIS-05)
    var disp = disponibles().length, n = elegidas().length, tit, msj, limpiar = "", btn;
    if (disp < 2) { tit = "Comparar necesita 2 o más"; msj = "Hoy tenés " + plural(disp, "publicación guardada", "publicaciones guardadas") + "."; btn = '<button type="button" class="btn btn-primario" disabled>Comparar</button>'; }
    else {
      tit = ["0 elegidas", "1 elegida", "2 de " + MAX + " elegidas", MAX + " de " + MAX + " elegidas"][n];
      msj = ["Elegí 2 o 3 publicaciones para compararlas.", "Elegí al menos una más.", "Podés elegir una más.", ""][n];
      limpiar = '<button type="button" class="btn btn-texto" data-accion="limpiar" data-foco="limpiar"' + (n === 0 ? " disabled" : "") + ">Limpiar</button>";
      btn = '<button type="button" class="btn btn-primario" data-accion="comparar" data-foco="comparar"' + (n < 2 ? " disabled" : "") + ">Comparar" + (n >= 2 ? " (" + n + ")" : "") + "</button>";
    }
    return '<div class="barra-comparar-fija" id="barra-comparar"><div class="barra-comparar"><div class="barra-comparar__info"><span class="barra-comparar__contador">' + tit + "</span>" + (msj ? '<span class="barra-comparar__mensaje">' + msj + "</span>" : "") + '</div><div class="barra-comparar__acciones">' + limpiar + btn + "</div></div></div>";
  }

  /* ---------- reservar lugar abajo para la barra y para el aviso de Quitar (que no vence y no se puede cerrar) ---------- */
  function medir() {
    var raiz = document.documentElement;
    if (ruta() !== "lista") { raiz.style.removeProperty("--alto-barra"); raiz.style.removeProperty("--reserva"); return; }
    var b = document.getElementById("barra-comparar"), hb = b ? b.offsetHeight : 0;
    var av = document.querySelector("#avisos .aviso-temporal"), ha = av && E.avisoDe === "lista" && E.avisoSinVencer ? av.offsetHeight + 24 : 0;
    raiz.style.setProperty("--alto-barra", hb + "px"); raiz.style.setProperty("--reserva", (hb + ha) + "px");
  }
  function ruta() { return (location.hash || "").replace(/^#\/?/, "").split("/")[0]; }
  function alRender(r) { medir(); }
  function alRuta(r) { if (r[0] !== "lista" && E.avisoDe === "lista") { A.cerrarAviso(); E.avisoDe = null; } }
  function cierraQuitar() { if (E.avisoDe === "lista" && E.avisoSinVencer) { A.cerrarAviso(); E.avisoDe = null; } }

  /* ---------- acciones ---------- */
  function siguienteFoco(id, clave) {                  // a dónde va el foco cuando una tarjeta desaparece: la que sigue, la anterior o el título
    var l = clave === "desc" ? descartadas() : guardadas(), i = -1;
    l.forEach(function (p, k) { if (p.id === id) i = k; });
    var o = l[i + 1] || l[i - 1];
    if (!o) return clave === "desc" ? (descartadas().length > 1 ? "desc-cab" : "titulo") : "titulo";
    return clave === "desc" ? "rc:" + o.id : (o.disponible ? "vf:" : "qt:") + o.id;
  }
  function conAviso(texto, vence, alHacer) {
    A.aviso(texto, { texto: "Deshacer" }, { sinVencer: !vence, alHacer: alHacer }); E.avisoDe = "lista"; medir();
  }
  function restaurar(id, s, foco) {
    delete E.guardadas[id]; delete E.descartadas[id];
    if (s.desc) E.descartadas[id] = true; else E.guardadas[id] = true;
    if (s.el && elegidas().length < MAX) E.elegidas[id] = true;
    E.foco = foco; E.verFoco = true; A.render(); medir(); anunciar("Publicación restaurada.");
  }
  function foto(id) { return { desc: !!E.descartadas[id], el: !!E.elegidas[id] }; }
  function sacar(id, desc) {                           // quita de la lista o descarta; devuelve cómo estaba para poder deshacer
    var s = foto(id), foco = siguienteFoco(id, s.desc ? "desc" : "lista");
    delete E.guardadas[id]; delete E.elegidas[id]; if (!desc) delete E.descartadas[id]; else E.descartadas[id] = true;
    E.foco = foco; E.verFoco = true; A.render();
    return s;
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-accion]"), a = t && t.getAttribute("data-accion"); if (!a || ruta() !== "lista") return;
    var id = t.getAttribute("data-id");
    if (a === "descartar") {
      var s = sacar(id, true);
      conAviso("Descartaste esta publicación.", true, function () { restaurar(id, { desc: false, el: s.el }, "ds:" + id); });
    } else if (a === "quitar") {
      var q = sacar(id, false);
      conAviso("Quitaste esta publicación.", false, function () { restaurar(id, q, q.desc ? "rc:" + id : (pub(id).disponible ? "vf:" : "qt:") + id); });
    } else if (a === "reconsiderar") {
      cierraQuitar(); delete E.descartadas[id]; E.guardadas[id] = true; E.foco = descartadas().length ? "desc-cab" : "vf:" + id; E.verFoco = true; A.render(); anunciar("Publicación restaurada en tu lista.");
    } else if (a === "desc-abrir") { E.descartadasAbierta = !E.descartadasAbierta; E.foco = "desc-cab"; A.render(); medir(); }
    else if (a === "limpiar") { cierraQuitar(); E.elegidas = {}; E.foco = "titulo"; A.render(); anunciar("0 elegidas."); }
    else if (a === "comparar") { cierraQuitar(); E.comparar = elegidas().map(function (p) { return p.id; }); location.hash = "#/comparar"; }
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.getAttribute || t.getAttribute("data-accion") !== "elegir") return;
    var id = t.getAttribute("data-id"); cierraQuitar();
    if (t.checked && elegidas().length < MAX) E.elegidas[id] = true; else delete E.elegidas[id];
    E.foco = "ch:" + id; A.render(); medir();
    var n = elegidas().length; anunciar(n === 0 ? "0 elegidas." : n + " de " + MAX + " elegidas." + (n >= MAX ? " Llegaste al máximo." : ""));
  });
  window.addEventListener("resize", medir);

  A.lista = { pantalla: pantalla, barra: barra, alRender: alRender, alRuta: alRuta, escenario: escenario };
})();
