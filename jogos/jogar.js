/* Tocador de jogos do Dom TV: abre o jogo, mostra o controle na tela quando o aparelho e de toque,
   usa controle Bluetooth quando ha um ligado e o controle remoto na TV. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, B = document.body, q = new URLSearchParams(location.search), id = q.get('j') || '', NA_TV = q.get('tv') === '1', NO_APP = q.get('app') === '1', DENTRO = window.parent !== window;
  var NOMES = ['a', 'b', 'x', 'y', 'l', 'r', 'zl', 'zr', 'select', 'start', 'up', 'down', 'left', 'right'];
  var jogo = null, moldura = null, rodando = false, emPausa = false, ctl = null, temPad = false, dois = false;
  var TOQUE = !NA_TV && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && (matchMedia('(pointer: coarse)').matches || matchMedia('(any-pointer: coarse)').matches);
  var gosto = { t: 1, op: .62, esconde: {} }; try { gosto = Object.assign(gosto, JSON.parse(localStorage.getItem('domtv.jogos') || '{}')); } catch (e) {}
  var guarda = function () { try { localStorage.setItem('domtv.jogos', JSON.stringify(gosto)); } catch (e) {} };
  var ponte = function () { try { return moldura && moldura.contentWindow && moldura.contentWindow.__ponte; } catch (e) { return null; } };
  var tAviso; function avisar(t) { var a = $('aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(function () { a.classList.remove('on'); }, 2600); }
  var manda = function (o) { if (DENTRO) window.parent.postMessage(o, '*'); };
  if (NA_TV) B.classList.add('tv');

  // ---------- estado do controle: junta tela, Bluetooth e controle remoto
  var zero = function () { return { b: {}, lx: 0, ly: 0, rx: 0, ry: 0 }; }, tela = zero(), fisico = zero(), fisico2 = zero(), remoto = zero(), antes = {}, antes2 = {}, miraAntes = false;
  // um toque rapido demais, entre dois quadros do jogo, tambem conta: o botao fica apertado por pelo menos 45 ms
  var desceu = [{}, {}], tSolta = [];
  function segurar(b, quem) {
    var t = performance.now(), falta = 0, d = desceu[quem];
    NOMES.forEach(function (n) { if (b[n]) { if (!d[n]) d[n] = t; } else if (d[n]) { var r = d[n] + 45 - t; if (r > 0) { b[n] = 1; falta = Math.max(falta, r); } else d[n] = 0; } });
    if (falta) { clearTimeout(tSolta[quem]); tSolta[quem] = setTimeout(quem ? aplicar2 : aplicar, falta + 1); }
  }
  function juntar(F) { var e = zero(); F.forEach(function (f) { NOMES.forEach(function (n) { if (f.b[n]) e.b[n] = 1; }); ['lx', 'ly', 'rx', 'ry'].forEach(function (k) { if (Math.abs(f[k]) > Math.abs(e[k])) e[k] = f[k]; }); }); return e; }
  function paraPad(e) { return { b: e.b, lx: e.lx || (e.b.right || 0) - (e.b.left || 0), ly: e.ly || (e.b.down || 0) - (e.b.up || 0), rx: e.rx, ry: e.ry }; }
  function comSetas(e) { var d = Object.assign({}, e.b); if (e.lx < -.4) d.left = 1; if (e.lx > .4) d.right = 1; if (e.ly < -.4) d.up = 1; if (e.ly > .4) d.down = 1; return d; }
  function aplicar() {
    var p = ponte(); if (!p || emPausa) return; var e = juntar([tela, fisico, remoto]); segurar(e.b, 0);
    if (jogo.pad) p.estadoPad(paraPad(e));
    var d = jogo.ponteiro && !tela.toque ? Object.assign({}, e.b) : comSetas(e);
    NOMES.forEach(function (n) {
      var v = !!d[n]; if (v === !!antes[n]) return; antes[n] = v;
      if (p.botao(n, v)) return; if (jogo.ponteiro && usaSeta && (n === 'a' || n === 'b')) return;
      var m = jogo.mapa && jogo.mapa[n]; if (m && !(jogo.pad && !NA_TV && m === 'Enter')) p.tecla(m, v);
    });
    if (p.temMira) { var on = Math.hypot(e.rx, e.ry) > .25, s = Math.hypot(e.rx, e.ry) || 1; if (on || miraAntes) p.mira(e.rx / s, e.ry / s, on); miraAntes = on; }
  }
  // o segundo controle so e separado nos jogos que aceitam duas pessoas
  function aplicar2() {
    var p = ponte(); if (!p || emPausa || !dois) return; var e = juntar([fisico2]); segurar(e.b, 1); if (jogo.pad) p.estadoPad(paraPad(e), 1); var d = comSetas(e);
    NOMES.forEach(function (n) { var v = !!d[n]; if (v === !!antes2[n]) return; antes2[n] = v; if (p.botao(n, v, 1)) return; var m = jogo.mapa2 && jogo.mapa2[n]; if (m) p.tecla(m, v); });
  }
  function soltarTudo() { var p = ponte(), a = antes, a2 = antes2; tela = zero(); remoto = zero(); fisico2 = zero(); dedos = {}; antes = {}; antes2 = {}; desceu = [{}, {}]; tSolta.forEach(clearTimeout); if (p) { NOMES.forEach(function (n) { if (a[n]) p.botao(n, false); if (a2[n]) p.botao(n, false, 1); }); p.soltar(); if (jogo.pad) { p.estadoPad(zero()); if (dois && vagas[1] != null) p.estadoPad(zero(), 1); } } pintar(); }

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
    var deitado = innerWidth > innerHeight; B.classList.toggle('deitado', deitado); B.classList.toggle('empe', !deitado); B.classList.toggle('canhoto', !!gosto.canhoto);
    if (!ctl || B.classList.contains('sem-ctl')) return;
    var C = $('ctl'), r = C.getBoundingClientRect(), t = gosto.t, W = r.width, H = r.height, cs = getComputedStyle(document.documentElement), px = function (v) { return parseFloat(cs.getPropertyValue(v)) || 0; }; R = 52 * t;
    var sl = medidas.l, sr = medidas.r, sb = medidas.b, poe = function (el, x, y) { el.style.left = x + 'px'; el.style.top = y + 'px'; };
    var meioY = deitado ? H - sb - (Object.keys(ctl.bot || {}).length > 3 ? 106 : 92) * t : (H - sb) * .56, cxE = sl + (deitado ? 96 : Math.min(96, W * .25)) * t + (deitado ? 6 : 4), cxD = W - sr - (deitado ? 100 : Math.min(100, W * .26)) * t - (deitado ? 6 : 4);
    var troca = gosto.canhoto ? cxE : 0, vira = gosto.canhoto ? -1 : 1, meus = lugares();   // canhoto: os lados trocam, mas a ordem das letras continua a mesma
    if (troca) { cxE = cxD; cxD = troca; }
    // lugar escolhido pela pessoa (centro da peca, em fracao da area), sempre dentro da tela
    var escolhido = function (k, mw, mh) { var m = meus[k]; if (!Array.isArray(m) || !isFinite(m[0]) || !isFinite(m[1])) return null; return { x: Math.max(sl + mw, Math.min(W - sr - mw, m[0] * W)), y: Math.max(mh, Math.min(H - sb - mh, m[1] * H)) }; };
    pecas.forEach(function (p) {
      if (p.zona) {
        var m = escolhido(chavePeca(p), p.el.offsetWidth / 2, p.el.offsetHeight / 2), e = p.zona.style, raio = 115 * t; e.cssText = m ? 'left:' + (m.x - raio) + 'px;top:' + (m.y - raio) + 'px;right:auto;bottom:auto;width:' + raio * 2 + 'px;height:' + raio * 2 + 'px' : '';
        var z = p.zona.getBoundingClientRect(); p.cx = (m ? m.x : p.lado === 'l' ? cxE : cxD) - (z.left - r.left); p.cy = (m ? m.y : meioY) - (z.top - r.top); poe(p.el, p.cx, p.cy);
      }
      else {
        var qts = Object.keys(ctl.bot || {}), n = p.nome, x = cxD, y = meioY, d = 52 * t;
        if (p.meio) { var k = Object.keys(ctl.meio), i = k.indexOf(n), larg = 92 * t; x = W / 2 + (i - (k.length - 1) / 2) * larg - p.el.offsetWidth / 2; y = deitado ? H - sb - 42 * t : H - sb - 44 * t; }
        else if (n === 'l' || n === 'r') { x = n === 'l' ? sl + 10 : W - sr - 10 - p.el.offsetWidth; y = deitado ? Math.max(H * .3, H - sb - 250 * t) : 8; if (deitado) y = Math.min(y, meioY - 150 * t); }
        else if (qts.length === 1) { x = cxD; }
        else if (qts.length === 2) { var dd = n === qts[0] ? 1 : -1; x += (dd * 37 - 7 * vira) * t; y += (dd * vira > 0 ? -26 : 30) * t; }
        else if (qts.length === 3) { var j = qts.indexOf(n); x += (j - 1) * 74 * t - 8 * t * vira; y += (1 - j) * 16 * t * vira; }
        else { x += n === 'b' ? d : n === 'x' ? -d : 0; y += n === 'a' ? d : n === 'y' ? -d : 0; }
        var lw = p.el.offsetWidth / 2, lh = p.el.offsetHeight / 2, meu = escolhido(n, lw, lh), canto = p.meio || p.el.classList.contains('pil'); if (meu) { x = meu.x - (canto ? lw : 0); y = meu.y - (canto ? lh : 0); }
        poe(p.el, x, y); var b = p.el.getBoundingClientRect(); p.px = b.left + b.width / 2; p.py = b.top + b.height / 2; p.rx = b.width / 2 + 13 * t; p.ry = b.height / 2 + 13 * t;
        if (!p.alvo) { p.alvo = cria(C, 'alvo'); } p.alvo.style.cssText = 'left:' + (p.px - r.left - p.rx) + 'px;top:' + (p.py - r.top - p.ry) + 'px;width:' + p.rx * 2 + 'px;height:' + p.ry * 2 + 'px';
      }
    });
  }
  // cada desenho de controle guarda os seus lugares, separados por em pe, deitado e canhoto: jogos com os mesmos botoes dividem o arranjo
  function chavePeca(p) { return p.nome || (p.lado === 'l' ? 'esq' : 'dir'); }
  function chaveLugar() { var k = function (o) { return Object.keys(o || {}).join(','); }; return [innerWidth > innerHeight ? 'deitado' : 'empe', gosto.canhoto ? 'canhoto' : 'destro', ctl.esq || '', ctl.dir || '', k(ctl.bot), k(ctl.topo), k(ctl.meio)].join('|'); }
  function lugares() { var l = gosto.lugar && ctl && gosto.lugar[chaveLugar()]; return l && typeof l === 'object' ? l : {}; }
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
    dedos[ev.pointerId] = d; try { $('ctl').setPointerCapture(ev.pointerId); } catch (e) {} if (navigator.vibrate && p.tipo === 'bot' && gosto.vibra !== false) try { navigator.vibrate(9); } catch (e) {} recalcular();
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
  function mostrarControle(sim) { var on = !!(ctl && sim); B.classList.toggle('sem-ctl', !on); if (!on) { tela = zero(); aplicar(); } arrumar(); pintar(); $('bCtl').hidden = !ctl; $('mCtl').hidden = !ctl; $('mArruma').hidden = !on; if (!on && !$('arruma').hidden) fecharArruma(); $('mCtl').textContent = on ? 'Esconder os controles da tela' : 'Mostrar os controles na tela'; }
  var querControle = function () { var g = gosto.esconde[id]; return ctl && (g === undefined ? TOQUE && !temPad && !ctl.opcional : !g); };
  function trocarControle() { var on = B.classList.contains('sem-ctl'); gosto.esconde[id] = !on; guarda(); mostrarControle(on); }

  // ---------- arrumar os botoes da tela: tamanho, transparencia, canhoto e arrastar
  var arrasto = null;
  function abrirArruma() { $('menu').hidden = true; $('arruma').hidden = false; $('arruma').classList.remove('so-botoes'); B.classList.add('arrumando'); pintarArruma(); arrumar(); arrumar(); pintar(); desviar(); $('aPronto').focus({ preventScroll: true }); if (!temPad) $('aPronto').blur(); }
  function fecharArruma() { largar(); $('arruma').hidden = true; B.classList.remove('arrumando'); $('menu').hidden = false; var b = $('mArruma').hidden ? $('mSegue') : $('mArruma'); b.focus({ preventScroll: true }); if (!temPad) b.blur(); }
  function transparencia() { return Math.round((1 - gosto.op) * 10) * 10; }
  function pintarArruma() {
    $('mTamT').textContent = 'Tamanho ' + Math.round(gosto.t * 100) + '%'; $('mTraT').textContent = 'Transparência ' + transparencia() + '%'; $('mCanhoto').textContent = 'Canhoto: ' + (gosto.canhoto ? 'sim' : 'não'); $('mCanhoto').setAttribute('aria-pressed', !!gosto.canhoto);
    $('mPadrao').disabled = !Object.keys(lugares()).length; $('aTexto').textContent = 'Arraste os botões. Toque num lugar vazio para esconder estas opções.' + (innerWidth > innerHeight ? '' : ' A transparência aparece com o celular deitado.');
  }
  function mudou() { guarda(); arrumar(); arrumar(); pintar(); pintarArruma(); desviar(); }
  function transparente(d) { gosto.op = (100 - Math.max(0, Math.min(80, transparencia() + d))) / 100; mudou(); }
  // o painel fica em cima ou embaixo, onde cobrir menos botoes
  function desviar() {
    var A = $('arruma'), conta = function () { var q = $('aPainel').getBoundingClientRect(), s = 0; pecas.forEach(function (p) { var b = p.el.getBoundingClientRect(); s += Math.max(0, Math.min(q.right, b.right) - Math.max(q.left, b.left)) * Math.max(0, Math.min(q.bottom, b.bottom) - Math.max(q.top, b.top)); }); return s; };
    A.classList.remove('baixo'); if (!B.classList.contains('deitado')) return; var cima = conta(); if (!cima) return; A.classList.add('baixo'); if (conta() >= cima) A.classList.remove('baixo');
  }
  function pecaPerto(x, y) { var m = botaoEm(x, y); if (m) return m; return pecas.find(function (p) { if (!p.zona) return false; var b = p.el.getBoundingClientRect(); return Math.hypot(x - b.left - b.width / 2, y - b.top - b.height / 2) < b.width / 2 + 10; }); }
  function pegar(ev) {
    if (arrasto || ev.target.closest('#aPainel')) return; var p = pecaPerto(ev.clientX, ev.clientY), A = $('arruma'); if (!p) { if (A.classList.toggle('so-botoes')) avisar('Toque num lugar vazio para voltar às opções.'); return; } ev.preventDefault(); var b = p.el.getBoundingClientRect();
    arrasto = { p: p, dedo: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: b.left + b.width / 2 - ev.clientX, dy: b.top + b.height / 2 - ev.clientY, andou: false }; p.el.classList.add('pego'); try { $('arruma').setPointerCapture(ev.pointerId); } catch (e) {}
  }
  function arrastar(ev) {
    var a = arrasto; if (!a || a.dedo !== ev.pointerId) return; ev.preventDefault(); if (!a.andou && Math.hypot(ev.clientX - a.x, ev.clientY - a.y) < 6) return; a.andou = true; $('arruma').classList.add('levando');
    var r = $('ctl').getBoundingClientRect(), k = chaveLugar(), x = ev.clientX + a.dx, y = ev.clientY + a.dy, f = $('flutua').getBoundingClientRect(), mw = a.p.el.offsetWidth / 2 + 4, mh = a.p.el.offsetHeight / 2 + 4;
    if (f.width && x + mw > f.left && x - mw < f.right && y - mh < f.bottom) y = f.bottom + mh;   // nao deixa cobrir o botao de pausa
    if (!gosto.lugar || typeof gosto.lugar !== 'object') gosto.lugar = {}; if (!gosto.lugar[k]) gosto.lugar[k] = {}; var lim = function (v) { return Math.round(Math.max(0, Math.min(1, v)) * 1e4) / 1e4; };
    gosto.lugar[k][chavePeca(a.p)] = [lim((x - r.left) / r.width), lim((y - r.top) / r.height)]; arrumar(); pintar();
  }
  function largar(ev) { var a = arrasto; if (!a || (ev && ev.pointerId !== a.dedo)) return; arrasto = null; a.p.el.classList.remove('pego'); $('arruma').classList.remove('levando'); if (a.andou) mudou(); }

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
  var bAntes = {}, repete = 0, vagas = [], nPads = 0;   // vagas: qual controle e o do jogador 1, qual e o do 2
  var FIS = ['a', 'b', 'x', 'y', 'l', 'r', 'zl', 'zr', 'select', 'start'], DIRS = ['up', 'down', 'left', 'right'];
  function lerPads() {
    var l = []; try { l = Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(function (g) { return g && g.connected && g.buttons.length > 3; }); } catch (e) {}
    var acha = function (n) { return l.find(function (g) { return g.index === n; }); };
    vagas = vagas.map(function (n) { return n != null && acha(n) ? n : null; });
    l.forEach(function (g) { if (vagas.indexOf(g.index) < 0) { var v = vagas.indexOf(null); if (v < 0) vagas.push(g.index); else vagas[v] = g.index; } });
    if (!(dois && rodando)) vagas = vagas.filter(function (n) { return n != null; }); else while (vagas.length && vagas[vagas.length - 1] == null) vagas.pop();   // no jogo a dois, quem caiu volta para o seu lugar
    return vagas.map(function (n) { return n == null ? null : acha(n); });
  }
  function lerBotoes(g) {
    var n = zero(); if (!g) return n; var b = function (i) { var x = g.buttons[i]; return x && (x.pressed || x.value > .4); }, e = function (i) { var v = g.axes[i] || 0; return Math.abs(v) < .18 ? 0 : v; };
    FIS.forEach(function (k, i) { if (b(i)) n.b[k] = 1; }); DIRS.forEach(function (k, i) { if (b(12 + i)) n.b[k] = 1; }); n.lx = e(0); n.ly = e(1); n.rx = e(2); n.ry = e(3); n.pausa = !!(b(16) || (n.b.select && n.b.start)); return n;
  }
  function volta(t) {
    requestAnimationFrame(volta); var dt = Math.min(.05, (t - tUltimo) / 1000 || 0); tUltimo = t; var pads = lerPads(), q = pads.filter(Boolean).length;
    if (q !== nPads) {
      avisar(q < nPads ? (q ? 'Um controle desligou' : 'Controle desligado') : q > 1 ? (dois ? 'Segundo controle: jogador 2' : 'Segundo controle conectado') : 'Controle conectado'); nPads = q;
      if (!!q !== temPad) { temPad = !!q; if (jogo) { mostrarControle(querControle()); if (!$('inicio').hidden) pintarInicio(); } } if (jogo && !q) { fisico = zero(); aplicar(); } if (!$('menu').hidden) botoesDoMenu(); if (!q) captando = null;
    }
    if (q || nAntes) {
      var crus = pads.map(lerBotoes), n = juntar(crus), pausa = crus.some(function (c) { return c.pausa; }), desce = function (k) { return n.b[k] && !bAntes[k]; };
      if (captando) { var novo = FIS.find(desce); if (novo) trocarBotao(captando, novo); fisico = zero(); }
      else if (aberta()) {
        var dir = n.b.down || n.ly > .5 ? 1 : n.b.up || n.ly < -.5 ? -1 : 0; if (dir && t > repete) { mover(dir); repete = t + 240; } if (!dir) repete = 0; if (desce('a')) { var a = document.activeElement; if (a && a.click) a.click(); } if (desce('b')) voltar(); fisico = zero();
      } else if (pausa && !bAntes.pausa) abrirMenu();
      else if (rodando) {
        var l = crus.map(comTroca), n1 = dois ? l[0] || zero() : juntar(l), n2 = (dois && l[1]) || zero(), mudou = JSON.stringify(n1) !== JSON.stringify(fisico), mudou2 = JSON.stringify(n2) !== JSON.stringify(fisico2);
        fisico = n1; fisico2 = n2; if (mudou) aplicar(); if (mudou2) aplicar2();
      }
      bAntes = Object.assign({ pausa: pausa }, n.b);
    }
    nAntes = q;
    if (rodando) andarSeta(dt);
  }

  // ---------- trocar a funcao dos botoes: vale para o controle de videogame, um ajuste por jogo
  var nAntes = 0, captando = null, chaveBt = id, LETRA = { a: 'A', b: 'B', x: 'X', y: 'Y', l: 'LB', r: 'RB', zl: 'LT', zr: 'RT', select: 'Select', start: 'Start' }, ACAO = { Enter: 'Confirmar', Escape: 'Voltar', Space: 'Ação', ArrowUp: 'Cima', ArrowDown: 'Baixo', ArrowLeft: 'Esquerda', ArrowRight: 'Direita', KeyP: 'Pausar', KeyR: 'Recomeçar', KeyM: 'Som', KeyC: 'Câmera' };
  function trocas() { var t = gosto.botoes && gosto.botoes[chaveBt]; return t && typeof t === 'object' ? t : {}; }
  function acaoDe(bt) { var a = trocas()[bt]; return FIS.indexOf(a) >= 0 ? a : bt; }
  function comTroca(c) { var n = Object.assign({}, c, { b: {} }); delete n.pausa; Object.keys(c.b).forEach(function (k) { n.b[FIS.indexOf(k) >= 0 ? acaoDe(k) : k] = 1; }); return n; }
  function funcoes() {
    var r = [], vistos = {}, poe = function (n, t) { if (FIS.indexOf(n) >= 0) r.push({ n: n, t: t && t !== 1 ? String(t) : (ctl && ctl.letras && ctl.letras[n] ? 'Botão ' + ctl.letras[n] + ' do jogo' : 'Botão ' + LETRA[n] + ' do jogo') }); };
    if (jogo.acoes) Object.keys(jogo.acoes).forEach(function (n) { poe(n, jogo.acoes[n]); });
    else if (ctl && (ctl.bot || ctl.topo)) ['bot', 'topo', 'meio'].forEach(function (g) { Object.keys(ctl[g] || {}).forEach(function (n) { poe(n, ctl[g][n]); }); });
    else if (jogo.ponteiro) { poe('a', 'Clicar'); poe('b', 'Segundo clique'); }
    else if (jogo.pad) FIS.forEach(function (n) { poe(n); });
    else if (jogo.mapa) Object.keys(jogo.mapa).forEach(function (n) { var c = jogo.mapa[n]; if (vistos[c] || DIRS.indexOf(n) >= 0) return; vistos[c] = 1; poe(n, ACAO[c]); });
    r.forEach(function (x) { if (r.some(function (y) { return y !== x && y.t === x.t; })) x.dup = 1; }); r.forEach(function (x) { if (x.dup) x.t += ' (' + LETRA[x.n] + ')'; }); return r;
  }
  function trocarBotao(acao, novo) {
    var t = {}, velho; FIS.forEach(function (b) { t[b] = acaoDe(b); if (t[b] === acao) velho = b; }); t[velho] = t[novo]; t[novo] = acao; FIS.forEach(function (b) { if (t[b] === b) delete t[b]; });
    gosto.botoes = gosto.botoes || {}; if (Object.keys(t).length) gosto.botoes[chaveBt] = t; else delete gosto.botoes[chaveBt]; guarda(); captando = null; listarBotoes(acao);
  }
  function listarBotoes(foco) {
    var c = $('btLista'); c.textContent = ''; $('btTexto').textContent = captando ? 'Aperte no controle o botão que você quer usar.' : 'Escolha uma ação e depois aperte o botão novo.'; $('btPadrao').hidden = !Object.keys(trocas()).length;
    funcoes().forEach(function (f) {
      var b = document.createElement('button'), s = document.createElement('span'), k = document.createElement('b'); b.className = 'btn troca'; s.textContent = f.t; k.textContent = captando === f.n ? 'Aperte…' : LETRA[FIS.find(function (x) { return acaoDe(x) === f.n; })]; b.appendChild(s); b.appendChild(k);
      b.onclick = function () { captando = captando === f.n ? null : f.n; listarBotoes(f.n); }; c.appendChild(b); if (foco === f.n) b.focus();
    });
  }
  function abrirBotoes() { $('menu').hidden = true; $('botoes').hidden = false; captando = null; listarBotoes(); mover(1); }
  function fecharBotoes() { captando = null; $('botoes').hidden = true; $('menu').hidden = false; $('mBotoes').focus(); }

  // ---------- vibracao: o jogo avisa a batida, e treme o controle ou, sem controle, o celular
  var vibrando = [{ fim: 0, f: 0 }, { fim: 0, f: 0 }];
  function motor(g) { return g && g.vibrationActuator && g.vibrationActuator.playEffect ? g.vibrationActuator : null; }
  function vibrar(f, ms, quem) {
    f = Math.max(0, Math.min(1, +f || 0)); ms = Math.max(20, Math.min(600, +ms || 120)); if (!f || gosto.vibra === false || !rodando || emPausa) return;
    var t = performance.now(), v = vibrando[quem === 1 ? 1 : 0]; if (t < v.fim && f <= v.f) return; v.fim = t + ms; v.f = f;
    var pads = lerPads(); if (dois && quem != null) pads = [pads[quem]];
    if (!pads.some(Boolean)) { if (TOQUE && quem !== 1 && navigator.vibrate) try { navigator.vibrate(Math.round(ms * (.25 + f * .5))); } catch (e) {} return; }
    pads.forEach(function (g) { var m = motor(g); if (m) try { var r = m.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: f, weakMagnitude: f * .7 }); if (r && r.catch) r.catch(function () {}); } catch (e) {} });
  }
  function botoesDoMenu() { $('mBotoes').hidden = !temPad || !funcoes().length; $('mVibra').hidden = !(TOQUE && navigator.vibrate) && !lerPads().some(motor); $('mVibra').textContent = 'Vibração: ' + (gosto.vibra === false ? 'desligada' : 'ligada'); }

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
  // ---------- quem esta jogando: o recorde fica com o nome da pessoa (familia.js)
  var folhaQ = document.createElement('section'), F = window.Familia; folhaQ.className = 'folha'; folhaQ.id = 'quem'; folhaQ.hidden = true; folhaQ.setAttribute('role', 'dialog'); folhaQ.setAttribute('aria-modal', 'true'); folhaQ.setAttribute('aria-labelledby', 'qNome'); folhaQ.innerHTML = '<div class="cx"><h1 id="qNome">Quem vai jogar?</h1><p class="fraco">O recorde fica com o nome de quem jogou. As partidas guardadas continuam de todos.</p><div id="qLista"></div><form id="qForma"><input id="qNovo" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Outro nome" placeholder="Outro nome"><button class="btn">Pôr</button></form><button class="btn" id="qVoltar">Voltar</button></div>'; B.insertBefore(folhaQ, $('aviso'));
  function abrirQuem() {
    var c = $('qLista'), e = F.estado(), cheio = e.n.length >= F.MAX; c.textContent = '';
    var poe = function (txt, cls, f) { var b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = txt; b.onclick = function () { try { f(); fecharQuem(); } catch (x) { avisar('Sem espaço livre neste aparelho'); } }; c.appendChild(b); };
    e.n.forEach(function (n) { poe(n, n === e.q ? 'claro' : '', function () { F.escolher(n); }); });
    if (e.n.length) poe('Sem nome', e.q ? '' : 'claro', function () { F.escolher(''); });
    if (!cheio) ['Pai', 'Mãe', 'Filho', 'Filha', 'Avô', 'Avó'].forEach(function (n) { if (!F.achar(e.n, n)) poe('+ ' + n, 'novo', function () { F.criar(n); }); });
    $('qForma').hidden = NA_TV || cheio; $('qNovo').value = ''; $('inicio').hidden = true; folhaQ.hidden = false; folhaQ.scrollTop = 0; var a = c.querySelector('.claro') || c.firstChild || $('qVoltar'); a.focus({ preventScroll: true }); if (!NA_TV && !temPad) a.blur();
  }
  function fecharQuem() { folhaQ.hidden = true; $('inicio').hidden = false; pintarInicio(); $('iQuem').focus({ preventScroll: true }); if (!NA_TV && !temPad) $('iQuem').blur(); }
  var aberta = function () { return !$('arruma').hidden ? $('arruma') : !$('ajuda').hidden ? $('ajuda') : !folhaQ.hidden ? folhaQ : !$('inicio').hidden ? $('inicio') : !folhaP.hidden ? folhaP : !$('botoes').hidden ? $('botoes') : !$('menu').hidden ? $('menu') : null; };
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
  function abrirMenu() { if (!rodando || emPausa) return; soltarTudo(); try { if (moldura.contentWindow.__aoPausar) moldura.contentWindow.__aoPausar(); } catch (e) {} extras(); fisico = zero(); emPausa = true; var p = ponte(); if (p) p.pausar(true); $('menu').hidden = false; botoesDoMenu(); $('mSegue').focus({ preventScroll: true }); if (!NA_TV && !temPad) $('mSegue').blur(); }
  function fecharMenu() { $('menu').hidden = folhaP.hidden = true; perguntando = false; emPausa = false; var p = ponte(); if (p) { p.pausar(false); p.acordar(); } antes = {}; foca(); }
  function voltar() { if (!$('arruma').hidden) return fecharArruma(); if (!$('ajuda').hidden) return fecharAjuda(); if (!folhaQ.hidden) return fecharQuem(); if (!$('botoes').hidden) { if (captando) { captando = null; listarBotoes(); mover(1); } else fecharBotoes(); return; } if (!$('inicio').hidden) return sair(); if (!folhaP.hidden && !perguntando) return fecharPontos(); if (emPausa) return sair(); if (rodando) abrirMenu(); else sair(); }
  // espera o jogo terminar de se guardar, no maximo 1,5 s
  var saindo = false;
  function sair() { if (saindo) return; var g = null; try { g = moldura && moldura.contentWindow.__guardando; } catch (e) {} if (!g) return irEmbora(); saindo = true; var fim = function () { if (saindo) { saindo = false; irEmbora(); } }; g.then(fim, fim); setTimeout(fim, 1500); }
  function irEmbora() { soltarTudo(); rodando = false; if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); if (DENTRO) manda({ domtvJogo: 'sair' }); else if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) history.back(); else location.href = '../'; }
  function tamanho(d) { gosto.t = Math.max(.7, Math.min(1.5, Math.round((gosto.t + d) * 10) / 10)); mudou(); }
  function telaCheia() { var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) return; try { var r = f.call(d, { navigationUI: 'hide' }); if (r && r.then) r.then(function () { if (screen.orientation && screen.orientation.lock && jogo.gira) screen.orientation.lock(jogo.gira === 'deitado' ? 'landscape' : 'portrait').catch(function () {}); }).catch(function () {}); } catch (e) {} }
  var podeCheia = function () { return !NO_APP && !NA_TV && (document.fullscreenEnabled || document.webkitFullscreenEnabled) && !/iPhone|iPod/.test(navigator.userAgent); };

  // ---------- na primeira vez, antes de abrir, mostra o que cada botao faz; depois fica no botao da tela de inicio (inicio.js)
  function ajudaDeAgora() { if (!jogo || !window.Inicio || id === 'meu') return null; var como = temPad ? 'pad' : NA_TV ? 'tv' : TOQUE ? 'tela' : 'teclado', l = Inicio.ajuda(jogo, como, FIS.map(function (n) { var f = funcoes().find(function (x) { return x.n === n; }); return { n: n, l: LETRA[FIS.find(function (x) { return acaoDe(x) === n; })], t: f ? f.t : '' }; }), NO_APP); return l && { itens: l, chave: como + ':' + (jogo.ponteiro && id !== 'minado' ? 'seta' : id) }; }
  function verAjuda(a) { Inicio.desenhar($('aLista'), a.itens); gosto.ajuda = Object.assign({}, gosto.ajuda); gosto.ajuda[a.chave] = 1; guarda(); $('inicio').hidden = true; $('ajuda').hidden = false; $('ajuda').scrollTop = 0; $('aJogar').focus({ preventScroll: true }); if (!NA_TV && !temPad) $('aJogar').blur(); }
  function fecharAjuda() { $('ajuda').hidden = true; $('inicio').hidden = false; $('iAjuda').focus({ preventScroll: true }); if (!NA_TV && !temPad) $('iAjuda').blur(); }
  function comecar() { var a = ajudaDeAgora(); if (a && !(gosto.ajuda && gosto.ajuda[a.chave])) verAjuda(a); else jogar(); }
  function pintarInicio() { var r = window.Inicio ? Inicio.recorde(id) : ''; $('iRecorde').textContent = r; $('iRecorde').hidden = !r; $('iAjuda').hidden = !ajudaDeAgora(); $('iFamilia').hidden = !F; if (F) { $('iQuem').hidden = !F.tem(id); $('iQuem').textContent = F.quem() ? 'Joga: ' + F.quem() : 'Quem joga?'; $('iPlacar').textContent = F.tem(id) ? 'Placar' : 'Guardar progresso'; } }

  // ---------- abre o jogo
  var tDemora, trava = null;
  // barra de progresso dos jogos pesados: [KB, arquivos] que cada um baixa ate aparecer, ja descompactados (medido em 02/01/2027).
  // Os emuladores grandes dizem o tamanho na hora, pela mensagem 'sistema'. Se o jogo mudar de tamanho, a barra so fica menos exata.
  var CARGA = { hexgl: [1270, 37], carrinhos: [3788, 38], porquinho: [941, 7], torre: [883, 39], freedoom: [12007, 12] }, carga = null, tCarga = 0;
  function comecarCarga(c) { fimCarga(); carga = { kb: c[0], n: c[1], p: 0, mexeu: performance.now(), visto: -1, abriu: false, voo: [] }; $('carga').hidden = false; $('girando').classList.add('com-barra'); textoCarga(); pintarCarga(); tCarga = setInterval(andarCarga, 150); }
  function fimCarga() { clearInterval(tCarga); carga = null; $('carga').hidden = true; $('girando').classList.remove('com-barra'); }
  function textoCarga() { $('gDeNovo').hidden = true; $('gTexto').textContent = 'Abrindo ' + ($('bNome').textContent || jogo.nome) + '…' + (jogo.peso > 4 ? '\nNa primeira vez demora um pouco.' : ''); }
  function pintarCarga() { var n = Math.floor(carga.p * 100), c = $('carga'); c.firstElementChild.setAttribute('aria-valuenow', n); c.querySelector('i').style.transform = 'translateX(' + (n - 100) + '%)'; c.querySelector('b').textContent = n + '%'; }
  // arquivo grande so aparece na lista do navegador quando termina: aqui se conta o que ja chegou dele
  function contarVoo(w) { var manda = w.XMLHttpRequest.prototype.send; w.XMLHttpRequest.prototype.send = function () { var x = { n: 0 }, c = carga; if (c) { c.voo.push(x); this.addEventListener('progress', function (e) { x.n = e.loaded; }); this.addEventListener('loadend', function () { c.voo.splice(c.voo.indexOf(x), 1); }); } return manda.apply(this, arguments); }; }
  function chegou(w, r) { try { w.performance.getEntriesByType('resource').forEach(function (x) { r.n++; r.b += x.decodedBodySize || 0; }); for (var i = 0; i < w.frames.length; i++) chegou(w.frames[i], r); } catch (e) {} return r; }
  function andarCarga() {
    var w = moldura.contentWindow, c = carga, t = performance.now(), r = chegou(w, { n: 0, b: 0 }), b = c.voo.reduce(function (s, x) { return s + x.n; }, r.b), E = null, emu = false, falha = null;
    try { emu = !!w.EJS_player; E = w.EJS_emulator; falha = w.document.getElementById('falha'); } catch (e) {}
    c.p = Math.max(c.p, Math.min(.99, b ? b / 1024 / c.kb : r.n / c.n)); if (b + r.n !== c.visto) { c.visto = b + r.n; c.mexeu = t; if (!$('gDeNovo').hidden) textoCarga(); }
    if (falha && !falha.hidden || (emu ? E && (E.started || E.failedToStart) : c.abriu && (c.p > .97 || t - c.mexeu > 5000))) { fimCarga(); $('girando').hidden = true; foca(); return; }
    pintarCarga(); if (c.p > .98) $('gTexto').textContent = 'Preparando ' + ($('bNome').textContent || jogo.nome) + '…'; if (t - c.mexeu > 20000 && $('gDeNovo').hidden) { $('gTexto').textContent = c.p > .98 ? 'Está demorando. Tente de novo.' : 'Está demorando. Confira a internet.'; $('gDeNovo').hidden = false; }
  }
  function carregar(novo) {
    $('girando').hidden = false; fimCarga(); textoCarga(); if (CARGA[id]) comecarCarga(CARGA[id]); usaSeta = false; $('seta').hidden = true;
    if (moldura) moldura.remove(); moldura = document.createElement('iframe'); moldura.id = 'jogo'; moldura.title = jogo.nome; moldura.setAttribute('allow', 'autoplay; fullscreen; gamepad; accelerometer; gyroscope; screen-wake-lock'); moldura.addEventListener('load', function () { clearTimeout(tDemora); if (carga) carga.abriu = true; setTimeout(function () { if (!carga) $('girando').hidden = true; foca(); }, 250); });
    moldura.src = jogo.url ? jogo.url + (novo === true ? '&novo=1' : '') : jogo.id + '/index.html'; $('palco').insertBefore(moldura, $('palco').firstChild); clearTimeout(tDemora); if (!carga) tDemora = setTimeout(function () { $('gTexto').textContent = 'Está demorando. Confira a internet.'; $('gDeNovo').hidden = false; }, 20000);
  }
  function acordado() { try { if (navigator.wakeLock && rodando && !document.hidden) navigator.wakeLock.request('screen').then(function (w) { trava = w; }).catch(function () {}); } catch (e) {} }
  function jogar() { $('inicio').hidden = $('ajuda').hidden = true; rodando = true; if (TOQUE && podeCheia()) telaCheia(); mostrarControle(querControle()); carregar(); acordado(); try { var r = JSON.parse(localStorage.getItem('domtv.jogos.rec') || '[]').filter(function (x) { return x !== id; }); r.unshift(id); localStorage.setItem('domtv.jogos.rec', JSON.stringify(r.slice(0, 20))); } catch (e) {} manda({ domtvJogo: 'jogando', id: id }); }
  function usar(j) {
    jogo = j; ctl = j.ctl || null; dois = !!j.dois; document.title = j.nome + ' · Dom TV'; $('bNome').textContent = $('iNome').textContent = $('mNome').textContent = j.nome; $('iLinha').textContent = j.linha || '';
    $('iComo').textContent = $('mComo').textContent = j.como || ''; if (j.capa !== 0) $('inicio').style.backgroundImage = 'url("capas/' + j.id + '.jpg")'; giraOuNao(); pintarInicio(); B.dataset.menu = j.menu || 'e'; montarControle(); $('bCtl').hidden = !ctl; $('mCtl').hidden = !ctl; $('mCheia').hidden = !podeCheia(); $('iJogar').focus({ preventScroll: true }); if (!NA_TV) $('iJogar').blur();
  }
  function giraOuNao() { var emPe = innerHeight > innerWidth, t = ''; if (TOQUE && jogo) { if (jogo.gira === 'deitado' && emPe) t = 'Fica melhor com o celular deitado.'; if (jogo.gira === 'empe' && !emPe) t = 'Fica melhor com o celular em pé.'; } $('iGira').textContent = t; $('iGira').hidden = !t; }

  $('mBotoes').onclick = abrirBotoes; $('btVolta').onclick = fecharBotoes; $('btPadrao').onclick = function () { if (gosto.botoes) delete gosto.botoes[chaveBt]; guarda(); captando = null; listarBotoes(); mover(1); };
  $('mArruma').onclick = abrirArruma; $('aPronto').onclick = fecharArruma; $('mTraMenos').onclick = function () { transparente(-10); }; $('mTraMais').onclick = function () { transparente(10); };
  $('mCanhoto').onclick = function () { gosto.canhoto = !gosto.canhoto; mudou(); }; $('mPadrao').onclick = function () { if (gosto.lugar) delete gosto.lugar[chaveLugar()]; mudou(); };
  $('arruma').addEventListener('pointerdown', pegar); $('arruma').addEventListener('pointermove', arrastar); $('arruma').addEventListener('pointerup', largar); $('arruma').addEventListener('pointercancel', largar); $('arruma').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function virou() { if ($('arruma').hidden) return; largar(); pintarArruma(); desviar(); }
  $('mVibra').onclick = function () { gosto.vibra = gosto.vibra === false; guarda(); botoesDoMenu(); };
  $('iQuem').onclick = abrirQuem; $('qVoltar').onclick = fecharQuem; $('qForma').onsubmit = function (e) { e.preventDefault(); var n = ''; try { n = F.criar($('qNovo').value); } catch (x) { return avisar('Sem espaço livre neste aparelho'); } if (n) { $('qNovo').blur(); fecharQuem(); } else avisar('Escreva um nome'); };
  $('iPlacar').onclick = function () { location.replace('progresso.html' + location.search); };
  $('iJogar').onclick = comecar; $('aJogar').onclick = jogar; $('aVoltar').onclick = fecharAjuda; $('iAjuda').onclick = function () { var a = ajudaDeAgora(); if (a) verAjuda(a); }; $('iVoltar').onclick = sair; $('bVoltar').onclick = function () { abrirMenu(); }; $('bMenu').onclick = $('flutua').onclick = abrirMenu; $('bCtl').onclick = trocarControle; $('mSegue').onclick = fecharMenu;
  $('mDeNovo').onclick = function () { fecharMenu(); soltarTudo(); carregar(true); }; $('mCtl').onclick = function () { trocarControle(); fecharMenu(); }; $('mMenos').onclick = function () { tamanho(-.1); }; $('mMais').onclick = function () { tamanho(.1); }; $('mSair').onclick = sair; $('pVoltar').onclick = fecharPontos; $('mCheia').onclick = function () { fecharMenu(); telaCheia(); }; $('gDeNovo').onclick = carregar;
  addEventListener('resize', function () { medir(); arrumar(); arrumar(); pintar(); giraOuNao(); virou(); }); addEventListener('orientationchange', function () { setTimeout(function () { medir(); arrumar(); arrumar(); pintar(); virou(); }, 350); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (rodando && !emPausa) abrirMenu(); } else acordado(); });
  addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== moldura) { remoto = zero(); aplicarSeguro(); } }, 0); }); function aplicarSeguro() { if (jogo) aplicar(); }
  addEventListener('message', function (e) {
    var d = e.data || {}; if (!d.domtvJogo) return;
    if (e.source === window.parent && DENTRO) { if (d.domtvJogo === 'voltar') voltar(); if (d.domtvJogo === 'bordas') { ['t', 'r', 'b', 'l'].forEach(function (k) { dadas[k] = Math.max(0, Math.min(120, +d[k] || 0)); }); medir(); arrumar(); arrumar(); pintar(); } if (d.domtvJogo === 'tecla' && d.n) { if (d.sim) remoto.b[d.n] = 1; else delete remoto.b[d.n]; if (aberta()) { if (d.sim) { if (d.n === 'up' || d.n === 'down') mover(d.n === 'up' ? -1 : 1); else if (d.n === 'a' && document.activeElement) document.activeElement.click(); } remoto = zero(); } else aplicar(); } }
    else if (moldura && e.source === moldura.contentWindow) { if (d.domtvJogo === 'carregou' && carga) try { contarVoo(moldura.contentWindow); } catch (x) {} if (d.domtvJogo === 'vibrar') vibrar(d.f, d.ms, d.j); if (d.domtvJogo === 'sistema') { ctl = d.ctl || null; dois = !!d.dois; chaveBt = id === 'meu' ? 'meu:' + d.nome : id; $('bNome').textContent = $('mNome').textContent = d.nome || jogo.nome; montarControle(); mostrarControle(querControle()); arrumar(); if (d.carga) { $('girando').hidden = false; comecarCarga(d.carga); carga.abriu = true; try { contarVoo(moldura.contentWindow); } catch (x) {} } } if (d.domtvJogo === 'menu') abrirMenu(); if (d.domtvJogo === 'pergunta') perguntar(); }
  });
  window.__tocador = { estado: function () { return { jogo: jogo && jogo.id, rodando: rodando, pausa: emPausa, pad: temPad, pads: nPads, dois: dois, fisico: fisico, fisico2: fisico2, controle: !B.classList.contains('sem-ctl'), tela: tela, seta: usaSeta, pecas: pecas.map(function (p) { return { n: p.nome || p.lado, t: p.tipo, x: p.px, y: p.py }; }) }; }, ponte: ponte };

  manda({ domtvJogo: 'pronto' }); medir(); fetch('lista.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (l) { var j = l.jogos.find(function (x) { return x.id === id; }); if (!j) throw 0; usar(j); requestAnimationFrame(volta); if (q.get('ja') === '1') jogar(); }).catch(function () { $('iNome').textContent = 'Não achei este jogo'; $('iLinha').textContent = 'Confira a internet e tente de novo.'; $('iJogar').hidden = true; $('iVoltar').focus(); });
})();
