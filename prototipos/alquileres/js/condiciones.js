/* Prototipo "Alquileres" - Mis condiciones: panel de 520 px en desktop y hoja inferior en mobile, sobre la pantalla de origen.
   Dos conjuntos: las condiciones GUARDADAS (E.cond: las leen Resultados, Ficha y Comparar) y el BORRADOR (U.d: solo vive en el panel).
   Un guardado fallido no toca las guardadas. Comportamiento: Sistema-de-diseno/11-comportamiento-para-el-prototipo.md. Medidas y textos: Figma CON-01 a CON-05.
   Depende de app.js (window.ALQ). Se carga antes de comparar.js, que lee las condiciones guardadas. */
(function () {
  "use strict";
  var A = window.ALQ, E = A.E, esc = A.esc, ico = A.ico;
  var DEMORA = 700;                                   // simula el pedido de guardado (propuesta: 600 a 800 ms, no validado)

  /* ---------- definición de los criterios ---------- */
  // Ambientes y Piso son de selección múltiple con valores exactos (decisión de Gastón, 24/11): quien busca un monoambiente no quiere ver 2 o 3.
  // Los valores se guardan como texto ("1", "2", "3", "4" = 4 o más; "0" = planta baja, "5" = 5° o más) para que los dos selectores usen el mismo código.
  var DEF = {
    max:      { chip: "Alquiler máximo", etq: "Alquiler hasta", tipo: "num", pref: "$", lectura: "en pesos", err: "Ingresá un monto mayor a 0 o dejá el campo vacío." },
    amb:      { chip: "Ambientes", etq: "Ambientes", tipo: "multi", ops: [["1", "Monoambiente"], ["2", "2 ambientes"], ["3", "3 ambientes"], ["4", "4 o más"]], vacio: "Elegí una o más" },
    sup:      { chip: "Superficie mínima", etq: "Superficie mínima", tipo: "num", suf: "m²", lectura: "en metros cuadrados", err: "Ingresá una superficie mayor a 0 o dejá el campo vacío." },
    orient:   { chip: "Orientación", etq: "Orientación", tipo: "multi", ops: ["Norte", "Sur", "Este", "Oeste", "Noreste", "Noroeste"].map(function (o) { return [o, o]; }), vacio: "Elegí una o más" },
    piso:     { chip: "Piso", etq: "Piso", tipo: "multi", ops: [["0", "Planta baja"], ["1", "1°"], ["2", "2°"], ["3", "3°"], ["4", "4°"], ["5", "5° o más"]], vacio: "Elegí una o más" },
    balcon:   { chip: "Balcón", etq: "Balcón", tipo: "fijo", texto: "Que tenga balcón" },
    mascotas: { chip: "Mascotas", etq: "Mascotas", tipo: "fijo", texto: "Que acepte mascotas" },
    gas:      { chip: "Gas natural", etq: "Gas natural", tipo: "fijo", texto: "Que tenga gas natural" }
  };
  var ORDEN = ["max", "amb", "sup", "orient", "piso", "balcon", "mascotas", "gas"];   // orden de los chips de "Agregar otro criterio"
  var GARANTIAS = ["Garantía propietaria", "Seguro de caución", "Garante con recibo de sueldo", "Todavía no tengo garantía"];
  var SIN_GARANTIA = GARANTIAS[3];
  var DOCS = ["Recibo de sueldo", "DNI", "Constancia de monotributo", "Certificado de trabajo"];

  function clonar(o) { return JSON.parse(JSON.stringify(o)); }
  function vacias() { return { crit: [], garantia: [], docs: [] }; }
  // Condiciones guardadas (inventadas, son las del plan de testeo). ?cond=vacias arranca sin ninguna; ?cond=falla fuerza el error de red al guardar.
  E.cond = { crit: [{ k: "max", v: 550000 }, { k: "amb", v: ["2"] }, { k: "orient", v: ["Norte", "Este"] }], garantia: ["Seguro de caución"], docs: ["Recibo de sueldo", "DNI"] };
  if (/[?&]cond=vacias(&|$)/.test(location.search)) E.cond = vacias();
  E.fallaCond = /[?&]cond=falla(&|$)/.test(location.search);
  function hayRequisitos(c) { return c.garantia.length + c.docs.length > 0; }
  function hayAlgo(c) { return c.crit.length + c.garantia.length + c.docs.length > 0; }
  function actualizar() { E.condiciones = hayRequisitos(E.cond); }       // las píldoras de compatibilidad hablan de lo que se puede presentar
  actualizar();

  function valor(k) { for (var i = 0; i < E.cond.crit.length; i++) if (E.cond.crit[i].k === k) return E.cond.crit[i].v; return undefined; }
  function digitos(t) { return String(t == null ? "" : t).replace(/\D/g, ""); }
  function fmt(t) { var d = digitos(t); return d ? Number(d).toLocaleString("es-AR") : ""; }

  /* ---------- borrador ---------- */
  var U = null;                                       // { d: borrador, estado: edit | guardando | error | confirmar, err: {k, msg}, menu: k, opener: clave de foco }
  function aBorrador(c) { var d = clonar(c); d.crit.forEach(function (r) { if (DEF[r.k].tipo === "num") r.v = String(r.v); }); return d; }
  function normal(d) {                                // el borrador pasa a tener la forma de lo guardado: sin filas vacías, listas en orden
    var o = vacias();
    d.crit.forEach(function (r) {
      var t = DEF[r.k].tipo;
      if (t === "num") { var n = Number(digitos(r.v)); if (n > 0) o.crit.push({ k: r.k, v: n }); }
      else if (t === "multi") { var m = DEF[r.k].ops.map(function (x) { return x[0]; }).filter(function (x) { return r.v.indexOf(x) >= 0; }); if (m.length) o.crit.push({ k: r.k, v: m }); }
      else if (t === "sel") o.crit.push({ k: r.k, v: r.v });
      else o.crit.push({ k: r.k, v: true });
    });
    o.garantia = GARANTIAS.filter(function (x) { return d.garantia.indexOf(x) >= 0; });
    o.docs = DOCS.filter(function (x) { return d.docs.indexOf(x) >= 0; });
    return o;
  }
  function sucio() { return JSON.stringify(normal(U.d)) !== JSON.stringify(E.cond); }
  function tiene(k) { return U.d.crit.some(function (r) { return r.k === k; }); }
  function fila(k) { return U.d.crit.filter(function (r) { return r.k === k; })[0]; }
  function nada() { return !hayAlgo(U.d); }
  function validar() {                                // alquiler (o superficie) en 0: inválido; vacío significa "sin tope"
    for (var i = 0; i < U.d.crit.length; i++) {
      var r = U.d.crit[i], def = DEF[r.k];
      if (def.tipo === "num" && String(r.v).trim() !== "" && Number(digitos(r.v)) === 0) return { k: r.k, msg: def.err };
    }
    return null;
  }

  /* ---------- dibujo ---------- */
  var capa = null;
  function campoNum(r) {
    var def = DEF[r.k], id = "cond-i-" + r.k, err = U.err && U.err.k === r.k ? U.err.msg : null;
    return '<div class="campo' + (err ? " campo--error" : "") + '"><label class="campo__etiqueta" for="' + id + '">' + def.etq + '<span class="visually-hidden"> ' + def.lectura + "</span></label>" +
      '<div class="campo__caja">' + (def.pref ? '<span class="campo__prefijo" aria-hidden="true">' + def.pref + "</span>" : "") +
      '<input class="campo__input" id="' + id + '" type="text" inputmode="numeric" autocomplete="off" data-accion="cond-in" data-k="' + r.k + '" data-foco="cond-f:' + r.k + '" value="' + esc(fmt(r.v)) + '"' + (err ? ' aria-invalid="true" aria-describedby="' + id + '-e"' : "") + ">" +
      (def.suf ? '<span class="campo__prefijo" aria-hidden="true">' + def.suf + "</span>" : "") + "</div>" +
      (err ? '<p class="campo__error" id="' + id + '-e">' + ico("error") + esc(err) + "</p>" : "") + "</div>";
  }
  // "2 o 3 ambientes", "Monoambiente o 2 ambientes": el mismo texto en el campo y en la fila de Comparar.
  function textoAmb(v) {
    var n = ["2", "3", "4"].filter(function (x) { return v.indexOf(x) >= 0; }).map(function (x) { return x === "4" ? "4 o más" : x; });
    var l = (v.indexOf("1") >= 0 ? ["Monoambiente"] : []).concat(n);
    return (l.length > 1 ? l.slice(0, -1).join(", ") + " o " + l[l.length - 1] : l[0] || "") + (n.length ? " ambientes" : "");
  }
  function textoSel(r) {
    var def = DEF[r.k];
    if (!r.v.length) return def.vacio;
    if (r.k === "amb") return textoAmb(r.v);
    return def.ops.filter(function (o) { return r.v.indexOf(o[0]) >= 0; }).map(function (o) { return o[1]; }).join(" o ");
  }
  function selector(r) {
    var def = DEF[r.k], id = "cond-s-" + r.k, abierto = U.menu === r.k, vacio = def.tipo === "multi" && !r.v.length, multi = def.tipo === "multi";
    var menu = "";
    if (abierto) {
      menu = '<div class="panel-lista cond-menu" role="listbox" aria-labelledby="' + id + '-l"' + (multi ? ' aria-multiselectable="true"' : "") + ">" + def.ops.map(function (o) {
        var sel = multi ? r.v.indexOf(o[0]) >= 0 : r.v === o[0];
        return '<button type="button" role="option" class="item-lista' + (sel ? " is-elegido" : "") + '" aria-selected="' + sel + '" data-accion="cond-op" data-k="' + r.k + '" data-v="' + esc(o[0]) + '" data-foco="cond-op:' + r.k + ":" + esc(o[0]) + '"><span class="item-lista__texto">' + esc(o[1]) + "</span>" + (sel ? ico("check") : "") + "</button>";
      }).join("") + "</div>";
    }
    return '<div class="campo"><span class="campo__etiqueta" id="' + id + '-l">' + def.etq + "</span>" +
      '<div class="cond-selector"><button type="button" class="selector-orden cond-selector__btn" id="' + id + '" data-accion="cond-sel" data-k="' + r.k + '" data-foco="cond-sel:' + r.k + '" aria-haspopup="listbox" aria-expanded="' + abierto + '" aria-labelledby="' + id + "-l " + id + '">' +
      '<span class="cond-selector__txt' + (vacio ? " is-vacio" : "") + '">' + esc(textoSel(r)) + "</span>" + ico("chevron-abajo") + "</button>" + menu + "</div></div>";
  }
  function criterio(r) {
    var def = DEF[r.k], dentro = def.tipo === "num" ? campoNum(r) : def.tipo === "fijo" ? '<div class="campo"><span class="campo__etiqueta">' + def.etq + '</span><p class="cond-crit__fijo">' + def.texto + "</p></div>" : selector(r);
    return '<div class="cond-crit">' + dentro + '<button type="button" class="btn btn-texto cond-crit__quitar" data-accion="cond-quitar" data-k="' + r.k + '" data-foco="cond-q:' + r.k + '" aria-label="Quitar ' + esc(def.etq) + '">Quitar</button></div>';
  }
  function agregar() {
    var libres = ORDEN.filter(function (k) { return !tiene(k); });
    if (!libres.length) return "";
    var cab = U.d.crit.length ? '<h3 class="cond-sub" id="cond-sub" tabindex="-1" data-foco="cond-sub">Agregar otro criterio</h3>'
      : '<p class="cond-vacio" tabindex="-1" data-foco="cond-vacio" role="status">Todavía no elegiste ningún criterio.</p><h3 class="cond-sub" id="cond-sub">Elegí qué te importa</h3>';
    return '<div class="cond-agregar">' + cab + '<div class="cond-chips" role="group" aria-labelledby="cond-sub">' + libres.map(function (k) {
      return '<button type="button" class="chip" data-accion="cond-add" data-k="' + k + '" data-foco="cond-add:' + k + '">' + ico("mas", "chip__mas") + esc(DEF[k].chip) + "</button>";
    }).join("") + "</div></div>";
  }
  function grupo(titulo, lista, g, marcadas) {
    var id = "cond-g-" + g;
    return '<div class="cond-grupo" role="group" aria-labelledby="' + id + '"><p class="campo__etiqueta" id="' + id + '">' + titulo + "</p>" + lista.map(function (t, i) {
      return '<label class="fila-check"><span class="casilla"><input type="checkbox" class="casilla__input" data-accion="cond-ck" data-g="' + g + '" data-v="' + esc(t) + '" data-foco="cond-ck:' + g + i + '"' + (marcadas.indexOf(t) >= 0 ? " checked" : "") + '><span class="casilla__caja">' + ico("check") + '</span></span><span class="fila-check__texto">' + esc(t) + "</span></label>";
    }).join("") + "</div>";
  }
  function pie() {
    var vacio = nada(), sinNada = vacio && !hayAlgo(E.cond), e = U.estado, h = "";
    if (e === "confirmar") {
      return '<div class="cond-pie cond-pie--confirmar" role="group" aria-label="Tenés cambios sin guardar"><p class="cond-pie__msg" role="alert">' + ico("aviso") + "<span>Tenés cambios sin guardar. Si cerrás ahora, los perdés.</span></p>" +
        '<div class="cond-pie__acciones cond-pie__acciones--confirmar"><button type="button" class="btn btn-primario" data-accion="cond-guardar" data-foco="cond-guardar">Guardar y cerrar</button>' +
        '<button type="button" class="btn btn-secundario" data-accion="cond-descartar" data-foco="cond-descartar">Descartar cambios</button>' +
        '<button type="button" class="btn btn-texto" data-accion="cond-seguir" data-foco="cond-seguir">Seguir editando</button></div></div>';
    }
    if (e === "guardando") {
      return '<div class="cond-pie"><div class="cond-pie__acciones"><button type="button" class="btn btn-primario" aria-busy="true" aria-disabled="true" data-foco="cond-guardar">Guardando…</button>' +
        '<button type="button" class="btn btn-texto" aria-disabled="true" disabled>Borrar todo</button></div></div>';
    }
    if (e === "error") h += '<div class="cond-pie__error" role="alert">' + ico("error") + "<span>No se pudieron guardar tus condiciones. Revisá tu conexión e intentá de nuevo. Tus cambios siguen acá y los resultados siguen usando tus condiciones anteriores.</span></div>";
    if (sinNada && e !== "error") {
      return '<div class="cond-pie"><div class="cond-pie__acciones"><button type="button" class="btn btn-primario disabled" aria-disabled="true" aria-describedby="cond-motivo" data-accion="cond-guardar" data-foco="cond-guardar">Guardar condiciones</button><p class="cond-pie__motivo" id="cond-motivo">Todavía no cargaste nada.</p></div></div>';
    }
    return '<div class="cond-pie">' + h + '<div class="cond-pie__acciones"><button type="button" class="btn btn-primario" data-accion="cond-guardar" data-foco="cond-guardar">' + (e === "error" ? "Reintentar" : "Guardar condiciones") + "</button>" +
      '<button type="button" class="btn btn-texto"' + (vacio ? ' aria-disabled="true" disabled' : ' data-accion="cond-borrar" data-foco="cond-borrar"') + ">Borrar todo</button></div></div>";
  }
  function html() {
    var g = U.estado === "guardando";
    return '<div class="velo velo--cond" data-accion="cond-velo"></div>' +
      '<section class="panel-cond" role="dialog" aria-modal="true" aria-labelledby="cond-titulo"><div class="panel-cond__asa" aria-hidden="true"></div>' +
      '<div class="panel-cond__enc"><h2 class="panel-cond__titulo" id="cond-titulo" tabindex="-1" data-foco="cond-titulo">Mis condiciones</h2><button type="button" class="btn btn-texto btn-icono" data-accion="cond-cerrar" data-foco="cond-x" aria-label="Cerrar Mis condiciones">' + ico("cerrar") + "</button></div>" +
      '<div class="panel-cond__cuerpo"' + (g ? ' inert aria-busy="true"' : "") + '><p class="panel-cond__intro">Todo es opcional. Completá lo que quieras y de a poco: podés volver cuando quieras.</p>' +
      '<h3 class="panel-cond__seccion t-etiqueta">Qué me importa</h3><div class="panel-cond__bloque"><p class="panel-cond__ayuda">Resaltamos estos datos en los resultados y en la comparación. Solo funcionan con datos que la publicación informa en un campo, como balcón o mascotas. Lo que no es un dato, como la luz, va en tus notas.</p>' +
      U.d.crit.map(criterio).join("") + agregar() + "</div>" +
      '<h3 class="panel-cond__seccion t-etiqueta">Lo que puedo presentar</h3><div class="panel-cond__bloque panel-cond__bloque--req"><p class="panel-cond__ayuda">Sirve para decirte si una publicación parece encajar con lo que pide. Nunca pedimos montos de ingresos.</p>' +
      grupo("Garantía que tengo", GARANTIAS, "g", U.d.garantia) + grupo("Documentación que puedo presentar", DOCS, "d", U.d.docs) + "</div></div>" +
      pie() + "</section>";
  }
  // Redibuja el panel sin perder el scroll ni el foco. `foco`: clave a enfocar (por defecto, la del elemento enfocado).
  function pintar(foco) {
    var cuerpo = capa.querySelector(".panel-cond__cuerpo"), st = cuerpo ? cuerpo.scrollTop : 0, act = document.activeElement;
    var clave = foco !== undefined ? foco : (act && act.getAttribute ? act.getAttribute("data-foco") : null);
    capa.innerHTML = html();
    var c2 = capa.querySelector(".panel-cond__cuerpo"); if (c2) c2.scrollTop = st;
    var n = clave && capa.querySelector('[data-foco="' + clave + '"]');
    if (n) { n.focus({ preventScroll: true }); if (n.scrollIntoView && foco !== undefined) n.scrollIntoView({ block: "nearest", behavior: "instant" }); }
    var m = capa.querySelector(".cond-menu"); if (m && m.scrollIntoView) m.scrollIntoView({ block: "nearest", behavior: "instant" });
  }

  /* ---------- abrir, cerrar, guardar ---------- */
  var BLOQUEADOS = ["encabezado", "principal", "pestanas", "cuenta-capa"];
  function bloquear(si) {
    BLOQUEADOS.forEach(function (id) { var n = document.getElementById(id); if (n) { if (si) n.setAttribute("inert", ""); else n.removeAttribute("inert"); } });
    document.documentElement.classList.toggle("cond-abierto", si);
  }
  function abrir(opener) {
    if (U) return;
    A.cerrarAviso();
    U = { d: aBorrador(E.cond), estado: "edit", err: null, menu: null, opener: opener || null };
    bloquear(true); pintar("cond-titulo");
    A.entrada([capa.querySelector(".velo--cond"), capa.querySelector(".panel-cond")]);
  }
  function volverFoco(op) {                           // el foco vuelve a quien abrió el panel; si ya no existe, al avatar (menú) o al título de la pantalla
    var n = op && document.querySelector('[data-foco="' + op + '"]');
    if (!n && op === "mi-cond") n = document.querySelector('[data-foco="' + (window.innerWidth >= 768 ? "av-d" : "av-m") + '"]');
    if (!n) n = document.getElementById("titulo");
    if (n) n.focus({ preventScroll: true });
  }
  function cerrar(redibujar) {
    var op = U && U.opener; U = null; A.salida([].slice.call(capa.children)); capa.innerHTML = ""; bloquear(false);
    if (redibujar) A.render();
    volverFoco(op);
  }
  function pedirCierre() {
    if (!U || U.estado === "guardando") return;
    if (U.menu) { U.menu = null; }
    if (sucio()) { U.estado = "confirmar"; pintar("cond-seguir"); } else cerrar(false);
  }
  function guardar() {
    var v = validar();
    if (v) { U.err = v; U.estado = "edit"; U.menu = null; pintar("cond-f:" + v.k); return; }
    U.err = null; U.menu = null; U.estado = "guardando"; pintar("cond-guardar");
    setTimeout(function () {
      if (!U || U.estado !== "guardando") return;
      if (E.fallaCond) { U.estado = "error"; pintar("cond-guardar"); return; }       // el borrador queda como está y E.cond no se toca
      E.cond = normal(U.d); actualizar();
      cerrar(true);
      A.aviso("Condiciones guardadas.");
    }, DEMORA);
  }

  /* ---------- eventos ---------- */
  document.addEventListener("click", function (e) {
    if (!U) return;
    var t = e.target.closest && e.target.closest("[data-accion]"), a = t && t.getAttribute("data-accion"), k = t && t.getAttribute("data-k");
    if (U.menu && a !== "cond-sel" && a !== "cond-op") { U.menu = null; if (!a) { pintar(); return; } }
    if (!a || a.indexOf("cond-") !== 0) return;
    if (t.getAttribute("aria-disabled") === "true") return;
    if (U.estado === "guardando") return;
    if (a === "cond-cerrar" || a === "cond-velo") pedirCierre();
    else if (a === "cond-add") { var d = DEF[k]; U.d.crit.push({ k: k, v: d.tipo === "num" ? "" : d.tipo === "multi" ? [] : d.tipo === "sel" ? d.def : true }); U.estado = U.estado === "error" ? "edit" : U.estado; pintar(d.tipo === "fijo" ? "cond-q:" + k : d.tipo === "num" ? "cond-f:" + k : "cond-sel:" + k); }
    else if (a === "cond-quitar") {
      var i = U.d.crit.indexOf(fila(k)); U.d.crit.splice(i, 1); if (U.err && U.err.k === k) U.err = null;
      var sig = U.d.crit[i] || U.d.crit[i - 1];
      pintar(sig ? (DEF[sig.k].tipo === "num" ? "cond-f:" : DEF[sig.k].tipo === "fijo" ? "cond-q:" : "cond-sel:") + sig.k : U.d.crit.length ? null : "cond-vacio");
    }
    else if (a === "cond-sel") { U.menu = U.menu === k ? null : k; var r = fila(k); pintar(U.menu ? "cond-op:" + k + ":" + (DEF[k].tipo === "sel" ? r.v : (r.v[0] || DEF[k].ops[0][0])) : "cond-sel:" + k); }
    else if (a === "cond-op") {
      var r2 = fila(k), def = DEF[k], v = t.getAttribute("data-v");
      if (def.tipo === "sel") { r2.v = Number(v); U.menu = null; pintar("cond-sel:" + k); }
      else { var j = r2.v.indexOf(v); if (j >= 0) r2.v.splice(j, 1); else r2.v.push(v); pintar("cond-op:" + k + ":" + v); }
    }
    else if (a === "cond-guardar") guardar();
    else if (a === "cond-borrar") { U.d = vacias(); U.err = null; U.menu = null; if (U.estado === "error") U.estado = "edit"; pintar("cond-vacio"); }
    else if (a === "cond-seguir") { U.estado = "edit"; pintar("cond-x"); }
    else if (a === "cond-descartar") cerrar(false);
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!U || !t.getAttribute || t.getAttribute("data-accion") !== "cond-ck") return;
    var l = t.getAttribute("data-g") === "g" ? U.d.garantia : U.d.docs, v = t.getAttribute("data-v"), i = l.indexOf(v);
    if (t.checked && i < 0) l.push(v); else if (!t.checked && i >= 0) l.splice(i, 1);
    if (t.getAttribute("data-g") === "g" && t.checked) {                         // "Todavía no tengo garantía" no se combina con una garantía concreta
      if (v === SIN_GARANTIA) U.d.garantia = [SIN_GARANTIA]; else U.d.garantia = U.d.garantia.filter(function (x) { return x !== SIN_GARANTIA; });
    }
    if (U.estado === "error") U.estado = "edit";
    pintar();
  });
  document.addEventListener("input", function (e) {
    var t = e.target; if (!U || !t.getAttribute || t.getAttribute("data-accion") !== "cond-in") return;
    var k = t.getAttribute("data-k"), antes = digitos(t.value.slice(0, t.selectionStart)).length, d = digitos(t.value);
    fila(k).v = d; t.value = fmt(d);
    var pos = 0, c = 0; while (pos < t.value.length && c < antes) { if (/\d/.test(t.value[pos])) c++; pos++; }
    t.setSelectionRange(pos, pos);
    if (U.err && U.err.k === k) {                                                  // al escribir, el error se va
      U.err = null; var caja = t.closest(".campo"); caja.classList.remove("campo--error"); t.removeAttribute("aria-invalid"); t.removeAttribute("aria-describedby");
      var m = caja.querySelector(".campo__error"); if (m) m.remove();
    }
    if (U.estado === "error") { U.estado = "edit"; var p = capa.querySelector(".cond-pie"); if (p) p.outerHTML = pie(); }
    else if (U.estado === "edit") { var p2 = capa.querySelector(".cond-pie"); if (p2 && (nada() || p2.querySelector(".disabled"))) p2.outerHTML = pie(); }
  });
  document.addEventListener("keydown", function (e) {
    if (!U) return;
    if (e.key === "Escape") {
      e.stopPropagation(); e.preventDefault();
      if (U.estado === "guardando") return;
      if (U.menu) { var k = U.menu; U.menu = null; pintar("cond-sel:" + k); }
      else if (U.estado === "confirmar") { U.estado = "edit"; pintar("cond-x"); }
      else pedirCierre();
      return;
    }
    if (U.menu && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End")) {
      var ops = Array.prototype.slice.call(capa.querySelectorAll(".cond-menu [role=option]")), i = ops.indexOf(document.activeElement);
      var j = e.key === "Home" ? 0 : e.key === "End" ? ops.length - 1 : e.key === "ArrowDown" ? Math.min(ops.length - 1, i + 1) : Math.max(0, i - 1);
      if (ops[j]) ops[j].focus(); e.preventDefault(); return;
    }
    if (e.key === "ArrowDown" && document.activeElement && document.activeElement.getAttribute("data-accion") === "cond-sel" && !U.menu) { document.activeElement.click(); e.preventDefault(); return; }
    if (e.key === "Tab") {                                                         // el foco no sale del panel
      var f = Array.prototype.slice.call(capa.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex="0"]')).filter(function (n) { return n.offsetParent !== null && !n.closest("[inert]"); });
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement.id === "cond-titulo")) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
    }
  }, true);
  window.addEventListener("hashchange", function () { if (U) { U = null; capa.innerHTML = ""; bloquear(false); } });

  document.addEventListener("DOMContentLoaded", function () {
    capa = document.createElement("div"); capa.id = "cond-capa"; document.body.appendChild(capa);
  });

  A.cond = {
    abrir: abrir, valor: valor, textoAmb: textoAmb, hayAlgo: function () { return hayAlgo(E.cond); }, hayRequisitos: function () { return hayRequisitos(E.cond); },
    abierto: function () { return !!U; }, falla: function (si) { E.fallaCond = si !== false; }, vaciar: function () { E.cond = vacias(); actualizar(); A.render(); },
    DEF: DEF
  };
})();
