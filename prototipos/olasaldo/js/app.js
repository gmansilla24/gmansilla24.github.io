/* Prototipo OlaSaldo: núcleo. Sin bundler: estado central (estado.js), rutas por hash y render por plantillas.
   Cada pantalla se registra en OLA.pantallas con su título, su "volver" de móvil y si muestra la tarjeta de saldo. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, R = OLA.reglas;

  /* ---------- utilidades ---------- */
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var u = {
    esc: function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); },
    ico: function (n, extra) { return '<svg class="icono ' + (extra || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; },
    cap: function (t) { return t.charAt(0).toUpperCase() + t.slice(1); },
    // R$ 1.234,56 (centavos → texto)
    dinero: function (c) { return "R$ " + (c / 100).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
    num: function (n) { return Number(n).toLocaleString("es-AR"); },
    // Datos/Monto: moneda y decimales más chicos
    monto: function (c, tam, clase) {
      var t = (c / 100).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), i = t.lastIndexOf(",");
      return '<span class="monto monto--' + (tam || "h3") + " " + (clase || "") + '"><span class="monto__moneda">R$</span>' + t.slice(0, i) + '<span class="monto__decimales">' + t.slice(i) + "</span></span>";
    },
    hora: function (min) { return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); },
    fecha: function (iso) { var p = iso.split("-").map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); },
    diaSemana: function (iso) { return DIAS[u.fecha(iso).getUTCDay()]; },
    // "Miércoles 21 de octubre"
    fechaLarga: function (iso) { var d = u.fecha(iso); return u.cap(DIAS[d.getUTCDay()]) + " " + d.getUTCDate() + " de " + MESES[d.getUTCMonth()]; },
    // "1 de noviembre"
    fechaDia: function (iso) { var d = u.fecha(iso); return d.getUTCDate() + " de " + MESES[d.getUTCMonth()]; },
    // "Miércoles 21/10"
    fechaCorta: function (iso) { var d = u.fecha(iso); return u.cap(DIAS[d.getUTCDay()]) + " " + String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0"); },
    sumarDias: function (iso, n) { var d = u.fecha(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
    // "Hoy, 13:45" o "Lunes 19/10"
    cuando: function (iso, min) { return iso === S.get().fecha ? "Hoy, " + u.hora(min) : u.fechaCorta(iso); },
    // Días que alcanza, en palabras: "unos 13 días", "un día", "menos de un día"
    alcanza: function (d) { return d <= 0 ? "menos de un día" : d === 1 ? "un día" : "unos " + d + " días"; },
    // Cuándo se termina: "hoy", "mañana" o "el viernes"
    termina: function (iso, d) { return d <= 0 ? "hoy" : d === 1 ? "mañana" : "el " + u.diaSemana(u.sumarDias(iso, d)); },
    $: function (s, r) { return (r || document).querySelector(s); }
  };
  OLA.u = u;
  OLA.pantallas = OLA.pantallas || {};

  /* ---------- avisos temporales ---------- */
  var avisoTimer;
  OLA.aviso = function (texto) {
    var c = u.$("#avisos"); if (!c) return;
    c.innerHTML = '<div class="aviso" role="status">' + u.esc(texto) + "</div>";
    clearTimeout(avisoTimer); avisoTimer = setTimeout(function () { c.innerHTML = ""; }, 4000);
  };
  OLA.fuera = function () { OLA.aviso("Esta sección no forma parte del caso."); };

  /* ---------- rutas ---------- */
  function ruta() { return (location.hash || "").replace(/^#\/?/, "").split("/"); }
  OLA.ruta = ruta;
  function pantallaActual() {
    var r = ruta(), id = r[0] || "";
    if (id === "mas" && window.matchMedia("(min-width: 992px)").matches) { location.replace("#/inicio"); return null; }
    return OLA.pantallas[id] || OLA.pantallas.pendiente;
  }

  OLA.render = function (conservarFoco) {
    var p = pantallaActual(); if (!p) return;
    var r = ruta(), raiz = u.$("#app"), E = S.get();
    document.documentElement.classList.toggle("en-entrada", !!p.sinMarco);
    var activo = document.activeElement && document.activeElement.getAttribute("data-foco");
    if (p.sinMarco) { raiz.innerHTML = p.render(E, r); document.documentElement.style.setProperty("--franja-alto", "0px"); }
    else raiz.innerHTML = OLA.marco.render(p, p.render(E, r), r);
    document.title = (p.titulo ? p.titulo + " - " : "") + "OlaSaldo - Prototipo en código";
    if (OLA.marco && !p.sinMarco) OLA.marco.despues();
    if (OLA.panel) OLA.panel.render(!p.sinMarco && !S.EMBED);   // en el caso de estudio no se muestra "Probar estados"
    if (conservarFoco && activo) { var f = u.$('[data-foco="' + activo + '"]'); if (f) f.focus(); }
  };

  window.addEventListener("hashchange", function () {
    OLA.render();
    window.scrollTo(0, 0);
    var t = u.$("#principal"); if (t && location.hash) t.focus({ preventScroll: true });
  });

  /* ---------- acciones comunes (clic delegado) ---------- */
  OLA.acciones = {
    fuera: function () { OLA.fuera(); },
    "pedir-recarga": function () {
      if (S.pedirRecarga()) { OLA.render(true); OLA.aviso("Le avisamos al Administrador por WhatsApp."); }
      else OLA.aviso("Ya le pediste la recarga. Podrás volver a pedirla a las " + u.hora(S.get().pedido.hora + R.PEDIDO_MINUTOS) + ".");
    }
  };
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-accion]"); if (!t) return;
    var fn = OLA.acciones[t.getAttribute("data-accion")]; if (!fn) return;
    e.preventDefault();
    fn(t, e);
  });

  /* ---------- arranque ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    S.iniciar();
    if (!S.EMBED && location.search && /(escenario|rol)=/.test(location.search)) history.replaceState(null, "", location.pathname + (location.hash || "#/inicio"));
    OLA.render();
  });
})();
