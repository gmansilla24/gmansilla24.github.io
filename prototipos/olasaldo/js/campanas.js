/* Campañas (Figma: 29 Campañas, 30 paso 1 y paso 2, P5 chequeo con riesgo, 31 no alcanza, 32 enviada, 33 guardada con recarga pedida,
   35 detalle de la guardada, 35b confirmación para eliminar, 37 eliminada, 38 editar, 39 detalle de la enviada, 40 lista larga).
   Rutas: #/campanas, #/campanas/nueva[/2|/3], #/campanas/editar/<id>[/2|/3], #/campanas/revisar/<id>, #/campanas/enviada/<id>.
   Las cuentas salen de OLA.reglas: primero la base de mensajes, después el saldo a R$ 0,35. No se envía por partes. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, R = OLA.reglas, u = OLA.u;
  var PUBLICOS = [
    { id: "todos", titulo: "Todos tus comensales", n: 800 },
    { id: "30d", titulo: "Clientes de los últimos 30 días", n: 200 },
    { id: "frecuentes", titulo: "Clientes frecuentes", n: 90 }];
  var MAX = 1000, DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var errores = {}, avisoLista = null, confirmar = null, focoAlCerrar = null;
  // Lista larga (Figma: 40): pestañas Todas, Guardadas y Enviadas, y de a 10 con "Ver más campañas".
  var POR_PAGINA = 10, filtro = "todas", visibles = POR_PAGINA;

  function publico(id) { return PUBLICOS.filter(function (p) { return p.id === id; })[0] || PUBLICOS[1]; }
  function fechaFila(iso) { var d = u.fecha(iso); return DIAS[d.getUTCDay()] + " " + String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0"); }
  function cuando(c, verbo) {
    var hoy = c.f === S.get().fecha;
    if (c.hora == null) return hoy ? verbo + " hoy" : (verbo === "Enviada" ? fechaFila(c.f) : verbo + " el " + fechaFila(c.f));
    return verbo + " " + (hoy ? "hoy" : "el " + fechaFila(c.f)) + " a las " + u.hora(c.hora);
  }

  /* ---------- borradores: campaña nueva o cambios de una guardada ---------- */
  function borrador(E) {
    if (!E.borrador) {
      var usado = E.campanas.some(function (c) { return c.nombre === "Promo 2x1 sábado"; });
      E.borrador = { nombre: usado ? "" : "Promo 2x1 sábado", mensaje: usado ? "" : S.MENSAJE_PROMO, publico: "30d" };
      S.guardar();
    }
    return E.borrador;
  }
  function edicion(E, id) {
    var c = S.campana(id); if (!c) return null;
    if (!E.edicion || E.edicion.id !== id) { E.edicion = { id: id, nombre: c.nombre, mensaje: c.mensaje || "", publico: c.publico || "30d" }; S.guardar(); }
    return E.edicion;
  }
  // Contexto de la ruta: nueva o editar (los dos usan los pasos 1, 2 y 3)
  function contexto(r) {
    var E = S.get();
    if (r[1] === "editar") return { modo: "editar", b: edicion(E, r[2]), base: "#/campanas/editar/" + r[2], titulo: "Editar campaña", salir: "#/campanas/revisar/" + r[2] };
    return { modo: "nueva", b: borrador(E), base: "#/campanas/nueva", titulo: "Nueva campaña", salir: "#/campanas" };
  }
  function borradorActual() { var r = OLA.ruta(); return r[1] === "editar" ? edicion(S.get(), r[2]) : borrador(S.get()); }

  // Qué pasa si se envía a una audiencia: cuánto sale de la base y del saldo, si falta saldo y cuánto le queda al Asistente.
  function analisis(E, audiencia) {
    var k = S.costo(audiencia), falta = Math.max(0, k.costo - E.saldo), despues = E.saldo - k.costo;
    var d = falta ? null : S.diasCon(despues);
    var a = { k: k, falta: falta, despues: despues, d: d, llegaba: R.llegaARenovacion(S.dias(), E.fecha) };
    a.llega = d != null && R.llegaARenovacion(d, E.fecha);
    a.bloquea = !falta && k.costo > 0 && E.parte === "A" && E.base.respuestas === 0 && R.respuestasPorSaldo(despues) === 0;
    a.riesgo = !falta && k.costo > 0 && !a.llega;
    return a;
  }
  function textoPublico(E, n) {
    var a = analisis(E, n);
    if (a.falta) return "Te faltan " + u.dinero(a.falta) + " de saldo para enviarla.";
    if (!a.k.deSaldo) return "Entra en tu base: no usa saldo.";
    return (a.k.deBase ? "Usa " + u.num(a.k.deBase) + " mensajes de tu base y " : "Usa ") + u.dinero(a.k.costo) + " de tu saldo.";
  }

  /* ---------- piezas ---------- */
  function encabezado(t, b, accion) {
    return '<div class="encabezado-pantalla"><div class="encabezado-pantalla__fila"><h1 class="titulo-pantalla">' + u.esc(t) + "</h1>" + (accion || "") + '</div><p class="encabezado-pantalla__bajada">' + b + "</p></div>" +
      '<h1 class="visually-hidden d-lg-none">' + u.esc(t) + '</h1><p class="bajada-movil d-lg-none">' + b + "</p>";
  }
  function burbuja(texto, hora) {
    return '<div class="vista-wa" aria-label="Vista previa del mensaje"><div class="vista-wa__burbuja"><p data-vista="mensaje">' + (texto ? u.esc(texto).replace(/\n/g, "<br>") : '<span class="t-muted">Tu mensaje aparece aquí.</span>') + '</p>' + (hora != null ? '<span class="vista-wa__hora">' + u.hora(hora) + "</span>" : "") + "</div></div>";
  }
  function filas(lista, sinBorde) {
    return '<dl class="filas-dato' + (sinBorde ? " filas-dato--abiertas" : "") + '">' + lista.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd" + (f[2] ? ' data-dato="' + f[2] + '"' : "") + ">" + f[1] + "</dd></div>"; }).join("") + "</dl>";
  }
  function ayudaDias(a, E) {
    var renov = u.fechaDia(R.renovacion(E.fecha));
    if (a.bloquea) return "Tu Asistente deja de responder apenas la envíes: no queda saldo para respuestas.";
    if (a.llega) return "Llega a la renovación de tu base, el " + renov + ".";
    return (a.llegaba ? "Ya no llega" : "No llega") + " a la renovación de tu base, el " + renov + ".";
  }
  function claseDias(a) { return a.bloquea ? "is-peligro" : a.llega ? "" : "is-atencion"; }
  // Cuánto cuesta (paso 2 y chequeo). Deja la sección abierta: el que llama suma la alerta y la cierra.
  function cuantoCuesta(E, a, chequeo) {
    var cifra;
    if (a.falta) cifra = '<p class="campana__etiqueta">Te faltan</p>' + u.monto(a.falta, "h2", "is-peligro") +
      '<p class="t-small">Tienes ' + u.dinero(E.saldo) + " de saldo y " + (chequeo ? "la campaña" : "esta audiencia") + " usa " + u.dinero(a.k.costo) + ".</p>";
    else cifra = '<p class="campana__etiqueta">Después del envío, al Asistente le alcanza para</p><p class="campana__dias ' + claseDias(a) + '" data-dato="campana-dias">' + u.alcanza(a.d) + "</p>" +
      '<p class="t-small' + (chequeo ? "" : " t-muted") + '">' + ayudaDias(a, E) + "</p>";
    var l = [["De tu base", u.num(a.k.deBase) + " mensajes"], ["De tu saldo" + (a.k.deSaldo ? " (" + u.num(a.k.deSaldo) + " × R$ 0,35)" : ""), u.dinero(a.k.costo)]];
    if (!a.falta) l.push(["Tu saldo después del envío", u.dinero(a.despues), "campana-despues"]);
    return '<section class="tarjeta campana__bloque" aria-labelledby="cuanto"><div><h2 class="t-h5" id="cuanto">Cuánto cuesta</h2><p class="t-muted">Primero usamos la base de tu plan y después tu saldo, que también usa el Asistente.</p></div>' +
      '<div class="campana__cifra" aria-live="polite">' + cifra + "</div>" + filas(l, !chequeo);
  }
  function pie(volver, textoVolver, acciones, icono) {
    return '<div class="pie-flujo"><a class="btn btn-ghost-primary" href="' + volver + '" data-foco="campana-volver">' + (textoVolver === "Volver" ? u.ico("chevron-left") : "") + textoVolver + '</a><div class="pie-flujo__acciones">' + acciones + "</div></div>";
  }

  /* ---------- 35b · Confirmación para eliminar ---------- */
  function ventanaEliminar(E) {
    var c = confirmar && S.campana(confirmar); if (!c) return "";
    var pedido = E.pedido && E.pedido.campana === c.nombre ? "<p>El pedido de recarga al Administrador sigue en pie. Ese saldo también lo usa tu Asistente.</p>" : "";
    return '<div class="ventana-fondo" data-accion="ventana-cerrar"></div><div class="ventana" role="dialog" aria-modal="true" aria-labelledby="ventana-titulo" aria-describedby="ventana-texto">' +
      '<div class="ventana__cabeza"><h2 class="t-h5" id="ventana-titulo">¿Quieres eliminar "' + u.esc(c.nombre) + '"?</h2>' +
      '<button type="button" class="btn btn-ghost btn-icono btn-sm" data-accion="ventana-cerrar" aria-label="Cerrar" data-foco="ventana-x">' + u.ico("x") + "</button></div>" +
      '<div class="ventana__texto" id="ventana-texto"><p>Borramos la campaña y no la enviamos. No podrás recuperarla.</p>' + pedido + "</div>" +
      '<div class="ventana__acciones"><button type="button" class="btn btn-ghost" data-accion="ventana-cerrar" data-foco="ventana-cancelar">Cancelar</button>' +
      '<button type="button" class="btn btn-danger" data-accion="campana-eliminar-ok" data-id="' + c.id + '" data-foco="ventana-eliminar">Eliminar campaña</button></div></div>';
  }

  /* ---------- 29, 33 y 37 · Campañas ---------- */
  function lista(E) {
    var orden = E.campanas.slice().sort(function (a, b) {
      if ((a.estado === "guardada") !== (b.estado === "guardada")) return a.estado === "guardada" ? -1 : 1;
      return a.f === b.f ? (b.hora || 0) - (a.hora || 0) : (b.f > a.f ? 1 : -1);
    });
    var total = orden.length;
    var filtradas = orden.filter(function (c) { return filtro === "todas" || (filtro === "guardadas" ? c.estado === "guardada" : c.estado === "enviada"); });
    var vista = filtradas.slice(0, visibles);
    var filasL = vista.map(function (c) {
      var est, costo, detalle;
      if (c.estado === "enviada") { est = '<span class="estado estado--exito">Enviada</span>'; costo = c.costo ? u.dinero(c.costo) : "Sin costo"; detalle = cuando(c, "Enviada"); }
      else {
        var k = S.costo(c.audiencia), falta = k.costo > E.saldo;
        est = falta ? (E.pedido ? '<span class="estado estado--atencion">Esperando recarga</span>' : '<span class="estado estado--peligro">No enviada</span>') : '<span class="estado estado--info">Lista para enviar</span>';
        costo = k.costo ? u.dinero(k.costo) : "Sin costo"; detalle = cuando(c, "Guardada");
      }
      var dentro = '<span class="campana-fila__textos"><span class="t-body-strong">' + u.esc(c.nombre) + '</span><span class="t-small">' + u.num(c.audiencia) + ' comensales</span><span class="t-small t-muted">' + detalle + "</span></span>" +
        '<span class="campana-fila__estado"><span class="t-body-strong">' + costo + "</span>" + est + "</span>";
      // Toda la fila abre la campaña; el chevron lo indica (decisión de Gastón: Editar y Eliminar viven en el detalle).
      var ruta = c.estado === "guardada" ? "#/campanas/revisar/" : "#/campanas/ver/";
      return '<li class="campana-item"><a class="campana-fila campana-fila--enlace" href="' + ruta + c.id + '" data-foco="fila-' + c.id + '">' + dentro + u.ico("chevron-right", "campana-fila__chevron") + "</a></li>";
    }).join("");
    var pestanas = '<div class="pestanas campanas__pestanas" role="tablist" aria-label="Filtrar campañas">' + [["todas", "Todas"], ["guardadas", "Guardadas"], ["enviadas", "Enviadas"]].map(function (p) {
      return '<button type="button" role="tab" class="pestana" aria-selected="' + (filtro === p[0]) + '" data-accion="camp-filtro" data-valor="' + p[0] + '" data-foco="camp-' + p[0] + '">' + p[1] + "</button>";
    }).join("") + "</div>";
    var aviso = avisoLista ? '<div class="alerta alerta--exito" role="status">' + u.ico("circle-check") + "<p>" + avisoLista.texto + (avisoLista.id ? ' <a class="enlace" href="#/campanas/revisar/' + avisoLista.id + '">Ver campaña</a>' : "") + "</p></div>" : "";
    var nueva = '<a class="btn btn-primary" href="#/campanas/nueva" data-foco="nueva-campana">Nueva campaña</a>';
    return '<div class="campanas">' + aviso + encabezado("Campañas", "Mensajes de WhatsApp para tus comensales. Primero usan la base de tu plan y después tu saldo.", nueva) +
      '<div class="d-lg-none mb-3">' + nueva.replace('class="btn btn-primary"', 'class="btn btn-primary w-100"').replace('data-foco="nueva-campana"', 'data-foco="nueva-campana-m"') + "</div>" +
      '<section class="tarjeta campanas__lista" aria-labelledby="tus-campanas"><div class="campanas__cabeza"><h2 class="t-h5" id="tus-campanas">Tus campañas</h2><span class="t-small t-muted" data-dato="campana-base">Te quedan ' + E.base.mensajes + " de " + R.BASE_MENSAJES + " mensajes de tu base</span></div>" +
      (total ? pestanas : "") +
      (vista.length ? '<ul class="campanas__filas">' + filasL + "</ul>" : '<p class="t-muted mb-0 campanas__vacio">' + (!total ? "Todavía no tienes campañas." : filtro === "guardadas" ? "No tienes campañas guardadas." : "Todavía no enviaste campañas.") + "</p>") +
      (filtradas.length > vista.length ? '<div class="campanas__mas"><button type="button" class="btn btn-ghost-primary" data-accion="camp-mas" data-foco="camp-mas">Ver más campañas</button>' +
        '<p class="t-small t-muted mb-0" aria-live="polite">Ves ' + vista.length + " de " + filtradas.length + " campañas.</p></div>" : "") + "</section></div>";
  }

  /* ---------- 30 y 38 · Paso 1: el mensaje ---------- */
  function paso1(E, x) {
    var b = x.b, en = errores.nombre, em = errores.mensaje;
    return '<div class="flujo flujo--angosto">' + encabezado(x.titulo, "Paso 1 de 3. " + (x.modo === "editar" ? "Revisa" : "Escribe") + " el mensaje que van a recibir tus comensales.") +
      '<section class="tarjeta campana__bloque" aria-labelledby="tu-mensaje"><h2 class="t-h5" id="tu-mensaje">Tu mensaje</h2>' +
      '<div class="campo mb-0' + (en ? " is-error" : "") + '"><div class="campo__control"><input id="c-nombre" placeholder=" " maxlength="60" autocomplete="off" value="' + u.esc(b.nombre) + '" data-cambio="campana-nombre" data-foco="c-nombre"' +
      (en ? ' aria-invalid="true" aria-describedby="c-nombre-e"' : ' aria-describedby="c-nombre-a"') + '><label for="c-nombre">Nombre de la campaña</label></div>' +
      (en ? '<p class="campo__error" id="c-nombre-e">' + u.ico("alert-circle") + en + "</p>" : '<p class="campo__ayuda" id="c-nombre-a">Solo lo ves tú. No aparece en el mensaje.</p>') + "</div>" +
      '<div class="campo mb-0' + (em ? " is-error" : "") + '"><label for="c-mensaje" class="campo__etiqueta">Mensaje</label><div class="campo__control campo__control--area"><textarea id="c-mensaje" rows="4" maxlength="' + MAX + '" data-cambio="campana-mensaje" data-foco="c-mensaje"' +
      (em ? ' aria-invalid="true" aria-describedby="c-mensaje-e"' : ' aria-describedby="c-mensaje-a"') + ">" + u.esc(b.mensaje) + "</textarea></div>" +
      (em ? '<p class="campo__error" id="c-mensaje-e">' + u.ico("alert-circle") + em + "</p>" : '<p class="campo__ayuda" id="c-mensaje-a" data-vista="contador">' + u.num(b.mensaje.length) + " de " + u.num(MAX) + " caracteres</p>") + "</div>" +
      '<div><p class="campo__etiqueta mb-2">Así lo verán tus comensales</p>' + burbuja(b.mensaje, E.hora) + "</div></section>" +
      pie(x.salir, "Cancelar", '<button type="button" class="btn btn-primary btn-lg-ola" data-accion="campana-paso2" data-foco="campana-continuar">Continuar</button>') + "</div>";
  }

  /* ---------- 30 · Paso 2: a quién le llega ---------- */
  function paso2(E, x) {
    var b = x.b, sel = publico(b.publico), a = analisis(E, sel.n), gerente = E.rol !== "admin";
    var opciones = PUBLICOS.map(function (p) {
      var on = p.id === sel.id;
      return '<label class="opcion-monto' + (on ? " is-elegida" : "") + '"><input type="radio" name="publico" class="radio-ola" value="' + p.id + '" data-cambio="campana-publico"' + (on ? " checked" : "") + ' data-foco="pub-' + p.id + '">' +
        '<span class="opcion-monto__textos"><span class="opcion-monto__titulo">' + p.titulo + " - " + u.num(p.n) + '</span><span class="opcion-monto__detalle">' + textoPublico(E, p.n) + "</span></span></label>";
    }).join("");
    var otras = PUBLICOS.filter(function (p) { return p.id !== sel.id && !analisis(E, p.n).falta; }).length, alerta = "";
    if (a.falta) {
      var accion = gerente ? "puedes pedirle una recarga al Administrador en el paso siguiente." : "puedes recargar en el paso siguiente.";
      alerta = '<div class="alerta alerta--info mb-0">' + u.ico("info-circle") + "<p>" + (otras === 2 ? "Las otras dos audiencias entran en tu saldo. " : otras === 1 ? "Otra de las audiencias entra en tu saldo. " : "") +
        "Si quieres llegar a " + (sel.id === "todos" ? "todos" : "esta audiencia") + ", " + accion + "</p></div>";
    }
    return '<div class="flujo flujo--angosto">' + encabezado(x.titulo, "Paso 2 de 3. Elige a quién le llega. Ves cuánto cuesta antes de seguir.") +
      '<section class="tarjeta campana__bloque" aria-labelledby="a-quien"><h2 class="t-h5" id="a-quien">¿A quién le llega?</h2><div class="opciones-publico" role="radiogroup" aria-labelledby="a-quien">' + opciones + "</div></section>" +
      cuantoCuesta(E, a, false) + alerta + "</section>" +
      pie(x.base, "Volver", '<button type="button" class="btn btn-primary btn-lg-ola" data-accion="campana-paso3" data-foco="campana-continuar">Continuar</button>') + "</div>";
  }

  /* ---------- P5, 31 y 35 · Chequeo antes de enviar ---------- */
  // x.modo: "nueva", "editar" o "revisar" (la guardada, con Editar y Eliminar)
  function chequeo(E, d, x) {
    var a = analisis(E, d.audiencia), gerente = E.rol !== "admin", acciones = "", pedido = !S.puedePedir(), revisar = x.modo === "revisar";
    var btnPedir = function (clase) {
      return '<button type="button" class="btn ' + clase + ' btn-lg-ola" data-accion="campana-pedir" data-foco="campana-pedir"' + (pedido ? ' aria-disabled="true"' : "") + ">" + u.ico("send") + (pedido ? "Pedido enviado" : "Pedir recarga") + "</button>";
    };
    var btnRecargar = function (clase) { return '<button type="button" class="btn ' + clase + ' btn-lg-ola" data-accion="campana-recargar" data-foco="campana-recargar">' + u.ico("wallet") + "Recargar</button>"; };
    if (a.falta) {
      acciones = (revisar ? "" : '<button type="button" class="btn btn-outline-primary btn-lg-ola" data-accion="campana-guardar" data-foco="campana-guardar">' + (x.modo === "editar" ? "Guardar cambios" : "Guardar campaña") + "</button>") +
        (gerente ? btnPedir("btn-primary") : btnRecargar("btn-primary"));
    } else {
      acciones = (a.riesgo ? (gerente ? btnPedir("btn-outline-primary") : btnRecargar("btn-outline-primary")) : "") +
        '<button type="button" class="btn btn-primary btn-lg-ola" data-accion="campana-enviar" data-foco="campana-enviar">' + u.ico("send") + "Enviar campaña</button>";
    }
    var alerta = "";
    if (a.falta) {
      var t = "No te alcanza para esta campaña. ";
      if (revisar && gerente && E.pedido) t += "Ya le pediste la recarga al Administrador a las " + u.hora(E.pedido.hora) + ". También puedes editarla para que llegue a menos comensales.";
      else t += "No enviamos campañas por partes: " + (gerente ? "pide una recarga" : "recarga") + (revisar ? " o edítala para que llegue a menos comensales." : " o guárdala para después.");
      alerta = '<div class="alerta alerta--peligro mb-0" role="alert">' + u.ico("alert-circle") + "<p>" + t + "</p></div>";
    }
    var titulo = revisar ? d.nombre : x.titulo;
    var bajada = (revisar ? cuando(x.c, "Guardada") + ". " : "Paso 3 de 3. ") + "Revisa a quién llega y cuánto cuesta antes de enviarla.";
    var cabeza = revisar ? '<div class="campana__cabeza"><h2 class="t-h5" id="tu-campana">Tu campaña</h2><div class="campana__acciones">' +
      '<a class="btn btn-ghost-primary" href="#/campanas/editar/' + x.c.id + '" data-foco="campana-editar">' + u.ico("pencil") + "Editar</a>" +
      '<button type="button" class="btn btn-ghost-danger" data-accion="campana-eliminar" data-id="' + x.c.id + '" data-foco="campana-eliminar">' + u.ico("trash") + "Eliminar</button></div></div>"
      : '<h2 class="t-h5" id="tu-campana">Tu campaña</h2>';
    return '<div class="flujo flujo--angosto">' + encabezado(titulo, bajada) +
      '<section class="tarjeta campana__bloque" aria-labelledby="tu-campana">' + cabeza +
      filas([["Nombre", u.esc(d.nombre)], ["Llega a", u.num(d.audiencia) + " comensales"], ["Cuándo", "Ahora"]]) + burbuja(d.mensaje, E.hora) + "</section>" +
      cuantoCuesta(E, a, true) + alerta + "</section>" +
      pie(x.volver, "Volver", acciones, true) + "</div>" + (revisar ? ventanaEliminar(E) : "");
  }

  /* ---------- 32 · Campaña enviada ---------- */
  function enviada(E, c) {
    var d = S.dias(), est = S.estado(), renov = u.fechaDia(R.renovacion(E.fecha)), llega = R.llegaARenovacion(d, E.fecha), ayuda, clase = "";
    if (est === "sin") { ayuda = "Tu Asistente dejó de responder: no queda saldo para respuestas. Recarga para que vuelva a responder."; clase = "is-peligro"; }
    else if (llega) ayuda = "Llega a la renovación de tu base, el " + renov + ".";
    else { ayuda = (R.llegaARenovacion(c.diasAntes, E.fecha) ? "Ya no llega" : "No llega") + " a la renovación de tu base, el " + renov + ". Te avisamos antes de que se acabe."; clase = "is-atencion"; }
    return '<div class="flujo flujo--angosto">' + encabezado("Campaña enviada", '"' + u.esc(c.nombre) + '" se está enviando a ' + u.num(c.audiencia) + " comensales.") +
      '<section class="tarjeta campana__bloque"><div class="campana__cifra"><p class="campana__etiqueta">Al Asistente le alcanza para</p><p class="campana__dias ' + clase + '" data-dato="enviada-dias">' + (est === "sin" ? "Sin saldo" : u.alcanza(d)) + '</p><p class="t-small t-muted">' + ayuda + "</p></div>" +
      filas([["De tu base", u.num(c.deBase) + " mensajes"], ["De tu saldo", u.dinero(c.costo)], ["Saldo actual", u.dinero(E.saldo), "enviada-saldo"]], true) + "</section>" +
      '<div class="pie-flujo pie-flujo--fin"><div class="pie-flujo__acciones"><a class="btn btn-ghost-primary btn-lg-ola" href="#/saldo" data-foco="enviada-saldo">Ver saldo</a><a class="btn btn-primary btn-lg-ola" href="#/campanas" data-foco="enviada-lista">Ver campañas</a></div></div></div>';
  }

  /* ---------- 39 · Detalle de una campaña enviada (solo lectura) ---------- */
  function cuandoEnvio(c, E) {
    var dia = c.f === E.fecha ? "hoy" : "el " + u.fechaDia(c.f);
    return { frase: "Enviada " + dia + (c.hora != null ? " a las " + u.hora(c.hora) : ""), corto: u.cap(c.f === E.fecha ? "hoy" : u.fechaDia(c.f)) + (c.hora != null ? " a las " + u.hora(c.hora) : "") };
  }
  function verEnviada(E, c) {
    var w = cuandoEnvio(c, E), deSaldo = c.deSaldo || 0;
    return '<div class="flujo flujo--angosto">' + encabezado(c.nombre, w.frase + " a " + u.num(c.audiencia) + " comensales.") +
      '<section class="tarjeta campana__bloque" aria-labelledby="tu-campana"><h2 class="t-h5" id="tu-campana">Tu campaña</h2>' +
      filas([["Nombre", u.esc(c.nombre)], ["Llegó a", u.num(c.audiencia) + " comensales"], ["Cuándo", w.corto]]) + burbuja(c.mensaje, c.hora) + "</section>" +
      '<section class="tarjeta campana__bloque" aria-labelledby="costo"><div><h2 class="t-h5" id="costo">Cuánto costó</h2><p class="t-muted">Primero usamos la base de tu plan y después tu saldo.</p></div>' +
      filas([["De tu base", u.num(c.deBase || 0) + " mensajes"], ["De tu saldo" + (deSaldo ? " (" + u.num(deSaldo) + " × R$ 0,35)" : ""), u.dinero(c.costo || 0)]]) + "</section>" +
      pie("#/campanas", "Volver", "") + "</div>";
  }

  /* ---------- registro ---------- */
  function datos() {
    var r = OLA.ruta();
    if (r[1] === "revisar") { var c = S.campana(r[2]); return c ? { id: c.id, nombre: c.nombre, mensaje: c.mensaje, publico: c.publico, audiencia: c.audiencia } : null; }
    var b = borradorActual(); if (!b) return null;
    var d = { nombre: b.nombre.trim(), mensaje: b.mensaje.trim(), publico: b.publico, audiencia: publico(b.publico).n };
    if (r[1] === "editar") d.id = r[2];
    return d;
  }
  // Después de guardar, pedir o enviar se descarta el borrador del recorrido actual.
  function soltarBorrador() { var E = S.get(); if (OLA.ruta()[1] === "editar") E.edicion = null; else if (OLA.ruta()[1] === "nueva") E.borrador = null; S.guardar(); }
  function ir(h) { if (location.hash === h) { OLA.render(); var p = u.$("#principal"); if (p) p.focus({ preventScroll: true }); } else location.hash = h; }
  function volverALista() { setTimeout(function () { location.replace("#/campanas"); }); return ""; }

  OLA.pantallas.campanas = {
    titulo: "Campañas", tieneSaldo: false, menu: "campanas",
    render: function (E, r) {
      var p = this, sub = r[1] || "";
      p.volver = null; p.tituloMovil = null; p.titulo = "Campañas";
      if (sub === "nueva" || sub === "editar") {
        var paso = (sub === "nueva" ? r[2] : r[3]) || "1";
        if (sub === "editar") { var g = S.campana(r[2]); if (!g || g.estado !== "guardada") return volverALista(); }
        if (sub === "nueva" && paso !== "1" && !E.borrador) { setTimeout(function () { location.replace("#/campanas/nueva"); }); return ""; }
        var x = contexto(r);
        p.titulo = p.tituloMovil = x.titulo;
        p.volver = paso === "3" ? x.base + "/2" : paso === "2" ? x.base : x.salir;
        if (paso === "3") { x.volver = x.base + "/2"; return chequeo(E, datos(), x); }
        return paso === "2" ? paso2(E, x) : paso1(E, x);
      }
      if (sub === "revisar") {
        var c = S.campana(r[2]);
        if (!c || c.estado !== "guardada") return volverALista();
        p.titulo = p.tituloMovil = c.nombre; p.volver = "#/campanas";
        return chequeo(E, datos(), { modo: "revisar", c: c, volver: "#/campanas" });
      }
      if (sub === "ver") {
        var v = S.campana(r[2]);
        if (!v || v.estado !== "enviada") return volverALista();
        p.titulo = p.tituloMovil = v.nombre; p.volver = "#/campanas";
        return verEnviada(E, v);
      }
      if (sub === "enviada") {
        var e = S.campana(r[2]);
        if (!e || e.estado !== "enviada") return volverALista();
        p.titulo = p.tituloMovil = "Campaña enviada"; p.volver = "#/campanas";
        return enviada(E, e);
      }
      p.volver = "#/mas";
      return lista(E);
    }
  };

  // Al cambiar de pantalla: el aviso de la lista, el menú y la confirmación se cierran; los cambios de una edición se descartan si se sale de ella
  // (salvo para recargar desde el chequeo); volver a la campaña después de recargar se olvida si se sale del recorrido.
  window.addEventListener("hashchange", function () {
    var r = OLA.ruta(), E = S.get();
    if (r[0] !== "campanas" || r[1]) avisoLista = null;
    if (r[0] !== "campanas") { filtro = "todas"; visibles = POR_PAGINA; }
    confirmar = null; errores = {};
    if (!E) return;
    if (E.recargaVolver && r[0] !== "recargar" && location.hash !== E.recargaVolver.ruta) E.recargaVolver = null;
    if (E.edicion && r[0] !== "recargar" && !(r[1] === "editar" && r[2] === E.edicion.id)) E.edicion = null;
    S.guardar();
  });

  var A = OLA.acciones;
  A["campana-paso2"] = function () {
    var b = borradorActual(); errores = {};
    if (!b.nombre.trim()) errores.nombre = "Escribe un nombre para la campaña.";
    if (!b.mensaje.trim()) errores.mensaje = "Escribe el mensaje.";
    if (errores.nombre || errores.mensaje) { OLA.render(); var f = u.$(errores.nombre ? "#c-nombre" : "#c-mensaje"); if (f) f.focus(); return; }
    ir(contexto(OLA.ruta()).base + "/2");
  };
  A["campana-paso3"] = function () { ir(contexto(OLA.ruta()).base + "/3"); };
  A["campana-enviar"] = function () {
    var d = datos(); if (!d) return;
    var antes = S.dias();
    var c = S.enviarCampana(d);
    if (!c) { OLA.aviso("No te alcanza el saldo para esta campaña."); OLA.render(); return; }
    c.diasAntes = antes; soltarBorrador();
    ir("#/campanas/enviada/" + c.id);
  };
  A["campana-guardar"] = function () {
    var d = datos(); if (!d) return;
    var editar = !!d.id, c = S.guardarCampana(d); soltarBorrador();
    avisoLista = { id: c.id, texto: editar ? 'Guardaste los cambios de "' + u.esc(c.nombre) + '".' : 'Guardamos "' + u.esc(c.nombre) + '". Puedes enviarla cuando haya saldo.' };
    ir("#/campanas");
  };
  A["campana-pedir"] = function () {
    var E = S.get(), d = datos(); if (!d) return;
    if (!S.puedePedir()) { OLA.aviso("Ya le pediste la recarga. Podrás volver a pedirla a las " + u.hora(E.pedido.hora + R.PEDIDO_MINUTOS) + "."); return; }
    if (analisis(E, d.audiencia).falta) {
      var c = S.guardarCampana(d); soltarBorrador();
      S.pedirRecarga(c);
      avisoLista = { id: c.id, texto: 'Le pedimos la recarga al Administrador. Guardamos "' + u.esc(c.nombre) + '" para que la envíes cuando haya saldo.' };
      ir("#/campanas");
    } else {
      S.pedirRecarga(d); OLA.render(true); OLA.aviso("Le avisamos al Administrador por WhatsApp.");
    }
  };
  A["campana-recargar"] = function () {
    var E = S.get(), d = datos(); if (!d) return;
    E.recargaVolver = { ruta: location.hash, nombre: d.nombre, costo: S.costo(d.audiencia).costo };
    if (!S.pixPendiente()) E.recarga = null;
    S.guardar();
    location.hash = "#/recargar";
  };

  A["camp-filtro"] = function (el) { filtro = el.getAttribute("data-valor"); visibles = POR_PAGINA; OLA.render(true); };
  // Ver más: suma 10 y lleva el foco a la primera fila nueva, para que el teclado siga donde estaba la lectura.
  A["camp-mas"] = function () {
    var antes = visibles; visibles += POR_PAGINA; OLA.render();
    var f = document.querySelectorAll(".campanas__filas .campana-fila")[antes]; if (f) f.focus();
  };

  /* ---------- eliminar (desde el detalle de la guardada) ---------- */
  A["campana-eliminar"] = function (el) {
    focoAlCerrar = el.getAttribute("data-foco");
    confirmar = el.getAttribute("data-id");
    OLA.render();
    var f = u.$('[data-foco="ventana-cancelar"]'); if (f) f.focus();
  };
  function cerrarVentana() {
    confirmar = null; OLA.render();
    var f = focoAlCerrar && u.$('[data-foco="' + focoAlCerrar + '"]'); if (f) f.focus();
  }
  A["ventana-cerrar"] = function () { cerrarVentana(); };
  A["campana-eliminar-ok"] = function (el) {
    var c = S.eliminarCampana(el.getAttribute("data-id")); confirmar = null;
    if (!c) { OLA.render(); return; }
    avisoLista = { texto: 'Eliminaste la campaña "' + u.esc(c.nombre) + '".' };
    ir("#/campanas");
  };
  // Escape cierra la ventana; Tab no sale de ella.
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (confirmar) { e.preventDefault(); cerrarVentana(); }
      return;
    }
    if (e.key === "Tab" && confirmar) {
      var v = u.$(".ventana"); if (!v) return;
      var fs = v.querySelectorAll("button"), first = fs[0], last = fs[fs.length - 1];
      if (!v.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Escribir el mensaje: actualiza el borrador y la vista previa sin volver a dibujar la pantalla (no se pierde el cursor).
  document.addEventListener("input", function (e) {
    var t = e.target, c = t.getAttribute && t.getAttribute("data-cambio"); if (c !== "campana-nombre" && c !== "campana-mensaje") return;
    var b = borradorActual(), campo = c === "campana-nombre" ? "nombre" : "mensaje";
    b[campo] = t.value; S.guardar();
    if (errores[campo]) {
      delete errores[campo]; var pos = t.selectionStart; OLA.render(true);
      var n = u.$('[data-foco="' + t.getAttribute("data-foco") + '"]'); if (n && n.setSelectionRange) n.setSelectionRange(pos, pos);
      return;
    }
    if (campo === "mensaje") {
      var v = u.$('[data-vista="mensaje"]'), k = u.$('[data-vista="contador"]');
      if (v) v.innerHTML = t.value ? u.esc(t.value).replace(/\n/g, "<br>") : '<span class="t-muted">Tu mensaje aparece aquí.</span>';
      if (k) k.textContent = u.num(t.value.length) + " de " + u.num(MAX) + " caracteres";
    }
  });
  document.addEventListener("change", function (e) {
    var t = e.target; if (!t.getAttribute || t.getAttribute("data-cambio") !== "campana-publico") return;
    borradorActual().publico = t.value; S.guardar(); OLA.render(true);
  });
})();
