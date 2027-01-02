/* Sinuca no Dom TV: menu, mira por toque, barra de força e sons. As regras e o computador são do Classic 8-Ball. */
'use strict';
var naMao = false, sprites = {}, sounds = {}, Mouse = { reset: function () {} };
var $ = function (i) { return document.getElementById(i); };
function nomeDaVez(t) { return AI_ON ? (t === AI_PLAYER_NUM ? 'COMPUTADOR' : 'SUA VEZ') : 'JOGADOR ' + (t + 1); }
(function () {
  // sons curtos feitos na hora
  var ctx; function som(f, dur, tipo) { return { cloneNode: function () { return { volume: 1, play: function () { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .5, t + dur); g.gain.setValueAtTime(Math.max(.002, .3 * Math.min(1, this.volume)), t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur); } catch (e) {} } }; } }; }
  sounds.strike = som(420, .07, 'square'); sounds.ballsCollide = som(1500, .04, 'triangle'); sounds.hole = som(170, .22, 'sine');
  var faltam = 0; function img(n, a) { faltam++; var i = new Image(); i.onload = function () { if (!--faltam) pronto(); }; i.src = 'img/' + a; sprites[n] = i; }
  window.Game = { size: new Vector2(1500, 825), sound: true };
  img('background', 'mesa.jpg'); img('ball', 'spr_ball2.png'); img('redBall', 'spr_redBall2.png'); img('yellowBall', 'spr_yellowBall2.png'); img('blackBall', 'spr_blackBall2.png'); img('stick', 'spr_stick.png');
  var rodando = false, resto = 0, antes = 0, fc = 0, tAviso = 0;
  function avisar(t) { if ($('msg').textContent !== t) $('msg').textContent = t; $('msg').hidden = !t; }
  function medir() {
    var emPe = innerHeight > innerWidth, w = innerWidth - 16 - (emPe ? 0 : 68), h = innerHeight - 16 - (emPe ? 68 : 0), k = Math.min(w / 1500, h / 825), d = Math.min(2, devicePixelRatio || 1), c = $('screen');
    c.style.width = $('gameArea').style.width = 1500 * k + 'px'; c.style.height = $('gameArea').style.height = 825 * k + 'px'; c.width = 1500 * k * d; c.height = 825 * k * d;
    if (emPe) { $('forca').style.width = 1500 * k + 'px'; $('forca').style.height = ''; } else { $('forca').style.height = 825 * k + 'px'; $('forca').style.width = ''; }
  }
  function pronto() { Canvas2D.initialize('gameArea', 'screen'); addEventListener('resize', medir); medir(); Game.gameWorld = new GameWorld(); Game.policy = new GamePolicy(); AI.init(Game.gameWorld, Game.policy); requestAnimationFrame(quadro); }
  function comecar(n) { AI_ON = n > 0; AI_PLAYER_NUM = 1; TRAIN_ITER = n; GAME_STOPPED = false; naMao = false; Game.gameWorld = new GameWorld(); Game.policy = new GamePolicy(); Game.sound = true; DISPLAY = true; AI.init(Game.gameWorld, Game.policy); $('menu').hidden = true; rodando = true; fc = 0; }
  var minha = function () { return rodando && DISPLAY && !(AI_ON && Game.policy.turn === AI_PLAYER_NUM) && !Game.policy.turnPlayed && !Game.gameWorld.ballsMoving() && !Game.policy.won; };
  Game.mainLoop = function () {};   // o computador chama isto quando volta a mostrar a mesa
  function quadro(t) {
    requestAnimationFrame(quadro); var dt = Math.min(.1, (t - antes) / 1000 || 0), G = Game.gameWorld, P = Game.policy; antes = t;
    if (rodando && DISPLAY) { resto += dt; while (resto > 1 / 60) { resto -= 1 / 60; if (!DISPLAY) break; G.update(DELTA); } }
    Canvas2D.clear(); G.draw(); if (!rodando) return;
    if (minha() && !naMao) mira(G);
    $('forca').firstChild.style[innerHeight > innerWidth ? 'left' : 'bottom'] = fc * 100 + '%'; $('forca').firstChild.style[innerHeight > innerWidth ? 'bottom' : 'left'] = 0;
    avisar(!DISPLAY || (AI_ON && P.turn === AI_PLAYER_NUM && !G.ballsMoving()) ? 'O computador está pensando…' : naMao ? 'Falta! Arraste a bola branca e solte onde quiser.' : P.turnPlayed || G.ballsMoving() ? '' : 'Toque na mesa para mirar. Depois puxe a barra de força e solte.');
  }
  function mira(G) {   // linha até a primeira bola ou a borda
    var b = G.whiteBall.position, a = G.stick.rotation, dx = Math.cos(a), dy = Math.sin(a), d = 1600; G.stick.visible = true;
    if (dx > 0) d = Math.min(d, (1418 - b.x) / dx); if (dx < 0) d = Math.min(d, (82 - b.x) / dx); if (dy > 0) d = Math.min(d, (743 - b.y) / dy); if (dy < 0) d = Math.min(d, (82 - b.y) / dy);
    G.balls.forEach(function (o) { if (o === G.whiteBall || o.inHole) return; var x = o.position.x - b.x, y = o.position.y - b.y, p = x * dx + y * dy, l = x * x + y * y - p * p; if (p > 0 && l < BALL_SIZE * BALL_SIZE) d = Math.min(d, p - Math.sqrt(BALL_SIZE * BALL_SIZE - l)); });
    var c = Canvas2D._canvasContext, s = Canvas2D.scale; c.save(); c.scale(s.x, s.y); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.setLineDash([10, 9]); c.beginPath(); c.moveTo(b.x + dx * 24, b.y + dy * 24); c.lineTo(b.x + dx * d, b.y + dy * d); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(b.x + dx * d, b.y + dy * d, 19, 0, 7); c.stroke(); c.restore();
    G.stick.origin.x = 970 + fc * 130;
  }
  // ---- mirar e pôr a bola na mesa
  var naMesa = false;
  function ponto(e) { var r = $('screen').getBoundingClientRect(); return new Vector2((e.clientX - r.left) * 1500 / r.width, (e.clientY - r.top) * 825 / r.height); }
  function mexer(e) { if (!minha()) return; var p = ponto(e), G = Game.gameWorld, b = G.whiteBall; if (naMao) { b.position = new Vector2(Math.max(84, Math.min(1416, p.x)), Math.max(84, Math.min(741, p.y))); b.visible = true; } else G.stick.rotation = Math.atan2(p.y - b.position.y, p.x - b.position.x); }
  $('screen').addEventListener('pointerdown', function (e) { naMesa = true; mexer(e); });
  addEventListener('pointermove', function (e) { if (naMesa) mexer(e); if (puxa) puxar(e); });
  addEventListener('pointerup', function () {
    if (naMesa && naMao && minha()) { var G = Game.gameWorld, b = G.whiteBall; if (!G.whiteBallOverlapsBalls() && !Game.policy.isInsideHole(b.position)) { naMao = false; b.inHole = false; b.visible = true; b.velocity = Vector2.zero; Game.policy.foul = false; G.stick.position = b.position; G.stick.visible = true; } }
    naMesa = false; if (puxa) { puxa = false; if (fc > .04) tacar(); fc = 0; }
  });
  addEventListener('pointercancel', function () { naMesa = puxa = false; fc = 0; });
  // ---- força: aperta na barra, escolhe e solta
  var puxa = false;
  function puxar(e) { var r = $('forca').getBoundingClientRect(); fc = Math.max(0, Math.min(1, innerHeight > innerWidth ? (e.clientX - r.left) / r.width : 1 - (e.clientY - r.top) / r.height)); }
  $('forca').addEventListener('pointerdown', function (e) { if (!minha() || naMao) return; puxa = true; puxar(e); });
  function tacar() { var s = Game.gameWorld.stick; s.shoot(4 + fc * 71, s.rotation); }
  document.querySelectorAll('#menu button').forEach(function (b) { b.onclick = function () { comecar(+b.dataset.n); }; });
  window.__extras = function () { return [{ nome: 'Trocar o tipo de jogo', f: function () { rodando = false; avisar(''); AI.finishedSession = true; $('menu').hidden = false; } }]; };
  window.__sinuca = { minha: minha, naMao: function () { return naMao; } };
})();
