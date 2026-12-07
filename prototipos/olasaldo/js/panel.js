/* Panel "Probar estados": queda fuera del producto. Elige la parte del reto, el momento y el rol, simula lo que pasa afuera
   del Panel (mensajes de comensales, el paso del tiempo) y muestra lo que recibe el Administrador por WhatsApp y correo.
   Decisión 4 del documento: los avisos al Administrador se ven acá, como una vista de celular.
   Desde 1200 px el panel se acopla a la derecha y la pantalla se achica al lado (con el menú colapsado), así se ve lo que cambia.
   Por debajo de 1200 se abre encima, con fondo oscuro. Lo que cambia se resalta un momento y el aviso lo cuenta con números. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, u = OLA.u;
  var abierto = false, raizBoton, raizPanel;
  function acoplado() { return abierto && window.innerWidth >= 1200; }
  function acoplar() { document.documentElement.classList.toggle("panel-acoplado", acoplado()); }

  var MOMENTOS = { A: [["sano", "Sano"], ["poco", "Poco saldo"], ["sin", "Sin saldo"]], B: [["b1", "Sin saldo, con gratis"], ["b2", "Gratis agotadas"]] };

  function opcion(accion, valor, texto, activo, foco) {
    return '<button type="button" class="opcion-panel" data-accion="' + accion + '" data-valor="' + valor + '" aria-pressed="' + activo + '" data-foco="' + foco + '">' + u.esc(texto) + "</button>";
  }
  function mensajes() {
    var l = S.mensajesAdmin();
    if (!l.length) return '<p class="panel__ayuda">Todavía no le llegó ningún aviso.</p>';
    return '<div class="panel__mensajes" aria-label="Mensajes de WhatsApp y correos al Administrador">' + l.map(function (m) {
      var cuando = u.fechaCorta(m.fecha) + ", " + u.hora(m.hora);
      return m.tipo === "correo" ? '<div class="mensaje-correo"><span class="panel__ayuda">' + u.ico("mail", "me-1") + "Correo - " + cuando + '</span><span class="mensaje-correo__asunto">' + u.esc(m.asunto) + "</span>" + u.esc(m.texto) + "</div>"
        : '<div class="mensaje-wa">' + u.esc(m.texto) + '<span class="mensaje-wa__hora">' + cuando + "</span></div>";
    }).join("") + "</div>";
  }
  function contenido() {
    var E = S.get();
    var esperaPedido = E.pedido && !S.puedePedir(), ruta = OLA.ruta();
    return '<div class="panel" role="dialog" aria-modal="' + !acoplado() + '" aria-labelledby="panel-titulo" id="panel">' +
      '<div class="panel__cabeza"><h2 class="t-h5" id="panel-titulo">Probar estados</h2><button type="button" class="btn btn-ghost btn-icono" data-accion="panel" aria-label="Cerrar" data-foco="panel-cerrar">' + u.ico("x") + "</button></div>" +
      '<div class="panel__cuerpo">' +
      '<p class="panel__ayuda">Este panel no es parte del diseño. Sirve para elegir desde dónde arrancar y simular lo que pasa fuera del Panel.</p>' +
      '<div class="panel__reloj">' + u.ico("clock") + "<span><strong>" + u.fechaCorta(E.fecha) + ", " + u.hora(E.hora) + '</strong><br><span class="panel__ayuda">El reloj está detenido en este momento del caso.</span></span></div>' +
      '<section class="panel__grupo"><h3 class="panel__titulo">Parte del reto</h3><div class="panel__opciones">' +
      opcion("panel-parte", "A", "Parte A: saldo", E.parte === "A", "p-parte-a") + opcion("panel-parte", "B", "Parte B: conversaciones gratis", E.parte === "B", "p-parte-b") + "</div></section>" +
      '<section class="panel__grupo"><h3 class="panel__titulo">Momento</h3><div class="panel__opciones">' +
      MOMENTOS[E.parte].map(function (x) { return opcion("panel-escenario", x[0], x[1], E.escenario === x[0], "p-esc-" + x[0]); }).join("") +
      '</div><p class="panel__ayuda">Cambiar de momento empieza de nuevo desde ahí.</p></section>' +
      '<section class="panel__grupo"><h3 class="panel__titulo">Rol</h3><div class="panel__opciones">' +
      opcion("panel-rol", "admin", "Administrador", E.rol === "admin", "p-rol-admin") + opcion("panel-rol", "gerente", "Gerente de local", E.rol === "gerente", "p-rol-gerente") +
      '</div><p class="panel__ayuda">La cuenta es la misma: si el Gerente pide la recarga, el Administrador la ve al cambiar de rol.</p></section>' +
      '<section class="panel__grupo"><h3 class="panel__titulo">Simular</h3><div class="panel__acciones">' +
      '<button type="button" class="accion-panel" data-accion="panel-mensaje" data-valor="1" data-foco="p-mensaje">' + u.ico("brand-whatsapp") + "Llega un mensaje de un comensal</button>" +
      '<button type="button" class="accion-panel" data-accion="panel-mensaje" data-valor="48" data-foco="p-dia">' + u.ico("messages") + "Llegan 48 mensajes (un día)</button>" +
      (esperaPedido ? '<button type="button" class="accion-panel" data-accion="panel-minutos" data-foco="p-minutos">' + u.ico("clock") + "Pasan 30 minutos</button>" : "") +
      (S.pixPendiente() ? '<button type="button" class="accion-panel" data-accion="panel-pix-pagar" data-foco="p-pix-pagar">' + u.ico("circle-check") + "Se acredita el pago PIX</button>" +
        '<button type="button" class="accion-panel" data-accion="panel-pix-vencer" data-foco="p-pix-vencer">' + u.ico("clock") + "Vence el código PIX</button>" : "") +
      (E.rol === "admin" && ruta[0] === "recargar" && !ruta[1] ? '<button type="button" class="accion-panel" data-accion="panel-rechazo" aria-pressed="' + E.rechazoSimulado + '" data-foco="p-rechazo">' + u.ico("credit-card") + "La próxima tarjeta se rechaza" + (E.rechazoSimulado ? '<span class="accion-panel__marca">Activado</span>' : "") + "</button>" : "") +
      (ruta[0] === "saldo" ? '<button type="button" class="accion-panel" data-accion="panel-sin-actualizar" aria-pressed="' + !!E.sinActualizar + '" data-foco="p-sin-actualizar">' + u.ico("refresh") + "El saldo no se puede actualizar" + (E.sinActualizar ? '<span class="accion-panel__marca">Activado</span>' : "") + "</button>" : "") +
      (ruta[0] === "campanas" && !ruta[1] && !S.tieneHistoria() ? '<button type="button" class="accion-panel" data-accion="panel-historia" data-foco="p-historia">' + u.ico("speakerphone") + "El restaurante tiene muchas campañas</button>" : "") +
      (ruta[0] === "recargar" && ruta[1] === "tarjeta" ? '<button type="button" class="accion-panel" data-accion="panel-tarjeta-prueba" data-foco="p-tarjeta">' + u.ico("credit-card") + "Completar con una tarjeta de prueba</button>" : "") + "</div>" +
      '<p class="panel__ayuda">Con saldo, el Asistente responde y descuenta R$ 0,12 por mensaje. Sin saldo, el mensaje queda sin respuesta. Un día son unos 48 mensajes.' +
      (esperaPedido ? " Con 30 minutos más, el Gerente puede volver a pedir la recarga (a las " + u.hora(E.pedido.hora + OLA.reglas.PEDIDO_MINUTOS) + ")." : "") + "</p></section>" +
      '<section class="panel__grupo"><h3 class="panel__titulo">Lo que recibe el Administrador</h3>' + mensajes() + "</section>" +
      '<section class="panel__grupo"><div class="panel__opciones"><button type="button" class="btn btn-outline-primary btn-sm" data-accion="panel-reiniciar" data-foco="p-reiniciar">' + u.ico("refresh") + "Empezar de nuevo</button>" +
      '<a class="btn btn-ghost btn-sm" href="#/" data-accion="panel-guia">' + u.ico("arrow-left") + "Volver a la guía</a></div></section>" +
      "</div></div>";
  }

  function pintar() {
    if (!raizBoton) { raizBoton = u.$("#panel-boton"); raizPanel = u.$("#panel-capa"); }
    raizPanel.innerHTML = abierto ? (acoplado() ? "" : '<div class="panel-fondo" data-accion="panel"></div>') + contenido() : "";
    if (abierto) { var l = u.$(".panel__mensajes"); if (l) l.scrollTop = l.scrollHeight; }
  }

  OLA.panel = {
    render: function (visible) {
      if (!raizBoton) { raizBoton = u.$("#panel-boton"); raizPanel = u.$("#panel-capa"); }
      raizBoton.innerHTML = visible ? '<button type="button" class="boton-probar" data-accion="panel" aria-expanded="' + abierto + '" aria-controls="panel" data-foco="probar">' + u.ico("adjustments-horizontal") + "Probar estados</button>" : "";
      if (!visible) { abierto = false; acoplar(); }
      pintar();
    }
  };

  var A = OLA.acciones;
  // Datos marcados con data-dato: si cambian (o aparecen) después de una acción, se resaltan un momento.
  function foto() { var o = {}; Array.prototype.forEach.call(document.querySelectorAll("[data-dato]"), function (el, i) { o[el.getAttribute("data-dato") + "#" + i] = el.textContent; }); return o; }
  function resaltar(antes) {
    Array.prototype.forEach.call(document.querySelectorAll("[data-dato]"), function (el, i) {
      var k = el.getAttribute("data-dato") + "#" + i;
      if (antes[k] !== el.textContent) { el.classList.add("dato-cambio"); el.addEventListener("animationend", function () { el.classList.remove("dato-cambio"); }, { once: true }); }
    });
  }
  function rehacer(texto, foco, destacar) {
    var antes = destacar ? foto() : null;
    OLA.render();
    if (antes) resaltar(antes);
    if (foco) { var f = u.$('[data-foco="' + foco + '"]'); if (f) f.focus({ preventScroll: true }); }
    if (texto) OLA.aviso(texto);
  }
  // Aviso con lo que pasó, en números
  function contar(r) {
    var E = S.get(), t = [];
    if (r.respondidos) t.push(r.respondidos === 1 ? "El Asistente respondió." : "El Asistente respondió " + r.respondidos + " mensajes.");
    if (r.gratis) t.push(r.gratis === 1 ? "Usó una conversación gratis." : "Usó " + r.gratis + " conversaciones gratis.");
    if (r.sinRespuesta) t.push(r.sinRespuesta === 1 ? "Un comensal quedó sin respuesta." : r.sinRespuesta + " comensales quedaron sin respuesta.");
    if (r.estado === "sin" && r.estadoAntes !== "sin") t.push("Se terminó el saldo y el Asistente dejó de responder.");
    else if (r.estado === "sin") t.push("Hoy ya son " + S.sinRespuestaHoy() + " sin respuesta.");
    else if (E.parte === "B" && E.saldo === 0) t.push("Quedan " + E.gratis + " conversaciones gratis.");
    else t.push("Te quedan " + u.dinero(E.saldo) + ", alcanza para " + u.alcanza(S.dias()) + ".");
    if (r.avisosNuevos) t.push(r.avisosNuevos === 1 ? "Al Administrador le llegó un aviso." : "Al Administrador le llegaron " + r.avisosNuevos + " avisos.");
    return t.join(" ");
  }
  A.panel = function () { abierto = !abierto; acoplar(); rehacer(null, abierto ? "panel-cerrar" : "probar"); };
  A["panel-parte"] = function (el) {
    var p = el.getAttribute("data-valor"); if (S.get().parte === p) return;
    S.escenario(MOMENTOS[p][0][0]); rehacer("Parte " + p + ": " + MOMENTOS[p][0][1].toLowerCase() + ".", el.getAttribute("data-foco"));
  };
  A["panel-escenario"] = function (el) {
    var k = el.getAttribute("data-valor"); S.escenario(k);
    rehacer("Empezaste de nuevo en " + S.ESCENARIOS[k].nombre.toLowerCase() + ".", el.getAttribute("data-foco"));
  };
  A["panel-rol"] = function (el) {
    var r = el.getAttribute("data-valor"); if (S.get().rol === r) return;
    S.rol(r);
    if (r === "gerente" && /^recargar/.test(OLA.ruta()[0])) location.hash = "#/saldo";   // el Gerente no recarga
    rehacer(r === "admin" ? "Ahora ves el Panel como Administrador." : "Ahora ves el Panel como Gerente de local.", el.getAttribute("data-foco"));
  };
  A["panel-mensaje"] = function (el) {
    var r = S.llegan(Number(el.getAttribute("data-valor")) || 1);
    rehacer(contar(r), el.getAttribute("data-foco"), true);
  };
  A["panel-minutos"] = function (el) {
    S.pasanMinutos(30);
    rehacer("Pasaron 30 minutos: son las " + u.hora(S.get().hora) + ". El Gerente ya puede volver a pedir la recarga.", "p-mensaje", true);
  };
  A["panel-pix-pagar"] = function () {
    var monto = S.get().recarga.pix.monto, enPix = OLA.ruta()[0] === "recargar" && OLA.ruta()[1] === "pix";
    S.acreditarPix();
    if (enPix) { location.hash = "#/recargar/confirmado"; OLA.aviso("Se acreditó el pago PIX de " + u.dinero(monto) + "."); }
    else rehacer("Se acreditó el pago PIX de " + u.dinero(monto) + ". Al Administrador le llegó la confirmación por WhatsApp.", "p-mensaje", true);
  };
  A["panel-pix-vencer"] = function () { S.vencerPix(); rehacer("El código PIX venció.", "p-mensaje", true); };
  A["panel-rechazo"] = function (el) { var E = S.get(); E.rechazoSimulado = !E.rechazoSimulado; S.guardar(); rehacer(E.rechazoSimulado ? "El próximo pago con tarjeta se va a rechazar. Vale para un solo intento." : "Los pagos con tarjeta se aprueban.", el.getAttribute("data-foco")); };
  A["panel-sin-actualizar"] = function (el) { var E = S.get(); E.sinActualizar = E.sinActualizar ? null : { hora: E.hora - 20 }; S.guardar(); rehacer(E.sinActualizar ? "El saldo no se pudo actualizar: Saldo de WhatsApp muestra el último dato, de las " + u.hora(E.sinActualizar.hora) + "." : "El saldo se actualiza normalmente.", el.getAttribute("data-foco")); };
  A["panel-tarjeta-prueba"] = function () { OLA.tarjetaDePrueba(); OLA.aviso("Completamos el formulario con una tarjeta de prueba."); };
  A["panel-historia"] = function () { var n = S.sumarHistoria(); rehacer("Sumamos " + n + " campañas enviadas entre febrero y septiembre.", "fila-c2", true); };
  A["panel-reiniciar"] = function (el) { S.reiniciar(); rehacer("Empezaste de nuevo.", el.getAttribute("data-foco")); };
  A["panel-guia"] = function () { abierto = false; acoplar(); location.hash = "#/"; };
  var anchoAntes = window.innerWidth >= 1200;
  window.addEventListener("resize", function () { var a = window.innerWidth >= 1200; if (abierto && a !== anchoAntes) { acoplar(); OLA.render(); } anchoAntes = a; });
  document.addEventListener("keydown", function (e) {
    if (!abierto) return;
    if (e.key === "Escape") { abierto = false; acoplar(); rehacer(null, "probar"); return; }
    if (e.key === "Tab" && !acoplado()) {   // el foco queda dentro del panel mientras está abierto
      var f = Array.prototype.slice.call(document.querySelectorAll("#panel button, #panel a[href]")); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
})();
