/* ponte.js: liga cada jogo ao controle do Dom TV (na tela, Bluetooth ou da TV). Entra antes do jogo.
   Tambem separa o que cada jogo salva, pausa de verdade e abre links de fora em outra aba. */
(function () {
  'use strict';
  var eu = document.currentScript, dados = (eu && eu.dataset) || {}, partes = location.pathname.split('/'), id = dados.id || partes[partes.length - 2] || 'jogo';
  // um jogo pode ter outra pagina dentro: todas usam a ponte da de fora
  var mae = null; try { for (var w = window; w.parent !== w; w = w.parent) if (w.parent.__ponte) mae = w.parent.__ponte; } catch (e) { mae = null; }

  // ---- idioma dos jogos que trazem o portugues no lugar do italiano
  if (dados.idioma) try {
    Object.defineProperty(navigator, 'language', { configurable: true, get: function () { return dados.idioma; } });
    Object.defineProperty(navigator, 'languages', { configurable: true, get: function () { return [dados.idioma]; } });
    addEventListener('load', function () { setTimeout(function () { document.documentElement.lang = 'pt-BR'; }, 300); });
  } catch (e) {}

  // ---- cada jogo guarda so as coisas dele
  try {
    var cofre = window.localStorage, pre = 'jogo.' + id + '.', preDele = '', F = null, quem = '';
    try { F = window.parent.Familia || null; quem = F ? F.quem() : ''; } catch (e) { F = null; } if (quem) preDele = F.pasta(quem, id);   // recorde de cada pessoa (familia.js)
    var onde = function (k) { return (quem && F.dele(id, k) ? preDele : pre) + k; };
    var chaves = function () { var r = []; for (var i = 0; i < cofre.length; i++) { var k = cofre.key(i); if (k.indexOf(pre) === 0) { k = k.slice(pre.length); if (onde(k) === pre + k) r.push(k); } else if (quem && k.indexOf(preDele) === 0) r.push(k.slice(preDele.length)); } return r; };
    var api = { getItem: function (k) { return cofre.getItem(onde(k)); }, setItem: function (k, v) { cofre.setItem(onde(k), String(v)); }, removeItem: function (k) { cofre.removeItem(onde(k)); }, clear: function () { chaves().forEach(api.removeItem); }, key: function (i) { var c = chaves(); return i < c.length ? c[i] : null; } };
    var falso = new Proxy({}, {
      get: function (_, k) { if (k === 'length') return chaves().length; if (typeof k !== 'string') return undefined; if (api[k]) return api[k]; var v = api.getItem(k); if (v !== null) return v; var n = window.Storage && Storage.prototype[k]; return typeof n === 'function' ? n : undefined; },
      set: function (_, k, v) { api.setItem(k, v); return true; }, has: function (_, k) { return typeof k === 'string' && (k in api || api.getItem(k) !== null); }, deleteProperty: function (_, k) { api.removeItem(k); return true; },
      ownKeys: chaves, getOwnPropertyDescriptor: function (_, k) { var v = api.getItem(String(k)); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; }
    });
    Object.defineProperty(window, 'localStorage', { configurable: true, get: function () { return falso; } });
  } catch (e) {}

  // ---- recorde: o jogo chama __recorde(valor, menorEhMelhor, chave) no fim da partida; a tela de inicio le (inicio.js)
  window.__recorde = function (v, menor, chave) {
    v = +v; chave = chave || 'recorde'; if (!isFinite(v) || v <= 0) return false;
    try { var a = window.localStorage.getItem(chave); if (a !== null && (menor ? v >= +a : v <= +a)) return false; window.localStorage.setItem(chave, String(v)); return true; } catch (e) { return false; }
  };

  // ---- som: guarda quem toca, para acordar no toque e calar na pausa
  var ctxs = [], midias = new Set(), calados = [], calou = [];
  ['AudioContext', 'webkitAudioContext'].forEach(function (n) {
    var A = window[n]; if (!A) return;
    var N = function (o) { var c = o ? new A(o) : new A(); ctxs.push(c); return c; }; N.prototype = A.prototype; try { Object.setPrototypeOf(N, A); } catch (e) {}
    try { window[n] = N; } catch (e) {}
  });
  var tocar = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { midias.add(this); return tocar.apply(this, arguments); };

  // ---- pausa: segura o relogio, os quadros, os temporizadores e o som
  var pausado = false, desde = 0, perdido = 0, fila = new Map(), num = 0, espera = [];
  var rAF = window.requestAnimationFrame.bind(window), cAF = window.cancelAnimationFrame.bind(window), agora = performance.now.bind(performance), data = Date.now.bind(Date), st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
  window.requestAnimationFrame = function (f) { if (pausado) { fila.set(--num, f); return num; } return rAF(function (t) { if (pausado) fila.set(--num, f); else f(t - perdido); }); };
  window.cancelAnimationFrame = function (n) { if (n < 0) fila.delete(n); else cAF(n); };
  performance.now = function () { return (pausado ? desde : agora()) - perdido; };
  Date.now = function () { return Math.round(data() - perdido - (pausado ? agora() - desde : 0)); };
  window.setTimeout = function (f, t) { if (typeof f !== 'function') return st(f, t); var a = [].slice.call(arguments, 2); return st(function () { var vai = function () { f.apply(window, a); }; if (pausado) espera.push(vai); else vai(); }, t); };
  window.setInterval = function (f, t) { if (typeof f !== 'function') return si(f, t); var a = [].slice.call(arguments, 2); return si(function () { if (!pausado) f.apply(window, a); }, t); };
  function pausar(sim) {
    if (sim === pausado) return;
    if (sim) {
      desde = agora(); pausado = true; soltar();
      calados = ctxs.filter(function (c) { return c.state === 'running'; }); calados.forEach(function (c) { try { c.suspend(); } catch (e) {} });
      calou = Array.from(midias).filter(function (m) { return !m.paused && !m.ended; }); calou.forEach(function (m) { m.pause(); });
    } else {
      perdido += agora() - desde; pausado = false;
      calados.forEach(function (c) { try { c.resume(); } catch (e) {} }); calou.forEach(function (m) { try { var p = tocar.call(m); if (p && p.catch) p.catch(function () {}); } catch (e) {} });
      var e = espera, f = Array.from(fila.values()); espera = []; fila.clear(); e.forEach(function (x) { st(x, 0); }); f.forEach(function (x) { window.requestAnimationFrame(x); });
    }
    filhos(function (p) { p.pausar(sim); });
  }
  function acordar() { if (!pausado) ctxs.forEach(function (c) { if (c.state !== 'running' && c.state !== 'closed') try { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }); filhos(function (p) { p.acordar(); }); }
  function filhos(f) { for (var i = 0; i < window.frames.length; i++) try { var p = window.frames[i].__ponte; if (p) f(p); } catch (e) {} }

  // o foco pode estar no controle da tela, que fica fora do jogo: para o jogo, ele esta sempre na frente
  try { document.hasFocus = function () { return !pausado; }; } catch (e) {}

  // ---- teclas
  var TEC = { ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Backspace: ['Backspace', 8], Tab: ['Tab', 9], ShiftLeft: ['Shift', 16] };
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (l) { TEC['Key' + l] = [l.toLowerCase(), l.charCodeAt(0)]; }); '0123456789'.split('').forEach(function (n) { TEC['Digit' + n] = [n, 48 + +n]; });
  var apertadas = {};
  function tecla(cod, sim) {
    var t = TEC[cod]; if (!t || !!apertadas[cod] === !!sim) return; apertadas[cod] = !!sim;
    filhos(function (p) { p.tecla(cod, sim); });
    var e = new KeyboardEvent(sim ? 'keydown' : 'keyup', { key: t[0], code: cod, bubbles: true, cancelable: true, composed: true });
    ['keyCode', 'which'].forEach(function (p) { try { Object.defineProperty(e, p, { get: function () { return t[1]; } }); } catch (x) {} });
    var a = document.activeElement; (a && a.tagName !== 'IFRAME' ? a : document.body || document.documentElement).dispatchEvent(e);
  }

  // ---- mouse: serve para o ponteiro do controle e para dedo em jogo que so entende mouse
  var apertado = false;
  function rato(tipo, x, y, botao, alvo) {
    alvo = alvo || document.elementFromPoint(x, y) || document.body; if (!alvo) return;
    if (alvo.tagName === 'IFRAME') { try { var r = alvo.getBoundingClientRect(), p = alvo.contentWindow.__ponte, k = alvo.offsetWidth ? r.width / alvo.offsetWidth : 1; if (p) { p.rato(tipo, (x - r.left) / k, (y - r.top) / k, botao); return; } } catch (e) {} }
    var o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: botao || 0, buttons: apertado ? 1 : 0 };
    var ponteiro = { mousedown: 'pointerdown', mousemove: 'pointermove', mouseup: 'pointerup' }[tipo];
    if (ponteiro && window.PointerEvent && !dados.rato) { var q = {}; for (var k in o) q[k] = o[k]; q.pointerId = 1; q.pointerType = 'mouse'; q.isPrimary = true; alvo.dispatchEvent(new PointerEvent(ponteiro, q)); }
    alvo.dispatchEvent(new MouseEvent(tipo, o));
  }
  var descido = null;
  function ponteiro(acao, x, y) {
    var q = document.elementFromPoint(x, y); if (q && q.tagName === 'IFRAME') try { var r = q.getBoundingClientRect(), k = q.offsetWidth ? r.width / q.offsetWidth : 1, p = q.contentWindow.__ponte; if (p) { p.ponteiro(acao, (x - r.left) / k, (y - r.top) / k); return; } } catch (e) {}   // pagina dentro do jogo
    if (acao === 'move') rato('mousemove', x, y);
    else if (acao === 'aperta') { apertado = true; descido = document.elementFromPoint(x, y); rato('mousedown', x, y); }
    else if (acao === 'solta') { apertado = false; rato('mouseup', x, y); var a = document.elementFromPoint(x, y); if (a && a === descido && a.tagName !== 'IFRAME') { if (a.focus) try { a.focus({ preventScroll: true }); } catch (e) {} if (a.tagName === 'SELECT' && a.options.length) { a.selectedIndex = (a.selectedIndex + 1) % a.options.length; a.dispatchEvent(new Event('change', { bubbles: true })); } else rato('click', x, y, 0, a); } descido = null; }
    else if (acao === 'outro') rato('contextmenu', x, y, 2);
  }
  if (dados.rato) {
    var dedo = null, alvoDedo = null;
    var so = function (e) { return e.target && e.target.tagName === 'CANVAS'; };
    addEventListener('touchstart', function (e) { if (!so(e) || dedo !== null) return; var t = e.changedTouches[0]; dedo = t.identifier; alvoDedo = e.target; apertado = true; rato('mousemove', t.clientX, t.clientY, 0, alvoDedo); rato('mousedown', t.clientX, t.clientY, 0, alvoDedo); e.preventDefault(); }, { passive: false });
    var acha = function (e) { for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === dedo) return e.changedTouches[i]; };
    addEventListener('touchmove', function (e) { var t = acha(e); if (!t) return; rato('mousemove', t.clientX, t.clientY, 0, alvoDedo); e.preventDefault(); }, { passive: false });
    addEventListener('touchend', function (e) { var t = acha(e); if (!t) return; dedo = null; apertado = false; rato('mouseup', t.clientX, t.clientY, 0, alvoDedo); rato('click', t.clientX, t.clientY, 0, alvoDedo); e.preventDefault(); }, { passive: false });
    addEventListener('touchcancel', function (e) { var t = acha(e); if (!t) return; dedo = null; apertado = false; rato('mouseup', t.clientX, t.clientY, 0, alvoDedo); });
  }

  // ---- controle que os jogos leem por navigator.getGamepads
  var nulo = function () { return { pressed: false, touched: false, value: 0 }; };
  // vibrar(forca de 0 a 1, tempo em ms, jogador 0 ou 1): quem treme o aparelho e a pagina de fora
  function vibrar(f, ms, j) { if (pausado) return; if (mae) { mae.vibrar(f, ms, j); return; } try { if (window.parent !== window) window.parent.postMessage({ domtvJogo: 'vibrar', f: f, ms: ms, j: j }, '*'); } catch (e) {} }
  function novoPad(i) { return { id: 'Controle Dom TV (STANDARD GAMEPAD)', index: i, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.apply(null, Array(17)).map(nulo), vibrationActuator: { type: 'dual-rumble', effects: ['dual-rumble'], playEffect: function (t, o) { o = o || {}; vibrar(Math.max(+o.strongMagnitude || 0, +o.weakMagnitude || 0), o.duration, i); return Promise.resolve('complete'); }, reset: function () { return Promise.resolve('complete'); } } }; }
  var pads = [novoPad(0), novoPad(1)], ligados = [false, false], ORDEM = ['a', 'b', 'x', 'y', 'l', 'r', 'zl', 'zr', 'select', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'];
  function listaPads() { return (mae || ponte).pads().concat([null, null]); }
  try { Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: listaPads }); } catch (e) { try { navigator.getGamepads = listaPads; } catch (x) {} }
  function estadoPad(est, j) {
    j = j === 1 ? 1 : 0; var pad = pads[j];
    ORDEM.forEach(function (n, i) { var v = est.b[n] ? 1 : 0, b = pad.buttons[i]; b.pressed = b.touched = !!v; b.value = v; });
    pad.axes[0] = est.lx; pad.axes[1] = est.ly; pad.axes[2] = est.rx; pad.axes[3] = est.ry; pad.timestamp = agora();
    if (!ligados[j]) { ligados[j] = true; try { var e = new Event('gamepadconnected'); Object.defineProperty(e, 'gamepad', { value: pad }); window.dispatchEvent(e); } catch (x) {} }
  }

  // ---- o que so um jogo precisa: mirar com o direcional da direita e comecar pelo botao
  var ver = function (q) { var e = document.querySelector(q); return e && e.offsetParent !== null || (e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).position === 'fixed') ? e : null; };
  var AJUSTES = {
    nave: {
      mira: function (x, y, on) { var g = window.$; if (!g || g.state !== 'play' || !g.hero) return; var s = g.cOffset.escala || 1; if (on) { g.mouse.ax = g.cOffset.left + (g.hero.x + g.screen.x + x * 260) * s; g.mouse.ay = g.cOffset.top + (g.hero.y + g.screen.y + y * 260) * s; g.mousescreen(); } g.mouse.down = on ? 1 : 0; },
      botao: function (n, sim) { var g = window.$; if (sim && g && g.state !== 'play' && (n === 'a' || n === 'start')) { if (g.state === 'menu' || g.state === 'gameover') { g.reset(); g.audio.play('levelup'); g.setState('play'); } else g.setState('menu'); return true; } }
    },
    underrun: {
      mira: function (x, y, on) { try { if (on) { var p = window.entity_player; window.mouse_x = p.x + 6 + window.camera_x + 160 + x * 60; window.mouse_y = -34 + 180 * 0.8 + y * 60; } window.keys[512] = on ? 1 : 0; } catch (e) {} },
      botao: function (n, sim) { if (sim && document.onclick) { document.onclick(); return true; } }
    },
    hexgl: { botao: function (n, sim) { if (!sim || (n !== 'a' && n !== 'start')) return; var e = ver('#step-5') || ver('#step-2') || (ver('#step-1') && document.getElementById('start')); if (e) { e.click(); return true; } } },
    hextris: { botao: function (n, sim) { var b = ver('#startBtn'); if (sim && n === 'a' && window.gameState === 0) { tecla('Enter', true); tecla('Enter', false); return true; } } }
  };
  var aj = AJUSTES[id] || {};
  function soltar() { Object.keys(apertadas).forEach(function (c) { if (apertadas[c]) tecla(c, false); }); if (aj.mira) aj.mira(0, 0, false); }

  var ponte = { id: id, tecla: tecla, rato: rato, ponteiro: ponteiro, pausar: pausar, acordar: acordar, soltar: soltar, vibrar: vibrar, pads: function () { return pads.map(function (p, i) { return ligados[i] ? p : null; }); }, estadoPad: estadoPad, mira: function (x, y, on) { if (aj.mira) aj.mira(x, y, on); }, botao: function (n, sim, j) { if (typeof window.__botao === 'function' && window.__botao(n, sim, j)) return true; return aj.botao && !j ? aj.botao(n, sim) : false; }, temMira: !!aj.mira, estaPausado: function () { return pausado; }, semSom: function () { return !pausado && ctxs.some(function (c) { return c.state !== 'running' && c.state !== 'closed'; }); } };
  window.__ponte = ponte;

  // ---- toque dentro do jogo tambem acorda o som; links de fora abrem em outra aba
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (t) { addEventListener(t, acordar, { capture: true, passive: true }); });
  addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (a && /^https?:/i.test(a.href) && a.origin !== location.origin) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); } }, true);
  addEventListener('contextmenu', function (e) { if (e.isTrusted && e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  try { if (window.parent !== window) window.parent.postMessage({ domtvJogo: 'carregou', id: id }, '*'); } catch (e) {}
})();
