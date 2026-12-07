/* Reglas de negocio de OlaSaldo. Fuente: documento "OlaSaldo - Reglas y recorridos del prototipo" (secciones 1 y 2).
   Funciones puras: no tocan el estado ni la pantalla. El dinero va en centavos para no arrastrar errores de coma flotante. */
(function () {
  "use strict";
  var R = {
    PRECIO_RESPUESTA: 12,      // R$ 0,12
    PRECIO_MENSAJE: 35,        // R$ 0,35
    BASE_RESPUESTAS: 1000,     // plan Pro, por mes
    BASE_MENSAJES: 300,
    CONSUMO_DIARIO: 48,        // respuestas por día en promedio (el perfil de abajo suma 336 por semana: 48 por día)
    // Perfil por día de la semana de las últimas 4 semanas, de domingo a sábado (Plan para el portfolio, gráfico de consumo).
    PERFIL_DIARIO: [52, 38, 40, 42, 44, 54, 66],
    MARGEN_RENOVACION: 2,      // "te alcanza" solo si el saldo dura al menos 2 días más allá de la renovación
    GRATIS_MES: 300,           // Parte B: conversaciones gratis por mes
    CONSUMO_GRATIS_DIARIO: 13, // Parte B: unas 13 conversaciones por día (40 alcanzan para 3 días)
    RECARGA_MINIMA: 2000,
    MONTOS_SUGERIDOS: [5000, 10000, 20000],
    PIX_MINUTOS: 30,
    PEDIDO_MINUTOS: 30,        // el Gerente puede volver a pedir la recarga a los 30 minutos
    DIAS_PRIMER_AVISO: 4,      // correo y notificación; desde acá el estado es Atención
    DIAS_SEGUNDO_AVISO: 2      // WhatsApp y notificación
  };

  // Equivalencias: cuántas respuestas o mensajes paga un saldo (hacia abajo).
  R.respuestasPorSaldo = function (c) { return Math.floor(c / R.PRECIO_RESPUESTA); };
  R.mensajesPorSaldo = function (c) { return Math.floor(c / R.PRECIO_MENSAJE); };

  // Consumo esperado de un día: el del perfil para ese día de la semana. i = 0 es hoy, 1 mañana, etc.
  R.consumoDelDia = function (fecha, i) {
    var dia = new Date(fecha + "T00:00:00Z").getUTCDay();
    return R.PERFIL_DIARIO[(dia + (i || 0)) % 7];
  };
  // Lo que falta de hoy: el perfil del día menos los mensajes que ya llegaron (respondidos o no). Nunca menos de 0.
  R.restoDeHoy = function (fecha, usadasHoy) { return Math.max(0, R.consumoDelDia(fecha, 0) - (usadasHoy || 0)); };

  // Días que alcanza: se recorre el calendario día por día, descontando el perfil de cada día de las respuestas
  // disponibles (base + saldo ÷ 0,12). El resultado es el día en que se termina: 0 = hoy, 2 = pasado mañana.
  R.diasQueAlcanza = function (baseRespuestas, saldo, fecha, usadasHoy) {
    var quedan = baseRespuestas + R.respuestasPorSaldo(saldo), hoy = R.restoDeHoy(fecha, usadasHoy);
    if (quedan < hoy) return 0;
    quedan -= hoy;
    for (var i = 1; i < 400; i++) {
      var c = R.consumoDelDia(fecha, i);
      if (quedan < c) return i;
      quedan -= c;
    }
    return 400;
  };
  R.diasGratis = function (quedan) { return Math.floor(quedan / R.CONSUMO_GRATIS_DIARIO); };

  // Días hasta la renovación (el 1 del mes siguiente), contados desde la fecha ISO dada.
  R.renovacion = function (fecha) {
    var p = fecha.split("-").map(Number), y = p[0], m = p[1];
    var sig = m === 12 ? [y + 1, 1] : [y, m + 1];
    return sig[0] + "-" + String(sig[1]).padStart(2, "0") + "-01";
  };
  R.diasEntre = function (desde, hasta) { return Math.round((Date.parse(hasta) - Date.parse(desde)) / 864e5); };
  R.diasHastaRenovacion = function (fecha) { return R.diasEntre(fecha, R.renovacion(fecha)); };

  // Llega a la renovación solo con margen: el saldo se termina al menos 2 días después del día en que renueva la base.
  R.llegaARenovacion = function (dias, fecha) { return dias - R.diasHastaRenovacion(fecha) >= R.MARGEN_RENOVACION; };

  // Lo que sobra al renovar: saldo − (lo que falta de hoy + el perfil de cada día hasta la víspera de la renovación) × R$ 0,12,
  // menos lo que cubre la base, hacia abajo a múltiplos de R$ 5. El día de la renovación ya lo paga la base nueva.
  R.sobranteAlRenovar = function (saldo, fecha, usadasHoy, baseRespuestas) {
    var consumo = R.restoDeHoy(fecha, usadasHoy), n = R.diasHastaRenovacion(fecha);
    for (var i = 1; i < n; i++) consumo += R.consumoDelDia(fecha, i);
    var s = saldo - Math.max(0, consumo - (baseRespuestas || 0)) * R.PRECIO_RESPUESTA;
    return s <= 0 ? 0 : Math.floor(s / 500) * 500;
  };

  // Costo de una campaña: lo que no cubre la base sale del saldo, a R$ 0,35. No se envía por partes.
  R.costoCampana = function (audiencia, baseMensajes) {
    var deBase = Math.min(audiencia, baseMensajes), deSaldo = audiencia - deBase;
    return { deBase: deBase, deSaldo: deSaldo, costo: deSaldo * R.PRECIO_MENSAJE };
  };

  // Mensajes que ya llegaron hoy (respondidos y sin respuesta): el último día de la serie es hoy.
  R.usadasHoy = function (E) { var h = E.serie[E.serie.length - 1]; return h && h.f === E.fecha ? h.r + h.s : 0; };

  // Estado del saldo para el marco: "normal", "atencion" o "sin".
  // Parte A: sin saldo cuando no queda base ni saldo para una respuesta; atención con 4 días o menos.
  // Parte B: sin saldo y con conversaciones gratis = atención (responde a medias); sin gratis = sin.
  R.estadoSaldo = function (E) {
    var sinSaldo = E.base.respuestas === 0 && R.respuestasPorSaldo(E.saldo) === 0;
    if (E.parte === "B" && sinSaldo) return E.gratis > 0 ? "atencion" : "sin";
    if (sinSaldo) return "sin";
    return R.diasQueAlcanza(E.base.respuestas, E.saldo, E.fecha, R.usadasHoy(E)) <= R.DIAS_PRIMER_AVISO ? "atencion" : "normal";
  };

  window.OLA = window.OLA || {};
  window.OLA.reglas = R;
})();
