/* Dom TV: um toque em qualquer lugar pula, recomeça depois da batida e segue o botão A do controle */
(function () {
  'use strict';
  var ponte = window.__ponte, R = function () { return window.Runner.instance_; };
  document.addEventListener('keydown', function (e) { if (e.keyCode === 32 || e.keyCode === 38) document.body.classList.add('jogando'); }, true);
  function pular(sim) { if (ponte) ponte.tecla('Space', sim); }
  addEventListener('pointerdown', function (e) { e.preventDefault(); pular(true); });
  ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function () { pular(false); }); });
  addEventListener('load', function () { setTimeout(function () { var r = R(), v = 0; try { v = +localStorage.getItem('distancia') || 0; } catch (e) {} if (r && r.distanceMeter && v > r.highestScore) { r.highestScore = v; r.distanceMeter.setHighScore(v); } }, 0); });   // o recorde volta na proxima vez
  window.__dino = R;
})();
