/* Sprite de íconos del sistema (Figma: componente "Ícono", cuadrícula de 24, trazo 1,5, extremos redondeados).
   Uso: <svg class="icono" aria-hidden="true"><use href="#i-check"/></svg>
   Las rutas de aviso y estrella-llena son aproximaciones simplificadas de los vectores de Figma. */
(function () {
  var P = {
    "cerrar": '<path d="M18 6 6 18M6 6l12 12"/>',
    "chevron-izquierda": '<path d="M15 6l-6 6 6 6"/>',
    "chevron-derecha": '<path d="M9 6l6 6-6 6"/>',
    "chevron-arriba": '<path d="M6 15l6-6 6 6"/>',
    "chevron-abajo": '<path d="M6 9l6 6 6-6"/>',
    "check": '<path d="M5 12l5 5L20 7"/>',
    "mas": '<path d="M12 5v14M5 12h14"/>',
    "menos": '<path d="M5 12h14"/>',
    "menu": '<path d="M4 6h16M4 12h16M4 18h16"/>',
    "volver": '<path d="M5 12h14M5 12l4 4M5 12l4-4"/>',
    "estrella": '<path d="M12 17.75 5.83 21l1.18-6.88-5-4.87 6.9-1 3.08-6.25 3.09 6.25 6.9 1-5 4.87L18.16 21z"/>',
    "estrella-llena": '<path fill="currentColor" d="M12 17.75 5.83 21l1.18-6.88-5-4.87 6.9-1 3.08-6.25 3.09 6.25 6.9 1-5 4.87L18.16 21z"/>',
    "info": '<circle cx="12" cy="12" r="9"/><path d="M12 9h.01M11 12h1v4h1"/>',
    "error": '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>',
    "buscar": '<path d="M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M21 21l-6-6"/>',
    "aviso": '<path d="M10.7 3.9 2.4 18.2A1.5 1.5 0 0 0 3.7 20.4h16.6a1.5 1.5 0 0 0 1.3-2.2L13.3 3.9a1.5 1.5 0 0 0-2.6 0z"/><path d="M12 9v4M12 16h.01"/>'
  };
  var s = '<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true" focusable="false">';
  Object.keys(P).forEach(function (k) {
    s += '<symbol id="i-' + k + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + P[k] + '</symbol>';
  });
  s += '</svg>';
  function poner() { document.body.insertAdjacentHTML("afterbegin", s); }
  if (document.body) poner(); else document.addEventListener("DOMContentLoaded", poner);
})();
