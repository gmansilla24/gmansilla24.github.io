/* Búsqueda (BUS-01 a BUS-06): formulario con ubicación (combobox con lista local), tipo de inmueble, moneda y alquiler máximo.
   Rutas: #/buscar (nueva) y #/buscar/editar (precargada con la última búsqueda). Al buscar, guarda E.busqueda y va a Resultados.
   Límites del prototipo: la lista de lugares es local y fija; la ubicación solo cambia el resumen de Resultados (las publicaciones son las mismas). */
(function () {
  "use strict";
  var A = window.ALQ, E = A.E, esc = A.esc, ico = A.ico;
  var LUGARES = [                                      // [texto de la lista, texto corto del resumen]
    ["La Plata, Buenos Aires", "La Plata"], ["La Plata - Casco Urbano", "Casco Urbano (La Plata)"], ["La Plata - Los Hornos", "Los Hornos (La Plata)"],
    ["La Plata - Tolosa", "Tolosa (La Plata)"], ["La Plata - Ringuelet", "Ringuelet (La Plata)"], ["La Plata - City Bell", "City Bell (La Plata)"],
    ["La Plata - Gonnet", "Gonnet (La Plata)"], ["La Plata - Villa Elisa", "Villa Elisa (La Plata)"], ["Berisso, Buenos Aires", "Berisso"],
    ["Ensenada, Buenos Aires", "Ensenada"], ["Mar del Plata, Buenos Aires", "Mar del Plata"], ["Bahía Blanca, Buenos Aires", "Bahía Blanca"]
  ];
  var TIPOS = ["Cualquiera", "Departamento", "Casa", "PH"];   // los ambientes (incluido monoambiente) van aparte: un PH o un departamento pueden ser monoambiente
  var U = null;                                        // borrador del formulario: { modo, texto, lugar (índice o null), tipo, amb (valores "1".."4" como en Mis condiciones), menu (selector de ambientes abierto), moneda, max (texto), abierta, activo, errMax }
  function $(s) { return document.querySelector(s); }
  function digitos(t) { return String(t == null ? "" : t).replace(/\D/g, ""); }
  function fmt(t) { var d = digitos(t); return d ? Number(d).toLocaleString("es-AR") : ""; }
  function norm(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
  // Cada palabra escrita tiene que ser el comienzo de alguna palabra del lugar ("la p" encuentra "La Plata"). Máximo 5.
  function coincidencias(t) {
    var q = norm(t); if (!q) return [];
    var pal = q.split(" ");
    return LUGARES.map(function (l, i) { return { i: i, w: norm(l[0]).split(" ") }; }).filter(function (o) {
      return pal.every(function (p) { return o.w.some(function (w) { return w.indexOf(p) === 0; }); });
    }).slice(0, 5).map(function (o) { return o.i; });
  }
  function nuevo(modo) {
    var b = E.busqueda;
    if (modo === "editar") return { modo: modo, texto: LUGARES[b.lugar][0], lugar: b.lugar, tipo: b.tipo, amb: (b.amb || []).slice(), menu: false, moneda: b.moneda, max: b.max ? String(b.max) : "", abierta: false, activo: -1, errMax: false };
    return { modo: modo, texto: "", lugar: null, tipo: "Cualquiera", amb: [], menu: false, moneda: "ARS", max: "", abierta: false, activo: -1, errMax: false };
  }
  function sugs() { return U.lugar === null ? coincidencias(U.texto) : []; }

  /* ---------- piezas que cambian al escribir ---------- */
  function panelHtml(s) {
    if (!(U.abierta && s.length)) return "";
    return '<div class="panel-lista bus-lista" role="listbox" id="bus-lista" aria-label="Ubicaciones sugeridas">' + s.map(function (i, k) {
      return '<div role="option" id="bus-op-' + k + '" class="item-lista' + (k === U.activo ? " is-teclado" : "") + '" aria-selected="' + (k === U.activo) + '" data-accion="bus-op" data-i="' + i + '"><span class="item-lista__texto">' + esc(LUGARES[i][0]) + "</span></div>";
    }).join("") + "</div>";
  }
  function msgHtml(s) {
    var t = U.texto.trim();
    if (U.lugar === null && norm(t).length >= 2 && !s.length) return '<p class="campo__error" id="bus-ubi-err">' + ico("error") + "<span>No encontramos “" + esc(t) + "”. Probá con el nombre de la localidad o del barrio.</span></p>";
    return "";
  }
  function acciones() {
    var b = $("#bus-buscar"), mo = $("#bus-motivo"); if (!b) return;
    var ok = U.lugar !== null, motivo = !ok && U.texto.trim() !== "";
    b.classList.toggle("disabled", !ok);
    if (ok) { b.removeAttribute("aria-disabled"); b.removeAttribute("aria-describedby"); } else { b.setAttribute("aria-disabled", "true"); b.setAttribute("aria-describedby", motivo ? "bus-motivo" : "bus-intro"); }
    mo.textContent = motivo ? "Para buscar, elegí una ubicación de la lista." : "";
  }
  function patch() {
    var inp = $("#bus-ubi"); if (!inp) return;
    var s = sugs(), pan = $("#bus-panel"); pan.innerHTML = panelHtml(s);
    var abierta = !!pan.firstChild;
    inp.setAttribute("aria-expanded", abierta ? "true" : "false");
    if (abierta && U.activo >= 0) inp.setAttribute("aria-activedescendant", "bus-op-" + U.activo); else inp.removeAttribute("aria-activedescendant");
    if (abierta && window.innerWidth < 768 && pan.firstChild.scrollIntoView) pan.firstChild.scrollIntoView({ block: "nearest", behavior: "instant" });
    var m = msgHtml(s); $("#bus-ubi-msg").innerHTML = m;
    $("#bus-ubi-campo").classList.toggle("campo--error", !!m);
    if (m) inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    $("#bus-estado").textContent = abierta ? s.length + (s.length === 1 ? " sugerencia" : " sugerencias") + ". Usá las flechas para recorrerlas." : "";
    acciones();
  }
  function patchMax() {
    var inp = $("#bus-max"), campo = $("#bus-max-campo"), msg = $("#bus-max-msg"); if (!inp) return;
    campo.classList.toggle("campo--error", U.errMax);
    msg.innerHTML = U.errMax ? '<p class="campo__error" id="bus-max-err">' + ico("error") + "<span>Ingresá un monto mayor a 0 o dejá el campo vacío.</span></p>" : "";
    if (U.errMax) { inp.setAttribute("aria-invalid", "true"); inp.setAttribute("aria-describedby", "bus-max-err bus-max-ayuda"); } else { inp.removeAttribute("aria-invalid"); inp.setAttribute("aria-describedby", "bus-max-ayuda"); }
  }
  function elegir(i) {
    U.lugar = i; U.texto = LUGARES[i][0]; U.abierta = false; U.activo = -1;
    var inp = $("#bus-ubi"); inp.value = U.texto; patch(); $("#bus-estado").textContent = "Elegiste " + U.texto + ".";
  }

  /* ---------- Ambientes: el mismo selector múltiple de Mis condiciones (A.cond.DEF.amb), con "Cualquiera" cuando no hay nada elegido ---------- */
  function ambHtml() {
    var ops = A.cond.DEF.amb.ops, vacio = !U.amb.length;
    var menu = U.menu ? '<div class="panel-lista cond-menu" role="listbox" aria-multiselectable="true" aria-labelledby="bus-amb-l">' + ops.map(function (o) {
      var sel = U.amb.indexOf(o[0]) >= 0;
      return '<button type="button" role="option" class="item-lista' + (sel ? " is-elegido" : "") + '" aria-selected="' + sel + '" data-accion="bus-amb-op" data-v="' + o[0] + '" data-foco="bus-amb-op:' + o[0] + '"><span class="item-lista__texto">' + esc(o[1]) + "</span>" + (sel ? ico("check") : "") + "</button>";
    }).join("") + "</div>" : "";
    return '<span class="campo__etiqueta" id="bus-amb-l">Ambientes <span class="campo__opcional">Opcional</span></span><div class="cond-selector">' +
      '<button type="button" class="selector-orden cond-selector__btn" id="bus-amb" data-accion="bus-amb" data-foco="bus-amb" aria-haspopup="listbox" aria-expanded="' + U.menu + '" aria-labelledby="bus-amb-l bus-amb">' +
      '<span class="cond-selector__txt' + (vacio ? " is-vacio" : "") + '">' + (vacio ? "Cualquiera" : esc(A.cond.textoAmb(U.amb))) + "</span>" + ico("chevron-abajo") + "</button>" + menu + "</div>";
  }
  function patchAmb(foco) {
    var w = $("#bus-amb-wrap"); if (!w) return;
    w.innerHTML = ambHtml();
    var f = foco && w.querySelector('[data-foco="' + foco + '"]'); if (f) f.focus();
    if (U.menu && window.innerWidth < 768) { var m = w.querySelector(".cond-menu"); if (m && m.scrollIntoView) m.scrollIntoView({ block: "nearest", behavior: "instant" }); }
  }
  function cerrarAmb(foco) { if (U && U.menu) { U.menu = false; patchAmb(foco); } }

  /* ---------- pantalla ---------- */
  function pantalla(modo) {
    if (!U || U.modo !== modo) U = nuevo(modo);
    var ed = modo === "editar", s = sugs(), n = Object.keys(E.guardadas).length, ok = U.lugar !== null, motivo = !ok && U.texto.trim() !== "";
    var chips = TIPOS.map(function (t, i) {
      return '<input type="radio" class="btn-check" name="bus-tipo" id="bus-t' + i + '" value="' + t + '" data-foco="bus-t' + i + '"' + (U.tipo === t ? " checked" : "") + '><label class="chip" for="bus-t' + i + '">' + ico("check", "chip__check") + t + "</label>";
    }).join("");
    var moneda = '<input type="radio" class="btn-check" name="bus-moneda" id="bus-m-ARS" value="ARS" data-foco="bus-m-ARS"' + (U.moneda === "ARS" ? " checked" : "") + '><label class="segmento" for="bus-m-ARS">' + ico("check", "segmento__check") + "Pesos ($)</label>" +
      '<input type="radio" class="btn-check" name="bus-moneda" id="bus-m-USD" value="USD" data-foco="bus-m-USD"' + (U.moneda === "USD" ? " checked" : "") + '><label class="segmento" for="bus-m-USD">' + ico("check", "segmento__check") + "Dólares (USD)</label>";
    var m = msgHtml(s);
    return '<div class="fila-pagina"><div class="bus">' +
      '<div class="bus__titulo"><h1 class="t-titulo-pantalla bus__h1" id="titulo" tabindex="-1" data-foco="titulo">' + (ed ? "Editar búsqueda" : "Buscar alquiler") + "</h1>" +
      '<p class="bus__intro" id="bus-intro">' + (ed ? "Cambiá lo que necesites y volvé a buscar." : "La ubicación es obligatoria. El tipo de inmueble, los ambientes y el alquiler máximo son opcionales.") + "</p></div>" +
      '<form class="bus__form" id="bus-form" novalidate>' +
        '<div class="campo bus-ubi' + (m ? " campo--error" : "") + '" id="bus-ubi-campo"><label class="campo__etiqueta" for="bus-ubi">Ubicación <span class="campo__opcional">Obligatorio</span></label>' +
          '<div class="bus-ubi__wrap"><div class="campo__caja"><input class="campo__input" id="bus-ubi" type="text" role="combobox" aria-autocomplete="list" aria-controls="bus-lista" aria-expanded="' + (U.abierta && s.length ? "true" : "false") + '"' +
          (U.abierta && s.length && U.activo >= 0 ? ' aria-activedescendant="bus-op-' + U.activo + '"' : "") + (m ? ' aria-invalid="true"' : "") + ' aria-describedby="bus-ubi-msg" aria-required="true" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="Localidad o barrio" value="' + esc(U.texto) + '" data-foco="bus-ubi"></div>' +
          '<div id="bus-panel">' + panelHtml(s) + "</div></div>" +
          '<div id="bus-ubi-msg" aria-live="polite">' + m + "</div></div>" +
        '<fieldset class="bus-grupo"><legend class="campo__etiqueta">Tipo de inmueble <span class="campo__opcional">Opcional</span></legend><div class="bus-chips">' + chips + "</div></fieldset>" +
        '<div class="campo" id="bus-amb-wrap">' + ambHtml() + "</div>" +
        '<div class="bus-max">' +
          '<fieldset class="bus-grupo"><legend class="campo__etiqueta">Moneda</legend><div class="segmentado bus-moneda" role="group">' + moneda + "</div></fieldset>" +
          '<div class="campo' + (U.errMax ? " campo--error" : "") + '" id="bus-max-campo"><label class="campo__etiqueta" for="bus-max">Alquiler máximo por mes <span class="campo__opcional">Opcional</span></label>' +
            '<div class="campo__caja"><span class="campo__prefijo" id="bus-pref" aria-hidden="true">' + (U.moneda === "USD" ? "USD" : "$") + '</span><input class="campo__input" id="bus-max" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="search" placeholder="Sin tope" value="' + esc(fmt(U.max)) + '"' +
            (U.errMax ? ' aria-invalid="true" aria-describedby="bus-max-err bus-max-ayuda"' : ' aria-describedby="bus-max-ayuda"') + ' data-foco="bus-max"></div>' +
            '<p class="campo__ayuda" id="bus-max-ayuda">Se compara con el alquiler solo, sin sumar expensas.</p><div id="bus-max-msg">' + (U.errMax ? '<p class="campo__error" id="bus-max-err">' + ico("error") + "<span>Ingresá un monto mayor a 0 o dejá el campo vacío.</span></p>" : "") + "</div></div></div>" +
        '<div class="bus-acciones"><button type="submit" class="btn btn-primario' + (ok ? "" : " disabled") + '" id="bus-buscar" data-foco="bus-buscar"' + (ok ? "" : ' aria-disabled="true" aria-describedby="' + (motivo ? "bus-motivo" : "bus-intro") + '"') + ">Buscar</button>" +
          '<p class="bus-motivo" id="bus-motivo">' + (motivo ? "Para buscar, elegí una ubicación de la lista." : "") + "</p>" +
          (ed ? '<a class="btn btn-texto" href="#/resultados" data-foco="bus-volver">Volver a resultados</a>' : "") + "</div>" +
      "</form>" +
      '<div class="visually-hidden" id="bus-estado" role="status"></div>' +
      (!ed && n ? '<div class="bus-atajo"><p class="bus-atajo__texto">Tenés ' + n + (n === 1 ? " publicación guardada." : " publicaciones guardadas.") + '</p><a class="btn btn-secundario" href="#/lista" data-foco="bus-lista-a">Ir a Mi lista</a></div>' : "") +
      "</div></div>";
  }

  /* ---------- buscar ---------- */
  function buscar() {
    if (U.lugar === null) { var i0 = $("#bus-ubi"); if (i0) { i0.focus(); $("#bus-estado").textContent = "La ubicación es obligatoria. Elegí una opción de la lista."; } return; }
    var d = digitos(U.max);
    if (U.max !== "" && Number(d) === 0) { U.errMax = true; patchMax(); var im = $("#bus-max"); if (im) im.focus(); return; }
    A.nuevaBusqueda({ ciudad: LUGARES[U.lugar][1], lugar: U.lugar, tipo: U.tipo, amb: U.amb.slice(), moneda: U.moneda, max: d ? Number(d) : 0 });
    U = null; location.hash = "#/resultados";
  }

  /* ---------- eventos ---------- */
  document.addEventListener("input", function (e) {
    var t = e.target; if (!U || !t.id) return;
    if (t.id === "bus-ubi") { U.texto = t.value; U.lugar = null; U.abierta = t.value.trim() !== ""; U.activo = -1; patch(); }
    else if (t.id === "bus-max") {
      var antes = digitos(t.value.slice(0, t.selectionStart)).length, d = digitos(t.value);
      U.max = d; t.value = fmt(d);
      var pos = 0, c = 0; while (pos < t.value.length && c < antes) { if (/\d/.test(t.value[pos])) c++; pos++; }
      t.setSelectionRange(pos, pos);
      if (U.errMax) { U.errMax = false; patchMax(); }
    }
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!U || !t.name) return;
    if (t.name === "bus-tipo") U.tipo = t.value;
    else if (t.name === "bus-moneda") { U.moneda = t.value; var p = $("#bus-pref"); if (p) p.textContent = t.value === "USD" ? "USD" : "$"; }
  });
  document.addEventListener("submit", function (e) { if (e.target.id !== "bus-form") return; e.preventDefault(); buscar(); });
  document.addEventListener("mousedown", function (e) { if (e.target.closest && e.target.closest('[data-accion="bus-op"]')) e.preventDefault(); });   // elegir una opción no le saca el foco al campo
  document.addEventListener("click", function (e) {
    var o = e.target.closest && e.target.closest('[data-accion="bus-op"]'); if (!o || !U) return;
    elegir(Number(o.getAttribute("data-i")));
  });
  document.addEventListener("focusin", function (e) { if (U && e.target.id === "bus-ubi" && U.lugar === null && U.texto.trim() !== "" && !U.abierta) { U.abierta = true; patch(); } });
  document.addEventListener("focusout", function (e) {
    if (!U || e.target.id !== "bus-ubi") return;
    var campo = $("#bus-ubi-campo"); setTimeout(function () { if (U && U.abierta && campo && !campo.contains(document.activeElement)) { U.abierta = false; U.activo = -1; patch(); } }, 0);
  });
  document.addEventListener("keydown", function (e) {
    var t = e.target; if (!U || t.id !== "bus-ubi") return;
    var s = sugs(), n = s.length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!n) return; e.preventDefault();
      if (!U.abierta) { U.abierta = true; U.activo = e.key === "ArrowDown" ? 0 : n - 1; }
      else U.activo = e.key === "ArrowDown" ? (U.activo + 1) % n : (U.activo <= 0 ? n - 1 : U.activo - 1);
      patch();
    } else if (e.key === "Enter" && U.abierta && U.activo >= 0 && s[U.activo] != null) { e.preventDefault(); elegir(s[U.activo]); }
    else if (e.key === "Escape" && U.abierta) { e.preventDefault(); e.stopPropagation(); U.abierta = false; U.activo = -1; patch(); }
  }, true);
  document.addEventListener("click", function (e) {
    if (!U) return;
    var b = e.target.closest && e.target.closest('[data-accion="bus-amb"]'), op = e.target.closest && e.target.closest('[data-accion="bus-amb-op"]');
    if (b) { U.menu = !U.menu; patchAmb(U.menu ? "bus-amb-op:" + (U.amb[0] || A.cond.DEF.amb.ops[0][0]) : "bus-amb"); }
    else if (op) { var v = op.getAttribute("data-v"), j = U.amb.indexOf(v); if (j >= 0) U.amb.splice(j, 1); else U.amb.push(v); patchAmb("bus-amb-op:" + v); }
    else if (U.menu && !(e.target.closest && e.target.closest("#bus-amb-wrap"))) cerrarAmb();
  });
  document.addEventListener("focusin", function (e) { if (U && U.menu && !(e.target.closest && e.target.closest("#bus-amb-wrap"))) cerrarAmb(); });
  document.addEventListener("keydown", function (e) {
    if (!U || !U.menu) { var a = document.activeElement; if (U && a && a.id === "bus-amb" && e.key === "ArrowDown") { e.preventDefault(); a.click(); } return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrarAmb("bus-amb"); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
      var ops = Array.prototype.slice.call(document.querySelectorAll("#bus-amb-wrap [role=option]")), i = ops.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); var n = ops.length;
      ops[e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n].focus();
    }
  }, true);
  window.addEventListener("hashchange", function () { if (!/^#\/buscar/.test(location.hash)) U = null; });

  A.busqueda = { pantalla: pantalla, lugares: LUGARES, tipos: TIPOS };
})();
