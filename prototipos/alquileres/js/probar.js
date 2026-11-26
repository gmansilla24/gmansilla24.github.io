/* Herramienta "Probar estados" (solo para quien modera el test): #/probar. No está enlazada desde ninguna pantalla del prototipo.
   Cada botón deja el prototipo en un estado concreto y va a la pantalla donde se ve. "Estado normal" apaga lo forzado y vuelve a la búsqueda de arranque, sin filtro (no toca Mi lista: eso se cambia con sus botones, o con "Reiniciar el prototipo"). */
(function () {
  "use strict";
  var A = window.ALQ, E = A.E, esc = A.esc;
  function normal() {
    E.estadoRes = null; E.fallaRes = false; E.estadoFic = null; E.fallaFic = false; E.fallaNota = false;
    if (A.cond) A.cond.falla(false);
    A.nuevaBusqueda({ ciudad: "La Plata", lugar: 0, tipo: "Cualquiera", amb: [], moneda: "ARS", max: 600000 });   // vuelve la búsqueda de arranque y se saca el filtro
  }
  function buscarCon(b, solo8) { A.nuevaBusqueda({ ciudad: "La Plata", lugar: 0, tipo: "Cualquiera", amb: [], moneda: "ARS", max: 0 }); Object.keys(b).forEach(function (k) { E.busqueda[k] = b[k]; }); E.solo8 = !!solo8; }
  // [grupo, [[clave, texto, ayuda]]]
  var GRUPOS = [
    ["Resultados", [
      ["res-cargando", "Cargando", "Se queda cargando hasta que apliques \"Estado normal\"."],
      ["res-error", "Error al cargar", "\"Reintentar\" carga bien."],
      ["res-falla", "Error que se repite", "\"Reintentar\" vuelve a fallar."],
      ["res-sin-busqueda", "Sin resultados por la búsqueda", "Búsqueda con 4 o más ambientes."],
      ["res-sin-filtro", "Sin resultados por el filtro", "PH con \"Solo con 8 datos o más\" marcado."]
    ]],
    ["Ficha", [
      ["fic-cargando", "Cargando", "Se queda cargando hasta que apliques \"Estado normal\"."],
      ["fic-error", "Error al cargar", "\"Reintentar\" carga bien."],
      ["fic-falla", "Error que se repite", "\"Reintentar\" vuelve a fallar."],
      ["fic-baja", "Publicación no disponible", "Deja la lista de T5 (tres guardadas, una no disponible) y abre esa ficha."]
    ]],
    ["Mi lista", [
      ["lis-t5", "T5: tres guardadas, una no disponible", ""],
      ["lis-completo", "Completa: cinco guardadas, una descartada, tres elegidas", ""],
      ["lis-una", "Una guardada y una descartada", ""],
      ["lis-vacia", "Vacía", ""]
    ]],
    ["Errores de red al guardar", [
      ["cond-falla", "Mis condiciones: falla el guardado", "Se apaga con \"Estado normal\"."],
      ["nota-falla", "Nota privada: falla el guardado", "Se apaga con \"Estado normal\"."]
    ]]
  ];
  var ACC = {
    "res-cargando": function () { E.estadoRes = "cargando"; return "#/resultados"; },
    "res-error": function () { E.estadoRes = "error"; return "#/resultados"; },
    "res-falla": function () { E.estadoRes = "error"; E.fallaRes = true; return "#/resultados"; },
    "res-sin-busqueda": function () { buscarCon({ amb: ["4"] }); return "#/resultados"; },
    "res-sin-filtro": function () { buscarCon({ tipo: "PH" }, true); return "#/resultados"; },
    "fic-cargando": function () { E.estadoFic = "cargando"; return "#/ficha/p02"; },
    "fic-error": function () { E.estadoFic = "error"; return "#/ficha/p02"; },
    "fic-falla": function () { E.estadoFic = "error"; E.fallaFic = true; return "#/ficha/p02"; },
    "fic-baja": function () { A.lista.escenario("t5"); return "#/ficha/p03"; },
    "lis-t5": function () { A.lista.escenario("t5"); return "#/lista"; },
    "lis-completo": function () { A.lista.escenario("completo"); return "#/lista"; },
    "lis-una": function () { A.lista.escenario("una"); return "#/lista"; },
    "lis-vacia": function () { A.lista.escenario("vacia"); return "#/lista"; },
    "cond-falla": function () { A.cond.falla(true); return "#/resultados"; },
    "nota-falla": function () { E.fallaNota = true; return "#/ficha/p02"; }
  };
  function pantalla() {
    var h = '<div class="fila-pagina probar"><h1 class="t-titulo-pantalla" id="titulo" tabindex="-1">Probar estados</h1>' +
      '<p class="probar__intro">Solo para quien modera. Cada botón deja el prototipo en ese estado y abre la pantalla donde se ve. Esta pantalla no está enlazada desde el prototipo.</p>' +
      '<div class="probar__normal"><button type="button" class="btn btn-primario" data-accion="probar" data-que="normal" data-foco="probar-normal">Estado normal</button>' +
      '<button type="button" class="btn btn-secundario" data-accion="probar" data-que="reiniciar" data-foco="probar-reiniciar">Reiniciar el prototipo</button></div>';
    GRUPOS.forEach(function (g) {
      h += '<section class="probar__grupo" aria-labelledby="pg-' + esc(g[0]) + '"><h2 class="probar__h2" id="pg-' + esc(g[0]) + '">' + esc(g[0]) + "</h2><ul class=\"probar__lista\">";
      g[1].forEach(function (b) {
        h += '<li><button type="button" class="btn btn-secundario" data-accion="probar" data-que="' + b[0] + '" data-foco="probar-' + b[0] + '">' + esc(b[1]) + "</button>" + (b[2] ? '<span class="probar__ayuda">' + esc(b[2]) + "</span>" : "") + "</li>";
      });
      h += "</ul></section>";
    });
    return h + "</div>";
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest('[data-accion="probar"]'); if (!t) return;
    var q = t.getAttribute("data-que");
    if (q === "reiniciar") { location.replace(location.pathname + "#/buscar"); location.reload(); return; }
    normal();
    if (q === "normal") { A.render(); A.aviso("Estado normal: se apagó lo forzado y volvió la búsqueda de arranque."); return; }
    var hash = ACC[q](); if (location.hash === hash) A.render(); else location.hash = hash;
  });
  A.probar = { pantalla: pantalla };
})();
