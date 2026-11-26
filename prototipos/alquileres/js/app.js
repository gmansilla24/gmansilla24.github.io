/* Prototipo "Alquileres" - nivel A del plan de testeo. Sin bundler: estado en memoria, rutas por hash, render por plantillas.
   Esta versión: Resultados (lista y mapa), encabezado y navegación, menú de cuenta, avisos temporales. Ficha y Mi lista, en sus archivos. */
(function () {
  "use strict";
  var P = window.DATOS.publicaciones;
  var ORDENES = [["recientes", "Más recientes"], ["menor", "Menor alquiler"], ["mayor", "Mayor alquiler"], ["datos", "Más datos informados"]];
  var PASO = 6;                                   // publicaciones que suma "Mostrar más"

  var E = {
    busqueda: { ciudad: "La Plata", lugar: 0, tipo: "Cualquiera", moneda: "ARS", max: 600000, amb: [] },
    estadoRes: null, fallaRes: false,             // estados de Resultados forzables: estadoRes = "cargando" | "error"; fallaRes hace que "Reintentar" vuelva a fallar
    buscado: false,                                // true cuando la persona ya hizo una búsqueda (o entró directo a Resultados): decide a dónde lleva "Buscar publicaciones"
    solo8: false, orden: "recientes", visibles: PASO,
    guardadas: { p01: true },                      // la primera tarjeta ya viene guardada, como en Figma
    descartadas: {},                               // Mi lista: publicaciones descartadas (salen de "guardadas" y conservan su nota)
    elegidas: {},                                  // Mi lista: hasta 3 elegidas para comparar
    condiciones: true,                             // hay condiciones guardadas: se muestran las píldoras de compatibilidad
    pinSel: null, ordenAbierto: false, cuentaAbierta: false, foco: null
  };

  /* ---------- utilidades ---------- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ico(n, extra) { return '<svg class="icono ' + (extra || "") + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function num(n) { return Number(n).toLocaleString("es-AR"); }
  function moneda(m, v) { return m === "USD" ? "USD " + num(v) : "$ " + num(v); }
  function precio(p) { return moneda(p.moneda, p.precio); }
  function precioMes(p) { return precio(p) + " / mes"; }   // tarjetas y ventana del pin: el alquiler dice que es mensual (Figma, 24/11)
  function ruta() { var h = (location.hash || "").replace(/^#\/?/, ""); return h.split("/"); }
  function $(s, r) { return (r || document).querySelector(s); }

  /* ---------- datos derivados ---------- */
  function visibles(sinFiltro) {
    var l = P.filter(function (p) {
      if (!p.disponible) return false;
      var b = E.busqueda;
      if (b.max && p.moneda === b.moneda && p.precio > b.max) return false;   // el tope no incluye expensas; las publicaciones en la otra moneda no se filtran (supuesto)
      if (b.tipo !== "Cualquiera" && tipoDe(p) !== b.tipo) return false;      // el tipo se deduce del título: los datos de prueba no lo traen
      if (b.amb && b.amb.length && b.amb.indexOf(String(Math.min(p.amb, 4))) < 0) return false;   // mismos valores que Mis condiciones: "4" = 4 o más
      if (!sinFiltro && E.solo8 && p.informados < 8) return false;
      return true;
    });
    var cmp = {
      recientes: function (a, b) { return a.dias - b.dias; },
      menor: function (a, b) { return (a.moneda === b.moneda ? 0 : a.moneda === "ARS" ? -1 : 1) || a.precio - b.precio; },   // las de USD van al final: no se convierten
      mayor: function (a, b) { return (a.moneda === b.moneda ? 0 : a.moneda === "ARS" ? -1 : 1) || b.precio - a.precio; },
      datos: function (a, b) { return b.informados - a.informados || a.dias - b.dias; }
    }[E.orden];
    return l.sort(cmp);
  }
  function tipoDe(p) { return /^Casa/i.test(p.titulo) ? "Casa" : /^PH\b/i.test(p.titulo) ? "PH" : "Departamento"; }
  function resumen() {
    var b = E.busqueda, t = [b.ciudad];
    if (b.tipo !== "Cualquiera") t.push(b.tipo);
    if (b.amb && b.amb.length) t.push(window.ALQ.cond.textoAmb(b.amb));
    if (b.max) t.push("Alquiler hasta " + (b.moneda === "USD" ? "USD " : "$\u00a0") + num(b.max));
    return t.join(" - ");
  }
  function hrefBuscar() { return E.buscado ? "#/resultados" : "#/buscar"; }   // "Buscar publicaciones": a Resultados si ya hay una búsqueda, si no a Búsqueda (decisión de Gastón, 25/11)
  function nuevaBusqueda(b) { E.buscado = true; E.busqueda = b; E.visibles = PASO; E.pinSel = null; E.orden = "recientes"; E.solo8 = false; }

  /* ---------- piezas ---------- */
  function indicador(n) {
    var s = ""; for (var i = 0; i < 10; i++) s += '<span class="indicador__seg' + (i < n ? " is-lleno" : "") + '"></span>';
    return '<div class="indicador"><div class="indicador__segmentos" aria-hidden="true">' + s + '</div><span class="indicador__texto">' + n + " de 10 datos informados</span></div>";
  }
  function etiquetas(p, max) {
    var s = p.faltan.slice(0, max).map(function (t) { return '<span class="etiqueta etiqueta--punteado">' + esc(t) + "</span>"; }).join("");
    if (p.faltan.length > max) s += '<span class="mas">+' + (p.faltan.length - max) + " más</span>";
    return s ? '<div class="tarjeta-res__falta"><span class="visually-hidden">No informa: ' + esc(p.faltan.join(", ")) + ".</span>" + s + "</div>" : "";
  }
  function compat(p) {
    if (!E.condiciones) return "";
    if (p.compat === "compatible") return '<div class="compat compat--compatible">' + ico("check") + "Parece compatible con lo que podés presentar</div>";
    if (p.compat === "podria") return '<div class="compat compat--podria">' + ico("aviso") + "Podría no encajar: pide garantía propietaria</div>";
    return '<div class="compat compat--incierto">La publicación no informa los requisitos</div>';
  }
  function compatCorta(p) { return p.compat === "compatible" ? "Parece compatible con lo que podés presentar" : p.compat === "podria" ? "Podría no encajar: pide garantía propietaria" : "La publicación no informa los requisitos"; }   // mismo texto que las tarjetas y que la ventana de pin de Figma
  function estrella(p, extra) {
    var g = !!E.guardadas[p.id];
    return '<div class="tarjeta-res__guardar"><button type="button" class="btn btn-texto btn-icono" data-accion="guardar" data-id="' + p.id + '" data-foco="g:' + p.id + (extra || "") + '" aria-pressed="' + g + '" aria-label="' + (g ? "Quitar de Mi lista" : "Guardar en Mi lista") + ": " + esc(p.titulo) + '">' + ico(g ? "estrella-llena" : "estrella") + "</button></div>";
  }
  function total(p) { return p.expensas != null && p.moneda === "ARS" ? '<span class="tarjeta-res__total">Total ' + moneda("ARS", p.precio + p.expensas) + " / mes</span>" : ""; }
  function expensasTxt(p) { return p.expensas == null ? "Expensas: no informado" : p.expensas === 0 ? "Sin expensas" : "Expensas $ " + num(p.expensas); }
  function direccion(p) { return p.dir ? esc(p.dir) : "Ubicación aproximada: " + esc(p.zona); }   // si no informa la dirección exacta, se dice que es aproximada
  function tarjeta(p) {
    return '<article class="tarjeta-res" data-id="' + p.id + '"><div class="tarjeta-res__foto" role="img" aria-label="Foto de la publicación">' + imgFoto(p) + '</div>' + estrella(p) +
      '<div class="tarjeta-res__contenido"><h3 class="tarjeta-res__titulo"><a href="#/ficha/' + p.id + '" class="stretched-link" data-foco="c:' + p.id + '">' + esc(p.titulo) + "</a></h3>" +
      '<p class="tarjeta-res__direccion">' + direccion(p) + "</p>" +
      '<p class="tarjeta-res__espec">' + p.amb + " amb - " + (p.m2 != null ? p.m2 + " m² - " : "") + p.banos + (p.banos > 1 ? " baños" : " baño") + "</p>" +
      '<p class="tarjeta-res__antiguedad">Publicada hace ' + p.dias + (p.dias === 1 ? " día" : " días") + "</p>" +
      '<div class="tarjeta-res__precio"><div class="tarjeta-res__precio-fila"><span class="tarjeta-res__precio-valor">' + precioMes(p) + '</span><span class="tarjeta-res__expensas">' + expensasTxt(p) + "</span></div>" + total(p) + "</div>" +
      indicador(p.informados) + etiquetas(p, 3) + compat(p) + "</div></article>";
  }
  function compacta(p) {
    var resal = E.pinSel === p.id ? " is-resaltada" : "";
    var exp = p.expensas == null ? "" : '<span>- Exp. ' + (p.expensas === 0 ? "$ 0" : "$ " + num(p.expensas)) + "</span>";
    return '<article class="tarjeta-compacta' + resal + '" data-id="' + p.id + '"><div class="tarjeta-res__foto" role="img" aria-label="Foto de la publicación">' + imgFoto(p) + '</div>' + estrella(p, ":m") +
      '<div class="tarjeta-res__contenido"><h3 class="tarjeta-res__titulo"><a href="#/ficha/' + p.id + '" class="stretched-link" data-foco="cm:' + p.id + '">' + esc(p.titulo) + "</a></h3><p class=\"tarjeta-res__direccion\">" + direccion(p) + "</p>" +
      '<div class="tarjeta-compacta__precio"><strong>' + precio(p) + "</strong>" + exp + "</div>" + indicador(p.informados) + etiquetas(p, 1) + "</article>";
  }
  function ventana(p) {
    return '<article class="ventana-pin" id="ventana" role="dialog" aria-label="' + esc(p.titulo) + '" data-id="' + p.id + '"><div class="tarjeta-res__foto" role="img" aria-label="Foto de la publicación">' + imgFoto(p) + '</div>' + estrella(p, ":v") +
      '<div class="ventana-pin__contenido"><h3 class="ventana-pin__titulo">' + esc(p.titulo) + '</h3><div class="ventana-pin__precio"><span class="ventana-pin__precio-valor">' + precioMes(p) + "</span>" +
      (p.expensas ? '<span class="ventana-pin__expensas">Expensas $ ' + num(p.expensas) + "</span>" : "") + "</div>" + indicador(p.informados) + etiquetas(p, 2) +
      (E.condiciones ? '<p class="ventana-pin__compat">' + compatCorta(p) + "</p>" : "") + '<a href="#/ficha/' + p.id + '" class="btn btn-primario w-100" data-foco="vf:' + p.id + '">Ver ficha</a></div></article>';
  }
  function casillaSolo8(sinAclaracion) {
    return '<div class="filtro-completitud"><label class="filtro-completitud__etiqueta"><span class="casilla"><input type="checkbox" class="casilla__input" data-accion="solo8" data-foco="solo8"' + (E.solo8 ? " checked" : "") +
      '><span class="casilla__caja">' + ico("check") + '</span></span>Solo con 8 datos o más informados</label>' + (sinAclaracion ? "" : '<p class="filtro-completitud__aclaracion">Cuenta los datos que la publicación informa. No verifica que sean ciertos.</p>') + "</div>";
  }
  function ordenar() {
    var abierto = E.ordenAbierto, actual = ORDENES.filter(function (o) { return o[0] === E.orden; })[0][1];
    var h = '<div class="ordenar"><button type="button" class="selector-orden" data-accion="ordenar" data-foco="ordenar" aria-haspopup="listbox" aria-expanded="' + abierto + '"><span>Ordenar: ' + actual.toLowerCase() + "</span>" + ico("chevron-abajo") + "</button>";
    if (abierto) {
      h += '<div class="panel-lista" role="listbox" aria-label="Ordenar por">' + ORDENES.map(function (o) {
        var sel = o[0] === E.orden;
        return '<button type="button" role="option" class="item-lista' + (sel ? " is-elegido" : "") + '" aria-selected="' + sel + '" data-accion="orden" data-orden="' + o[0] + '" data-foco="o:' + o[0] + '"><span class="item-lista__texto">' + o[1] + "</span>" + (sel ? ico("check") : "") + "</button>";
      }).join("") + "</div>";
    }
    return h + "</div>";
  }
  function segmentado(activa) {
    return '<div class="segmentado" role="radiogroup" aria-label="Vista de resultados"><input type="radio" class="btn-check" name="vista" id="v-lista" data-accion="vista" data-vista="lista"' + (activa === "lista" ? " checked" : "") + '><label class="segmento" for="v-lista" data-foco="v-lista">' + ico("check", "segmento__check") + 'Lista</label>' +
      '<input type="radio" class="btn-check" name="vista" id="v-mapa" data-accion="vista" data-vista="mapa"' + (activa === "mapa" ? " checked" : "") + '><label class="segmento" for="v-mapa" data-foco="v-mapa">' + ico("check", "segmento__check") + "Mapa</label></div>";
  }

  /* ---------- estructura general ---------- */
  function encabezado(rutaActual) {
    var ficha = rutaActual[0] === "ficha", vf = ficha ? window.ALQ.ficha.volver() : null;
    var cmp = rutaActual[0] === "comparar", lista = rutaActual[0] === "lista" || cmp || (ficha && /#\/(lista|comparar)/.test(vf.hash)), buscar = !lista && (rutaActual[0] === "resultados" || rutaActual[0] === "buscar" || ficha);
    var desk = '<header class="encabezado d-none d-md-block" data-modo="sobre-violeta"><div class="encabezado__fila"><a href="#/buscar" class="enlace-logo" data-foco="logo">Alquileres</a>' +
      '<nav class="encabezado__nav" aria-label="Principal"><a href="#/buscar" class="enlace-nav"' + (buscar ? ' aria-current="page"' : "") + ' data-foco="n-buscar"><span class="enlace-nav__texto">Buscar</span></a><a href="#/lista" class="enlace-nav"' + (lista ? ' aria-current="page"' : "") + ' data-foco="n-lista"><span class="enlace-nav__texto">Mi lista (' + Object.keys(E.guardadas).length + ')</span></a></nav>' +
      '<button type="button" class="btn btn-texto" data-accion="condiciones" data-foco="cond">Mis condiciones</button>' + avatar("av-d") + "</div></header>";
    var bus = rutaActual[0] === "buscar", edi = bus && rutaActual[1] === "editar";
    var mov = bus ? '<div class="barra-superior d-md-none" data-modo="sobre-violeta">' + (edi ? '<a class="btn btn-texto btn-icono" href="#/resultados" aria-label="Volver a Resultados" data-foco="volver-m">' + ico("volver") + "</a>" : "") + '<span class="barra-superior__titulo" aria-hidden="true">' + (edi ? "Editar búsqueda" : "Buscar alquiler") + '</span><button type="button" class="btn btn-texto" data-accion="condiciones" data-foco="cond-m">Mis condiciones</button></div>' : cmp ? '<div class="barra-superior d-md-none" data-modo="sobre-violeta"><a class="btn btn-texto btn-icono" href="#/lista" aria-label="Volver a Mi lista" data-foco="volver-m">' + ico("volver") + '</a><span class="barra-superior__titulo" aria-hidden="true">Comparar (' + window.ALQ.comparar.cantidad() + ')</span><button type="button" class="btn btn-texto" data-accion="condiciones" data-foco="cond-m">Mis condiciones</button></div>' : ficha ? '<div class="barra-superior d-md-none" data-modo="sobre-violeta"><a class="btn btn-texto btn-icono" href="' + vf.hash + '" aria-label="' + vf.texto + '" data-foco="volver-m">' + ico("volver") + '</a><span class="barra-superior__titulo" aria-hidden="true">Ficha</span><button type="button" class="btn btn-texto" data-accion="condiciones" data-foco="cond-m">Mis condiciones</button></div>' :
      '<div class="barra-superior d-md-none" data-modo="sobre-violeta"><span class="barra-superior__titulo" aria-hidden="true">' + (lista ? "Mi lista (" + Object.keys(E.guardadas).length + ")" : "Resultados") + '</span><button type="button" class="btn btn-texto" data-accion="condiciones" data-foco="cond-m">Mis condiciones</button>' + (lista ? "" : avatar("av-m")) + "</div>";
    return desk + mov;
  }
  function avatar(k) { return '<button type="button" class="avatar" data-accion="cuenta" data-foco="' + k + '" aria-haspopup="menu" aria-expanded="' + E.cuentaAbierta + '" aria-label="Menú de tu cuenta">G</button>'; }
  function cuenta() {
    if (!E.cuentaAbierta) return "";
    return '<div class="velo velo--cuenta" data-accion="cerrar-cuenta"></div><div class="cuenta"><div class="menu-avatar" role="menu" aria-label="Cuenta"><div class="menu-avatar__encabezado"><span class="menu-avatar__nombre">Gastón</span><span class="menu-avatar__correo">gaston@correo.com</span></div><hr class="menu-avatar__sep">' +
      '<button type="button" role="menuitem" class="item-lista" data-accion="condiciones" data-foco="mi-cond">Mis condiciones</button><a role="menuitem" href="#/lista" class="item-lista" data-accion="cerrar-cuenta" data-foco="mi-lista">Mi lista</a><button type="button" role="menuitem" class="item-lista" data-accion="salir" data-foco="mi-salir">Cerrar sesión</button></div></div>';
  }
  function pestanas(r) {
    if (r[0] === "ficha") return window.ALQ.ficha.barraFija(r[1]);
    if (r[0] === "comparar") return "";
    var l = r[0] === "lista";
    return (l ? window.ALQ.lista.barra() : "") + '<nav class="pestanas-fijas pestanas-fijas--pie d-md-none" aria-label="Secciones"><a href="#/buscar" class="pestana"' + (!l ? ' aria-current="page"' : "") + ' data-foco="p-buscar">Buscar</a><a href="#/lista" class="pestana"' + (l ? ' aria-current="page"' : "") + ' data-foco="p-lista">Mi lista (' + Object.keys(E.guardadas).length + ")</a></nav>";
  }

  /* ---------- pantallas ---------- */
  function barraBusqueda(vista) {
    return '<div class="barra-busqueda' + (vista === "mapa" ? " barra-busqueda--mapa" : "") + '"><div class="fila-pagina barra-busqueda__fila"><div class="barra-busqueda__resumen"><h1 class="resumen-busqueda" tabindex="-1" id="titulo">' + esc(resumen()) + '</h1><button type="button" class="btn btn-texto" data-accion="editar" data-foco="editar">Editar búsqueda</button></div>' + segmentado(vista) + "</div></div>";
  }
  // Estados de Resultados (Figma RES-07 a RES-10). El contenedor es el mismo del estado vacío de Mi lista, con el ícono y las acciones de cada caso.
  // Fotos: el conjunto de imágenes está en img/fotos/NN.webp y su cantidad en js/fotos.js (window.ALQ_FOTOS; 0 = sin fotos, queda el gris).
  // Cada publicación toma una foto del conjunto según su número; k desplaza la elección (galería de la ficha).
  function imgFoto(p, k) {
    var n = window.ALQ_FOTOS || 0; if (!n) return "";
    var i = (Number(p.id.slice(1)) - 1 + (k || 0)) % n + 1;
    return '<img src="img/fotos/' + (i < 10 ? "0" : "") + i + '.webp" alt="" loading="lazy" decoding="async">';
  }
  // Duración del esqueleto al tocar "Reintentar" (Resultados y Ficha). 2 s: menos de ~1 s el esqueleto parpadea sin llegar a leerse.
  var TCARGA = 2000;
  function estadoRes(tipo, titulo, texto, boton) {
    return '<section class="estado-vacio estado-res" aria-labelledby="t-res-estado">' + (tipo === "error" ? '<span class="estado-vacio__icono estado-vacio__icono--error" aria-hidden="true">' + ico("error") + "</span>" : "") +
      '<h2 class="estado-vacio__titulo" id="t-res-estado">' + titulo + '</h2><p class="estado-vacio__texto">' + texto + "</p>" +
      '<button type="button" class="btn btn-primario" data-accion="' + boton[0] + '" data-foco="' + boton[0] + '-estado">' + boton[1] + "</button></section>";
  }
  function esqueletos() {
    var h = ""; for (var i = 0; i < 6; i++) h += '<div class="esqueleto"><div class="esqueleto__foto"></div><div class="esqueleto__texto"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
    return '<div class="grilla-res grilla-res--cargando" aria-hidden="true">' + h + "</div>";
  }
  function pantallaLista(vista) {
    var l = visibles(), total = visibles(true).length, mostrar = l.slice(0, E.visibles), est = E.estadoRes, cant, cuerpo;
    if (est === "cargando") { cant = "Buscando publicaciones..."; cuerpo = esqueletos(); }
    else if (est === "error") { cant = "No se pudieron cargar las publicaciones"; cuerpo = estadoRes("error", "No pudimos cargar los resultados", "Revisá tu conexión y volvé a intentar. La búsqueda y los filtros siguen como los dejaste.", ["reintentar", "Reintentar"]); }
    else if (!l.length && E.solo8 && total) {
      cant = "0 de " + total + (total === 1 ? " publicación" : " publicaciones");
      cuerpo = estadoRes("vacio", "Ninguna publicación tiene 8 o más datos informados", "Hay " + total + (total === 1 ? " publicación en esta búsqueda. Si sacás el filtro, la ves con lo que no informa." : " publicaciones en esta búsqueda. Si sacás el filtro, las ves con lo que no informan."), ["quitar-filtro", "Quitar el filtro"]);
    }
    else if (!l.length) { cant = "0 publicaciones"; cuerpo = estadoRes("vacio", "No encontramos publicaciones con esta búsqueda", "Probá con un alquiler máximo más alto, otra zona, otro tipo de inmueble u otra cantidad de ambientes.", ["editar", "Editar búsqueda"]); }
    else {
      cant = l.length + (l.length === 1 ? " publicación" : " publicaciones");
      cuerpo = '<div class="grilla-res">' + mostrar.map(tarjeta).join("") + "</div>";
      if (l.length > mostrar.length) cuerpo += '<div class="mostrar-mas"><span class="mostrar-mas__texto">Mostrando ' + mostrar.length + " de " + l.length + '</span><button type="button" class="btn btn-secundario" data-accion="mas" data-foco="mas">Mostrar más</button></div>';
    }
    return barraBusqueda(vista || "lista") + '<div class="filtros"><div class="fila-pagina filtros__fila">' + casillaSolo8() + ordenar() + "</div></div>" +
      '<div class="fila-pagina"><p class="cantidad" role="status">' + cant + "</p>" + cuerpo + "</div>";
  }
  function pantallaMapa() {
    var l = visibles().filter(function (p) { return p.pin; });                    // el mapa es fijo: solo hay pines para las 6 primeras
    var h = barraBusqueda("mapa");
    var pines = l.map(function (p) {
      var sel = E.pinSel === p.id;
      return '<button type="button" class="pin mapa__pin' + (sel ? " is-seleccionado" : "") + '" style="--dx:' + p.pin.d[0] + ";--dy:" + p.pin.d[1] + ";--mx:" + p.pin.m[0] + ";--my:" + p.pin.m[1] + '" data-accion="pin" data-id="' + p.id + '" data-foco="pin:' + p.id + '" aria-pressed="' + sel + '" aria-label="' + esc(p.titulo) + ", " + precio(p) + '">' + precio(p) + "</button>";
    }).join("");
    var sel = l.filter(function (p) { return p.id === E.pinSel; })[0];
    h += '<div class="d-md-none filtro-mapa-movil"><div class="filtros__fila">' + casillaSolo8(true) + "</div></div>";
    h += '<div class="cuerpo-mapa"><section class="mapa-lista d-none d-md-flex" aria-label="Publicaciones de la zona"><p class="mapa-lista__cantidad" role="status">' + l.length + (l.length === 1 ? " publicación en esta zona del mapa" : " publicaciones en esta zona del mapa") + '</p><div class="mapa-lista__filtros">' + casillaSolo8(true) + ordenar() + "</div>" +
      '<div class="mapa-lista__tarjetas">' + l.map(compacta).join("") + '</div><p class="mapa-lista__aclaracion">Mover el mapa actualiza la lista. Tocar un pin resalta su tarjeta.</p></section>' +
      '<div class="mapa" id="mapa" data-accion="mapa"><div class="mapa__etiqueta" aria-hidden="true"></div>' + zoom() + pines + (sel ? ventana(sel) : "") + "</div></div>";
    return h;
  }
  function zoom() { return '<div class="zoom mapa__zoom" role="group" aria-label="Zoom del mapa"><button type="button" class="zoom__btn" aria-label="Acercar" data-accion="zoom">' + ico("mas") + '</button><button type="button" class="zoom__btn" aria-label="Alejar" data-accion="zoom">' + ico("menos") + "</button></div>"; }
  function pantallaProvisoria(t) { return '<div class="fila-pagina pantalla-provisoria"><h1 class="t-titulo-pantalla" tabindex="-1" id="titulo">' + esc(t) + '</h1><p class="t-cuerpo">Esta pantalla todavía no está armada en el prototipo.</p><a class="btn btn-secundario" href="#/resultados" data-foco="volver">Volver a Resultados</a></div>'; }

  /* ---------- render ---------- */
  var elApp = null, elHeader = null, elTabs = null, elCuenta = null;
  function render() {
    var r = ruta();
    var activo = document.activeElement, clave = activo && activo.getAttribute ? activo.getAttribute("data-foco") : null;
    var foco = E.foco || clave; E.foco = null;
    var sy = window.scrollY, cuerpo;
    if (r[0] === "resultados") E.buscado = true;   // el atajo de desarrollo #/resultados cuenta como búsqueda hecha
    if (r[0] === "resultados") cuerpo = r[1] === "mapa" ? (E.estadoRes || !visibles().length ? pantallaLista("mapa") : pantallaMapa()) : pantallaLista();
    else if (r[0] === "buscar") cuerpo = window.ALQ.busqueda.pantalla(r[1] === "editar" ? "editar" : "nueva");
    else if (r[0] === "lista") cuerpo = window.ALQ.lista.pantalla();
    else if (r[0] === "comparar") cuerpo = window.ALQ.comparar.pantalla();
    else if (r[0] === "ficha") cuerpo = window.ALQ.ficha.pantalla(r[1]);
    else if (r[0] === "probar") cuerpo = window.ALQ.probar.pantalla();
    else cuerpo = pantallaProvisoria("Alquileres");
    elHeader.innerHTML = encabezado(r); elApp.innerHTML = cuerpo; elTabs.innerHTML = pestanas(r); var antes = { cuenta: !!elCuenta.querySelector(".velo--cuenta"), dialogo: !!elCuenta.querySelector(".velo--dialogo") }, viejas = elCuenta.cloneNode(true);
    elCuenta.innerHTML = cuenta() + (r[0] === "ficha" || r[0] === "comparar" ? window.ALQ.ficha.dialogo() : "");
    ["cuenta", "dialogo"].forEach(function (k) {
      var hay = !!elCuenta.querySelector(".velo--" + k);
      if (hay && !antes[k]) entrada(parDe(elCuenta, k));
      else if (!hay && antes[k] && !E.sinSalida) salida(parDe(viejas, k));
    });
    E.sinSalida = false; document.body.setAttribute("data-pantalla", r[0] || "");
    if (window.ALQ.ficha) window.ALQ.ficha.alRender();
    if (window.ALQ.lista) window.ALQ.lista.alRender(r[0]);
    if (window.ALQ.comparar) window.ALQ.comparar.alRender();
    if (foco) { var n = document.querySelector('[data-foco="' + foco + '"]'); if (n) { n.focus({ preventScroll: true }); } }
    window.scrollTo({ top: sy, left: 0, behavior: "instant" });
    if (E.verFoco) { E.verFoco = false; var af = document.activeElement; if (af && af !== document.body && af.scrollIntoView) af.scrollIntoView({ block: "nearest", behavior: "instant" }); }   // el foco pasó a otra tarjeta: que se vea
    ubicarVentana();
  }
  function ubicarVentana() {                         // desktop: la ventana va a la derecha del pin (o a la izquierda si no entra), sin salirse del mapa; si tapa otros pines, se acepta (decisión de Gastón, 24/11)
    var v = $("#ventana"), m = $("#mapa"); if (!v || !m || window.innerWidth < 768) { if (v) { v.style.left = v.style.top = ""; } return; }
    var pin = $('[data-accion="pin"][aria-pressed="true"]'); if (!pin) return;
    var mr = m.getBoundingClientRect(), pr = pin.getBoundingClientRect(), vw = v.offsetWidth, vh = v.offsetHeight;
    var x = pr.right - mr.left + 24; if (x + vw > mr.width - 8) x = pr.left - mr.left - vw - 24;
    var y = pr.top - mr.top + pr.height / 2 - vh / 2; y = Math.max(8, Math.min(y, mr.height - vh - 40));   // 40 px abajo: reserva para el logo/atribución del mapa de Google (no se puede tapar)
    v.style.left = Math.max(8, x) + "px"; v.style.top = y + "px";
  }

  /* ---------- movimiento de las ventanas (ver scss/_movimiento.scss) ---------- */
  function sinMovimiento() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
  function entrada(nodos) { if (sinMovimiento()) return; nodos.forEach(function (n) { if (n) { n.classList.add("capa-entra"); n.addEventListener("animationend", function () { n.classList.remove("capa-entra"); }, { once: true }); } }); }
  // Copia de lo que se está yendo: se anima y se descarta. No toma foco ni clics y no se anuncia.
  function salida(nodos) {
    if (sinMovimiento() || !nodos.length) return;
    var g = document.createElement("div"); g.className = "capa-sale"; g.setAttribute("aria-hidden", "true"); g.setAttribute("inert", "");
    var desp = nodos.map(function (n) { var c = n.querySelector(".panel-cond__cuerpo, .dialogo__cuerpo"); return c ? [c, c.scrollTop] : null; });
    nodos.forEach(function (n) { g.appendChild(n); });
    [].forEach.call(g.querySelectorAll("[id]"), function (n) { n.removeAttribute("id"); });
    [].forEach.call(g.querySelectorAll("[data-foco]"), function (n) { n.removeAttribute("data-foco"); });
    document.body.appendChild(g);
    desp.forEach(function (d) { if (d) d[0].scrollTop = d[1]; });
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 260);
  }
  function parDe(raiz, tipo) { var v = raiz.querySelector(".velo--" + tipo); return v ? [v, v.nextElementSibling] : []; }

  /* ---------- avisos temporales ---------- */
  var tAviso = null;
  function cerrarAviso() { clearTimeout(tAviso); var c = $("#avisos"); if (c) c.innerHTML = ""; E.avisoFn = null; E.avisoSinVencer = false; E.avisoDe = null; }
  // opciones: { alHacer: función que corre al tocar la acción, sinVencer: true = no tiene temporizador (Quitar con Deshacer, WCAG 2.2.1) }
  // Todo lo que el prototipo no implementa avisa con la misma frase (Gastón, 25/11): "<Qué> no forma parte del alcance del prototipo."
  function fueraDeAlcance(que) { aviso(que + " no forma parte del alcance del prototipo."); }
  function aviso(texto, accion, opc) {
    var cont = $("#avisos"), o = opc || {}; clearTimeout(tAviso);
    E.avisoFn = o.alHacer || null; E.avisoSinVencer = !!o.sinVencer; E.avisoDe = null;
    cont.innerHTML = '<div class="aviso-temporal' + (accion ? " aviso-temporal--accion" : "") + '" role="status"><span class="aviso-temporal__texto">' + esc(texto) + "</span>" + (accion ? '<button type="button" class="btn btn-sobre-oscuro" data-accion="aviso" data-foco="aviso-accion">' + esc(accion.texto) + "</button>" : "") + "</div>";
    if (o.sinVencer) return;
    var nodo = cont.firstChild, ms = o.ms || (accion ? 8000 : 5000), restante = ms;   // 5 s solo texto, 8 s con Deshacer que vence (25/11, Gastón); con hover o foco se pausa y al salir se reinicia
    function arrancar() { tAviso = setTimeout(function () { cerrarAviso(); }, restante); }
    function pausar() { clearTimeout(tAviso); }
    nodo.addEventListener("mouseenter", pausar); nodo.addEventListener("focusin", pausar);
    nodo.addEventListener("mouseleave", function () { restante = ms; arrancar(); }); nodo.addEventListener("focusout", function () { restante = ms; arrancar(); });
    arrancar();
  }

  /* ---------- gestos que el prototipo no responde (25/11, Gastón) ---------- */
  // El mapa es una captura fija: si alguien lo arrastra, lo pellizca o usa la rueda, se avisa en vez de quedar en silencio (el silencio se lee como un error del diseño).
  // No pisa un aviso con acción (ej. "Deshacer"). Máximo uno cada 4 s.
  var inicioMapa = null, ultimoAvisoMapa = 0;
  function avisarMapa() {
    var t = Date.now(); if (t - ultimoAvisoMapa < 4000 || E.avisoFn) return;
    ultimoAvisoMapa = t; aviso("El mapa no se mueve en el prototipo.");
  }
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest ? e.target : null;
    inicioMapa = el && el.closest("#mapa") && !el.closest("button, .mapa__pin, #ventana") ? { x: e.clientX, y: e.clientY } : null;
  });
  document.addEventListener("pointermove", function (e) {
    if (inicioMapa && Math.abs(e.clientX - inicioMapa.x) + Math.abs(e.clientY - inicioMapa.y) > 10) { inicioMapa = null; avisarMapa(); }
  });
  ["pointerup", "pointercancel"].forEach(function (ev) { document.addEventListener(ev, function () { inicioMapa = null; }); });
  document.addEventListener("wheel", function (e) {
    var el = e.target.closest ? e.target : null;
    if (el && el.closest("#mapa") && !el.closest("#ventana")) avisarMapa();
  }, { passive: true });

  /* ---------- eventos ---------- */
  function cerrarMenus() { var cambio = E.ordenAbierto || E.cuentaAbierta; E.ordenAbierto = false; E.cuentaAbierta = false; return cambio; }
  function restablecer() { E.visibles = PASO; }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-accion]"), a = t && t.getAttribute("data-accion");
    if (E.ordenAbierto && a !== "ordenar" && a !== "orden") { E.ordenAbierto = false; render(); if (!t) return; }
    if (!a) return;
    if (a === "guardar") { var id = t.getAttribute("data-id"); if (E.guardadas[id]) delete E.guardadas[id]; else { E.guardadas[id] = true; delete E.descartadas[id]; } E.foco = t.getAttribute("data-foco"); render(); }
    else if (a === "ordenar") { E.ordenAbierto = !E.ordenAbierto; E.foco = E.ordenAbierto ? "o:" + E.orden : "ordenar"; render(); }
    else if (a === "orden") { E.orden = t.getAttribute("data-orden"); E.ordenAbierto = false; restablecer(); E.foco = "ordenar"; render(); }
    else if (a === "mas") { var antes = E.visibles; E.visibles += PASO; var l = visibles(); E.foco = l[antes] ? "c:" + l[antes].id : null; render(); }
    else if (a === "pin") { var pid = t.getAttribute("data-id"); E.pinSel = E.pinSel === pid ? null : pid; E.foco = "pin:" + pid; render(); var c = $('.tarjeta-compacta[data-id="' + E.pinSel + '"]'); if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest" }); }
    else if (a === "mapa") { if (e.target === t || e.target.classList.contains("mapa__etiqueta")) { if (E.pinSel) { E.pinSel = null; render(); } } }
    else if (a === "cuenta") { E.cuentaAbierta = !E.cuentaAbierta; E.foco = E.cuentaAbierta ? "mi-cond" : (t.getAttribute("data-foco")); render(); }
    else if (a === "cerrar-cuenta") { var q = E.cuentaAbierta; E.cuentaAbierta = false; if (q) { render(); } }
    else if (a === "condiciones") { E.cuentaAbierta = false; E.sinSalida = true; var opener = t.getAttribute("data-foco"); render(); window.ALQ.cond.abrir(opener); }
    else if (a === "editar") { location.hash = "#/buscar/editar"; }
    else if (a === "salir") { E.cuentaAbierta = false; render(); fueraDeAlcance("Cerrar sesión"); }
    else if (a === "reintentar") { E.estadoRes = "cargando"; E.foco = "titulo"; render(); setTimeout(function () { E.estadoRes = E.fallaRes ? "error" : null; E.foco = E.fallaRes ? "reintentar-estado" : "titulo"; render(); }, TCARGA); }
    else if (a === "quitar-filtro") { E.solo8 = false; E.visibles = PASO; E.foco = "solo8"; render(); }
    else if (a === "zoom") { fueraDeAlcance("El zoom del mapa"); }
    else if (a === "aviso") { var fn = E.avisoFn; cerrarAviso(); if (fn) fn(); }
  });
  document.addEventListener("change", function (e) {
    var t = e.target, a = t.getAttribute && t.getAttribute("data-accion");
    if (a === "solo8") { E.solo8 = t.checked; restablecer(); E.pinSel = null; E.foco = "solo8"; render(); }
    else if (a === "vista") { E.foco = "v-" + t.getAttribute("data-vista"); E.pinSel = null; location.hash = "#/resultados" + (t.getAttribute("data-vista") === "mapa" ? "/mapa" : ""); }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (E.ordenAbierto) { E.ordenAbierto = false; E.foco = "ordenar"; render(); e.preventDefault(); }
      else if (E.cuentaAbierta) { E.cuentaAbierta = false; E.foco = ruta()[0] ? (window.innerWidth >= 768 ? "av-d" : "av-m") : null; render(); e.preventDefault(); }
      else if (E.pinSel) { var id = E.pinSel; E.pinSel = null; E.foco = "pin:" + id; render(); e.preventDefault(); }
      return;
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && E.ordenAbierto) {      // flechas: mueven la opción activa del menú de Ordenar
      var ops = Array.prototype.slice.call(document.querySelectorAll('[role="option"][data-orden]')), i = ops.indexOf(document.activeElement);
      if (i < 0 && e.target.getAttribute("data-accion") === "ordenar") i = -1;
      var j = e.key === "ArrowDown" ? Math.min(ops.length - 1, i + 1) : Math.max(0, i - 1); if (ops[j]) ops[j].focus(); e.preventDefault();
    }
    if ((e.key === "ArrowDown") && !E.ordenAbierto && e.target.getAttribute && e.target.getAttribute("data-accion") === "ordenar") { E.ordenAbierto = true; E.foco = "o:" + E.orden; render(); e.preventDefault(); }
  });
  window.addEventListener("hashchange", function () {
    E.pinSel = null; E.ordenAbierto = false; E.cuentaAbierta = false; E.contactar = null; E.foco = null;
    if (window.ALQ.lista) window.ALQ.lista.alRuta(ruta());
    if (window.ALQ.comparar) window.ALQ.comparar.alRuta(ruta());
    render();
    var rt = E.retorno;
    if (rt && location.hash === rt.hash) {                       // volver desde la ficha: mismo scroll y foco en la tarjeta que se abrió
      E.retorno = null; window.scrollTo({ top: rt.y, left: 0, behavior: "instant" });
      var n = rt.foco && document.querySelector('[data-foco="' + rt.foco + '"]'), t0 = n || $("#titulo");
      if (t0) t0.focus({ preventScroll: true });
      return;
    }
    var fl = E.focoLlegada && document.querySelector('[data-foco="' + E.focoLlegada + '"]'); E.focoLlegada = null;      // una acción puede pedir el foco en otro elemento al llegar (Descartar y su Deshacer)
    var t = fl || $("#titulo"); if (t) t.focus({ preventScroll: true }); window.scrollTo({ top: 0, left: 0, behavior: "instant" });   // sin animación: cambiar de pantalla no es un scroll
  });
  window.addEventListener("resize", ubicarVentana);

  window.ALQ = { TCARGA: TCARGA, imgFoto: imgFoto, fueraDeAlcance: fueraDeAlcance, hrefBuscar: hrefBuscar, direccion: direccion, E: E, P: P, esc: esc, ico: ico, num: num, moneda: moneda, precio: precio, precioMes: precioMes, indicador: indicador, etiquetas: etiquetas, compat: compat, expensasTxt: expensasTxt, total: total, render: render, aviso: aviso, cerrarAviso: cerrarAviso, entrada: entrada, salida: salida, nuevaBusqueda: nuevaBusqueda };

  var qr = /[?&]res=([a-z]+)/.exec(location.search);                // ?res=cargando | error | falla (error que se repite al reintentar): para mostrar estos estados sin esperar
  if (qr) { if (qr[1] === "falla") { E.fallaRes = true; E.estadoRes = "error"; } else if (qr[1] === "cargando" || qr[1] === "error") E.estadoRes = qr[1]; }
  window.ALQ.estadoRes = function (v, falla) { E.estadoRes = v || null; E.fallaRes = !!falla; render(); };

  document.addEventListener("DOMContentLoaded", function () {
    elHeader = $("#encabezado"); elApp = $("#principal"); elTabs = $("#pestanas"); elCuenta = $("#cuenta-capa");
    if (!location.hash) location.replace("#/buscar");
    render();
  });
})();
