/* Saldo de WhatsApp (Figma: P1 Saldo, P3 Sin saldo, P5 Gerente ante el bloqueo, 26 Pedido enviado, 25 Recuperación, B1, B2).
   Una sola pantalla: lo que muestra sale del estado y del rol. La tarjeta de saldo también la usa Pago confirmado. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, R = OLA.reglas, u = OLA.u;

  /* No se pudo actualizar el saldo (Figma: 1b). Se muestra el último dato con su hora, nunca un saldo en cero. */
  function avisoSinActualizar(E) {
    if (!E.sinActualizar) return "";
    return '<div class="alerta alerta--advertencia" role="status">' + u.ico("alert-triangle") + "<p>No pudimos actualizar tu saldo. Te mostramos el último dato, de hoy a las " + u.hora(E.sinActualizar.hora) +
      '. <button type="button" class="enlace" data-accion="saldo-reintentar" data-foco="saldo-reintentar">Reintentar</button></p></div>';
  }
  OLA.acciones["saldo-reintentar"] = function () {
    var E = S.get(); E.sinActualizar = null; S.guardar(); OLA.render();
    OLA.aviso("Actualizamos tu saldo de WhatsApp.");
    var f = u.$('[data-foco="saldo-pedir"], [data-foco="movimientos"]'); if (f && f.offsetParent) f.focus({ preventScroll: true });
  };

  function sinSaldoDeVerdad(E) { return S.estado() === "sin"; }
  function respondeAMedias(E) { return E.parte === "B" && E.saldo === 0 && E.gratis > 0; }

  /* ---------- OlaSaldo/Tarjeta de saldo ---------- */
  function badgeSaldo(E) {
    var est = S.estado();
    if (est === "sin" || respondeAMedias(E)) return '<span class="badge-ola badge-ola--peligro">Sin saldo</span>';
    if (est === "atencion") return '<span class="badge-ola badge-ola--atencion">Queda poco</span>';
    return '<span class="badge-ola badge-ola--exito">Activo</span>';
  }
  function accionSaldo(E) {
    if (E.rol === "admin") return '<a class="btn btn-claro tarjeta-saldo__accion" href="#/recargar" data-foco="saldo-recargar">' + u.ico("wallet") + "Recargar</a>";
    if (E.pedido && !S.puedePedir()) return '<span class="tarjeta-saldo__pedido" data-dato="pedido">' + u.ico("circle-check") + "Pedido enviado a las " + u.hora(E.pedido.hora) + "</span>";
    return '<button type="button" class="btn btn-claro tarjeta-saldo__accion" data-accion="pedir-recarga" data-foco="saldo-pedir">' + u.ico("send") + "Pedir recarga</button>";
  }
  function notaSaldo(E) {
    var est = S.estado();
    if (E.rol === "gerente") {
      if (E.pedido && !S.puedePedir()) return "Le avisamos al Administrador de la cuenta por WhatsApp. Si no recarga, podrás volver a pedírselo a las " + u.hora(E.pedido.hora + R.PEDIDO_MINUTOS) + ".";
      if (est === "sin") return "Al pedir la recarga, le avisamos al Administrador de la cuenta por WhatsApp con lo que pasó: el Asistente sin responder" + (S.campanaPendiente() ? " y la campaña sin enviar." : ".");
      if (E.pedidoResuelto && est === "normal") return "El Administrador ya recargó. Si vuelve a faltar saldo, puedes pedir otra recarga desde aquí.";
    }
    if (est === "sin") return "";
    if (respondeAMedias(E)) return "Estimamos los días con las conversaciones de las últimas 4 semanas. Cuando se acaben las gratis, dejará de responder a todos.";
    return "Estimamos los días con lo que le queda a tu Asistente (primero su base, después tu saldo) y con sus respuestas de las últimas 4 semanas. Si envías una campaña, son menos días.";
  }
  // opciones: { accion: false } en Pago confirmado
  OLA.tarjetaSaldo = function (E, opciones) {
    var o = opciones || {}, est = S.estado(), d = S.dias(), sin = est === "sin", medias = respondeAMedias(E);
    var renov = R.renovacion(E.fecha), faltan = R.diasHastaRenovacion(E.fecha), gerente = E.rol === "gerente";
    var detDisp = E.saldo > 0 ? "Equivale a " + u.num(R.respuestasPorSaldo(E.saldo)) + " respuestas o " + u.num(R.mensajesPorSaldo(E.saldo)) + " mensajes de campaña, además de tu base." : "Sin saldo para respuestas ni mensajes.";
    var valor, claseValor = "", detAlc;
    if (sin) { valor = "Sin saldo"; claseValor = "is-sin-saldo"; detAlc = E.parte === "B" ? "Usaste las 300 conversaciones gratis del mes." : "Tu Asistente no responde desde hoy a las " + u.hora(E.bloqueoDesde) + "."; }
    else if (medias) { valor = u.alcanza(d); claseValor = "is-atencion"; detAlc = "Solo con conversaciones gratis: quedan " + E.gratis + " de 300."; }
    else { valor = u.alcanza(d); claseValor = est === "atencion" ? "is-atencion" : ""; detAlc = R.llegaARenovacion(d, E.fecha) ? "Te alcanza hasta la renovación de tu base." : "No llega a la renovación de tu base."; }
    var detRen = "En " + faltan + " días. " + (sin || medias || E.saldo === 0 ? (gerente ? "Hasta entonces, solo funciona lo que recargue el Administrador de la cuenta." : "Hasta entonces, solo funciona lo que recargues.") : "Lo que no uses no se acumula.");
    var nota = notaSaldo(E), accion = o.accion === false ? "" : accionSaldo(E);
    function dato(etq, val, det, extra) { return '<div class="tarjeta-saldo__dato"><span class="tarjeta-saldo__etiqueta">' + etq + "</span>" + val + '<span class="tarjeta-saldo__detalle"' + (extra || "") + ">" + det + "</span></div>"; }
    return '<section class="tarjeta-saldo" aria-labelledby="tu-saldo"><div class="tarjeta-saldo__cabeza"><h2 class="t-h5" id="tu-saldo">Tu saldo</h2><span data-dato="saldo-badge">' + badgeSaldo(E) + "</span>" +
      (accion ? '<span class="tarjeta-saldo__accion-escritorio">' + accion + "</span>" : "") + "</div>" +
      '<div class="tarjeta-saldo__datos">' +
      dato("Disponible", '<span data-dato="saldo-disponible">' + u.monto(E.saldo, "h2", E.saldo === 0 ? "is-sin-saldo" : "") + "</span>", detDisp) +
      dato("Alcanza para", '<span class="tarjeta-saldo__valor ' + claseValor + '" data-dato="saldo-alcanza">' + valor + "</span>", detAlc) +
      dato("Tu base se renueva", '<span class="tarjeta-saldo__valor">el ' + u.fechaDia(renov) + "</span>", detRen) + "</div>" +
      (nota ? '<p class="tarjeta-saldo__nota" data-dato="saldo-nota">' + u.ico("info-circle") + "<span>" + nota + "</span></p>" : "") +
      (accion ? '<div class="tarjeta-saldo__accion-movil">' + accion.replace(/data-foco="([^"]+)"/, 'data-foco="$1-m"') + "</div>" : "") + "</section>";
  };

  /* ---------- OlaSaldo/Tarjeta de función ---------- */
  function cabezaFuncion(icono, nombre, desc, estado) {
    return '<div class="funcion__cabeza"><span class="funcion__icono">' + u.ico(icono) + '</span><div class="funcion__nombre"><h3 class="t-body-lg-strong">' + nombre + '</h3><span class="t-muted">' + desc + "</span></div>" +
      '<span class="funcion__estado" data-dato="estado-' + icono + '">' + estado + "</span></div>";
  }
  function barra(usado, total) { return '<div class="funcion__barra" role="presentation"><span style="width:' + Math.round(usado / total * 100) + '%"></span></div>'; }
  function info(t) { return '<p class="funcion__info">' + u.ico("info-circle") + "<span>" + t + "</span></p>"; }
  function funcionAsistente(E) {
    var est = S.estado(), h;
    if (est === "sin") {
      h = cabezaFuncion("message-chatbot", "Asistente", "Responde a tus comensales", '<span class="estado estado--peligro">Sin saldo</span>') +
        '<p class="t-body-strong">Sin respuestas desde hoy a las ' + u.hora(E.bloqueoDesde) + "</p>" +
        '<div><p class="funcion__cifra" data-dato="sin-respuesta">' + S.sinRespuestaHoy() + ' comensales</p><p class="t-muted">te escribieron y no recibieron respuesta</p></div>' +
        '<button type="button" class="btn btn-outline-primary align-self-start" data-accion="fuera" data-foco="ver-conversaciones">Ver conversaciones</button>' +
        info((E.parte === "B" ? "Usaste las 300 conversaciones gratis del mes. " : "") + "Al recargar, el Asistente responde solo los mensajes nuevos. Los que llegaron sin saldo, respóndelos desde el chat.");
    } else if (respondeAMedias(E)) {
      h = cabezaFuncion("message-chatbot", "Asistente", "Responde a tus comensales", '<span class="estado estado--atencion">Responde a medias</span>') +
        '<p class="t-body-strong">Responde solo a quien te escribe primero</p>' +
        '<div><p class="funcion__cifra" data-dato="sin-respuesta">' + S.sinRespuestaHoy() + ' comensales</p><p class="t-muted">contestaron una campaña y no recibieron respuesta</p></div>' +
        info("No responde a quien contesta una campaña: esa conversación la empezaste tú. Una conversación es todo lo que hablas con un comensal en el día.");
    } else if (E.base.respuestas > 0) {
      var usadas = R.BASE_RESPUESTAS - E.base.respuestas;
      h = cabezaFuncion("message-chatbot", "Asistente", "Responde a tus comensales", '<span class="estado estado--exito">Usando base</span>') +
        '<div class="funcion__base"><span class="t-body-strong">Base del mes</span><span>Quedan ' + u.num(E.base.respuestas) + " de " + u.num(R.BASE_RESPUESTAS) + " respuestas</span></div>" + barra(E.base.respuestas, R.BASE_RESPUESTAS) +
        '<p class="t-muted">Usaste ' + u.num(usadas) + " este mes. Cuando se acaben, cada respuesta cuesta R$ 0,12 de tu saldo.</p>";
    } else {
      h = cabezaFuncion("message-chatbot", "Asistente", "Responde a tus comensales", '<span class="estado estado--info">Usando saldo</span>') +
        '<div class="funcion__base"><span class="t-body-strong">Base del mes</span><span>Quedan 0 de ' + u.num(R.BASE_RESPUESTAS) + " respuestas</span></div>" + barra(0, R.BASE_RESPUESTAS) +
        '<p class="t-muted">Usaste toda tu base. Ahora cada respuesta se descuenta de tu saldo: R$ 0,12.</p>';
    }
    return '<section class="funcion" aria-label="Asistente">' + h + "</section>";
  }
  function funcionCampanas(E) {
    var c = S.campanaPendiente(), h, ir = c ? "#/campanas/revisar/" + c.id : "";
    if (c) {
      var k = S.costo(c.audiencia), falta = k.costo > E.saldo;
      h = cabezaFuncion("speakerphone", "Campañas", "Promociones que envías", '<span class="estado estado--peligro">No enviada</span>') +
        '<p class="t-body-strong">"' + u.esc(c.nombre) + '" no se envió</p>' +
        '<dl class="filas-dato"><div><dt>Llega a</dt><dd>' + u.num(c.audiencia) + " comensales</dd></div><div><dt>De tu base</dt><dd>" + u.num(k.deBase) + " mensajes</dd></div>" +
        "<div><dt>De tu saldo</dt><dd>" + u.dinero(k.costo) + (falta ? ' <span class="estado estado--peligro ms-2">Te faltan</span>' : "") + "</dd></div></dl>" +
        info((falta ? "No enviamos campañas por partes." : "Ahora tu saldo alcanza para enviarla.") + " Te quedan " + E.base.mensajes + " de " + R.BASE_MENSAJES + " mensajes de tu base.") +
        (falta ? '<a class="btn btn-outline-primary align-self-start" href="' + ir + '" data-foco="ver-campana">Ver campaña</a>' : '<a class="btn btn-outline-primary align-self-start" href="' + ir + '" data-foco="enviar-campana">Enviar campaña</a>');
    } else if (!E.base.mensajes) {   // deducción: la base de mensajes se terminó con una campaña (Figma no la dibuja)
      h = cabezaFuncion("speakerphone", "Campañas", "Promociones que envías", '<span class="estado estado--info">Usando saldo</span>') +
        '<div class="funcion__base"><span class="t-body-strong">Base del mes</span><span>Quedan 0 de ' + R.BASE_MENSAJES + " mensajes</span></div>" + barra(0, R.BASE_MENSAJES) +
        '<p class="t-muted">Usaste toda tu base. Ahora cada mensaje se descuenta de tu saldo: R$ 0,35.</p>';
    } else {
      h = cabezaFuncion("speakerphone", "Campañas", "Promociones que envías", '<span class="estado estado--exito">Usando base</span>') +
        '<div class="funcion__base"><span class="t-body-strong">Base del mes</span><span>Quedan ' + E.base.mensajes + " de " + R.BASE_MENSAJES + " mensajes</span></div>" + barra(E.base.mensajes, R.BASE_MENSAJES) +
        '<p class="t-muted">Usaste ' + (R.BASE_MENSAJES - E.base.mensajes) + " este mes. Cuando se acaben, cada mensaje cuesta R$ 0,35 de tu saldo.</p>";
    }
    return '<section class="funcion" aria-label="Campañas">' + h + "</section>";
  }

  /* ---------- Datos/Gráfico de barras: mensajes de los comensales, 7 días ---------- */
  var DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function grafico(E) {
    var serie = E.serie.slice(-7), mx = Math.max.apply(null, serie.map(function (d) { return d.r + d.s; })) || 1;
    var total = serie.reduce(function (a, d) { return a + d.r + d.s; }, 0), hoy = serie[serie.length - 1], nota;
    if (E.recuperacion) nota = "Hoy, " + E.recuperacion.comensales + " comensales escribieron mientras estuvo sin saldo y no recibieron respuesta. Desde la recarga, vuelve a responder.";
    else if (respondeAMedias(E) && hoy.s) nota = "Hoy, " + hoy.s + " comensales contestaron una campaña y no recibieron respuesta. A quien te escribe primero, le sigue respondiendo.";
    else if (hoy.s && E.bloqueoDesde != null) nota = "Hoy, " + hoy.s + " comensales escribieron después de las " + u.hora(E.bloqueoDesde) + " y no recibieron respuesta.";
    else if (!serie.some(function (d) { return d.s; })) nota = "Todos recibieron respuesta." + (E.parte === "A" && E.fecha <= "2026-10-25" ? " También enviaste 60 mensajes de campaña, todos de tu base." : "");
    else nota = "Algunos comensales no recibieron respuesta esta semana.";
    var barras = serie.map(function (d) {
      var dia = DIAS_CORTOS[u.fecha(d.f).getUTCDay()];
      return '<div class="grafico__dia"><div class="grafico__area" title="' + u.cap(dia) + ": " + d.r + " respondidos" + (d.s ? ", " + d.s + " sin respuesta" : "") + '">' +
        '<div class="grafico__columna">' + (d.s ? '<span class="grafico__sin" style="height:' + (d.s / mx * 100) + '%"></span>' : "") + '<span class="grafico__resp" style="height:' + (d.r / mx * 100) + '%"></span></div></div>' +
        '<span class="grafico__etiqueta">' + dia + "</span></div>";
    }).join("");
    var resumen = serie.map(function (d) { return DIAS_CORTOS[u.fecha(d.f).getUTCDay()] + " " + d.r + " respondidos" + (d.s ? " y " + d.s + " sin respuesta" : ""); }).join(", ");
    return '<section class="grafico" aria-labelledby="grafico-titulo"><div><h2 class="t-h5" id="grafico-titulo">Mensajes de tus comensales</h2><p class="grafico__total"><span class="t-h3" data-dato="grafico-total">' + total + '</span><span class="t-small t-muted">en los últimos 7 días</span></p></div>' +
      '<div class="grafico__leyenda" aria-hidden="true"><span><i class="grafico__muestra"></i>Respondidos</span><span><i class="grafico__muestra grafico__muestra--sin"></i>Sin respuesta</span></div>' +
      '<div class="grafico__barras" role="img" aria-label="' + u.esc(resumen) + '" data-dato="grafico-barras">' + barras + '</div><p class="t-small t-muted" data-dato="grafico-nota">' + nota + "</p></section>";
  }
  OLA.grafico = grafico;

  OLA.alertaRecuperacion = function (E) {
    if (!E.recuperacion || S.estado() === "sin") return "";
    return '<div class="alerta alerta--exito" role="status">' + u.ico("circle-check") + '<p>Tu Asistente volvió a responder.' + (E.recuperacion.comensales ? " Mientras estuvo sin saldo te escribieron " + E.recuperacion.comensales + " comensales. El Asistente no responde esos mensajes: respóndeles desde el chat." : "") +
      (E.recuperacion.comensales ? ' <button type="button" class="enlace" data-accion="fuera">Ver conversaciones</button>' : "") + "</p></div>";
  };

  OLA.pantallas.saldo = {
    titulo: "Saldo de WhatsApp", volver: "#/inicio", tieneSaldo: true,
    render: function (E) {
      var admin = E.rol === "admin";
      return OLA.alertaRecuperacion(E) +
        '<nav class="migas" aria-label="Ruta"><a href="#/inicio">Inicio</a>' + u.ico("chevron-right") + '<span aria-current="page">Saldo de WhatsApp</span></nav>' +
        '<div class="encabezado-pantalla encabezado-pantalla--saldo"><div class="encabezado-pantalla__fila"><h1 class="titulo-pantalla">Saldo de WhatsApp</h1>' +
        (admin ? '<a class="btn btn-outline-primary" href="#/movimientos" data-foco="movimientos">Ver movimientos</a>' : "") + "</div>" +
        '<p class="encabezado-pantalla__bajada">Lo usan tu Asistente y tus Campañas cuando se acaba la base de tu plan.</p></div>' +
        '<div class="saldo-movil-intro"><p class="t-body-lg t-muted">Lo usan tu Asistente y tus Campañas cuando se acaba la base de tu plan.</p>' + (admin ? '<a class="enlace" href="#/movimientos">Ver movimientos</a>' : "") + "</div>" +
        '<h1 class="visually-hidden d-lg-none">Saldo de WhatsApp</h1>' +
        avisoSinActualizar(E) +
        OLA.tarjetaSaldo(E) +
        '<div class="saldo__columnas"><div class="saldo__principal"><div><h2 class="t-h5">Base mensual incluida en tu plan Pro</h2><p class="t-muted">Primero usamos la base del mes. Cuando se acaba, descontamos de tu saldo.</p></div>' +
        funcionAsistente(E) + funcionCampanas(E) + "</div>" + grafico(E) + "</div>";
    }
  };
})();
