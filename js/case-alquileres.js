/* Caso Alquileres: posición inicial de las capturas con scroll y de los iframes del prototipo. */
(function () {
  'use strict';

  /* Capturas largas (antes): arrancan en la zona que se compara. */
  [].slice.call(document.querySelectorAll('.alq-scroll[data-start]')).forEach(function (box) {
    var img = box.querySelector('img');
    var start = box.getAttribute('data-start');
    function place() {
      if (!img) return;
      box.scrollTop = start === 'end' ? box.scrollHeight : Math.round(Number(start) * img.clientHeight);
    }
    if (img && img.complete) place(); else if (img) img.addEventListener('load', place);
    window.addEventListener('resize', place);
  });

  /* Iframes del prototipo (mismo origen): bajan hasta el elemento que muestra el cambio. */
  [].slice.call(document.querySelectorAll('iframe[data-scroll-sel]')).forEach(function (f) {
    var sel = f.getAttribute('data-scroll-sel');
    var off = Number(f.getAttribute('data-scroll-off')) || 0;
    function go() {
      try {
        var d = f.contentDocument, w = f.contentWindow;
        var el = null;
        [].slice.call(d ? d.querySelectorAll(sel) : []).some(function (c) {
          if (c.offsetParent !== null) { el = c; return true; }
          return false;
        });
        if (!el) return;
        w.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + w.scrollY - off));
      } catch (err) { /* sin acceso al documento: queda arriba */ }
    }
    f.addEventListener('load', function () { go(); setTimeout(go, 400); setTimeout(go, 1000); });
  });
})();
