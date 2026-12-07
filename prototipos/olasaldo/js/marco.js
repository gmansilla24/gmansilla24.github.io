/* Marco del Panel (Figma: Marco/*). Menú lateral expandido (248) o colapsado (64), encabezado, franja de estado,
   atención en móvil, barra inferior y panel de notificaciones.
   El menú arranca colapsado entre 992 y 1199 px y expandido desde 1200; si la persona lo cambia, se recuerda en la pestaña. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, R = OLA.reglas, u = OLA.u;
  var CLAVE_MENU = "olasaldo-menu";
  var ui = { notifAbiertas: false, popover: null };

  // Marketing: cerrado por defecto y abierto en Campañas (así se ve el subítem elegido). Si la persona lo abre o lo cierra, se recuerda en la pestaña.
  var CLAVE_MARKETING = "olasaldo-marketing";
  function marketingAbierto() {
    var g = null; try { g = sessionStorage.getItem(CLAVE_MARKETING); } catch (e) {}
    return g ? g === "abierto" : OLA.ruta()[0] === "campanas";
  }
  OLA.marketingAbierto = marketingAbierto;
  function menuGuardado() { try { return sessionStorage.getItem(CLAVE_MENU); } catch (e) { return null; } }
  function modoMenu() { if (document.documentElement.classList.contains("panel-acoplado")) return "colapsado"; return menuGuardado() || (window.innerWidth < 1200 ? "colapsado" : "expandido"); }

  /* ---------- textos que dependen del estado ---------- */
  function textoTarjetaSaldo(E, est) {
    if (E.parte === "B" && est === "atencion") return "Sin saldo. Quedan " + E.gratis + " conversaciones gratis";
    if (est === "sin") return E.parte === "B" ? "No responde desde las " + u.hora(E.bloqueoDesde) : "Sin saldo desde las " + u.hora(E.bloqueoDesde);
    return "Alcanza para " + u.alcanza(S.dias());
  }
  OLA.textoTarjetaSaldo = textoTarjetaSaldo;
  function franja(E) {
    if (S.estado() !== "sin") return "";
    var h = u.hora(E.bloqueoDesde);
    var largo = E.parte === "B" ? "Tu Asistente dejó de responder: no tienes saldo y se terminaron las conversaciones gratis del mes. Tus comensales no reciben respuestas desde hoy a las " + h + "."
      : "Tu Asistente dejó de responder porque no tienes saldo. Tus comensales no reciben respuestas desde hoy a las " + h + ".";
    var corto = E.parte === "B" ? "Tu Asistente dejó de responder: no tienes saldo." : "Tu Asistente dejó de responder porque no tienes saldo.";
    return '<div class="franja" role="status" data-dato="franja">' + u.ico("alert-circle") + '<span class="franja__largo">' + largo + '</span><span class="franja__corto">' + corto + "</span></div>";
  }
  // Acción de recarga según el rol: el Administrador recarga, el Gerente pide la recarga.
  function accionRecarga(E, clase, extra) {
    if (E.rol === "admin") return '<a class="btn ' + clase + '" href="#/recargar" data-foco="recargar-' + extra + '">' + u.ico("wallet") + '<span class="menu-lateral__accion-texto">Recargar</span></a>';
    var enviado = !S.puedePedir();
    return '<button type="button" class="btn ' + clase + '" data-accion="pedir-recarga" data-foco="pedir-' + extra + '"' + (enviado ? ' aria-disabled="true"' : "") + ">" + u.ico("send") +
      '<span class="menu-lateral__accion-texto">' + (enviado ? "Pedido enviado" : "Pedir recarga") + "</span></button>";
  }
  // La atención va en la tarjeta de saldo cuando la pantalla tiene una; si no, en el menú (escritorio) o en la franja de móvil.
  function mostrarAccion(p) { return S.estado() !== "normal" && !p.tieneSaldo && !p.flujoRecarga; }

  /* ---------- menú lateral ---------- */
  function item(id, texto, icono, opciones) {
    var o = opciones || {}, attrs = o.href ? 'href="' + o.href + '"' : 'role="button" tabindex="0" data-accion="' + (o.accion || "fuera") + '"';
    var tag = o.href ? "a" : "a";
    return "<li><" + tag + ' class="item-menu' + (o.actual ? " is-actual" : "") + '" ' + attrs + (o.actual ? ' aria-current="page"' : "") + ' data-tooltip="' + u.esc(texto) + '" data-foco="m-' + id + '"' +
      (o.grupo ? ' data-grupo="' + id + '" aria-expanded="' + !!o.abierto + '"' : "") + ">" +
      u.ico(icono) + '<span class="item-menu__texto">' + u.esc(texto) + "</span>" +
      (o.grupo ? u.ico(o.abierto ? "chevron-up" : "chevron-down", "item-menu__chevron") : "") +
      (o.alerta ? '<span class="item-menu__alerta" aria-hidden="true"></span><span class="visually-hidden"> (no responde)</span>' : "") + "</" + tag + "></li>";
  }
  function sub(id, texto, opciones) {
    var o = opciones || {};
    return '<li><a class="item-menu item-menu--sub' + (o.actual ? " is-actual" : "") + '" ' + (o.href ? 'href="' + o.href + '"' : 'role="button" tabindex="0" data-accion="fuera"') + (o.actual ? ' aria-current="page"' : "") + ' data-foco="m-' + id + '"><span class="item-menu__texto">' + u.esc(texto) + "</span></a></li>";
  }
  function tarjetaSaldo(E, est, extra) {
    var clase = est === "atencion" ? " is-atencion" : est === "sin" ? " is-sin-saldo" : "", icono = est === "atencion" ? "alert-triangle" : est === "sin" ? "alert-circle" : "wallet";
    var det = textoTarjetaSaldo(E, est);
    return '<a class="tarjeta-estado' + clase + '" href="#/saldo" data-dato="tarjeta-saldo-' + extra + '" data-tooltip="Saldo de WhatsApp: ' + u.esc(det.charAt(0).toLowerCase() + det.slice(1)) + '" data-foco="t-saldo-' + extra + '">' + u.ico(icono, "tarjeta-estado__icono") +
      '<span class="tarjeta-estado__textos"><span class="tarjeta-estado__titulo">Saldo de WhatsApp</span><span class="tarjeta-estado__detalle">' + u.esc(det) + "</span></span>" + u.ico("chevron-right", "tarjeta-estado__chevron") + "</a>";
  }
  function tarjetaMenuDigital(extra) {
    return '<a class="tarjeta-estado" role="button" tabindex="0" data-accion="fuera" data-tooltip="Menú Digital: abierto, cierra a las 23:59" data-foco="t-menu-' + extra + '"><span class="tarjeta-estado__indicador" aria-hidden="true"></span>' +
      '<span class="tarjeta-estado__textos"><span class="tarjeta-estado__titulo">Menú Digital: Abierto</span><span class="tarjeta-estado__detalle">Cierra a las 23:59</span></span>' + u.ico("chevron-right", "tarjeta-estado__chevron") + "</a>";
  }
  function rolTexto(E) { return E.rol === "admin" ? "Administrador" : "Gerente"; }
  function menuLateral(E, p) {
    var est = S.estado(), col = modoMenu() === "colapsado", actual = p.menu, abierto = !col && marketingAbierto();
    return '<aside class="menu-lateral" aria-label="Menú principal"><div class="menu-lateral__cabeza">' +
      '<div class="menu-lateral__marca"><a class="menu-lateral__logo" href="#/inicio" aria-label="OlaClick, ir al Inicio" data-foco="logo">OlaClick</a><button type="button" class="btn btn-ghost btn-icono" data-accion="colapsar" data-tooltip="' + (col ? "Expandir menú" : "Colapsar menú") + '" aria-label="' + (col ? "Expandir menú" : "Colapsar menú") + '" aria-expanded="' + !col + '" data-foco="colapsar">' + u.ico("layout-sidebar") + "</button></div>" +
      '<button type="button" class="cuenta" data-accion="fuera" data-tooltip="La Esquina - Plan Pro - ' + rolTexto(E) + '" data-foco="cuenta"><span class="avatar" aria-hidden="true">LE</span><span class="cuenta__textos"><span class="cuenta__nombre">La Esquina</span><span class="cuenta__detalle">Plan Pro - ' + rolTexto(E) + "</span></span>" + u.ico("chevron-down") + "</button></div>" +
      '<nav class="menu-lateral__scroll" aria-label="Secciones"><ul class="menu-lateral__nav">' +
      item("inicio", "Inicio", "home", { href: "#/inicio", actual: actual === "inicio" }) + item("pedidos", "Pedidos PDV", "receipt") + item("ventas", "Ventas", "currency-dollar", { grupo: true }) + item("menu", "Menú", "tools-kitchen-2", { grupo: true }) +
      '<li class="menu-lateral__seccion">Crecimiento</li>' +
      item("asistente", "Asistente", "message-chatbot", { alerta: est === "sin" }) + item("clientes", "Clientes", "users") +
      item("marketing", "Marketing", "speakerphone", { grupo: true, abierto: abierto, accion: "grupo", actual: actual === "campanas" && !abierto }) +
      (abierto ? sub("codigos", "Códigos de descuento") + sub("campanas", "Campañas", { href: "#/campanas", actual: actual === "campanas" }) : "") +
      '<li class="menu-lateral__seccion">Cuenta</li>' +
      item("config", "Configuraciones", "settings", { grupo: true }) + item("apps", "Apps y complementos", "apps") +
      "</ul></nav>" +
      '<div class="menu-lateral__estado">' + tarjetaMenuDigital("d") + tarjetaSaldo(E, est, "d") +
      (mostrarAccion(p) ? '<div class="menu-lateral__accion" data-tooltip="' + (E.rol === "admin" ? "Recargar" : "Pedir recarga") + '">' + accionRecarga(E, "btn-primary btn-sm w-100", "menu") + "</div>" : "") + "</div></aside>";
  }

  /* ---------- encabezados ---------- */
  function encabezado(E) {
    var n = S.noLeidas();
    return '<header class="encabezado"><span class="encabezado__espacio"></span>' +
      '<button type="button" class="btn btn-outline-primary btn-sm" data-accion="fuera" data-foco="plan">' + u.ico("bolt") + "Actualiza tu plan</button>" +
      '<button type="button" class="btn btn-ghost btn-icono boton-campana" data-accion="notificaciones" aria-haspopup="dialog" aria-expanded="' + ui.notifAbiertas + '" aria-label="Notificaciones' + (n ? ", " + n + " sin leer" : "") + '" data-foco="campana">' + u.ico("bell") + (n ? '<span class="boton-campana__punto" aria-hidden="true" data-dato="campana-' + n + '"></span>' : "") + "</button>" +
      '<button type="button" class="btn btn-ghost btn-icono" data-accion="fuera" aria-label="Mensajes" data-foco="mensajes">' + u.ico("mail") + "</button>" +
      '<button type="button" class="btn btn-ghost" data-accion="fuera" data-foco="soporte">' + u.ico("headset") + "Soporte</button></header>";
  }
  function encabezadoMovil(p) {
    return '<div class="encabezado-movil' + (p.volver ? " con-volver" : "") + '">' +
      (p.volver ? '<a class="btn btn-ghost btn-icono btn-sm" href="' + p.volver + '" aria-label="Volver" data-foco="volver">' + u.ico("chevron-left") + "</a>" : "") +
      '<span class="t-h4" aria-hidden="true">' + u.esc(p.tituloMovil || p.titulo) + "</span></div>";
  }
  function atencionMovil(E, p) {
    if (S.estado() !== "atencion" || !mostrarAccion(p)) return "";
    var t = E.parte === "B" ? "Sin saldo: quedan " + E.gratis + " gratis" : "Queda poco: " + u.alcanza(S.dias());
    return '<div class="franja-atencion d-lg-none"><span data-dato="atencion-movil"><span class="franja-atencion__punto" aria-hidden="true"></span>' + t + "</span>" + accionRecarga(E, "btn-ghost-primary btn-sm", "movil") + "</div>";
  }

  /* ---------- barra inferior (móvil) ---------- */
  function barraInferior(r) {
    var est = S.estado(), alerta = est === "atencion" ? "atencion" : est === "sin" ? "bloqueo" : "";
    function tab(id, texto, icono, href) {
      var actual = r[0] === id;
      return '<a class="tab-inferior" ' + (href ? 'href="' + href + '"' : 'role="button" tabindex="0" data-accion="fuera"') + (actual ? ' aria-current="page"' : "") + ' data-foco="tab-' + id + '">' + u.ico(icono) + "<span>" + texto + "</span>" +
        (id === "mas" && alerta ? '<span class="tab-inferior__alerta tab-inferior__alerta--' + alerta + '" aria-hidden="true"></span>' : "") + "</a>";
    }
    return '<nav class="barra-inferior" aria-label="Secciones">' + tab("inicio", "Inicio", "home", "#/inicio") + tab("pedidos", "Pedidos PDV", "receipt") + tab("ventas", "Ventas", "currency-dollar") + tab("menu", "Menú", "tools-kitchen-2") + tab("mas", "Más", "menu-2", "#/mas") + "</nav>";
  }

  /* ---------- notificaciones ---------- */
  function notificaciones() {
    var E = S.get(), l = S.notificaciones();
    var h = '<div class="notificaciones" role="dialog" aria-label="Notificaciones" id="notificaciones"><div class="notificaciones__encabezado"><span class="t-h5">Notificaciones</span>' +
      (S.noLeidas() ? '<button type="button" class="btn btn-ghost-primary btn-sm" data-accion="leidas" data-foco="leidas">Marcar como leídas</button>' : "") + "</div>";
    if (!l.length) h += '<p class="t-muted" style="padding:16px">No tienes notificaciones.</p>';
    l.forEach(function (n) {
      var color = n.tono === "peligro" ? "var(--text-danger)" : n.tono === "atencion" ? "var(--text-warning)" : n.icono === "users" ? "var(--body-color)" : "var(--text-muted)";
      var accion = n.accion === "recargar-pedido" && E.rol === "admin" ? '<a class="btn btn-primary btn-sm mt-1" href="#/recargar" data-accion="cerrar-notif">' + u.ico("wallet") + "Recargar</a>" : "";
      h += '<div class="notificacion' + (n.leida ? "" : " is-sin-leer") + '"><svg class="icono" aria-hidden="true" style="color:' + color + '"><use href="#i-' + n.icono + '"/></svg><div class="notificacion__textos">' +
        '<span class="notificacion__titulo">' + u.esc(n.titulo) + '</span><span class="t-small t-muted">' + u.esc(n.texto) + '</span><span class="t-small t-muted">' + u.cuando(n.fecha, n.hora) + "</span>" + accion + "</div></div>";
    });
    return h + "</div>";
  }
  function ubicarNotificaciones() {
    var panel = u.$("#notificaciones"); if (!panel) return;
    var b = u.$('[data-accion="notificaciones"]:not([hidden])'), escritorio = window.innerWidth >= 992;
    if (escritorio && b) { var r = b.getBoundingClientRect(); panel.style.top = (r.bottom + 8) + "px"; panel.style.right = Math.max(8, window.innerWidth - r.right - 8) + "px"; panel.style.left = "auto"; }
    else { var h = u.$(".encabezado-movil"); panel.style.top = ((h ? h.getBoundingClientRect().bottom : 56) + 8) + "px"; panel.style.left = "8px"; panel.style.right = "8px"; panel.style.width = "auto"; }
  }

  /* ---------- tooltip y popover del menú colapsado ---------- */
  var tip;
  function mostrarTooltip(el) {
    if (modoMenu() !== "colapsado" || window.innerWidth < 992) return;
    var t = el.getAttribute("data-tooltip"); if (!t) return;
    ocultarTooltip();
    tip = document.createElement("div"); tip.className = "tooltip-menu"; tip.setAttribute("role", "tooltip"); tip.innerHTML = "<span>" + u.esc(t) + "</span>";
    document.body.appendChild(tip);
    var r = el.getBoundingClientRect(), menu = u.$(".menu-lateral").getBoundingClientRect();
    tip.style.left = (menu.right + 8) + "px"; tip.style.top = (r.top + r.height / 2 - tip.offsetHeight / 2) + "px";
  }
  function ocultarTooltip() { if (tip) { tip.remove(); tip = null; } }
  function abrirPopover(el) {
    cerrarPopover(); ocultarTooltip();
    var p = document.createElement("div"); p.className = "popover-menu"; p.id = "popover-menu"; p.setAttribute("role", "menu"); p.setAttribute("aria-label", "Marketing");
    var actual = OLA.ruta()[0] === "campanas";
    p.innerHTML = '<span class="popover-menu__titulo">Marketing</span><a class="item-menu" role="menuitem" data-accion="fuera" tabindex="0">Códigos de descuento</a><a class="item-menu' + (actual ? " is-actual" : "") + '" role="menuitem" href="#/campanas"' + (actual ? ' aria-current="page"' : "") + ">Campañas</a>";
    document.body.appendChild(p);
    var r = el.getBoundingClientRect(), menu = u.$(".menu-lateral").getBoundingClientRect();
    p.style.left = (menu.right + 8) + "px"; p.style.top = r.top + "px";
    el.setAttribute("aria-expanded", "true"); ui.popover = el;
  }
  function cerrarPopover() { var p = u.$("#popover-menu"); if (p) p.remove(); if (ui.popover) { ui.popover.setAttribute("aria-expanded", "false"); ui.popover = null; } }

  document.addEventListener("mouseover", function (e) { var el = e.target.closest && e.target.closest(".menu-lateral [data-tooltip]"); if (el && !u.$("#popover-menu")) mostrarTooltip(el); });
  document.addEventListener("mouseout", function (e) { if (e.target.closest && e.target.closest(".menu-lateral [data-tooltip]")) ocultarTooltip(); });
  document.addEventListener("focusin", function (e) { var el = e.target.closest && e.target.closest(".menu-lateral [data-tooltip]"); if (el) mostrarTooltip(el); else ocultarTooltip(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { ocultarTooltip(); if (u.$("#popover-menu")) { var g = ui.popover; cerrarPopover(); if (g) g.focus(); } if (ui.notifAbiertas) cerrarNotificaciones(true); }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('a[role="button"]')) { e.preventDefault(); e.target.click(); }
    if (e.key === "ArrowDown" && e.target.getAttribute && e.target.getAttribute("data-grupo") === "marketing" && modoMenu() === "colapsado") { e.preventDefault(); abrirPopover(e.target); var f = u.$("#popover-menu .item-menu"); if (f) f.focus(); }
  });
  document.addEventListener("click", function (e) {
    var dentro = e.target.closest && (e.target.closest("#popover-menu") || e.target.closest('[data-grupo="marketing"]'));
    if (!dentro) cerrarPopover();
    if (ui.notifAbiertas && !(e.target.closest("#notificaciones") || e.target.closest('[data-accion="notificaciones"]'))) cerrarNotificaciones();
    if (e.target.closest && e.target.closest("#popover-menu a[href]")) cerrarPopover();
  });
  function cerrarNotificaciones(foco) { ui.notifAbiertas = false; var c = u.$("#capa"); if (c) c.innerHTML = ""; var b = u.$('[data-accion="notificaciones"]'); if (b) { b.setAttribute("aria-expanded", "false"); if (foco) b.focus(); } }
  window.addEventListener("resize", function () { ocultarTooltip(); cerrarPopover(); ubicarNotificaciones(); var a = u.$(".app"); if (a && !menuGuardado()) a.setAttribute("data-menu", modoMenu()); });

  /* ---------- acciones del marco ---------- */
  var A = OLA.acciones;
  A.colapsar = function () { var nuevo = modoMenu() === "colapsado" ? "expandido" : "colapsado"; try { sessionStorage.setItem(CLAVE_MENU, nuevo); } catch (e) {} ocultarTooltip(); OLA.render(true); };
  A.grupo = function (el) {
    if (modoMenu() === "colapsado" && window.innerWidth >= 992 && el.closest(".menu-lateral")) { if (u.$("#popover-menu")) cerrarPopover(); else abrirPopover(el); return; }
    try { sessionStorage.setItem(CLAVE_MARKETING, marketingAbierto() ? "cerrado" : "abierto"); } catch (e) {}
    OLA.render(true);
  };
  A.notificaciones = function () {
    ui.notifAbiertas = !ui.notifAbiertas;
    var c = u.$("#capa"); c.innerHTML = ui.notifAbiertas ? notificaciones() : "";
    var b = u.$('[data-accion="notificaciones"]'); if (b) b.setAttribute("aria-expanded", String(ui.notifAbiertas));
    ubicarNotificaciones();
    if (ui.notifAbiertas) { var f = u.$("#notificaciones button, #notificaciones a"); if (f) f.focus(); }
  };
  A.leidas = function () { S.marcarLeidas(); OLA.render(true); if (ui.notifAbiertas) { u.$("#capa").innerHTML = notificaciones(); ubicarNotificaciones(); } };
  A["cerrar-notif"] = function (el) { cerrarNotificaciones(); location.hash = el.getAttribute("href"); };

  /* ---------- render ---------- */
  OLA.marco = {
    render: function (p, contenido, r) {
      var E = S.get();
      return '<div class="app" data-menu="' + modoMenu() + '" data-rol="' + E.rol + '">' + franja(E) +
        '<div class="app__cuerpo">' + menuLateral(E, p) +
        '<div class="app__area">' + encabezado(E) + encabezadoMovil(p) + atencionMovil(E, p) +
        '<main id="principal" class="contenido" tabindex="-1"><div class="contenido__ancho">' + contenido + "</div></main></div></div>" +
        barraInferior(r) + "</div>";
    },
    despues: function () {
      var f = u.$(".franja");
      document.documentElement.style.setProperty("--franja-alto", (f ? f.offsetHeight : 0) + "px");   // lo usan el menú y los encabezados fijos
      if (ui.notifAbiertas) { u.$("#capa").innerHTML = notificaciones(); ubicarNotificaciones(); }
      var sc = u.$(".menu-lateral__scroll"), act = sc && sc.querySelector(".is-actual");   // el ítem actual a la vista si la navegación scrollea
      if (act) { var a = act.getBoundingClientRect(), c = sc.getBoundingClientRect(); if (a.bottom > c.bottom || a.top < c.top) sc.scrollTop += a.bottom > c.bottom ? a.bottom - c.bottom + 8 : a.top - c.top - 8; }
    },
    tarjetaSaldo: tarjetaSaldo, tarjetaMenuDigital: tarjetaMenuDigital, accionRecarga: accionRecarga, item: item, sub: sub,
    abrirNotificaciones: function () { if (!ui.notifAbiertas) A.notificaciones(); }
  };
})();
