/* Caso OlaSaldo: gráfico de la estimación.
   Se dibuja en SVG al ancho real de su contenedor (así el texto mantiene su tamaño en el celular) y se vuelve a dibujar al cambiar el ancho.
   Datos: el consumo de cada día de la semana del prototipo (js/reglas.js de OlaSaldo) y el ejemplo de 150 respuestas el jueves a la noche. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var PROMEDIO = 48, INICIO = 150;
  var SEMANA = [["Lun", "Lunes", 38], ["Mar", "Martes", 40], ["Mié", "Miércoles", 42], ["Jue", "Jueves", 44], ["Vie", "Viernes", 54], ["Sáb", "Sábado", 66], ["Dom", "Domingo", 52]];
  var DESDE_VIERNES = [["Vie", "Viernes", 54], ["Sáb", "Sábado", 66], ["Dom", "Domingo", 52], ["Lun", "Lunes", 38]];

  function el(tag, attrs, texto) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (texto != null) n.textContent = texto;
    return n;
  }
  function hora(fraccion) { var m = Math.round(fraccion * 24 * 60); return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0"); }

  // Respuestas que quedan a los t días del jueves a la medianoche
  function quedanCada(t) {
    var q = INICIO;
    for (var i = 0; i < DESDE_VIERNES.length; i++) {
      var c = DESDE_VIERNES[i][2];
      if (t <= i + 1) return Math.max(0, q - c * (t - i));
      q -= c;
    }
    return Math.max(0, q);
  }
  function quedanProm(t) { return Math.max(0, INICIO - PROMEDIO * t); }
  // Cuándo llega a cero cada estimación (en días desde el jueves a la medianoche)
  function finCada() { var q = INICIO; for (var i = 0; i < DESDE_VIERNES.length; i++) { var c = DESDE_VIERNES[i][2]; if (q <= c) return i + q / c; q -= c; } return DESDE_VIERNES.length; }
  var FIN_CADA = finCada(), FIN_PROM = INICIO / PROMEDIO;

  function tooltip(lienzo) {
    var t = lienzo.querySelector(".ols-tip");
    if (!t) { t = document.createElement("div"); t.className = "ols-tip"; t.hidden = true; t.setAttribute("aria-hidden", "true"); lienzo.appendChild(t); }
    return t;
  }
  function ubicar(tip, lienzo, x, y) {
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight, W = lienzo.clientWidth;
    var left = x + 14; if (left + w > W) left = x - w - 14; if (left < 0) left = Math.max(0, Math.min(W - w, x - w / 2));
    tip.style.left = left + "px"; tip.style.top = Math.max(0, y - h - 10) + "px";
  }

  /* ---------- Consumo de cada día de la semana ---------- */
  function perfil(lienzo) {
    var W = lienzo.clientWidth; if (!W) return;
    var H = 250, m = { t: 26, r: 8, b: 30, l: 30 }, pw = W - m.l - m.r, ph = H - m.t - m.b, max = 70;
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": "Respuestas del Asistente por día de la semana: lunes 38, martes 40, miércoles 42, jueves 44, viernes 54, sábado 66 y domingo 52. El promedio es 48." });
    function y(v) { return m.t + ph - (v / max) * ph; }
    [0, 20, 40, 60].forEach(function (v) {
      svg.appendChild(el("line", { "class": v ? "ols-grid" : "ols-base", x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
      svg.appendChild(el("text", { "class": "ols-eje", x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, String(v)));
    });
    var banda = pw / 7, ancho = Math.min(24, banda * 0.55), tip = tooltip(lienzo), barras = [];
    SEMANA.forEach(function (d, i) {
      var cx = m.l + banda * i + banda / 2, x0 = cx - ancho / 2, yt = y(d[2]), yb = y(0), r = 4;
      var b = el("path", { "class": "ols-barra", d: "M" + x0 + "," + yb + "V" + (yt + r) + "Q" + x0 + "," + yt + " " + (x0 + r) + "," + yt + "H" + (x0 + ancho - r) + "Q" + (x0 + ancho) + "," + yt + " " + (x0 + ancho) + "," + (yt + r) + "V" + yb + "Z" });
      svg.appendChild(b); barras.push(b);
      svg.appendChild(el("text", { "class": "ols-eje ols-eje--dia", x: cx, y: H - 10, "text-anchor": "middle" }, d[0]));
      if (i >= 4) svg.appendChild(el("text", { "class": "ols-valor", x: cx, y: yt - 8, "text-anchor": "middle" }, String(d[2])));
    });
    // Promedio: línea punteada con su etiqueta
    svg.appendChild(el("line", { "class": "ols-prom", x1: m.l, x2: W - m.r, y1: y(PROMEDIO), y2: y(PROMEDIO) }));
    svg.appendChild(el("text", { "class": "ols-nota ols-nota--fuerte", x: m.l + 4, y: y(PROMEDIO) - 8 }, "Promedio: 48"));
    // Zonas de interacción, una por día (más grandes que la barra)
    SEMANA.forEach(function (d, i) {
      var cx = m.l + banda * i + banda / 2, dif = d[2] - PROMEDIO;
      var h = el("rect", { "class": "ols-hit", role: "img", x: m.l + banda * i, y: m.t, width: banda, height: ph, tabindex: "0", "aria-label": d[1] + ": " + d[2] + " respuestas" });
      function ver() {
        barras.forEach(function (b, k) { b.classList.toggle("is-activa", k === i); });
        tip.innerHTML = '<p class="ols-tip__t">' + d[1] + "</p><p class=\"ols-tip__f\"><span>Respuestas</span><span>" + d[2] + "</span></p><p class=\"ols-tip__f\"><span>Contra el promedio</span><span>" + (dif > 0 ? "+" : "") + dif + "</span></p>";
        ubicar(tip, lienzo, cx, y(d[2]));
      }
      function ocultar() { barras[i].classList.remove("is-activa"); tip.hidden = true; }
      h.addEventListener("pointerenter", ver); h.addEventListener("focus", ver);
      h.addEventListener("pointerleave", ocultar); h.addEventListener("blur", ocultar);
      svg.appendChild(h);
    });
    lienzo.replaceChildren(svg, tip);
  }

  /* ---------- 150 respuestas el jueves a la noche ---------- */
  function agota(lienzo) {
    var W = lienzo.clientWidth; if (!W) return;
    var angosto = W < 420;
    var H = 270, m = { t: 30, r: 10, b: 30, l: 34 }, pw = W - m.l - m.r, ph = H - m.t - m.b, dias = 4;
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": "Con 150 respuestas el jueves a la noche, el promedio dice que alcanzan hasta el lunes a las 3; con el consumo de cada día se terminan el domingo cerca de las 14. Son unas 13 horas de diferencia." });
    function x(t) { return m.l + (t / dias) * pw; }
    function y(v) { return m.t + ph - (v / INICIO) * ph; }
    [0, 50, 100, 150].forEach(function (v) {
      svg.appendChild(el("line", { "class": v ? "ols-grid" : "ols-base", x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }));
      svg.appendChild(el("text", { "class": "ols-eje", x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, String(v)));
    });
    for (var i = 1; i < dias; i++) svg.appendChild(el("line", { "class": "ols-grid", x1: x(i), x2: x(i), y1: m.t, y2: y(0) }));
    DESDE_VIERNES.forEach(function (d, i) { svg.appendChild(el("text", { "class": "ols-eje ols-eje--dia", x: x(i + 0.5), y: H - 10, "text-anchor": "middle" }, d[0])); });

    // Las horas en que el promedio dice que alcanza y el Asistente ya no responde
    svg.appendChild(el("rect", { "class": "ols-hueco", x: x(FIN_CADA), y: m.t, width: x(FIN_PROM) - x(FIN_CADA), height: ph }));
    var horas = Math.round((FIN_PROM - FIN_CADA) * 24);
    var cxHueco = (x(FIN_CADA) + x(FIN_PROM)) / 2;
    svg.appendChild(el("text", { "class": "ols-nota ols-nota--fuerte", x: cxHueco, y: m.t - 12, "text-anchor": "middle" }, "Unas " + horas + " h sin respuesta"));

    // Series
    var ptsCada = [[0, INICIO]], q = INICIO;
    for (var k = 0; k < DESDE_VIERNES.length && k + 1 < FIN_CADA; k++) { q -= DESDE_VIERNES[k][2]; ptsCada.push([k + 1, q]); }
    ptsCada.push([FIN_CADA, 0]);
    svg.appendChild(el("path", { "class": "ols-prom", d: "M" + x(0) + "," + y(INICIO) + "L" + x(FIN_PROM) + "," + y(0) }));
    svg.appendChild(el("path", { "class": "ols-cada", d: ptsCada.map(function (p, i) { return (i ? "L" : "M") + x(p[0]) + "," + y(p[1]); }).join("") }));

    // Etiquetas de los finales: arriba, a cada lado del hueco, con el borde del hueco como guía hasta el punto
    function horaRedonda(f) { return Math.round(f * 24) + " h"; }
    svg.appendChild(el("line", { "class": "ols-borde ols-borde--cada", x1: x(FIN_CADA), x2: x(FIN_CADA), y1: y(140), y2: y(0) }));
    svg.appendChild(el("line", { "class": "ols-borde ols-borde--prom", x1: x(FIN_PROM), x2: x(FIN_PROM), y1: y(140), y2: y(0) }));
    var yl = y(140) + 12;
    var lc = el("text", { "class": "ols-nota", x: x(FIN_CADA) - 8, y: yl, "text-anchor": "end" });
    lc.appendChild(el("tspan", { "class": "ols-nota--fuerte", x: x(FIN_CADA) - 8 }, "Se termina"));
    lc.appendChild(el("tspan", { x: x(FIN_CADA) - 8, dy: 16 }, (angosto ? "dom. " : "domingo, ") + horaRedonda(FIN_CADA - 2)));
    svg.appendChild(lc);
    var lp = el("text", { "class": "ols-nota", x: x(FIN_PROM) + 8, y: yl, "text-anchor": "start" });
    lp.appendChild(el("tspan", { "class": "ols-nota--fuerte", x: x(FIN_PROM) + 8 }, angosto ? "Promedio" : "Según el promedio"));
    lp.appendChild(el("tspan", { x: x(FIN_PROM) + 8, dy: 16 }, (angosto ? "lun. " : "lunes, ") + horaRedonda(FIN_PROM - 3)));
    svg.appendChild(lp);
    svg.appendChild(el("circle", { "class": "ols-punto ols-punto--prom", cx: x(FIN_PROM), cy: y(0), r: 5 }));
    svg.appendChild(el("circle", { "class": "ols-punto ols-punto--cada", cx: x(FIN_CADA), cy: y(0), r: 5 }));

    // Mira y tooltip que siguen al puntero
    var tip = tooltip(lienzo), mira = el("line", { "class": "ols-mira", y1: m.t, y2: y(0), visibility: "hidden" });
    svg.appendChild(mira);
    var zona = el("rect", { "class": "ols-hit", role: "img", x: m.l, y: m.t, width: pw, height: ph, tabindex: "0", "aria-label": "Explorar las respuestas que quedan hora por hora con el puntero o con las flechas" });
    var tActual = 1.5;
    function mostrar(t) {
      t = Math.max(0, Math.min(dias, t)); tActual = t;
      var d = Math.min(3, Math.floor(t)), xx = x(t);
      mira.setAttribute("x1", xx); mira.setAttribute("x2", xx); mira.setAttribute("visibility", "visible");
      tip.innerHTML = '<p class="ols-tip__t">' + DESDE_VIERNES[d][1] + ", " + hora(t - d) + "</p>" +
        '<p class="ols-tip__f"><span class="ols-tip__m"></span><span>Cada día</span><span>' + Math.round(quedanCada(t)) + "</span></p>" +
        '<p class="ols-tip__f"><span class="ols-tip__m ols-tip__m--prom"></span><span>Promedio</span><span>' + Math.round(quedanProm(t)) + "</span></p>";
      ubicar(tip, lienzo, xx, m.t + 40);
    }
    function ocultar() { mira.setAttribute("visibility", "hidden"); tip.hidden = true; }
    zona.addEventListener("pointermove", function (e) { var r = svg.getBoundingClientRect(); mostrar(((e.clientX - r.left) * (W / r.width) - m.l) / pw * dias); });
    zona.addEventListener("pointerleave", ocultar);
    zona.addEventListener("focus", function () { mostrar(tActual); });
    zona.addEventListener("blur", ocultar);
    zona.addEventListener("keydown", function (e) {
      var paso = { ArrowRight: 1 / 24, ArrowLeft: -1 / 24, PageUp: 1 / 4, PageDown: -1 / 4 }[e.key];
      if (paso) { e.preventDefault(); mostrar(tActual + paso); }
    });
    svg.appendChild(zona);
    lienzo.replaceChildren(svg, tip);
  }

  var GRAFICOS = { perfil: perfil, agota: agota };
  [].slice.call(document.querySelectorAll("[data-ols-graf]")).forEach(function (lienzo) {
    var fn = GRAFICOS[lienzo.getAttribute("data-ols-graf")]; if (!fn) return;
    var ancho = 0;
    function dibujar() { var w = lienzo.clientWidth; if (w && w !== ancho) { ancho = w; fn(lienzo); } }
    dibujar();
    if (window.ResizeObserver) new ResizeObserver(dibujar).observe(lienzo);
    else window.addEventListener("resize", dibujar);
  });
})();

/* Pestañas (mapa de la experiencia): flechas izquierda/derecha entre pestañas, como pide el patrón de tabs. */
(function () {
  "use strict";
  [].slice.call(document.querySelectorAll("[data-ols-tabs]")).forEach(function (raiz) {
    var tabs = [].slice.call(raiz.querySelectorAll('[role="tab"]'));
    function elegir(t, foco) {
      tabs.forEach(function (x) {
        var sel = x === t;
        x.setAttribute("aria-selected", String(sel)); x.tabIndex = sel ? 0 : -1;
        document.getElementById(x.getAttribute("aria-controls")).hidden = !sel;
      });
      if (foco) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { elegir(t); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); elegir(tabs[(i + d + tabs.length) % tabs.length], true); }
      });
    });
  });
})();

/* Visor de flujos: diálogo a pantalla completa con pestañas, zoom y arrastre (mouse, dedos y teclado).
   Cada flujo es un SVG que se inserta en el lienzo recién cuando se abre su pestaña, así usa la Nunito del sitio.
   En la página del caso los SVG vienen en <template data-flujo> dentro del diálogo, para que funcione también
   al abrir el archivo con doble clic (sin servidor no se pueden pedir archivos); si no están, se piden con fetch. */
(function () {
  "use strict";
  var dlg = document.querySelector("[data-ols-visor]"); if (!dlg || !dlg.showModal) return;
  var base = dlg.getAttribute("data-ols-visor");
  var lienzo = dlg.querySelector(".ols-visor__lienzo"), desc = dlg.querySelector(".ols-visor__desc");
  var tabs = [].slice.call(dlg.querySelectorAll('[role="tab"]'));
  var img = null, nw = 0, nh = 0, v = { s: 1, x: 0, y: 0, min: 0.1, max: 2 }, actual = null, cache = {};

  function aplicar() { if (img) img.style.transform = "translate(" + v.x + "px," + v.y + "px) scale(" + v.s + ")"; }
  function limitar() {
    if (!img) return;
    var W = lienzo.clientWidth, H = lienzo.clientHeight, w = nw * v.s, h = nh * v.s, m = 40;
    v.x = w <= W ? (W - w) / 2 : Math.min(m, Math.max(W - w - m, v.x));
    v.y = h <= H ? (H - h) / 2 : Math.min(m, Math.max(H - h - m, v.y));
  }
  // Arranca con el alto completo a la vista (los flujos son anchos) y alineado a la izquierda, donde empieza cada recorrido
  function ajustar() {
    if (!img || !nw) return;
    var W = lienzo.clientWidth, H = lienzo.clientHeight;
    v.min = Math.min(W / nw, H / nh, 1) * 0.9;
    v.s = Math.min(H / nh, 1);
    if (nw * v.s < W) v.s = Math.min(W / nw, H / nh, 1);
    v.x = 0; v.y = 0; limitar(); aplicar();
  }
  function zoom(f, cx, cy) {
    if (!img) return;
    var s = Math.max(v.min, Math.min(v.max, v.s * f));
    if (cx == null) { cx = lienzo.clientWidth / 2; cy = lienzo.clientHeight / 2; }
    v.x = cx - (cx - v.x) * (s / v.s); v.y = cy - (cy - v.y) * (s / v.s); v.s = s;
    limitar(); aplicar();
  }
  function elegir(t, foco) {
    tabs.forEach(function (x) { var sel = x === t; x.setAttribute("aria-selected", String(sel)); x.tabIndex = sel ? 0 : -1; });
    if (foco) t.focus();
    t.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (actual === t) return; actual = t;
    desc.textContent = t.getAttribute("data-desc") || "";
    lienzo.setAttribute("aria-label", t.textContent + ". " + (t.getAttribute("data-alt") || "") + " Se mueve arrastrando o con las flechas, y se amplía con + y -.");
    lienzo.innerHTML = '<div class="ols-visor__cargando">Cargando el flujo…</div>';
    img = null;
    var url = base + t.getAttribute("data-src");
    // Primero busca el flujo dentro de la página; si no está, lo trae del archivo
    var pl = dlg.querySelector('template[data-flujo="' + t.getAttribute("data-src") + '"]');
    (pl ? Promise.resolve(pl.innerHTML) : cache[url] || (cache[url] = fetch(url).then(function (r) { if (!r.ok) throw r; return r.text(); })))
      .then(function (txt) {
        if (actual !== t) return;
        var d = document.createElement("div"); d.className = "ols-visor__img"; d.innerHTML = txt;
        var svg = d.querySelector("svg"); if (!svg) throw 0;
        svg.setAttribute("aria-hidden", "true"); svg.removeAttribute("role");
        nw = parseFloat(svg.getAttribute("width")); nh = parseFloat(svg.getAttribute("height"));
        d.style.width = nw + "px"; d.style.height = nh + "px";
        lienzo.innerHTML = ""; lienzo.appendChild(d); img = d; ajustar();
      })
      .catch(function () { delete cache[url]; if (actual === t) lienzo.innerHTML = '<div class="ols-visor__cargando">No se pudo cargar este flujo.</div>'; });
  }
  tabs.forEach(function (t, k) {
    t.addEventListener("click", function () { elegir(t); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); elegir(tabs[(k + d + tabs.length) % tabs.length], true); }
    });
  });

  // Arrastre y pellizco
  var punteros = {}, ultimo = null, dist0 = 0;
  lienzo.addEventListener("pointerdown", function (e) { lienzo.setPointerCapture(e.pointerId); punteros[e.pointerId] = [e.clientX, e.clientY]; ultimo = [e.clientX, e.clientY]; dist0 = 0; });
  lienzo.addEventListener("pointermove", function (e) {
    if (!punteros[e.pointerId]) return;
    punteros[e.pointerId] = [e.clientX, e.clientY];
    var ids = Object.keys(punteros);
    if (ids.length === 2) {
      var a = punteros[ids[0]], b = punteros[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = lienzo.getBoundingClientRect();
      if (dist0) zoom(d / dist0, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
      dist0 = d; return;
    }
    v.x += e.clientX - ultimo[0]; v.y += e.clientY - ultimo[1]; ultimo = [e.clientX, e.clientY]; limitar(); aplicar();
  });
  function soltar(e) { delete punteros[e.pointerId]; var ids = Object.keys(punteros); ultimo = ids.length ? punteros[ids[0]] : null; dist0 = 0; }
  lienzo.addEventListener("pointerup", soltar); lienzo.addEventListener("pointercancel", soltar);
  lienzo.addEventListener("wheel", function (e) {
    e.preventDefault(); var r = lienzo.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) zoom(Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top);
    else { v.x -= e.shiftKey ? e.deltaY : e.deltaX; v.y -= e.shiftKey ? 0 : e.deltaY; limitar(); aplicar(); }
  }, { passive: false });
  lienzo.addEventListener("keydown", function (e) {
    var p = 60, k = e.key;
    if (k === "ArrowLeft") v.x += p; else if (k === "ArrowRight") v.x -= p; else if (k === "ArrowUp") v.y += p; else if (k === "ArrowDown") v.y -= p;
    else if (k === "+" || k === "=") return zoom(1.25); else if (k === "-") return zoom(0.8); else if (k === "0") return ajustar(); else return;
    e.preventDefault(); limitar(); aplicar();
  });
  dlg.querySelector("[data-zoom-mas]").addEventListener("click", function () { zoom(1.25); });
  dlg.querySelector("[data-zoom-menos]").addEventListener("click", function () { zoom(0.8); });
  dlg.querySelector("[data-zoom-ajustar]").addEventListener("click", ajustar);
  dlg.querySelector("[data-zoom-real]").addEventListener("click", function () { zoom(1 / v.s); });
  window.addEventListener("resize", function () { if (dlg.open) { limitar(); aplicar(); } });

  // Abrir y cerrar
  var abridor = null;
  [].slice.call(document.querySelectorAll("[data-ols-visor-abrir]")).forEach(function (b) {
    b.addEventListener("click", function () {
      abridor = b; dlg.showModal(); document.documentElement.style.overflow = "hidden";
      var t = tabs.filter(function (x) { return x.getAttribute("data-src") === b.getAttribute("data-ols-visor-abrir"); })[0] || actual || tabs[0];
      actual = null; elegir(t, true);
    });
  });
  dlg.querySelector("[data-visor-cerrar]").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("close", function () { document.documentElement.style.overflow = ""; if (abridor) abridor.focus(); });
})();
