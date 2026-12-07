/* Movimientos (Figma: 6 - Historial de movimientos). Se arma con E.movimientos: los del escenario y los que suma el prototipo
   (consumo del Asistente por día, recargas). Pestañas: Todo, Recargas, Asistente, Campañas. Solo octubre de 2026. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, R = OLA.reglas, u = OLA.u;
  var filtro = "todo";
  var DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

  function fechaFila(iso) { var d = u.fecha(iso); return DIAS[d.getUTCDay()] + " " + String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0"); }
  function fila(m) {
    var t, det, monto, clase = "";
    if (m.tipo === "recarga") { t = "Recarga"; det = "Pagaste con " + S.MEDIOS_TEXTO(m.medio); monto = "+ " + u.dinero(m.monto); clase = "is-positivo"; }
    else if (m.tipo === "asistente") {
      t = "Asistente" + (m.corte != null ? ' <span class="estado estado--peligro ms-1">Sin saldo</span>' : "");
      det = (m.terminoBase ? "Se terminó la base del mes. " + m.resp + " respuestas salieron de tu saldo." : m.resp + " respuestas" + (m.corte != null ? "." : "")) + (m.corte != null ? " Dejó de responder a las " + u.hora(m.corte) + "." : "");
      monto = m.monto ? "− " + u.dinero(-m.monto) : "Sin costo";
    } else if (m.tipo === "campana") { t = "Campañas"; det = m.detalle; monto = m.monto ? "− " + u.dinero(-m.monto) : "Sin costo"; }
    else { t = "Base del mes"; det = m.detalle; monto = "-"; }
    return '<tr><td class="mov__fecha">' + fechaFila(m.f) + '</td><td><span class="t-body-strong">' + t + '</span><span class="mov__detalle">' + u.esc(det) + '</span></td><td class="mov__monto ' + clase + '">' + monto + '</td><td class="mov__saldo">' + u.dinero(m.saldo) + "</td></tr>";
  }

  OLA.pantallas.movimientos = {
    titulo: "Movimientos", volver: "#/saldo", tieneSaldo: false,
    render: function (E) {
      var l = E.movimientos.slice().reverse();
      var salio = E.movimientos.filter(function (m) { return m.monto < 0; }), dias = {}, recargas = E.movimientos.filter(function (m) { return m.tipo === "recarga"; });
      salio.forEach(function (m) { dias[m.f] = 1; });
      var totalSalio = salio.reduce(function (a, m) { return a - m.monto; }, 0), totalRec = recargas.reduce(function (a, m) { return a + m.monto; }, 0), nd = Object.keys(dias).length;
      var vista = l.filter(function (m) { return filtro === "todo" || (filtro === "recargas" && m.tipo === "recarga") || (filtro === "asistente" && m.tipo === "asistente") || (filtro === "campanas" && m.tipo === "campana"); });
      var pestanas = [["todo", "Todo"], ["recargas", "Recargas"], ["asistente", "Asistente"], ["campanas", "Campañas"]].map(function (p) {
        return '<button type="button" role="tab" class="pestana" aria-selected="' + (filtro === p[0]) + '" data-accion="mov-filtro" data-valor="' + p[0] + '" data-foco="mov-' + p[0] + '">' + p[1] + "</button>";
      }).join("");
      return '<nav class="migas" aria-label="Ruta"><a href="#/inicio">Inicio</a>' + u.ico("chevron-right") + '<a href="#/saldo">Saldo de WhatsApp</a>' + u.ico("chevron-right") + '<span aria-current="page">Movimientos</span></nav>' +
        '<div class="encabezado-pantalla"><h1 class="titulo-pantalla">Movimientos</h1><p class="encabezado-pantalla__bajada">Tus recargas y lo que usó cada función. Lo que sale de la base de tu plan no descuenta dinero.</p></div>' +
        '<h1 class="visually-hidden d-lg-none">Movimientos</h1><p class="t-body-lg t-muted d-lg-none mb-3">Tus recargas y lo que usó cada función. Lo que sale de la base de tu plan no descuenta dinero.</p>' +
        '<div class="campo campo--mes"><label for="mes">Mes</label><div class="campo__control campo__control--select"><select id="mes" data-cambio="mes"><option>Octubre 2026</option><option value="sep">Septiembre 2026</option><option value="ago">Agosto 2026</option></select>' + u.ico("chevron-down") + "</div></div>" +
        '<div class="mov__resumen"><div class="indicador"><span class="indicador__etiqueta">Salió de tu saldo</span>' + u.monto(totalSalio, "h3", "indicador__valor") + '<span class="indicador__detalle">' + (nd ? "En " + nd + (nd === 1 ? " día" : " días") + " de octubre" : "Nada en octubre") + "</span></div>" +
        '<div class="indicador"><span class="indicador__etiqueta">Recargaste</span>' + u.monto(totalRec, "h3", "indicador__valor") + '<span class="indicador__detalle">' + (recargas.length ? recargas.length + (recargas.length === 1 ? " recarga" : " recargas") + " en octubre" : "Sin recargas en octubre") + "</span></div></div>" +
        '<section class="tarjeta mov" aria-label="Movimientos de octubre"><div class="pestanas" role="tablist" aria-label="Filtrar movimientos">' + pestanas + "</div>" +
        (vista.length ? '<div class="mov__tabla-envoltura"><table class="mov__tabla"><thead><tr><th scope="col">Fecha</th><th scope="col">Movimiento</th><th scope="col" class="text-end">Monto</th><th scope="col" class="text-end">Saldo</th></tr></thead><tbody>' + vista.map(fila).join("") + "</tbody></table></div>"
          : '<p class="t-muted mov__vacio">No hay movimientos de este tipo en octubre.</p>') +
        '<button type="button" class="btn btn-ghost-primary align-self-center" data-accion="fuera">Ver septiembre</button></section>' +
        '<p class="t-small t-muted mt-3">Puedes ver los movimientos de los últimos 3 meses.</p>';
    }
  };
  OLA.acciones["mov-filtro"] = function (el) { filtro = el.getAttribute("data-valor"); OLA.render(true); };
  document.addEventListener("change", function (e) { if (e.target.getAttribute && e.target.getAttribute("data-cambio") === "mes" && e.target.value !== "Octubre 2026") { e.target.value = "Octubre 2026"; OLA.fuera(); } });
})();
