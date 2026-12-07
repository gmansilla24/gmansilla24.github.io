/* Estado central del prototipo. Un solo objeto (E) describe la cuenta de La Esquina; las pantallas se dibujan a partir de él.
   Los escenarios son puntos de partida (documento, sección 3). El estado vive en sessionStorage: sobrevive a recargar la página
   y se pierde al cerrar la pestaña. "Empezar de nuevo" vuelve al escenario elegido. */
(function () {
  "use strict";
  var R = window.OLA.reglas;
  var CLAVE = "olasaldo-proto";

  // Mensajes de los comensales por día (Parte A: una sola serie, documento sección 4, punto 1).
  var SERIE_A = [
    { f: "2026-10-15", r: 41, s: 0 }, { f: "2026-10-16", r: 52, s: 0 }, { f: "2026-10-17", r: 46, s: 0 }, { f: "2026-10-18", r: 55, s: 0 },
    { f: "2026-10-19", r: 49, s: 0 }, { f: "2026-10-20", r: 52, s: 0 }, { f: "2026-10-21", r: 70, s: 0 }, { f: "2026-10-22", r: 44, s: 0 },
    { f: "2026-10-23", r: 24, s: 14 }
  ];
  var SERIE_B1 = [
    { f: "2026-10-17", r: 46, s: 0 }, { f: "2026-10-18", r: 55, s: 0 }, { f: "2026-10-19", r: 49, s: 0 }, { f: "2026-10-20", r: 52, s: 0 },
    { f: "2026-10-21", r: 44, s: 0 }, { f: "2026-10-22", r: 44, s: 0 }, { f: "2026-10-23", r: 40, s: 6 }
  ];
  var SERIE_B2 = [
    { f: "2026-10-20", r: 49, s: 0 }, { f: "2026-10-21", r: 44, s: 0 }, { f: "2026-10-22", r: 44, s: 0 }, { f: "2026-10-23", r: 40, s: 6 },
    { f: "2026-10-24", r: 50, s: 0 }, { f: "2026-10-25", r: 47, s: 0 }, { f: "2026-10-26", r: 31, s: 9 }
  ];

  // Inicio: pedidos y ventas del día (datos de Figma; el lunes de B2 es una deducción, ver README).
  var DIA = {
    mie: { pedidos: 38, comparacion: "6 más que el miércoles pasado", ventas: 294000, hasta: "15:30", ticket: 7737, lista: [
      ["#1042 - Mesa 4", "Pizza y limonada - 15:24", 9600, "atencion", "En preparación"], ["#1041 - Delivery", "Hamburguesas y papas - 15:10", 14250, "info", "En camino"],
      ["#1040 - Para llevar", "Milanesa con puré - 14:58", 5800, "exito", "Listo"], ["#1039 - Mesa 2", "Parrillada para dos - 14:41", 21000, "neutro", "Entregado"],
      ["#1038 - Delivery", "Empanadas x6 - 14:20", 7490, "neutro", "Entregado"]] },
    vie: { pedidos: 41, comparacion: "9 más que el viernes pasado", ventas: 315000, hasta: "13:50", ticket: 7683, lista: [
      ["#1061 - Mesa 7", "Ravioles y vino - 13:38", 11800, "atencion", "En preparación"], ["#1060 - Delivery", "Pizza fugazzeta - 13:21", 8640, "info", "En camino"],
      ["#1059 - Mesa 1", "Bife de chorizo - 13:05", 6400, "neutro", "Entregado"], ["#1058 - Delivery", "Sushi x30 - 12:52", 10230, "neutro", "Entregado"],
      ["#1057 - Mesa 5", "Parrillada para dos - 12:30", 13900, "neutro", "Entregado"]] },
    lun: { pedidos: 36, comparacion: "4 más que el lunes pasado", ventas: 278000, hasta: "20:30", ticket: 7722, lista: [
      ["#1104 - Mesa 6", "Lasaña y gaseosa - 20:22", 8800, "atencion", "En preparación"], ["#1103 - Delivery", "Pizza napolitana - 20:10", 9450, "info", "En camino"],
      ["#1102 - Para llevar", "Empanadas x12 - 19:55", 13200, "exito", "Listo"], ["#1101 - Mesa 3", "Milanesa con papas - 19:40", 7600, "neutro", "Entregado"],
      ["#1100 - Delivery", "Sushi x15 - 19:28", 6900, "neutro", "Entregado"]] }
  };

  // Mensajes al Administrador (WhatsApp y correo), textos de Figma (sección Mensajes).
  var MSJ = {
    correo4: { tipo: "correo", asunto: "El saldo de WhatsApp de La Esquina alcanza para unos 4 días", texto: "Cuando se acabe, tu Asistente dejará de responder a tus comensales. Te avisamos con tiempo para que puedas recargar sin apuro." },
    wa2: { tipo: "wa", texto: "Hola. El saldo de WhatsApp de La Esquina alcanza para unos 2 días. Cuando se acabe, tu Asistente dejará de responder a tus comensales. Recarga en un minuto: olaclick.com/recargar" },
    waSin: { tipo: "wa", texto: "Hola. Tu Asistente dejó de responder porque no tienes saldo. Al recargar, vuelve a responder los mensajes nuevos. Recarga en un minuto: olaclick.com/recargar" },
    waB1: { tipo: "wa", texto: "Hola. La Esquina se quedó sin saldo de WhatsApp. Tu Asistente sigue respondiendo solo a quienes te escriban primero: te quedan 40 conversaciones gratis este mes. Recarga en un minuto: olaclick.com/recargar" },
    waB1pocas: { tipo: "wa", texto: "Hola. Al Asistente de La Esquina le quedan 10 conversaciones gratis. Después dejará de responder a todos. Recarga en un minuto: olaclick.com/recargar" },
    waB2: { tipo: "wa", texto: "Hola. Tu Asistente dejó de responder: se usaron las 300 conversaciones gratis del mes. Recarga en un minuto: olaclick.com/recargar" },
    waPedido: { tipo: "wa", texto: "El Gerente de local de La Esquina te pide recargar el saldo de WhatsApp: el Asistente dejó de responder a tus comensales. Recarga aquí: olaclick.com/recargar" }
  };
  // Pedido del Gerente desde una campaña (deducción: Figma dibuja el pedido solo desde el bloqueo, ver README).
  function textoPedidoCampana(nombre) { return "El Gerente de local de La Esquina te pide recargar el saldo de WhatsApp para enviar la campaña \"" + nombre + "\". Recarga aquí: olaclick.com/recargar"; }
  var NOTIF = {
    dias4: { icono: "info-circle", tono: "neutro", titulo: "Tu saldo alcanza para unos 4 días", texto: "Cuando se acabe, tu Asistente dejará de responder." },
    dias2: { icono: "alert-triangle", tono: "atencion", titulo: "Tu saldo alcanza para unos 2 días", texto: "Cuando se acabe, tu Asistente dejará de responder." },
    sin: { icono: "alert-circle", tono: "peligro", titulo: "Tu Asistente dejó de responder", texto: "No tienes saldo. Tus comensales no reciben respuestas automáticas." },
    pedido: { icono: "users", tono: "neutro", titulo: "El Gerente te pidió una recarga", texto: "Tu Asistente no responde por falta de saldo.", accion: "recargar-pedido", soloAdmin: true },
    pedidoCampana: { icono: "users", tono: "neutro", titulo: "El Gerente te pidió una recarga", texto: "Quiere enviar una campaña y no le alcanza el saldo.", accion: "recargar-pedido", soloAdmin: true }
  };
  // Movimientos de octubre (Figma: 6 - Historial de movimientos). saldo = cómo quedó después del movimiento.
  function historia(clave) {
    if (clave === "b1" || clave === "b2") return [
      { f: "2026-10-01", tipo: "base", detalle: "Se renovó tu base: 300 conversaciones gratis y 300 mensajes", saldo: 0 },
      { f: "2026-10-13", tipo: "campana", detalle: "Promo martes: 140 mensajes de la base", monto: 0, saldo: 0 },
      { f: "2026-10-19", tipo: "campana", detalle: "Recordatorio de reservas: 60 mensajes de la base", monto: 0, saldo: 0 }];
    var s0 = clave === "sano" ? 8000 : 1152;
    var h = [
      { f: "2026-10-01", tipo: "base", detalle: "Se renovó tu base: 1.000 respuestas y 300 mensajes", saldo: s0 },
      { f: "2026-10-13", tipo: "campana", detalle: "Promo martes: 140 mensajes de la base", monto: 0, saldo: s0 },
      { f: "2026-10-19", tipo: "campana", detalle: "Recordatorio de reservas: 60 mensajes de la base", monto: 0, saldo: s0 }];
    if (clave === "sin") h.push(
      { f: "2026-10-21", tipo: "asistente", resp: 28, terminoBase: true, monto: -336, saldo: 816 },
      { f: "2026-10-22", tipo: "asistente", resp: 44, monto: -528, saldo: 288 },
      { f: "2026-10-23", tipo: "asistente", resp: 24, corte: m("13:42"), monto: -288, saldo: 0 });
    return h;
  }
  // Campañas (Figma: 29 - Campañas). La "Promo 2x1 sábado" quedó sin enviar en los escenarios de bloqueo.
  var MENSAJE_PROMO = "¡Este sábado, 2x1 en todas las pizzas! Muestra este mensaje al pedir. Válido solo en el local.";
  function campanas(clave, fecha) {
    var l = [
      { id: "c1", nombre: "Promo martes", mensaje: "¡Los martes, 20% de descuento en todas las pastas! Muestra este mensaje al pedir.", audiencia: 140, publico: "frecuentes", estado: "enviada", f: "2026-10-13", hora: null, deBase: 140, costo: 0 },
      { id: "c2", nombre: "Recordatorio de reservas", mensaje: "¿Ya reservaste para el fin de semana? Escríbenos por aquí y te guardamos la mesa.", audiencia: 60, publico: "frecuentes", estado: "enviada", f: "2026-10-19", hora: null, deBase: 60, costo: 0 }];
    if (clave === "sin" || clave === "b1" || clave === "b2") l.push({ id: "c3", nombre: "Promo 2x1 sábado", mensaje: MENSAJE_PROMO, audiencia: 200, publico: "30d", estado: "guardada", f: fecha, hora: null });
    return l;
  }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function m(h) { var p = h.split(":"); return Number(p[0]) * 60 + Number(p[1]); }

  // Escenarios (documento, sección 3)
  var ESCENARIOS = {
    sano: { parte: "A", nombre: "Sano", fecha: "2026-10-21", hora: m("15:30"), saldo: 8000, gratis: 0, serie: SERIE_A.slice(0, 7), hoyParcial: 42, dia: "mie",
      bloqueo: null, notifs: [], mensajes: [] },
    poco: { parte: "A", nombre: "Poco saldo", fecha: "2026-10-21", hora: m("15:30"), saldo: 1152, gratis: 0, serie: SERIE_A.slice(0, 7), hoyParcial: 42, dia: "mie",
      bloqueo: null,
      notifs: [["dias2", "2026-10-21", m("09:15"), false], ["dias4", "2026-10-19", m("10:20"), true]],
      mensajes: [["correo4", "2026-10-19", m("10:20")], ["wa2", "2026-10-21", m("09:15")]] },
    sin: { parte: "A", nombre: "Sin saldo", fecha: "2026-10-23", hora: m("13:50"), saldo: 0, gratis: 0, serie: SERIE_A.slice(2), dia: "vie",
      bloqueo: m("13:42"),
      notifs: [["sin", "2026-10-23", m("13:42"), false], ["dias2", "2026-10-21", m("09:15"), true], ["dias4", "2026-10-19", m("10:20"), true]],
      mensajes: [["correo4", "2026-10-19", m("10:20")], ["wa2", "2026-10-21", m("09:15")], ["waSin", "2026-10-23", m("13:42")]] },
    b1: { parte: "B", nombre: "Sin saldo, con gratis", fecha: "2026-10-23", hora: m("13:50"), saldo: 0, gratis: 40, serie: SERIE_B1, dia: "vie",
      bloqueo: null, notifs: [], mensajes: [["waB1", "2026-10-23", m("09:40")]] },
    b2: { parte: "B", nombre: "Gratis agotadas", fecha: "2026-10-26", hora: m("20:30"), saldo: 0, gratis: 0, serie: SERIE_B2, dia: "lun",
      bloqueo: m("20:15"), notifs: [["sin", "2026-10-26", m("20:15"), false]],
      mensajes: [["waB1", "2026-10-23", m("09:40")], ["waB1pocas", "2026-10-26", m("12:30")], ["waB2", "2026-10-26", m("20:15")]] }
  };

  var E = null;

  function crear(clave, rol) {
    var esc = ESCENARIOS[clave];
    var serie = copia(esc.serie);
    if (esc.hoyParcial != null) serie[serie.length - 1].r = esc.hoyParcial;   // sano y poco saldo: el miércoles va en 42 porque son las 15:30
    return {
      escenario: clave, parte: esc.parte, rol: rol || "admin",
      fecha: esc.fecha, hora: esc.hora,
      saldo: esc.saldo,
      base: { respuestas: 0, mensajes: 100 },
      gratis: esc.gratis,
      bloqueoDesde: esc.bloqueo,
      serie: serie,
      dia: esc.dia,
      pedido: null,             // { hora } cuando el Gerente pidió la recarga
      recuperacion: null,       // { comensales } después de recargar sin saldo
      movimientos: historia(clave),
      baseTerminada: esc.parte === "A" ? "2026-10-21" : null,     // el miércoles 21 se terminó la base de respuestas
      campanas: campanas(clave, esc.fecha),
      borrador: null,           // campaña nueva en curso: { nombre, mensaje, publico }
      edicion: null,            // cambios en curso de una campaña guardada: { id, nombre, mensaje, publico }
      recargaVolver: null,      // el Administrador fue a recargar desde una campaña: { ruta, nombre, costo }
      tarjetas: [{ id: "visa", marca: "Visa", fin: "4821", vence: "08/28" }, { id: "master", marca: "Mastercard", fin: "1190", vence: "03/27" }],
      recarga: null,            // { monto, otro, medio, error, pix: { codigo, monto, creado, vencido } }
      rechazoSimulado: false,   // la próxima tarjeta se rechaza (panel)
      sinActualizar: null,      // el saldo no se pudo actualizar (panel): { hora } del último dato
      ultimaRecarga: null,      // { monto, medio, desdeBloqueo, comensales }
      pedidoResuelto: false,    // el Administrador recargó después de un pedido del Gerente
      notifs: esc.notifs.map(function (n, i) { return { id: "n" + i, clave: n[0], fecha: n[1], hora: n[2], leida: n[3] }; }),
      mensajes: esc.mensajes.map(function (x) { return { clave: x[0], fecha: x[1], hora: x[2] }; }),
      secuencia: 100
    };
  }

  // Dentro de un iframe del caso de estudio (?embed) el estado vive solo en memoria: varios iframes de la misma página
  // comparten sessionStorage y se pisarían entre sí. Cada uno arranca siempre desde los parámetros de su dirección.
  var EMBED = /[?&]embed(=|&|$)/.test(location.search);
  function guardar() { if (EMBED) return; try { sessionStorage.setItem(CLAVE, JSON.stringify(E)); } catch (e) { /* sin almacenamiento: el estado vive en memoria */ } }
  function cargar() { if (EMBED) return null; try { var s = sessionStorage.getItem(CLAVE); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  // Parámetros de la dirección: ?escenario=sano|poco|sin|b1|b2 y ?rol=admin|gerente arrancan desde ese punto.
  function desdeDireccion() {
    var q = new URLSearchParams(location.search), esc = q.get("escenario"), rol = q.get("rol");
    if (esc && ESCENARIOS[esc]) return crear(esc, rol === "gerente" ? "gerente" : "admin");
    if (rol && E) { E.rol = rol === "gerente" ? "gerente" : "admin"; }
    return null;
  }

  var S = {};
  S.ESCENARIOS = ESCENARIOS;
  S.DIA = DIA;
  S.MSJ = MSJ;
  S.MENSAJE_PROMO = MENSAJE_PROMO;

  /* ---------- Historia larga de campañas (panel: "El restaurante tiene muchas campañas") ----------
     5 campañas por mes, de febrero a septiembre (40). Cada mes renueva la base de 300 mensajes; lo que pasa de la base sale del saldo.
     Son de meses anteriores, así que no cambian la base de octubre ni Movimientos (que muestra solo octubre). Nombres y textos inventados. */
  var HISTORIA = [
    ["Noche de pastas", "Hoy es noche de pastas: el segundo plato a mitad de precio. Muestra este mensaje al pedir."],
    ["Postre gratis", "Este jueves, postre gratis con tu plato principal. Muestra este mensaje al pedir."],
    ["Menú del mediodía", "Nuevo menú del mediodía: plato, bebida y postre a precio fijo, de lunes a viernes."],
    ["2x1 en empanadas", "¡Este fin de semana, 2x1 en empanadas! Válido en el local y para llevar."],
    ["Happy hour", "De 18 a 20, happy hour: la segunda bebida es gratis."],
    ["Cerrado por feriado", "Te avisamos que el lunes cerramos por feriado. ¡Te esperamos el martes!"],
    ["Platos nuevos", "Sumamos platos nuevos a la carta. Ven a probarlos esta semana."],
    ["Descuento en delivery", "Esta semana, 15% de descuento en tus pedidos por delivery."],
    ["Cumpleaños del local", "¡La Esquina cumple años! Este sábado, brindis de regalo en cada mesa."],
    ["Pizza del mes", "Llegó la pizza del mes. Pídela esta semana con 10% de descuento."]];
  var AUDIENCIAS = [[200, "30d"], [90, "frecuentes"], [140, "frecuentes"], [60, "frecuentes"], [800, "todos"], [200, "30d"], [90, "frecuentes"]];
  S.tieneHistoria = function () { return E.campanas.some(function (c) { return c.id === "h1"; }); };
  S.sumarHistoria = function () {
    if (S.tieneHistoria()) return 0;
    var n = 0;
    for (var m = 2; m <= 9; m++) {
      var base = R.BASE_MENSAJES;
      [2, 8, 14, 20, 26].forEach(function (d) {
        var h = HISTORIA[n % HISTORIA.length], a = AUDIENCIAS[n % AUDIENCIAS.length], deBase = Math.min(base, a[0]), deSaldo = a[0] - deBase;
        base -= deBase; n++;
        E.campanas.push({ id: "h" + n, nombre: h[0], mensaje: h[1], audiencia: a[0], publico: a[1], estado: "enviada", hora: null,
          f: "2026-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0"), deBase: deBase, deSaldo: deSaldo, costo: deSaldo * R.PRECIO_MENSAJE });
      });
    }
    guardar(); return n;
  };
  S.NOTIF = NOTIF;
  S.EMBED = EMBED;
  S.iniciar = function () {
    var nuevo = desdeDireccion();
    E = nuevo || cargar() || crear("poco", "admin");
    if (nuevo) extras(new URLSearchParams(location.search));
    guardar();
    return E;
  };
  // Parámetros extra para mostrar un momento puntual (los usan los iframes del caso de estudio):
  // ?campana=30d|frecuentes|todos deja una campaña nueva con ese público; ?pedido=1 hace que el Gerente ya haya pedido la recarga;
  // ?recarga=10000 acredita esa recarga en centavos (con ?medio=visa|master|pix, por defecto visa) y deja listo Pago confirmado.
  function extras(q) {
    var publico = q.get("campana"), recarga = Number(q.get("recarga"));
    if (publico) E.borrador = { nombre: "Promo 2x1 sábado", mensaje: MENSAJE_PROMO, publico: publico };
    if (q.get("pedido") === "1") S.pedirRecarga();
    if (recarga > 0) S.recargar(recarga, q.get("medio") || "visa");
  }
  S.get = function () { return E; };
  S.guardar = guardar;
  S.escenario = function (clave) { E = crear(clave, E ? E.rol : "admin"); guardar(); };
  S.rol = function (rol) { E.rol = rol; guardar(); };
  S.reiniciar = function () { E = crear(E.escenario, E.rol); guardar(); };

  // Datos derivados que usan varias pantallas
  S.estado = function () { return R.estadoSaldo(E); };
  S.dias = function () { return S.diasCon(E.saldo); };
  S.hoy = function () { return E.serie[E.serie.length - 1]; };
  S.sinRespuestaHoy = function () { return S.hoy().s; };
  S.noLeidas = function () { return S.notificaciones().filter(function (n) { return !n.leida; }).length; };
  S.notificaciones = function () {
    return E.notifs.filter(function (n) { return !NOTIF[n.clave].soloAdmin || E.rol === "admin"; })
      .map(function (n) { var b = NOTIF[n.clave], o = {}; Object.keys(b).forEach(function (k) { o[k] = b[k]; }); o.id = n.id; o.fecha = n.fecha; o.hora = n.hora; o.leida = n.leida; return o; })
      .sort(function (a, b) { return b.fecha === a.fecha ? b.hora - a.hora : (b.fecha > a.fecha ? 1 : -1); });
  };
  S.marcarLeidas = function () { E.notifs.forEach(function (n) { n.leida = true; }); guardar(); };
  S.mensajesAdmin = function () {
    return E.mensajes.map(function (x) { var b = MSJ[x.clave] || {}; return { tipo: x.tipo || b.tipo, asunto: b.asunto, texto: x.texto || b.texto, fecha: x.fecha, hora: x.hora }; });
  };
  function notificar(clave) { E.secuencia++; E.notifs.push({ id: "n" + E.secuencia, clave: clave, fecha: E.fecha, hora: E.hora, leida: false }); }
  function avisarAdmin(clave) { E.mensajes.push({ clave: clave, fecha: E.fecha, hora: E.hora }); }

  // Avisos por días: al cruzar 4 días (correo y notificación) y 2 días (WhatsApp y notificación). Documento, sección 1.
  function revisarAvisos(antes, despues) {
    if (antes > R.DIAS_PRIMER_AVISO && despues <= R.DIAS_PRIMER_AVISO && despues > R.DIAS_SEGUNDO_AVISO) { notificar("dias4"); avisarAdmin("correo4"); }
    if (antes > R.DIAS_SEGUNDO_AVISO && despues <= R.DIAS_SEGUNDO_AVISO) { notificar("dias2"); avisarAdmin("wa2"); }
  }

  // Lo que sale del saldo por el Asistente se suma en un movimiento por día (si hubo una recarga en el medio, empieza otro).
  function movAsistente(n) {
    var l = E.movimientos, u = l[l.length - 1];
    if (!u || u.tipo !== "asistente" || u.f !== E.fecha) { u = { f: E.fecha, tipo: "asistente", resp: 0, monto: 0, saldo: E.saldo, terminoBase: E.baseTerminada === E.fecha && !l.some(function (x) { return x.terminoBase; }) }; l.push(u); }
    u.resp += n; u.monto -= n * R.PRECIO_RESPUESTA; u.saldo = E.saldo;
    return u;
  }

  // El saldo ya no paga una respuesta: el Asistente deja de responder desde ahora.
  function entrarEnBloqueo() {
    E.bloqueoDesde = E.hora; notificar("sin"); avisarAdmin(E.parte === "B" ? "waB2" : "waSin");
    var mv = movAsistente(0); mv.corte = E.hora;
    E.recuperacion = null;
  }

  /* ---------- Simular (panel) ---------- */
  // Llega un mensaje de un comensal: con base o saldo responde y descuenta; sin saldo queda sin respuesta.
  S.llegaMensaje = function () {
    var hoy = S.hoy(), antes = S.dias(), estadoAntes = S.estado(), r;
    if (E.base.respuestas > 0) { E.base.respuestas--; hoy.r++; r = "respondido"; }
    else if (R.respuestasPorSaldo(E.saldo) > 0) { E.saldo -= R.PRECIO_RESPUESTA; hoy.r++; r = "respondido"; movAsistente(1); }
    else if (E.parte === "B" && E.gratis > 0) { E.gratis--; hoy.r++; r = "gratis"; if (E.gratis === 10) avisarAdmin("waB1pocas"); }
    else { hoy.s++; r = "sin-respuesta"; }
    if (E.parte === "A") revisarAvisos(antes, S.dias());
    if (estadoAntes !== "sin" && S.estado() === "sin") entrarEnBloqueo();
    guardar();
    return r;
  };
  // Llegan n mensajes de una vez (48 son un día de consumo). Devuelve qué pasó, para contarlo en el aviso.
  S.llegan = function (n) {
    var antes = { estado: S.estado(), avisos: E.mensajes.length }, r = { respondidos: 0, gratis: 0, sinRespuesta: 0 };
    for (var i = 0; i < n; i++) {
      var x = S.llegaMensaje();
      if (x === "respondido") r.respondidos++; else if (x === "gratis") r.gratis++; else r.sinRespuesta++;
    }
    r.estadoAntes = antes.estado; r.estado = S.estado(); r.avisosNuevos = E.mensajes.length - antes.avisos;
    return r;
  };
  // Pasan 30 minutos: avanza el reloj (habilita volver a pedir la recarga y vence el código PIX).
  S.pasanMinutos = function (min) { E.hora = Math.min(E.hora + min, 23 * 60 + 59); guardar(); };

  /* ---------- Acciones del producto ---------- */
  S.puedePedir = function () { return !E.pedido || E.hora - E.pedido.hora >= R.PEDIDO_MINUTOS; };
  // Desde una campaña, el pedido lleva su nombre para que el Administrador sepa para qué es.
  S.pedirRecarga = function (campana) {
    if (!S.puedePedir()) return false;
    E.pedido = { hora: E.hora, campana: campana ? campana.nombre : null };
    if (campana) { notificar("pedidoCampana"); E.mensajes.push({ tipo: "wa", texto: textoPedidoCampana(campana.nombre), fecha: E.fecha, hora: E.hora }); }
    else { notificar("pedido"); avisarAdmin("waPedido"); }
    guardar(); return true;
  };

  /* ---------- Campañas ---------- */
  // Días que le alcanzan al Asistente con un saldo dado (Parte B sin saldo: conversaciones gratis).
  S.diasCon = function (saldo) { return E.parte === "B" && saldo === 0 ? R.diasGratis(E.gratis) : R.diasQueAlcanza(E.base.respuestas, saldo, E.fecha, R.usadasHoy(E)); };
  S.sobranteCon = function (saldo) { return R.sobranteAlRenovar(saldo, E.fecha, R.usadasHoy(E), E.base.respuestas); };
  S.costo = function (audiencia) { return R.costoCampana(audiencia, E.base.mensajes); };
  S.campana = function (id) { return E.campanas.filter(function (c) { return c.id === id; })[0] || null; };
  // La guardada más reciente es la que muestra Saldo de WhatsApp.
  S.campanaPendiente = function () { var g = E.campanas.filter(function (c) { return c.estado === "guardada"; }); return g.length ? g[g.length - 1] : null; };
  S.guardarCampana = function (d) {
    var c = d.id ? S.campana(d.id) : null;
    if (!c) { E.secuencia++; c = { id: "c" + E.secuencia }; E.campanas.push(c); }
    c.nombre = d.nombre; c.mensaje = d.mensaje; c.publico = d.publico; c.audiencia = d.audiencia;
    c.estado = "guardada"; c.f = E.fecha; c.hora = E.hora;
    guardar(); return c;
  };
  // Envía una campaña: primero la base, después el saldo. No se envía por partes: si no alcanza, no hace nada.
  S.enviarCampana = function (d) {
    var k = S.costo(d.audiencia); if (k.costo > E.saldo) return null;
    var antes = S.dias(), estadoAntes = S.estado();
    var c = S.guardarCampana(d);
    E.base.mensajes -= k.deBase; E.saldo -= k.costo;
    c.estado = "enviada"; c.deBase = k.deBase; c.deSaldo = k.deSaldo; c.costo = k.costo;
    E.movimientos.push({ f: E.fecha, tipo: "campana", detalle: c.nombre + ": " + k.deBase + " mensajes de la base" + (k.deSaldo ? " y " + k.deSaldo + " del saldo" : ""), monto: -k.costo, saldo: E.saldo });
    if (E.parte === "A") revisarAvisos(antes, S.dias());
    if (estadoAntes !== "sin" && S.estado() === "sin") entrarEnBloqueo();
    guardar(); return c;
  };
  // Eliminar: solo las guardadas (las enviadas ya están en Movimientos). El pedido de recarga sigue en pie, sin el nombre de la campaña.
  S.eliminarCampana = function (id) {
    var c = S.campana(id); if (!c || c.estado !== "guardada") return null;
    E.campanas.splice(E.campanas.indexOf(c), 1);
    if (E.pedido && E.pedido.campana === c.nombre) E.pedido.campana = null;
    if (E.recargaVolver && E.recargaVolver.nombre === c.nombre) E.recargaVolver = null;
    if (E.edicion && E.edicion.id === id) E.edicion = null;
    guardar(); return c;
  };

  /* ---------- Recarga ---------- */
  S.MEDIOS_TEXTO = function (medio) {
    if (medio === "pix") return "PIX";
    var t = E.tarjetas.filter(function (x) { return x.id === medio; })[0];
    return t ? t.marca + " terminada en " + t.fin : "tarjeta";
  };
  // Monto sugerido: el menor de los sugeridos que llega a la renovación; si ninguno llega, el mayor.
  // Si la recarga viene de una campaña, el monto tiene que cubrirla y dejarle al Asistente hasta la renovación.
  S.sugerido = function () {
    var M = R.MONTOS_SUGERIDOS, extra = E.recargaVolver ? E.recargaVolver.costo : 0;
    for (var i = 0; i < M.length; i++) if (E.saldo + M[i] >= extra && R.llegaARenovacion(S.diasCon(E.saldo + M[i] - extra), E.fecha)) return M[i];
    return M[M.length - 1];
  };
  S.recargaActual = function () {
    if (!E.recarga) E.recarga = { monto: S.sugerido(), otro: false, otroTexto: "", medio: "pix", error: null, pix: null };
    return E.recarga;
  };
  S.agregarTarjeta = function (t) { E.secuencia++; t.id = "t" + E.secuencia; E.tarjetas.push(t); S.recargaActual().medio = t.id; guardar(); return t; };
  // Acredita una recarga: sube el saldo, deja el movimiento, resuelve el pedido del Gerente y avisa al Administrador.
  S.recargar = function (monto, medio) {
    var desdeBloqueo = S.estado() === "sin", comensales = S.sinRespuestaHoy();
    E.saldo += monto;
    E.movimientos.push({ f: E.fecha, tipo: "recarga", medio: medio, monto: monto, saldo: E.saldo });
    if (desdeBloqueo) { E.recuperacion = { comensales: comensales }; E.bloqueoDesde = null; }
    if (E.pedido) { E.pedido = null; E.pedidoResuelto = true; }
    E.ultimaRecarga = { monto: monto, medio: medio, desdeBloqueo: desdeBloqueo, comensales: comensales, volver: E.recargaVolver };
    E.recargaVolver = null;
    var u = window.OLA.u, d = S.dias();
    var texto = desdeBloqueo
      ? "Hola. Recibimos tu pago de " + u.dinero(monto) + " y tu Asistente volvió a responder." + (comensales ? " Mientras estuvo sin saldo te escribieron " + comensales + " comensales. Respóndeles desde el chat." : "")
      : "Hola. Recibimos tu pago de " + u.dinero(monto) + ". Tu saldo de WhatsApp es " + u.dinero(E.saldo) + " y te alcanza " + (R.llegaARenovacion(d, E.fecha) ? "hasta la renovación de tu base." : "para " + u.alcanza(d) + ".");
    E.mensajes.push({ tipo: "wa", texto: texto, fecha: E.fecha, hora: E.hora });
    E.recarga = null;
    guardar();
  };
  // PIX: el código vence a los 30 minutos reales desde que se genera (o cuando lo vence el panel).
  S.generarPix = function () {
    var r = S.recargaActual(), id = Math.random().toString(16).slice(2, 10) + "-" + Math.random().toString(16).slice(2, 6) + "-4" + Math.random().toString(16).slice(2, 5);
    r.pix = { monto: r.monto, creado: Date.now(), vencido: false,
      codigo: "00020126580014br.gov.bcb.pix0136" + id + "5204000053039865406" + (r.monto / 100).toFixed(2) + "5802BR5913OLACLICK LTDA6009SAO PAULO62070503***6304" + Math.random().toString(16).slice(2, 6).toUpperCase() };
    guardar(); return r.pix;
  };
  S.pixRestante = function () {
    var p = E.recarga && E.recarga.pix; if (!p) return 0;
    return p.vencido ? 0 : Math.max(0, R.PIX_MINUTOS * 60000 - (Date.now() - p.creado));
  };
  S.pixPendiente = function () { return !!(E.recarga && E.recarga.pix && S.pixRestante() > 0); };
  S.vencerPix = function () { if (E.recarga && E.recarga.pix) { E.recarga.pix.vencido = true; guardar(); } };
  S.acreditarPix = function () { var p = E.recarga.pix; S.recargar(p.monto, "pix"); };

  window.OLA.estado = S;
})();
