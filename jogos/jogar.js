/* Tocador de jogos do Dom TV: abre o jogo, mostra o controle na tela quando o aparelho e de toque,
   usa controle Bluetooth quando ha um ligado e o controle remoto na TV. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, B = document.body, q = new URLSearchParams(location.search), id = q.get('j') || '', NA_TV = q.get('tv') === '1', NO_APP = q.get('app') === '1', DENTRO = window.parent !== window;
  var NOMES = ['a', 'b', 'x', 'y', 'l', 'r', 'zl', 'zr', 'select', 'start', 'up', 'down', 'left', 'right'];
  var jogo = null, moldura = null, rodando = false, emPausa = false, ctl = null, temPad = false;
  var TOQUE = !NA_TV && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && (matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: coarse)').matches);
  var gosto = { t: 1, op: .62, esconde: {} }; try { gosto = Object.assign(gosto, JSON.parse(localStorage.getItem('domtv.jogos') || '{}')); } catch (e) {}
  var guarda = function () { try { localStorage.setItem('domtv.jogos', JSON.stringify(gosto)); } catch (e) {} };
  var ponte = function () { try { return moldura && moldura.contentWindow && moldura.contentWindow.__ponte; } catch (e) { return null; } };
  var tAviso; function avisar(t) { var a = $('aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(function () { a.classList.remove('on'); }, 2600); }
  var manda = function (o) { if (DENTRO) window.parent.postMessage(o, '*'); };
  if (NA_TV) B.classList.add('tv');

  // ---------- estado do controle: junta tela, Bluetooth e controle remoto
  var zero = function () { return { b: {}, lx: 0, ly: 0, rx: 0, ry: 0 }; }, tela = zero(), fisico = zero(), remoto = zero(), antes = {}, miraAntes = false;
  // um toque rapido demais, entre dois quadros do jogo, tambem conta: o botao fica apertado por pelo menos 45 ms
  var desceu = {}, tSolta;
  function segurar(b) {
    var t = performance.now(), falta = 0;
    NOMES.forEach(function (n) { if (b[n]) { if (!desceu[n]) desceu[n] = t; } else if (desceu[n]) { var r = desceu[n] + 45 - t; if (r > 0) { b[n] = 1; falta = Math.max(falta, r); } else desceu[n] = 0; } });
    if (falta) { clearTimeout(tSolta); tSolta = setTimeout(aplicar, falta + 1); }
  }
  function aplicar() {
    var p = ponte(), e = zero(), F = [tela, fisico, remoto]; if (!p || emPausa) return;
    F.forEach(function (f) { NOMES.forEach(function (n) { if (f.b[n]) e.b[n] = 1; }); ['lx', 'ly', 'rx', 'ry'].forEach(function (k) { if (Math.abs(f[k]) > Math.abs(e[k])) e[k] = f[k]; }); }); segurar(e.b);
    if (jogo.pad) p.estadoPad({ b: e.b, lx: e.lx || (e.b.right || 0) - (e.b.left || 0), ly: e.ly || (e.b.down || 0) - (e.b.up || 0), rx: e.rx, ry: e.ry });
    var d = Object.assign({}, e.b); if (!(jogo.ponteiro && !tela.toque)) { if (e.lx < -.4) d.left = 1; if (e.lx > .4) d.right = 1; if (e.ly < -.4) d.up = 1; if (e.ly > .4) d.down = 1; }
    NOMES.forEach(function (n) {
      var v = !!d[n]; if (v === !!antes[n]) return; antes[n] = v;
      if (p.botao(n, v)) return; if (jogo.ponteiro && usaSeta && (n === 'a' || n === 'b')) return;
      var m = jogo.mapa && jogo.mapa[n]; if (m && !(jogo.pad && !NA_TV && m === 'Enter')) p.tecla(m, v);
    });
    if (p.temMira) { var on = Math.hypot(e.rx, e.ry) > .25, s = Math.hypot(e.rx, e.ry) || 1; if (on || miraAntes) p.mira(e.rx / s, e.ry / s, on); miraAntes = on; }
  }
  function soltarTudo() { tela = zero(); remoto = zero(); dedos = {}; antes = {}; desceu = {}; var p = ponte(); if (p) { p.soltar(); if (jogo.pad) p.estadoPad(zero()); } pintar(); }

  // ---------- desenho do controle na tela
  var pecas = [], dedos = {}, R = 52;
  var cria = function (pai, cls, html) { var e = document.createElement('div'); e.className = cls; if (html) e.innerHTML = html; pai.appendChild(e); return e; };
  function montarControle() {
    var C = $('ctl'); C.textContent = ''; pecas = []; var c = ctl; if (!c) return;
    if (c.esq) { var z = cria(C, 'zona', ''); z.id = 'zEsq'; var e = cria(z, c.esq === 'cruz' ? 'cruz' : 'base', c.esq === 'cruz' ? '<i class="v"></i><i class="h"></i><u class="cima"></u><u class="baixo"></u><u class="esq"></u><u class="dir"></u>' : '<i></i>'); pecas.push({ tipo: c.esq === 'cruz' ? 'cruz' : 'manche', lado: 'l', zona: z, el: e }); }
    if (c.dir === 'mira') { var y = cria(C, 'zona', ''); y.id = 'zDir'; pecas.push({ tipo: 'manche', lado: 'r', zona: y, el: cria(y, 'base', '<i></i><em>Mirar e atirar</em>') }); }
    var rot = c.letras || {};
    var botao = function (n, txt, cls) { var t = txt && txt !== 1 ? String(txt) : '', letra = rot[n] || n.toUpperCase(); pecas.push({ tipo: 'bot', nome: n, el: cria(C, 'bt ' + cls, letra + (t ? '<small>' + t + '</small>' : '')) }); };
    Object.keys(c.bot || {}).forEach(function (n) { botao(n, c.bot[n], n); });
    Object.keys(c.topo || {}).forEach(function (n) { botao(n, c.topo[n], n + ' pil'); });
    Object.keys(c.meio || {}).forEach(function (n) { var el = cria(C, 'bt meio', c.meio[n]); pecas.push({ tipo: 'bot', nome: n, el: el, meio: 1 }); });
    arrumar();
  }
  function arrumar() {
    document.documentElement.style.setProperty('--t', gosto.t); document.documentElement.style.setProperty('--op', gosto.op);
    var deitado = innerWidth > innerHeight; B.classList.toggle('deitado', deitado); B.classList.toggle('empe', !deitado);
    if (!ctl || B.classList.contains('sem-ctl')) return;
    var C = $('ctl'), r = C.getBoundingClientRect(), t = gosto.t, W = r.width, H = r.height, cs = getComputedStyle(document.documentElement), px = function (v) { return parseFloat(cs.getPropertyValue(v)) || 0; }; R = 52 * t;
    var sl = medidas.l, sr = medidas.r, sb = medidas.b, poe = function (el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; };
    var meioY = deitado ? H - sb - (Object.keys(ctl.bot || {}).length > 3 ? 106 : 92) * t : (H - sb) * .56, cxE = sl + (deitado ? 96 : Math.min(96, W * .25)) * t + (deitado ? 6 : 4), cxD = W - sr - (deitado ? 100 : Math.min(100, W * .26)) * t - (deitado ? 6 : 4);
    pecas.forEach(function (p) {
      if (p.zona) { var z = p.zona.getBoundingClientRect(); p.cx = (p.lado === 'l' ? cxE : cxD) - (z.left - r.left); p.cy = meioY - (z.top - r.top); poe(p.el, p.cx, p.cy); }
      else {
        var qts = Object.keys(ctl.bot || {}), n = p.nome, x = cxD, y = meioY, d = 52 * t;
        if (p.meio) { var k = Object.keys(ctl.meio), i = k.indexOf(n), larg = 92 * t; x = W / 2 + (i - (k.length - 1) / 2) * larg - p.el.offsetWidth / 2; y = deitado ? H - sb - 42 * t : H - sb - 44 * t; }
        else if (n === 'l' || n === 'r') { x = n === 'l' ? sl + 10 : W - sr - 10 - p.el.offsetWidth; y = deitado ? Math.max(H * .3, H - sb - 250 * t) : 8; if (deitado) y = Math.min(y, meioY - 150 * t); }
        else if (qts.length === 1) { x = cxD; }
        else if (qts.length === 2) { x += n === qts[0] ? 30 * t : -44 * t; y += n === qts[0] ? -26 * t : 30 * t; }
        else if (qts.length === 3) { var j = qts.indexOf(n); x += (j - 1) * 74 * t - 8 * t; y += (1 - j) * 16 * t; }
        else { x += n === 'b' ? d : n === 'x' ? -d : 0; y += n === 'a' ? d : n === 'y' ? -d : 0; }
        poe(p.el, x, y); var b = p.el.getBoundingClientRect(); p.px = b.left + b.width / 2; p.py = b.top + b.height / 2; p.rx = b.width / 2 + 13 * t; p.ry = b.height / 2 + 13 * t;
        if (!p.alvo) { p.alvo = cria(C, 'alvo'); } p.alvo.style.cssText = 'left:' + (p.px - r.left - p.rx) + 'px;top:' + (p.py - r.top - p.ry) + 'px;width:' + p.rx * 2 + 'px;height:' + p.ry * 2 + 'px';
      }
    });
  }
  // as bordas seguras do aparelho (entalhe e barra de baixo), medidas de verdade
  var dadas = { t: 0, l: 0, r: 0, b: 0 }, medidas = { l: 0, r: 0, b: 0 }; function medir() { var d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; B.appendChild(d); var c = getComputedStyle(d); medidas = { l: Math.max(dadas.l, parseFloat(c.paddingLeft) || 0), r: Math.max(dadas.r, parseFloat(c.paddingRight) || 0), b: Math.max(dadas.b, parseFloat(c.paddingBottom) || 0) }; B.removeChild(d); ['t', 'r', 'b', 'l'].forEach(function (k) { if (dadas[k]) document.documentElement.style.setProperty('--s' + k, dadas[k] + 'px'); else document.documentElement.style.removeProperty('--s' + k); }); }
  function pintar() {
    pecas.forEach(function (p) {
      if (p.tipo === 'bot') p.el.classList.toggle('ap', !!tela.b[p.nome]);
      else if (p.tipo === 'cruz') { p.el.classList.toggle('n', !!tela.b.up); p.el.classList.toggle('s', !!tela.b.down); p.el.classList.toggle('w', !!tela.b.left); p.el.classList.toggle('e', !!tela.b.right); }
      else { var d = p.dedo; p.el.style.left = (d ? d.ox - d.zx : p.cx) + 'px'; p.el.style.top = (d ? d.oy - d.zy : p.cy) + 'px'; var x = p.lado === 'l' ? tela.lx : tela.rx, y = p.lado === 'l' ? tela.ly : tela.ry; p.el.firstChild.style.transform = 'translate(' + x * R * .72 + 'px,' + y * R * .72 + 'px)'; }
    });
  }
  function botaoEm(x, y) { var m = null, nota = 1; pecas.forEach(function (p) { if (p.tipo !== 'bot') return; var d = Math.pow((x - p.px) / p.rx, 2) + Math.pow((y - p.py) / p.ry, 2); if (d < nota) { nota = d; m = p; } }); return m; }
  function pecaEm(x, y) { var b = botaoEm(x, y); if (b) return b; return pecas.find(function (p) { if (!p.zona) return false; var z = p.zona.getBoundingClientRect(); return x >= z.left && x <= z.right && y >= z.top && y <= z.bottom; }); }
  function dedoDesce(ev) {
    if (emPausa) return; var p = pecaEm(ev.clientX, ev.clientY); if (!p) return; ev.preventDefault(); tela.toque = 1; var d = { p: p, x: ev.clientX, y: ev.clientY };
    if (p.tipo === 'manche') { var z = p.zona.getBoundingClientRect(); d.ox = ev.clientX; d.oy = ev.clientY; d.zx = z.left; d.zy = z.top; if (p.dedo) return; p.dedo = d; }
    dedos[ev.pointerId] = d; try { $('ctl').setPointerCapture(ev.pointerId); } catch (e) {} if (navigator.vibrate && p.tipo === 'bot') try { navigator.vibrate(9); } catch (e) {} recalcular();
  }
  function dedoAnda(ev) { var d = dedos[ev.pointerId]; if (!d) return; ev.preventDefault(); d.x = ev.clientX; d.y = ev.clientY; if (d.p.tipo === 'bot') { var n = botaoEm(d.x, d.y); if (n && n !== d.p) d.p = n; } recalcular(); }
  function dedoSobe(ev) { var d = dedos[ev.pointerId]; var p = ponte(); if (p) p.acordar(); if (!d) return; delete dedos[ev.pointerId]; if (d.p.dedo === d) d.p.dedo = null; recalcular(); }
  function recalcular() {
    var n = zero(); n.toque = 1;
    Object.keys(dedos).forEach(function (k) {
      var d = dedos[k], p = d.p;
      if (p.tipo === 'bot') n.b[p.nome] = 1;
      else if (p.tipo === 'manche') { var dx = d.x - d.ox, dy = d.y - d.oy, m = Math.hypot(dx, dy); if (m > R) { d.ox = d.x - dx / m * R; d.oy = d.y - dy / m * R; dx = dx / m * R; dy = dy / m * R; } var x = dx / R, y = dy / R; if (Math.hypot(x, y) < .14) x = y = 0; if (p.lado === 'l') { n.lx = x; n.ly = y; } else { n.rx = x; n.ry = y; } }
      else { var r = p.el.getBoundingClientRect(), cx = d.x - r.left - r.width / 2, cy = d.y - r.top - r.height / 2; if (Math.hypot(cx, cy) > r.width * .1) { var a = Math.atan2(cy, cx) * 180 / Math.PI; if (a > -67.5 && a < 67.5) n.b.right = 1; if (a > 112.5 || a < -112.5) n.b.left = 1; if (a > 22.5 && a < 157.5) n.b.down = 1; if (a < -22.5 && a > -157.5) n.b.up = 1; } }
    });
    tela = n; pintar(); aplicar();
  }
  var C = $('ctl'); C.addEventListener('pointerdown', dedoDesce); C.addEventListener('pointermove', dedoAnda); C.addEventListener('pointerup', dedoSobe); C.addEventListener('pointercancel', dedoSobe);
  C.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false }); C.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (t) { addEventListener(t, function () { if (rodando && !emPausa) { var p = ponte(); if (p) p.acordar(); } }, { capture: true, passive: true }); });   // no iPhone o som so liga dentro de um toque
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  function mostrarControle(sim) { var on = !!(ctl && sim); B.classList.toggle('sem-ctl', !on); if (!on) { tela = zero(); aplicar(); } arrumar(); pintar(); $('bCtl').hidden = !ctl; $('mCtl').hidden = !ctl; $('mTam').hidden = !on; $('mCtl').textContent = on ? 'Esconder os controles da tela' : 'Mostrar os controles na tela'; }
  var querControle = function () { var g = gosto.esconde[id]; return ctl && (g === undefined ? TOQUE && !temPad && !ctl.opcional : !g); };
  function trocarControle() { var on = B.classList.contains('sem-ctl'); gosto.esconde[id] = !on; guarda(); mostrarControle(on); }

  // ---------- seta: joga os jogos de toque com controle ou com o controle da TV
  var usaSeta = false, seta = { x: 0, y: 0, v: 0, ap: false }, tUltimo = 0;
  function andarSeta(dt) {
    var p = ponte(); if (!p || !jogo.ponteiro || emPausa) return; var x = fisico.lx, y = fisico.ly, r = remoto.b, f = fisico.b;
    var setas = NA_TV || !(jogo.mapa && jogo.mapa.up); if (r.left || (setas && f.left)) x = -1; if (r.right || (setas && f.right)) x = 1; if (r.up || (setas && f.up)) y = -1; if (r.down || (setas && f.down)) y = 1;
    var ap = !!(r.a || f.a); if (!usaSeta && !x && !y && !ap) return; var P = $('palco'), W = P.clientWidth, H = P.clientHeight;
    if (!usaSeta) { usaSeta = true; seta.x = W / 2; seta.y = H / 2; $('seta').hidden = false; }
    if (x || y) { seta.v = Math.min(1, seta.v + dt * 1.6); var v = Math.max(W, H) * (.16 + .62 * seta.v) * dt; seta.x = Math.max(2, Math.min(W - 2, seta.x + x * v)); seta.y = Math.max(2, Math.min(H - 2, seta.y + y * v)); p.ponteiro('move', seta.x, seta.y); } else seta.v = 0;
    if (ap !== seta.ap) { seta.ap = ap; p.ponteiro(ap ? 'aperta' : 'solta', seta.x, seta.y); if (!ap) p.acordar(); }
    var ou = !!(r.b || f.b || f.x); if (ou && !seta.ou) p.ponteiro('outro', seta.x, seta.y); seta.ou = ou;
    var s = $('seta'); s.style.transform = 'translate(' + seta.x + 'px,' + seta.y + 'px)'; s.classList.toggle('ap', ap);
  }

  // ---------- controle de videogame
  var bAntes = {}, repete = 0;
  function lerPad() { var l = navigator.getGamepads ? navigator.getGamepads() : [], i; for (i = 0; i < l.length; i++) if (l[i] && l[i].connected && l[i].buttons.length > 3) return l[i]; return null; }
  function volta(t) {
    requestAnimationFrame(volta); var dt = Math.min(.05, (t - tUltimo) / 1000 || 0); tUltimo = t; var g = lerPad();
    if (!!g !== temPad) { temPad = !!g; avisar(g ? 'Controle conectado' : 'Controle desligado'); if (jogo) { mostrarControle(querControle()); } if (!g) { fisico = zero(); aplicar(); } }
    if (g) {
      var n = zero(), b = function (i) { var x = g.buttons[i]; return x && (x.pressed || x.value > .4); }, e = function (i) { var v = g.axes[i] || 0; return Math.abs(v) < .18 ? 0 : v; };
      ['a', 'b', 'x', 'y', 'l', 'r', 'zl', 'zr', 'select', 'start'].forEach(function (k, i) { if (b(i)) n.b[k] = 1; }); ['up', 'down', 'left', 'right'].forEach(function (k, i) { if (b(12 + i)) n.b[k] = 1; }); n.lx = e(0); n.ly = e(1); n.rx = e(2); n.ry = e(3);
      var desce = function (k) { return n.b[k] && !bAntes[k]; }, pausa = b(16) || (n.b.select && n.b.start);
      if (aberta()) {
        var dir = n.b.down || n.ly > .5 ? 1 : n.b.up || n.ly < -.5 ? -1 : 0; if (dir && t > repete) { mover(dir); repete = t + 240; } if (!dir) repete = 0; if (desce('a')) { var a = document.activeElement; if (a && a.click) a.click(); } if (desce('b')) voltar(); fisico = zero();
      } else if (pausa && !bAntes.pausa) abrirMenu(); else if (rodando) { var mudou = JSON.stringify(n) !== JSON.stringify(fisico); fisico = n; if (mudou) aplicar(); }
      bAntes = Object.assign({ pausa: pausa }, n.b);
    }
    if (rodando) andarSeta(dt);
  }

  // ---------- teclado e controle remoto
  var REM = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'a', NumpadEnter: 'a', Select: 'a', ' ': 'a', MediaPlayPause: 'start', ColorF0Red: 'b', ColorF1Green: 'x', ColorF2Yellow: 'y', ColorF3Blue: 'r', ChannelUp: 'r', ChannelDown: 'l' }, RCOD = { 23: 'a', 66: 'a', 13: 'a', 38: 'up', 40: 'down', 37: 'left', 39: 'right' };
  addEventListener('keydown', function (e) {
    var n = REM[e.key] || RCOD[e.keyCode];
    if (/^(Escape|GoBack|BrowserBack)$/.test(e.key) || e.keyCode === 461 || e.keyCode === 10009) { e.preventDefault(); voltar(); return; }
    if (aberta()) { if (n === 'up' || n === 'down') { e.preventDefault(); mover(n === 'up' ? -1 : 1); } else if (n === 'a' && document.activeElement === B) { e.preventDefault(); mover(1); } return; }
    if (!rodando || !n) return; e.preventDefault(); if (remoto.b[n]) return; remoto.b[n] = 1; aplicar(); var p = ponte(); if (p) p.acordar();
  });
  addEventListener('keyup', function (e) { var n = REM[e.key] || RCOD[e.keyCode]; if (n && remoto.b[n]) { delete remoto.b[n]; aplicar(); } });
  function foca() { if (!moldura || aberta()) return; if (NA_TV) { window.focus(); if (document.activeElement && document.activeElement !== B) document.activeElement.blur(); } else try { moldura.focus(); moldura.contentWindow.focus(); } catch (e) {} }

  // ---------- telas: inicio e pausa
  var folhaP = document.createElement('section'); folhaP.className = 'folha'; folhaP.id = 'pontos'; folhaP.hidden = true; folhaP.setAttribute('role', 'dialog'); folhaP.setAttribute('aria-modal', 'true'); folhaP.setAttribute('aria-labelledby', 'pNome'); folhaP.innerHTML = '<div class="cx"><h1 id="pNome"></h1><p id="pTexto"></p><div id="pLista"></div><button class="btn" id="pVoltar">Voltar</button></div>'; B.insertBefore(folhaP, $('aviso'));
  var aberta = function () { return !$('inicio').hidden ? $('inicio') : !folhaP.hidden ? folhaP : !$('menu').hidden ? $('menu') : null; };
  function mover(d) { var l = Array.from(aberta().querySelectorAll('button')).filter(function (b) { return b.offsetParent !== null || b.offsetWidth; }), i = l.indexOf(document.activeElement); if (l.length) l[i < 0 ? 0 : (i + d + l.length) % l.length].focus(); }
  function fazer(f) { fecharMenu(); Promise.resolve().then(f).then(function (r) { if (r) avisar(r); }).catch(function () { avisar('Não deu certo. Tente de novo.'); }); }
  // lista com foto e data, mandada pelo jogo: {titulo, texto, itens: [{nome, sub, foto, vazio, confirma, f}]}
  var perguntando = false;
  function abrirPontos(t, pergunta) {
    perguntando = !!pergunta; $('pNome').textContent = t.titulo; $('pTexto').textContent = t.texto || ''; $('pTexto').hidden = !t.texto; $('pVoltar').hidden = perguntando; var c = $('pLista'); c.textContent = '';
    t.itens.forEach(function (x, i) {
      var b = document.createElement('button'), s = document.createElement('span'), n = document.createElement('b'), m = document.createElement('small'), certeza = false; b.className = 'ponto' + (x.vazio ? ' vazio' : '') + (x.sub ? '' : ' so') + (perguntando && !i ? ' claro' : ''); n.textContent = x.nome; m.textContent = x.sub || '';
      if (x.sub) { var f = document.createElement('i'); if (x.foto) f.style.backgroundImage = 'url("' + x.foto + '")'; b.appendChild(f); } s.appendChild(n); if (x.sub) s.appendChild(m); b.appendChild(s);
      b.onclick = function () { if (x.confirma && !certeza) { certeza = true; b.classList.add('certeza'); m.textContent = x.confirma; return; } fazer(x.f); };
      b.onblur = function () { if (certeza) { certeza = false; b.classList.remove('certeza'); m.textContent = x.sub; } }; c.appendChild(b);
    });
    $('menu').hidden = true; folhaP.hidden = false; folhaP.scrollTop = 0; var a = folhaP.querySelector('button:not([hidden])'); a.focus({ preventScroll: true }); if (!NA_TV && !temPad) a.blur();
  }
  function fecharPontos() { folhaP.hidden = true; $('menu').hidden = false; $('mSegue').focus({ preventScroll: true }); if (!NA_TV && !temPad) $('mSegue').blur(); }
  function perguntar() { var t = null; try { t = moldura.contentWindow.__pergunta; } catch (e) {} if (!t || !rodando) return; if (!emPausa) { soltarTudo(); fisico = zero(); emPausa = true; var p = ponte(); if (p) p.pausar(true); } abrirPontos(t, true); }
  function extras() {
    var c = $('mExtras'), l = []; c.textContent = ''; try { l = moldura.contentWindow.__extras ? moldura.contentWindow.__extras() : []; } catch (e) {}
    l.forEach(function (x) { var b = document.createElement('button'); b.className = 'btn'; b.textContent = x.nome; b.onclick = function () { if (!x.tela) return fazer(x.f); x.tela().then(function (t) { if (!$('menu').hidden) abrirPontos(t); }).catch(function () { avisar('Não deu certo. Tente de novo.'); }); }; c.appendChild(b); }); c.hidden = !l.length;
  }
  function abrirMenu() { if (!rodando || emPausa) return; soltarTudo(); try { if (moldura.contentWindow.__aoPausar) moldura.contentWindow.__aoPausar(); } catch (e) {} extras(); fisico = zero(); emPausa = true; var p = ponte(); if (p) p.pausar(true); $('mTamT').textContent = 'Tamanho ' + Math.round(gosto.t * 100) + '%'; $('menu').hidden = false; $('mSegue').focus({ preventScroll: true }); if (!NA_TV && !temPad) $('mSegue').blur(); }
  function fecharMenu() { $('menu').hidden = folhaP.hidden = true; perguntando = false; emPausa = false; var p = ponte(); if (p) { p.pausar(false); p.acordar(); } antes = {}; foca(); }
  function voltar() { if (!$('inicio').hidden) return sair(); if (!folhaP.hidden && !perguntando) return fecharPontos(); if (emPausa) return sair(); if (rodando) abrirMenu(); else sair(); }
  // espera o jogo terminar de se guardar, no maximo 1,5 s
  var saindo = false;
  function sair() { if (saindo) return; var g = null; try { g = moldura && moldura.contentWindow.__guardando; } catch (e) {} if (!g) return irEmbora(); saindo = true; var fim = function () { if (saindo) { saindo = false; irEmbora(); } }; g.then(fim, fim); setTimeout(fim, 1500); }
  function irEmbora() { soltarTudo(); rodando = false; if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); if (DENTRO) manda({ domtvJogo: 'sair' }); else if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) history.back(); else location.href = '../'; }
  function tamanho(d) { gosto.t = Math.max(.7, Math.min(1.5, Math.round((gosto.t + d) * 10) / 10)); guarda(); $('mTamT').textContent = 'Tamanho ' + Math.round(gosto.t * 100) + '%'; arrumar(); arrumar(); pintar(); }
  function telaCheia() { var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) return; try { var r = f.call(d, { navigationUI: 'hide' }); if (r && r.then) r.then(function () { if (screen.orientation && screen.orientation.lock && jogo.gira) screen.orientation.lock(jogo.gira === 'deitado' ? 'landscape' : 'portrait').catch(function () {}); }).catch(function () {}); } catch (e) {} }
  var podeCheia = function () { return !NO_APP && !NA_TV && (document.fullscreenEnabled || document.webkitFullscreenEnabled) && !/iPhone|iPod/.test(navigator.userAgent); };

  // ---------- abre o jogo
  var tDemora, trava = null;
  function carregar(novo) {
    $('girando').hidden = false; $('gTexto').textContent = 'Abrindo ' + jogo.nome + '…' + (jogo.peso > 4 ? '\nNa primeira vez demora um pouco.' : ''); $('gDeNovo').hidden = true; usaSeta = false; $('seta').hidden = true;
    if (moldura) moldura.remove(); moldura = document.createElement('iframe'); moldura.id = 'jogo'; moldura.title = jogo.nome; moldura.setAttribute('allow', 'autoplay; fullscreen; gamepad; accelerometer; gyroscope; screen-wake-lock'); moldura.addEventListener('load', function () { clearTimeout(tDemora); setTimeout(function () { $('girando').hidden = true; foca(); }, 250); });
    moldura.src = jogo.url ? jogo.url + (novo === true ? '&novo=1' : '') : jogo.id + '/index.html'; $('palco').insertBefore(moldura, $('palco').firstChild); clearTimeout(tDemora); tDemora = setTimeout(function () { $('gTexto').textContent = 'Está demorando. Confira a internet.'; $('gDeNovo').hidden = false; }, 20000);
  }
  function acordado() { try { if (navigator.wakeLock && rodando && !document.hidden) navigator.wakeLock.request('screen').then(function (w) { trava = w; }).catch(function () {}); } catch (e) {} }
  function jogar() { $('inicio').hidden = true; rodando = true; if (TOQUE && podeCheia()) telaCheia(); mostrarControle(querControle()); carregar(); acordado(); try { var r = JSON.parse(localStorage.getItem('domtv.jogos.rec') || '[]').filter(function (x) { return x !== id; }); r.unshift(id); localStorage.setItem('domtv.jogos.rec', JSON.stringify(r.slice(0, 20))); } catch (e) {} manda({ domtvJogo: 'jogando', id: id }); }
  function usar(j) {
    jogo = j; ctl = j.ctl || null; document.title = j.nome + ' · Dom TV'; $('bNome').textContent = $('iNome').textContent = $('mNome').textContent = j.nome; $('iLinha').textContent = j.linha || '';
    $('iComo').textContent = $('mComo').textContent = j.como || ''; if (j.capa !== 0) $('inicio').style.backgroundImage = 'url("capas/' + j.id + '.jpg")'; giraOuNao(); B.dataset.menu = j.menu || 'e'; montarControle(); $('bCtl').hidden = !ctl; $('mCtl').hidden = !ctl; $('mCheia').hidden = !podeCheia(); $('iJogar').focus({ preventScroll: true }); if (!NA_TV) $('iJogar').blur();
  }
  function giraOuNao() { var emPe = innerHeight > innerWidth, t = ''; if (TOQUE && jogo) { if (jogo.gira === 'deitado' && emPe) t = 'Fica melhor com o celular deitado.'; if (jogo.gira === 'empe' && !emPe) t = 'Fica melhor com o celular em pé.'; } $('iGira').textContent = t; $('iGira').hidden = !t; }

  $('iJogar').onclick = jogar; $('iVoltar').onclick = sair; $('bVoltar').onclick = function () { abrirMenu(); }; $('bMenu').onclick = $('flutua').onclick = abrirMenu; $('bCtl').onclick = trocarControle; $('mSegue').onclick = fecharMenu;
  $('mDeNovo').onclick = function () { fecharMenu(); soltarTudo(); carregar(true); }; $('mCtl').onclick = function () { trocarControle(); fecharMenu(); }; $('mMenos').onclick = function () { tamanho(-.1); }; $('mMais').onclick = function () { tamanho(.1); }; $('mSair').onclick = sair; $('pVoltar').onclick = fecharPontos; $('mCheia').onclick = function () { fecharMenu(); telaCheia(); }; $('gDeNovo').onclick = carregar;
  addEventListener('resize', function () { medir(); arrumar(); arrumar(); pintar(); giraOuNao(); }); addEventListener('orientationchange', function () { setTimeout(function () { medir(); arrumar(); arrumar(); pintar(); }, 350); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (rodando && !emPausa) abrirMenu(); } else acordado(); });
  addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== moldura) { remoto = zero(); aplicarSeguro(); } }, 0); }); function aplicarSeguro() { if (jogo) aplicar(); }
  addEventListener('message', function (e) {
    var d = e.data || {}; if (!d.domtvJogo) return;
    if (e.source === window.parent && DENTRO) { if (d.domtvJogo === 'voltar') voltar(); if (d.domtvJogo === 'bordas') { ['t', 'r', 'b', 'l'].forEach(function (k) { dadas[k] = Math.max(0, Math.min(120, +d[k] || 0)); }); medir(); arrumar(); arrumar(); pintar(); } if (d.domtvJogo === 'tecla' && d.n) { if (d.sim) remoto.b[d.n] = 1; else delete remoto.b[d.n]; if (aberta()) { if (d.sim) { if (d.n === 'up' || d.n === 'down') mover(d.n === 'up' ? -1 : 1); else if (d.n === 'a' && document.activeElement) document.activeElement.click(); } remoto = zero(); } else aplicar(); } }
    else if (moldura && e.source === moldura.contentWindow) { if (d.domtvJogo === 'sistema') { ctl = d.ctl || null; $('bNome').textContent = $('mNome').textContent = d.nome || jogo.nome; montarControle(); mostrarControle(querControle()); arrumar(); } if (d.domtvJogo === 'menu') abrirMenu(); if (d.domtvJogo === 'pergunta') perguntar(); }
  });
  window.__tocador = { estado: function () { return { jogo: jogo && jogo.id, rodando: rodando, pausa: emPausa, pad: temPad, controle: !B.classList.contains('sem-ctl'), tela: tela, seta: usaSeta, pecas: pecas.map(function (p) { return { n: p.nome || p.lado, t: p.tipo, x: p.px, y: p.py }; }) }; }, ponte: ponte };

  manda({ domtvJogo: 'pronto' }); medir(); fetch('lista.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (l) { var j = l.jogos.find(function (x) { return x.id === id; }); if (!j) throw 0; usar(j); requestAnimationFrame(volta); if (q.get('ja') === '1') jogar(); }).catch(function () { $('iNome').textContent = 'Não achei este jogo'; $('iLinha').textContent = 'Confira a internet e tente de novo.'; $('iJogar').hidden = true; $('iVoltar').focus(); });
})();
