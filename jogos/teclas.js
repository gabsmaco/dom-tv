/* teclas.js: quando o foco entra no jogo, devolve ao jogar.html as teclas do controle da TV.
   Entra logo depois da ponte.js, so nos jogos que pegam o foco (botoes na pagina ou emulador). */
(function () {
  'use strict';
  var pai = null; try { if (parent !== window && parent.document && /jogar\.html$/.test(parent.location.pathname)) pai = parent; } catch (e) {}
  if (!pai) return;
  var tv = /[?&]tv=1(&|$)/.test(pai.location.search), sempre = (document.currentScript || {}).dataset && document.currentScript.dataset.sempre === '1';
  if (!tv && !sempre) return;
  var DIRECAO = /^(Arrow(Up|Down|Left|Right)|Enter|NumpadEnter|Select| |MediaPlayPause|Color.*|Channel(Up|Down)|Escape|GoBack|BrowserBack)$/, COD = { 23: 1, 66: 1, 13: 1, 37: 1, 38: 1, 39: 1, 40: 1, 461: 1, 10009: 1 };
  ['keydown', 'keyup'].forEach(function (t) {
    addEventListener(t, function (e) {
      if (!e.isTrusted || !(DIRECAO.test(e.key) || (COD[e.keyCode] && !/^.$/.test(e.key)))) return;   // as teclas que a ponte manda passam direto
      e.preventDefault(); e.stopImmediatePropagation();
      var n = new pai.KeyboardEvent(t, { key: e.key, code: e.code, repeat: e.repeat, bubbles: true, cancelable: true }), k = e.keyCode;
      try { Object.defineProperty(n, 'keyCode', { get: function () { return k; } }); } catch (x) {}
      pai.document.body.dispatchEvent(n);
    }, true);
  });
})();
