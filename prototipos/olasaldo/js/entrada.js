/* Pantalla de entrada (#/): explica el caso y ofrece recorridos sugeridos. No usa el marco del Panel. */
(function () {
  "use strict";
  var OLA = window.OLA, S = OLA.estado, u = OLA.u;

  var RECORRIDOS = [
    { esc: "poco", rol: "admin", titulo: "Quedarse sin saldo a tiempo", texto: "Eres el Administrador y el saldo alcanza para unos 2 días. Mira cómo te avisa el Panel y recarga antes de que se corte." },
    { esc: "sin", rol: "admin", titulo: "El Asistente dejó de responder", texto: "El saldo llegó a R$ 0,00 y los comensales no reciben respuesta. Mira qué cambia en el Panel y cómo se recupera." },
    { esc: "sin", rol: "gerente", titulo: "El Gerente pide la recarga", texto: "Eres Gerente de local y no puedes recargar. Pide la recarga y después cambia a Administrador para ver cómo le llega." },
    { esc: "sano", rol: "gerente", ruta: "#/campanas", titulo: "Enviar una campaña", texto: "Eres Gerente de local y quieres enviar una promo. Mira cuánto cuesta antes de enviarla y cuántos días le deja al Asistente." },
    { esc: "b1", rol: "admin", titulo: "Parte B: conversaciones gratis", texto: "Sin saldo, el Asistente responde solo a quien escribe primero, hasta agotar las 300 conversaciones gratis del mes." }
  ];

  OLA.pantallas[""] = {
    titulo: "", sinMarco: true,
    render: function () {
      return '<main class="entrada" id="principal" tabindex="-1"><div class="entrada__caja">' +
        '<div><p class="t-small-strong t-muted mb-2">Prototipo en código - Caso OlaSaldo</p><h1 class="t-h2 mb-3">Saldo de WhatsApp en el Panel de OlaClick</h1>' +
        '<p class="t-body-lg">Cuando el saldo de WhatsApp se termina, el Asistente deja de responder a los comensales. Este prototipo muestra cómo el Panel avisa con tiempo, ' +
        "qué pasa cuando se corta y cómo se recupera, para el Administrador y para el Gerente de local.</p></div>" +
        '<section aria-labelledby="recorridos"><h2 class="t-h5 mb-3" id="recorridos">Elige por dónde empezar</h2><ul class="entrada__recorridos">' +
        RECORRIDOS.map(function (r, i) {
          return '<li><button type="button" class="recorrido" data-accion="recorrido" data-indice="' + i + '" data-foco="rec-' + i + '"><span class="recorrido__titulo">' + u.esc(r.titulo) + '</span><span class="t-muted">' + u.esc(r.texto) +
            '</span><span class="recorrido__ir">Empezar' + u.ico("chevron-right") + "</span></button></li>";
        }).join("") + "</ul></section>" +
        '<section aria-labelledby="como" class="tarjeta"><h2 class="t-h6 mb-2" id="como">Cómo usarlo</h2><p>Usa el Panel como lo haría el restaurante. El botón <strong>Probar estados</strong>, abajo a la derecha, ' +
        "cambia el momento y el rol, simula que llega un mensaje de un comensal o que pasa el tiempo, y muestra los avisos que recibe el Administrador por WhatsApp y correo.</p></section>" +
        '<p class="entrada__aclaracion">Prototipo hecho para un reto de diseño. No es un producto de OlaClick. El restaurante y todos los datos son ficticios. ' +
        '<a href="../../index.html">Volver al portfolio</a></p></div></main>';
    }
  };

  OLA.acciones.recorrido = function (el) {
    var r = RECORRIDOS[Number(el.getAttribute("data-indice"))];
    S.escenario(r.esc); S.rol(r.rol);
    location.hash = r.ruta || "#/inicio";
  };
})();
