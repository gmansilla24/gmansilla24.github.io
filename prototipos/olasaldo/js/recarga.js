/* Recarga (Figma: 7 P2 Recarga, 7b otro monto, 12 tarjeta, 12b agrega una tarjeta, 12c tarjeta rechazada, 8 PIX esperando,
   11 código PIX vencido, 10 pago confirmado, 10b después del bloqueo, 28 desde el pedido del Gerente).
   Rutas: #/recargar, #/recargar/tarjeta, #/recargar/pix, #/recargar/confirmado. Solo el Administrador recarga. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, R = OLA.reglas, u = OLA.u;
  var procesando = false, errores = {}, cuentaRegresiva;

  function titulo(t, volver) {
    return '<div class="encabezado-pantalla encabezado-pantalla--flujo"><div class="encabezado-pantalla__fila encabezado-pantalla__fila--volver"><a class="btn-volver" href="' + volver + '" aria-label="Volver" data-foco="volver-d">' + u.ico("chevron-left") + "</a>" +
      '<h1 class="titulo-pantalla">' + t + "</h1></div></div>";
  }
  function bajada(t) { return '<p class="bajada-flujo">' + t + "</p>"; }
  function soloAdmin(E) { return E.rol !== "admin" ? '<div class="pendiente">' + u.ico("users") + '<h1 class="t-h4">Solo el Administrador puede recargar</h1><p class="t-muted">Como Gerente de local, puedes pedirle la recarga desde Saldo de WhatsApp.</p><a class="btn btn-primary" href="#/saldo">Ir a Saldo de WhatsApp</a></div>' : ""; }

  // Qué logra cada monto: no llega / llega y sobra
  function efecto(monto, conMonto) {
    var E = S.get(), d = S.diasCon(E.saldo + monto);
    if (!R.llegaARenovacion(d, E.fecha)) return (conMonto ? "Con " + u.dinero(monto) + " te alcanza" : "Alcanza") + " para " + u.alcanza(d) + ": no llega a la renovación de tu base.";
    var s = S.sobranteCon(E.saldo + monto);
    return (conMonto ? "Con " + u.dinero(monto) + " te alcanza" : "Te alcanza") + " hasta la renovación" + (s ? " y te sobran unos " + u.dinero(s) + "." : ".");
  }
  function montoElegido(r) {
    if (!r.otro) return r.monto;
    var v = Math.round(parseFloat(String(r.otroTexto).replace(/[^\d,]/g, "").replace(",", ".")) * 100);
    return isNaN(v) ? 0 : v;
  }
  function bajadaRecarga(E) {
    var est = S.estado();
    if (est === "sin") return "Tienes " + u.dinero(E.saldo) + ". Cada minuto sin saldo, tus comensales se quedan sin respuesta.";
    if (E.parte === "B" && E.saldo === 0) return "Tienes " + u.dinero(0) + ". Tu Asistente responde solo con conversaciones gratis: quedan " + E.gratis + ".";
    return "Tienes " + u.dinero(E.saldo) + ". Al ritmo de tu Asistente, alcanza para " + u.alcanza(S.dias()) + ".";
  }
  function medioIcono(id) { return id === "pix" ? "qrcode" : "credit-card"; }

  /* ---------- 7 · Recargar saldo ---------- */
  function pantallaRecarga(E) {
    var r = S.recargaActual(), sug = S.sugerido(), monto = montoElegido(r);
    var opciones = R.MONTOS_SUGERIDOS.map(function (v) {
      var sel = !r.otro && r.monto === v;
      return '<label class="opcion-monto' + (sel ? " is-elegida" : "") + '"><input type="radio" name="monto" class="radio-ola" value="' + v + '" data-cambio="monto"' + (sel ? " checked" : "") + ' data-foco="monto-' + v + '">' +
        '<span class="opcion-monto__textos"><span class="opcion-monto__titulo">' + u.dinero(v) + (v === sug ? '<span class="badge-sugerido">Sugerido</span>' : "") + '</span><span class="opcion-monto__detalle">' + efecto(v) + "</span></span></label>";
    }).join("") +
      '<label class="opcion-monto' + (r.otro ? " is-elegida" : "") + '"><input type="radio" name="monto" class="radio-ola" value="otro" data-cambio="monto"' + (r.otro ? " checked" : "") + ' data-foco="monto-otro">' +
      '<span class="opcion-monto__textos"><span class="opcion-monto__titulo">Otro monto</span><span class="opcion-monto__detalle">' + (r.otro ? "Escribe" : "Elige") + " cuánto quieres cargar, desde " + u.dinero(R.RECARGA_MINIMA) + ".</span></span></label>";
    var campoOtro = "";
    if (r.otro) {
      var err = errores.monto, ayuda = err ? "" : monto >= R.RECARGA_MINIMA ? efecto(monto, true) : "";
      campoOtro = '<div class="campo campo--monto' + (err ? " is-error" : "") + '"><div class="campo__control"><span class="campo__prefijo">R$</span><input id="otro-monto" inputmode="decimal" autocomplete="off" value="' + u.esc(r.otroTexto) + '" data-cambio="otro" data-foco="otro-monto" placeholder="0,00"' +
        (err ? ' aria-invalid="true" aria-describedby="otro-error"' : ' aria-describedby="otro-ayuda"') + '><label for="otro-monto">Monto</label></div>' +
        (err ? '<p class="campo__error" id="otro-error">' + u.ico("alert-circle") + err + "</p>" : '<p class="campo__ayuda" id="otro-ayuda" aria-live="polite">' + ayuda + "</p>") + "</div>";
    }
    var equiv = monto >= R.RECARGA_MINIMA ? '<p class="t-small"><strong>Con ' + u.dinero(monto) + ": " + u.num(R.respuestasPorSaldo(monto)) + "</strong> respuestas del Asistente <strong>o " + u.num(R.mensajesPorSaldo(monto)) + "</strong> mensajes de campaña</p>" : "";
    var medios = [{ id: "pix", t: "PIX", d: "Se acredita al instante." }].concat(E.tarjetas.map(function (t) { return { id: t.id, t: t.marca + " terminada en " + t.fin, d: "Vence " + t.vence }; }))
      .concat([{ id: "nueva", t: "Nueva tarjeta", d: "Crédito o débito" }]);
    var lista = '<div class="lista-medios" role="radiogroup" aria-labelledby="como-pagar">' + medios.map(function (m) {
      var sel = r.medio === m.id;
      return '<label class="medio' + (sel ? " is-elegido" : "") + '"><input type="radio" name="medio" class="radio-ola" value="' + m.id + '" data-cambio="medio"' + (sel ? " checked" : "") + ' data-foco="medio-' + m.id + '">' +
        u.ico(medioIcono(m.id)) + '<span class="medio__textos"><span class="t-body-strong">' + u.esc(m.t) + '</span><span class="t-small t-muted">' + m.d + "</span></span></label>";
    }).join("") + "</div>";
    var error = r.error ? '<div class="alerta alerta--peligro" role="alert">' + u.ico("alert-circle") + "<p>Tu banco rechazó el pago con la " + u.esc(S.MEDIOS_TEXTO(r.error)) + ". No se hizo ningún cobro. Prueba de nuevo, elige otra tarjeta o paga con PIX.</p></div>" : "";
    var nueva = r.medio === "nueva", medioTxt = nueva ? "una tarjeta nueva" : S.MEDIOS_TEXTO(r.medio);
    var pie = '<div class="recarga__pie"><div><p class="recarga__pagas">' + u.ico(medioIcono(nueva ? "t" : r.medio)) + "Pagas " + (monto ? u.dinero(monto) : "R$ 0,00") + " con " + u.esc(medioTxt) + '</p><p class="t-h6">Tu saldo será ' + u.dinero(E.saldo + monto) + "</p></div>" +
      '<button type="button" class="btn btn-primary btn-lg-ola" data-accion="pagar" data-foco="pagar"' + (procesando ? ' disabled aria-busy="true"' : "") + ">" +
      (procesando ? '<span class="spinner-ola" aria-hidden="true"></span>Procesando el pago' : nueva ? "Continuar" : "Pagar " + (monto ? u.dinero(monto) : "")) + "</button></div>";
    var pedido = E.pedido && E.rol === "admin" ? '<div class="alerta alerta--info">' + u.ico("info-circle") + "<p>El Gerente de local te pidió que recargues a las " + u.hora(E.pedido.hora) + (E.pedido.campana ? ' para enviar "' + u.esc(E.pedido.campana) + '"' : "") + ".</p></div>" : "";
    var rv = E.recargaVolver, campana = rv ? '<div class="alerta alerta--info">' + u.ico("speakerphone") + '<p>Para enviar "' + u.esc(rv.nombre) + '" necesitas ' + u.dinero(rv.costo) + " de saldo. Después del pago vuelves a la campaña.</p></div>" : "";
    return '<div class="flujo flujo--angosto">' + titulo("Recargar saldo", rv ? rv.ruta : "#/saldo") + bajada(bajadaRecarga(E)) + (campana || pedido) +
      '<div class="recarga tarjeta"><section aria-labelledby="cuanto"><h2 class="t-h5" id="cuanto">¿Cuánto quieres cargar?</h2><p class="t-muted mb-3">Te sugerimos un monto según lo que usó tu Asistente las últimas 4 semanas. Si envías campañas, te alcanza para menos días.</p>' +
      '<div class="opciones-monto" role="radiogroup" aria-labelledby="cuanto">' + opciones + "</div>" + campoOtro + equiv + "</section>" +
      '<section aria-labelledby="como-pagar"><h2 class="t-h5 mb-3" id="como-pagar">¿Cómo quieres pagar?</h2>' + error + lista + "</section>" + pie + "</div></div>";
  }

  /* ---------- 12b · Agrega una tarjeta ---------- */
  var tarjetaNueva = { numero: "", nombre: "", vence: "", codigo: "", cpf: "", guardar: true };
  function campo(id, etq, ayuda, extra) {
    var err = errores[id];
    return '<div class="campo' + (err ? " is-error" : "") + (extra && extra.clase ? " " + extra.clase : "") + '"><div class="campo__control"><input id="t-' + id + '" placeholder=" " value="' + u.esc(tarjetaNueva[id]) + '" data-cambio="tarjeta" data-campo="' + id + '" data-foco="t-' + id + '"' +
      (extra && extra.attrs ? " " + extra.attrs : "") + (err ? ' aria-invalid="true" aria-describedby="e-' + id + '"' : ayuda ? ' aria-describedby="a-' + id + '"' : "") + '><label for="t-' + id + '">' + etq + "</label></div>" +
      (err ? '<p class="campo__error" id="e-' + id + '">' + u.ico("alert-circle") + err + "</p>" : ayuda ? '<p class="campo__ayuda" id="a-' + id + '">' + ayuda + "</p>" : "") + "</div>";
  }
  function pantallaTarjeta(E) {
    var r = S.recargaActual(), monto = montoElegido(r);
    return '<div class="flujo flujo--angosto">' + titulo("Agrega una tarjeta", "#/recargar") + bajada("La usarás para recargar " + u.dinero(monto) + " de saldo de WhatsApp.") +
      '<form class="tarjeta form-tarjeta" novalidate data-form="tarjeta">' +
      campo("numero", "Número de tarjeta", "", { attrs: 'inputmode="numeric" autocomplete="cc-number"' }) +
      campo("nombre", "Nombre del titular", "Como aparece en la tarjeta.", { attrs: 'autocomplete="cc-name"' }) +
      '<div class="form-tarjeta__fila">' + campo("vence", "Vence (MM/AA)", "", { attrs: 'inputmode="numeric" autocomplete="cc-exp"' }) + campo("codigo", "Código de seguridad", "Son 3 o 4 números, al dorso de la tarjeta.", { attrs: 'inputmode="numeric" autocomplete="cc-csc"' }) + "</div>" +
      campo("cpf", "CPF del titular", "Son 11 números, sin puntos ni guion.", { attrs: 'inputmode="numeric"' }) +
      '<label class="casilla-ola"><input type="checkbox" data-cambio="tarjeta" data-campo="guardar"' + (tarjetaNueva.guardar ? " checked" : "") + ' data-foco="t-guardar"><span>Guardar esta tarjeta para las próximas recargas</span></label>' +
      '<p class="t-small t-muted">Los datos de tu tarjeta los procesa nuestro proveedor de pagos de forma segura. OlaClick no los guarda.</p>' +
      '<div class="form-tarjeta__acciones"><a class="btn btn-ghost" href="#/recargar">Cancelar</a><button type="submit" class="btn btn-primary btn-lg-ola" data-foco="t-continuar">Continuar</button></div></form></div>';
  }
  function validarTarjeta() {
    var t = tarjetaNueva, e = {}, num = t.numero.replace(/\D/g, ""), v = t.vence.match(/^(\d{2})\/?(\d{2})$/);
    if (!num) e.numero = "Escribe el número de la tarjeta."; else if (num.length < 13 || num.length > 19) e.numero = "Revisa el número: tiene entre 13 y 19 números.";
    if (!t.nombre.trim()) e.nombre = "Escribe el nombre como aparece en la tarjeta.";
    if (!t.vence) e.vence = "Escribe el vencimiento.";
    else if (!v || Number(v[1]) < 1 || Number(v[1]) > 12) e.vence = "Escríbelo como MM/AA.";
    else if (Number("20" + v[2] + v[1]) < 202610) e.vence = "Esta tarjeta ya venció.";
    if (!/^\d{3,4}$/.test(t.codigo)) e.codigo = t.codigo ? "Son 3 o 4 números." : "Escribe el código de seguridad.";
    var cpf = t.cpf.replace(/\D/g, "");
    if (cpf.length !== 11) e.cpf = cpf ? "Son 11 números." : "Escribe el CPF del titular.";
    return e;
  }

  /* ---------- 8 y 11 · Pagar con PIX ---------- */
  function qr(texto, vencido) {
    try { var q = window.qrcode(0, "M"); q.addData(texto); q.make(); return '<div class="qr' + (vencido ? " qr--vencido" : "") + '" role="img" aria-label="Código QR de PIX' + (vencido ? ", vencido" : "") + '">' + q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) + (vencido ? '<span class="estado estado--atencion qr__vencido">Vencido</span>' : "") + "</div>"; }
    catch (e) { return '<div class="qr">' + u.ico("qrcode") + "</div>"; }
  }
  function resumen(E, p) {
    return '<section class="tarjeta resumen" aria-labelledby="resumen"><h2 class="t-h5" id="resumen">Resumen</h2><div><p class="t-small t-muted">Monto a pagar</p>' + u.monto(p.monto, "h2") + "</div>" +
      '<dl class="filas-dato"><div><dt>Medio de pago</dt><dd>PIX</dd></div><div><dt>Saldo actual</dt><dd>' + u.dinero(E.saldo) + "</dd></div><div><dt>Tu saldo será</dt><dd>" + u.dinero(E.saldo + p.monto) + "</dd></div></dl></section>";
  }
  function restante() { var ms = S.pixRestante(), s = Math.ceil(ms / 1000); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
  function pantallaPix(E) {
    var r = E.recarga, p = r && r.pix;
    if (!p) { setTimeout(function () { location.replace("#/recargar"); }); return ""; }
    if (S.pixRestante() <= 0) {
      return '<div class="flujo">' + titulo("Pagar con PIX", "#/recargar") + bajada("No recibimos el pago dentro de los 30 minutos. Genera otro código para recargar " + u.dinero(p.monto) + ".") +
        '<div class="flujo__columnas"><section class="tarjeta pix" aria-labelledby="vencio"><h2 class="t-h5" id="vencio">El código venció</h2><div class="pix__cuerpo">' + qr(p.codigo, true) +
        '<div class="pix__vencido"><p>No se hizo ningún cobro. Puedes generar un código nuevo o pagar con tarjeta.</p><div class="d-flex flex-wrap gap-2"><button type="button" class="btn btn-primary" data-accion="pix-nuevo" data-foco="pix-nuevo">Generar otro código</button>' +
        '<a class="btn btn-ghost-primary" href="#/recargar" data-accion="otro-medio">Elegir otro medio de pago</a></div></div></div></section>' + resumen(E, p) + "</div></div>";
    }
    var pasos = '<ol class="pasos"><li>Abre la app de tu banco y entra a PIX.</li><li>Elige pagar con QR y escanea el código.</li><li>Revisa que el monto sea ' + u.dinero(p.monto) + " y confirma el pago.</li></ol>";
    var pasosMovil = '<ol class="pasos"><li>Copia el código.</li><li>Abre la app de tu banco, entra a PIX y elige PIX Copia e Cola.</li><li>Pega el código y confirma el pago de ' + u.dinero(p.monto) + ".</li></ol>";
    var copiar = function (k) { return '<div class="pix__copiar"><input class="pix__codigo" readonly value="' + u.esc(p.codigo) + '" aria-label="Código PIX Copia e Cola" data-foco="pix-codigo-' + k + '"><button type="button" class="btn ' + (k === "m" ? "btn-primary w-100" : "btn-outline-primary") + '" data-accion="copiar-pix" data-foco="copiar-' + k + '">' + u.ico("copy") + "Copiar código</button></div>"; };
    var espera = '<span class="esperando">' + '<span class="spinner-ola spinner-ola--info" aria-hidden="true"></span>Esperando tu pago</span>';
    var escritorio = '<div class="flujo__columnas d-none d-lg-grid"><section class="tarjeta pix" aria-labelledby="escanea"><div class="pix__titulo"><h2 class="t-h5" id="escanea">Escanea el código QR</h2>' + espera + "</div>" +
      '<div class="pix__cuerpo"><div class="pix__qr">' + qr(p.codigo) + '<p class="t-small t-muted" aria-live="off">Vence en <span data-reloj="pix">' + restante() + "</span></p></div>" + pasos + "</div>" +
      '<p class="t-small t-muted">¿Pagas desde esta computadora? Copia el código y pégalo en PIX Copia e Cola.</p>' + copiar("d") + "</section>" + resumen(E, p) + "</div>";
    var movil = '<div class="d-lg-none pix-movil"><div class="pix-movil__estado">' + espera + '<span class="t-small t-muted">Vence en <span data-reloj="pix">' + restante() + "</span></span></div>" +
      '<div><p class="t-small t-muted">Monto a pagar</p>' + u.monto(p.monto, "h2") + "</div>" + copiar("m") + pasosMovil +
      '<dl class="filas-dato"><div><dt>Medio de pago</dt><dd>PIX</dd></div><div><dt>Saldo actual</dt><dd>' + u.dinero(E.saldo) + "</dd></div><div><dt>Tu saldo será</dt><dd>" + u.dinero(E.saldo + p.monto) + "</dd></div></dl>" +
      '<div class="pix-movil__qr"><p class="t-small t-muted">¿Pagas desde otro celular? Escanea este código.</p>' + qr(p.codigo) + "</div></div>";
    // Nota del prototipo (no es parte del producto ni de Figma): el pago real se hace desde la app del banco, acá se simula.
    var nota = '<aside class="nota-prototipo" aria-label="Nota del prototipo"><span class="nota-prototipo__etiqueta">Prototipo</span><p>En la vida real, pagas desde la app de tu banco.</p>' +
      '<button type="button" class="btn btn-claro btn-sm" data-accion="pix-simular" data-foco="pix-simular">' + u.ico("player-play") + "Simular el pago</button></aside>";
    return '<div class="flujo">' + titulo("Pagar con PIX", "#/recargar") + bajada("Puedes salir de esta pantalla: te avisaremos por WhatsApp cuando se acredite el pago.") + escritorio + movil + nota + "</div>";
  }

  /* ---------- 10 y 10b · Pago confirmado ---------- */
  function pantallaConfirmado(E) {
    var ur = E.ultimaRecarga;
    if (!ur) { setTimeout(function () { location.replace("#/saldo"); }); return ""; }
    var desde = ur.desdeBloqueo;
    var mientras = desde && ur.comensales ? '<section class="tarjeta mientras" aria-labelledby="mientras"><p class="t-body-strong" id="mientras">Mientras estuvo sin saldo</p><p class="funcion__cifra">' + ur.comensales + ' comensales</p><p class="t-muted">te escribieron y no recibieron respuesta.</p>' +
      '<p class="funcion__info">' + u.ico("info-circle") + "<span>El Asistente no responde esos mensajes. Respóndeles desde el chat.</span></p>" +
      '<button type="button" class="btn btn-primary align-self-start" data-accion="fuera" data-foco="conf-conversaciones">Ver conversaciones</button></section>' : "";
    var detalle = '<section class="tarjeta detalle-recarga" aria-labelledby="detalle"><h2 class="t-h5" id="detalle">Detalle de la recarga</h2><dl class="filas-dato"><div><dt>Monto</dt><dd>' + u.dinero(ur.monto) + "</dd></div><div><dt>Medio de pago</dt><dd>" + u.esc(S.MEDIOS_TEXTO(ur.medio)) + "</dd></div></dl>" +
      '<a class="btn btn-ghost-primary align-self-start" href="#/movimientos">Ver movimientos</a></section>';
    // Desde una campaña (deducción del documento): el pago sigue al chequeo para enviarla. Es un paso hacia adelante, por eso
    // no dice "Volver" ni lleva chevron; la alternativa usa "Ver saldo", como en Campaña enviada.
    var botones = ur.volver ? '<div class="confirmado__acciones"><a class="btn btn-primary" href="' + ur.volver.ruta + '" data-foco="volver-campana">Seguir con la campaña</a><a class="btn btn-ghost-primary" href="#/saldo" data-foco="volver-saldo">Ver saldo</a></div>'
      : '<a class="btn ' + (mientras ? "btn-ghost-primary" : "btn-primary") + ' align-self-start" href="#/saldo" data-foco="volver-saldo">' + u.ico("chevron-left") + "Volver a Saldo</a>";
    return '<div class="flujo">' + titulo("Pago confirmado", "#/saldo") + bajada(desde ? "Tu Asistente volvió a responder." : ur.volver ? "Tu saldo de WhatsApp ya está actualizado. " + (E.saldo >= ur.volver.costo ? "Ya puedes enviar \"" + u.esc(ur.volver.nombre) + "\"." : "Para enviar \"" + u.esc(ur.volver.nombre) + "\" todavía faltan " + u.dinero(ur.volver.costo - E.saldo) + ".") : "Tu saldo de WhatsApp ya está actualizado.") +
      '<div class="confirmado">' + OLA.tarjetaSaldo(E, { accion: false }) + mientras + detalle + botones + "</div></div>";
  }

  /* ---------- registro de la pantalla ---------- */
  OLA.pantallas.recargar = {
    titulo: "Recargar saldo", volver: "#/saldo", tieneSaldo: false, flujoRecarga: true,
    render: function (E, r) {
      var paso = r[1] || "", p = this;
      clearInterval(cuentaRegresiva);
      p.tituloMovil = { tarjeta: "Agrega una tarjeta", pix: "Pagar con PIX", confirmado: "Pago confirmado" }[paso] || "Recargar saldo";
      p.titulo = p.tituloMovil;
      p.volver = paso === "confirmado" ? "#/saldo" : paso ? "#/recargar" : E.recargaVolver ? E.recargaVolver.ruta : "#/saldo";
      p.tieneSaldo = paso === "confirmado";
      if (paso !== "confirmado" && E.rol !== "admin") return soloAdmin(E);
      if (paso === "tarjeta") return pantallaTarjeta(E);
      if (paso === "pix") { cuentaRegresiva = setInterval(tic, 1000); return pantallaPix(E); }
      if (paso === "confirmado") return pantallaConfirmado(E);
      return pantallaRecarga(E);
    }
  };
  function tic() {
    if (OLA.ruta()[1] !== "pix") { clearInterval(cuentaRegresiva); return; }
    if (S.pixRestante() <= 0) { clearInterval(cuentaRegresiva); OLA.render(); return; }
    Array.prototype.forEach.call(document.querySelectorAll('[data-reloj="pix"]'), function (el) { el.textContent = restante(); });
  }

  /* ---------- interacción ---------- */
  document.addEventListener("change", function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute("data-cambio"); if (!k) return;
    var r = S.recargaActual();
    if (k === "monto") { if (t.value === "otro") r.otro = true; else { r.otro = false; r.monto = Number(t.value); } delete errores.monto; S.guardar(); OLA.render(true); if (r.otro) { var f = u.$("#otro-monto"); if (f) f.focus(); } }
    if (k === "medio") { r.medio = t.value; r.error = null; S.guardar(); OLA.render(true); }
    if (k === "tarjeta" && t.type === "checkbox") tarjetaNueva.guardar = t.checked;
  });
  document.addEventListener("input", function (e) {
    var t = e.target, k = t.getAttribute && t.getAttribute("data-cambio"); if (!k) return;
    if (k === "otro") {
      var r = S.recargaActual(); r.otroTexto = t.value; delete errores.monto; S.guardar();
      // se actualizan solo la ayuda, la equivalencia y el pie, para no perder el cursor
      var pos = t.selectionStart; OLA.render(true); var f = u.$("#otro-monto"); if (f) { f.focus(); try { f.setSelectionRange(pos, pos); } catch (x) {} }
    }
    if (k === "tarjeta" && t.type !== "checkbox") { tarjetaNueva[t.getAttribute("data-campo")] = t.value; }
  });
  document.addEventListener("submit", function (e) {
    if (!e.target.matches('[data-form="tarjeta"]')) return;
    e.preventDefault();
    errores = validarTarjeta();
    if (Object.keys(errores).length) { OLA.render(); var p = u.$(".campo.is-error input"); if (p) p.focus(); return; }
    var num = tarjetaNueva.numero.replace(/\D/g, ""), marca = num[0] === "4" ? "Visa" : /^5[1-5]/.test(num) ? "Mastercard" : "Tarjeta";
    var v = tarjetaNueva.vence.replace(/\D/g, "");
    S.agregarTarjeta({ marca: marca, fin: num.slice(-4), vence: v.slice(0, 2) + "/" + v.slice(2), temporal: !tarjetaNueva.guardar });
    tarjetaNueva = { numero: "", nombre: "", vence: "", codigo: "", cpf: "", guardar: true }; errores = {};
    location.hash = "#/recargar";
    OLA.aviso("Agregaste la tarjeta " + marca + " terminada en " + num.slice(-4) + ".");
  });

  var A = OLA.acciones;
  A.pagar = function () {
    var E = S.get(), r = S.recargaActual(), monto = montoElegido(r);
    if (r.otro && (!r.otroTexto || monto < R.RECARGA_MINIMA)) { errores.monto = !r.otroTexto ? "Escribe cuánto quieres cargar." : "El monto mínimo es " + u.dinero(R.RECARGA_MINIMA) + "."; OLA.render(); var f = u.$("#otro-monto"); if (f) f.focus(); return; }
    if (!r.otro) r.monto = monto; else r.monto = monto;
    if (r.medio === "nueva") { location.hash = "#/recargar/tarjeta"; return; }
    if (r.medio === "pix") { S.generarPix(); location.hash = "#/recargar/pix"; return; }
    procesando = true; r.error = null; OLA.render(true);
    setTimeout(function () {
      procesando = false;
      if (E.rechazoSimulado) { E.rechazoSimulado = false; r.error = r.medio; S.guardar(); OLA.render(); var a = u.$(".alerta--peligro"); if (a) a.scrollIntoView({ block: "center" }); return; }
      S.recargar(monto, r.medio);
      location.hash = "#/recargar/confirmado";
    }, 1200);
  };
  A["pix-simular"] = function () {
    if (!S.pixPendiente()) { OLA.render(); return; }
    var monto = S.get().recarga.pix.monto;
    S.acreditarPix(); location.hash = "#/recargar/confirmado"; OLA.aviso("Se acreditó el pago PIX de " + u.dinero(monto) + ".");
  };
  A["pix-nuevo"] = function () { S.generarPix(); OLA.render(); OLA.aviso("Generamos un código nuevo. Vence en 30 minutos."); };
  A["otro-medio"] = function () { var r = S.recargaActual(); r.pix = null; r.medio = E0().tarjetas[0] ? E0().tarjetas[0].id : "pix"; S.guardar(); location.hash = "#/recargar"; };
  function E0() { return S.get(); }
  A["copiar-pix"] = function (el) {
    var c = S.get().recarga.pix.codigo;
    function listo() { el.innerHTML = u.ico("check") + "Copiado"; OLA.aviso("Copiaste el código PIX."); setTimeout(function () { if (document.body.contains(el)) el.innerHTML = u.ico("copy") + "Copiar código"; }, 1500); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(c).then(listo, listo); else { var i = el.parentNode.querySelector("input"); i.select(); try { document.execCommand("copy"); } catch (x) {} listo(); }
  };
  // Desde el panel: completar el formulario con una tarjeta de prueba
  OLA.tarjetaDePrueba = function () { tarjetaNueva = { numero: "4111 1111 1111 1111", nombre: "Titular de prueba", vence: "09/29", codigo: "123", cpf: "12345678909", guardar: true }; errores = {}; OLA.render(); };
})();
