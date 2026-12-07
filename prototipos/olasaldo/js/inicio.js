/* Inicio (Figma: 36 - Armazón - Inicio). Indicadores del día, últimos pedidos y tarjeta del Asistente de WhatsApp.
   Más (móvil): estado, secciones y cuenta. "Pendiente": rutas que llegan en las próximas etapas. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, u = OLA.u;

  function tarjetaAsistente(E) {
    var est = S.estado(), d = S.dias(), hoy = S.hoy(), badge, texto, valor, claseValor = "", boton;
    if (est === "normal") {
      badge = '<span class="badge-ola badge-ola--exito">Activo</span>';
      texto = "Hoy respondió " + hoy.r + " mensajes de tus comensales.";
      valor = u.alcanza(d);
    } else if (est === "atencion" && E.parte === "B") {   // B1: deducción, Figma no dibuja Inicio en la Parte B
      badge = '<span class="badge-ola badge-ola--atencion">Responde a medias</span>';
      texto = "No tienes saldo. Responde solo a quien te escribe primero: quedan " + E.gratis + " conversaciones gratis.";
      valor = u.alcanza(d); claseValor = "is-atencion";
    } else if (est === "atencion") {
      badge = '<span class="badge-ola badge-ola--atencion">Queda poco</span>';
      texto = "Hoy respondió " + hoy.r + " mensajes de tus comensales. Al ritmo de las últimas semanas, el saldo se termina " + u.termina(E.fecha, d) + ".";
      valor = u.alcanza(d); claseValor = "is-atencion";
    } else {
      badge = '<span class="badge-ola badge-ola--peligro">Sin saldo</span>';
      texto = "No responde desde hoy a las " + u.hora(E.bloqueoDesde) + ". " + S.sinRespuestaHoy() + " comensales te escribieron y no recibieron respuesta.";
      valor = "Sin saldo"; claseValor = "is-sin-saldo";
    }
    if (est === "normal") boton = '<a class="btn btn-borde-claro asistente__accion" href="#/saldo" data-foco="ver-saldo">Ver saldo</a>';
    else boton = OLA.marco.accionRecarga(E, "btn-claro asistente__accion", "inicio");
    return '<section class="asistente" aria-labelledby="asistente-titulo"><div class="asistente__cabeza"><span data-dato="asistente-badge">' + badge + '</span><h2 class="t-h5" id="asistente-titulo">Asistente de WhatsApp</h2><p class="asistente__texto" data-dato="asistente-texto">' + texto + "</p></div>" +
      '<div><p class="asistente__etiqueta">Alcanza para</p><p class="asistente__valor ' + claseValor + '" data-dato="asistente-valor">' + valor + "</p></div>" +
      '<p class="asistente__saldo' + (est === "sin" ? " is-sin-saldo" : "") + '"><span>Saldo</span><strong data-dato="asistente-saldo">' + u.dinero(E.saldo) + "</strong></p>" + boton + "</section>";
  }

  OLA.pantallas.inicio = {
    titulo: "Inicio", tieneSaldo: true, menu: "inicio",
    render: function (E) {
      var D = S.DIA[E.dia];
      // Íconos de los indicadores: los mismos de la navegación cuando existen (Pedidos PDV y Ventas); Ticket promedio usa basket.
      var et = function (icono, t) { return '<span class="indicador__etiqueta">' + u.ico(icono) + t + "</span>"; };
      var ind = '<div class="inicio__indicadores">' +
        '<div class="indicador">' + et("receipt", "Pedidos de hoy") + '<span class="indicador__valor">' + D.pedidos + '</span><span class="indicador__detalle">' + D.comparacion + "</span></div>" +
        '<div class="indicador">' + et("currency-dollar", "Ventas de hoy") + u.monto(D.ventas, "h3", "indicador__valor") + '<span class="indicador__detalle">Hasta las ' + D.hasta + "</span></div>" +
        '<div class="indicador">' + et("basket", "Ticket promedio") + u.monto(D.ticket, "h3", "indicador__valor") + '<span class="indicador__detalle">Por pedido, hoy</span></div></div>';
      var ped = '<section class="pedidos" aria-labelledby="pedidos-titulo"><h2 class="t-h5" id="pedidos-titulo">Últimos pedidos</h2><ul class="pedidos__lista">' +
        D.lista.map(function (p) {
          return '<li class="pedido"><span class="pedido__titulo">' + p[0] + '</span><span class="pedido__monto">' + u.dinero(p[2]) + '</span><span class="pedido__detalle">' + p[1] + '</span><span class="pedido__estado estado estado--' + p[3] + '">' + p[4] + "</span></li>";
        }).join("") + '</ul><button type="button" class="btn btn-ghost-primary pedidos__ver" data-accion="fuera" data-foco="ver-pedidos">Ver todos los pedidos</button></section>';
      return '<div class="inicio"><div class="encabezado-pantalla"><h1 class="titulo-pantalla">Hola, La Esquina</h1><p class="encabezado-pantalla__bajada">' + u.fechaLarga(E.fecha) + ". Así va tu restaurante hoy.</p></div>" +
        '<h1 class="visually-hidden d-lg-none">Inicio</h1>' + ind + '<div class="inicio__columnas">' + ped + tarjetaAsistente(E) + "</div></div>";
    }
  };

  OLA.pantallas.mas = {
    titulo: "Más", tieneSaldo: false,
    render: function (E) {
      var est = S.estado(), M = OLA.marco;
      return '<h1 class="visually-hidden">Más</h1><div class="mas"><div class="mas__estado">' + M.tarjetaSaldo(E, est, "m") + M.tarjetaMenuDigital("m") + "</div>" +
        '<ul class="menu-lateral__nav">' +
        M.item("m-asistente", "Asistente", "message-chatbot", { alerta: est === "sin" }) + M.item("m-clientes", "Clientes", "users") +
        M.item("m-marketing", "Marketing", "speakerphone", { grupo: true, abierto: OLA.marketingAbierto(), accion: "grupo" }) +
        (OLA.marketingAbierto() ? M.sub("m-codigos", "Códigos de descuento") + M.sub("m-campanas", "Campañas", { href: "#/campanas" }) : "") +
        M.item("m-config", "Configuraciones", "settings", { grupo: true }) + M.item("m-apps", "Apps y complementos", "apps") + "</ul>" +
        '<div><button type="button" class="cuenta" style="border:0;border-radius:0;padding:8px 16px" data-accion="fuera"><span class="avatar" aria-hidden="true">LE</span><span class="cuenta__textos"><span class="cuenta__nombre" style="font-weight:400">La Esquina</span><span class="cuenta__detalle">Plan Pro - ' + (E.rol === "admin" ? "Administrador" : "Gerente") + "</span></span>" + u.ico("chevron-right") + "</button>" +
        '<ul class="menu-lateral__nav">' + M.item("m-notif", "Notificaciones" + (S.noLeidas() ? " (" + S.noLeidas() + ")" : ""), "bell", { accion: "notificaciones" }) + M.item("m-soporte", "Soporte", "headset") + "</ul></div>" +
        '<button type="button" class="btn btn-primary mas__accion" data-accion="fuera">' + u.ico("bolt") + "Actualiza tu plan</button></div>";
    }
  };

  // Rutas del caso que llegan en las próximas etapas (todas las de la Parte A ya están)
  var PROXIMAS = {};
  OLA.pantallas.pendiente = {
    titulo: "En construcción", tieneSaldo: false,
    render: function (E, r) {
      var t = PROXIMAS[r[0]];
      this.titulo = t || "Página no encontrada"; this.volver = "#/inicio"; this.menu = null; this.flujoRecarga = false;
      return '<div class="pendiente">' + OLA.u.ico("clock") + '<h1 class="t-h4">' + (t ? u.esc(t) + " llega en la próxima etapa" : "Esta página no existe") + '</h1><p class="t-muted">' +
        (t ? "El marco, el estado y las reglas ya funcionan. Esta pantalla se suma con su flujo." : "Revisa la dirección o vuelve al inicio.") + '</p><a class="btn btn-primary" href="#/inicio">Ir al inicio</a></div>';
    }
  };
})();
