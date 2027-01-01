/* da ao desenho o maior tamanho que cabe na tela, sem deformar */
(function () {
  function ajusta() {
    var app = document.querySelector('.app'), c = document.querySelector('.stage canvas'); if (!app || !c) return;
    var deitado = innerWidth > innerHeight && innerHeight <= 600, e = getComputedStyle(app), gap = 10, msg = document.querySelector('.stage .message'), outros = 0;
    c.style.width = c.style.height = '0px';
    Array.prototype.forEach.call(app.children, function (f) { if (!f.contains(c) && getComputedStyle(f).display !== 'none') outros += f.offsetHeight + gap; });
    Array.prototype.forEach.call(c.parentElement.children, function (f) { if (f !== c && f !== msg && getComputedStyle(f).position !== 'absolute') outros += f.offsetHeight; });
    var livreL = app.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight) - (deitado ? 190 : 0), livreA = app.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom) - (msg ? 34 : 0) - (deitado ? 0 : outros), r = c.width / c.height, l = Math.max(120, Math.min(livreL, livreA * r));
    c.style.width = Math.floor(l) + 'px'; c.style.height = Math.floor(l / r) + 'px';
  }
  addEventListener('resize', ajusta); addEventListener('load', function () { ajusta(); setTimeout(ajusta, 250); }); document.addEventListener('DOMContentLoaded', ajusta);
})();
