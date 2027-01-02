/* Minhoca na Horta: jogo original do Dom TV.
   A minhoca cava a terra, come legumes e cresce. A cada canteiro limpo aparecem mais pedras.
   Cavar fundo (segurar A) passa por baixo do próprio corpo, mas gasta fôlego. */
(function () {
  'use strict';
  var c = document.getElementById('c'), x = c.getContext('2d'), W, H, T, ox, oy, CO = 15, LI = 15;
  var corpo, dir, fila, legume, pedras, pontos, canteiro, folego, fundo = false, estado = 'inicio', passo = 0, antes = 0, brilho = [], cresce, comidos, recorde = 0;
  try { recorde = +localStorage.getItem('recorde') || 0; } catch (e) {}
  var DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, TIPOS = ['cenoura', 'rabanete', 'batata'];
  var som, sons = { come: [520, 780, .09], canteiro: [392, 1046, .35], fim: [220, 70, .4] };
  function toca(n) { try { som = som || new (window.AudioContext || window.webkitAudioContext)(); var o = som.createOscillator(), g = som.createGain(), s = sons[n], t = som.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(s[0], t); o.frequency.exponentialRampToValueAtTime(s[1], t + s[2]); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.001, t + s[2]); o.connect(g); g.connect(som.destination); o.start(t); o.stop(t + s[2]); } catch (e) {} }
  function medir() { var d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); T = Math.floor(Math.min((W - 16) / CO, (H - 72) / LI)); ox = Math.floor((W - T * CO) / 2); oy = Math.floor(56 + (H - 64 - T * LI) / 2); }
  var em = function (l, a, b) { return l.some(function (p) { return p[0] === a && p[1] === b; }); };
  function livre() { var a, b, n = 0; do { a = Math.floor(Math.random() * CO); b = Math.floor(Math.random() * LI); } while (++n < 900 && (em(corpo, a, b) || em(pedras, a, b) || (Math.abs(a - corpo[0][0]) + Math.abs(b - corpo[0][1]) < 3))); return [a, b]; }
  function planta() { legume = livre().concat(TIPOS[Math.floor(Math.random() * 3)]); }
  function novo() { corpo = [[5, 7], [4, 7], [3, 7]]; dir = [1, 0]; fila = []; pedras = []; pontos = comidos = cresce = 0; canteiro = 1; folego = 1; brilho = []; estado = 'jogo'; planta(); }
  function fim() { estado = 'fim'; passo = 0; toca('fim'); if (pontos > recorde) { recorde = pontos; try { localStorage.setItem('recorde', recorde); } catch (e) {} } }
  function anda() {
    if (fila.length) { var d = fila.shift(); if (d[0] !== -dir[0] || d[1] !== -dir[1]) dir = d; }
    var a = (corpo[0][0] + dir[0] + CO) % CO, b = (corpo[0][1] + dir[1] + LI) % LI, baixo = fundo && folego > 0;
    if (em(pedras, a, b) || (!baixo && em(corpo.slice(0, -1), a, b))) return fim();
    corpo.unshift([a, b, baixo]); folego = Math.max(0, Math.min(1, folego + (baixo ? -.14 : .03)));
    if (!baixo && a === legume[0] && b === legume[1]) {
      pontos += 10 * canteiro; comidos++; cresce += 2; for (var i = 0; i < 10; i++) brilho.push({ x: a + .5, y: b + .5, vx: Math.random() * 6 - 3, vy: Math.random() * 6 - 4, t: .5 });
      if (comidos % 6 === 0) { canteiro++; cresce = 0; corpo = corpo.slice(0, 5); for (i = 0; i < 3; i++) pedras.push(livre()); toca('canteiro'); } else toca('come'); planta();
    }
    if (cresce > 0) cresce--; else corpo.pop();
  }
  function bola(a, b, r, cor) { x.fillStyle = cor; x.beginPath(); x.arc(ox + (a + .5) * T, oy + (b + .5) * T, r * T, 0, 7); x.fill(); }
  function desLegume(a, b, t, tempo) {
    x.save(); x.translate(ox + (a + .5) * T, oy + (b + .5) * T); var e = T * (1 + Math.sin(tempo / 180) * .06); x.scale(e, e);
    x.strokeStyle = '#7BD65A'; x.lineWidth = .1; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -.15); x.lineTo(-.18, -.44); x.moveTo(0, -.15); x.lineTo(0, -.48); x.moveTo(0, -.15); x.lineTo(.18, -.44); x.stroke();
    x.fillStyle = t === 'cenoura' ? '#FF8A3D' : t === 'rabanete' ? '#F2467C' : '#D9B26A'; x.beginPath(); if (t === 'cenoura') { x.moveTo(-.25, -.17); x.quadraticCurveTo(0, -.3, .25, -.17); x.lineTo(0, .44); } else x.ellipse(0, .1, t === 'batata' ? .34 : .28, .28, 0, 0, 7); x.fill(); x.restore();
  }
  function texto(t, y, tam, cor) { x.fillStyle = cor || '#FFF6E6'; x.textAlign = 'center'; x.font = '800 ' + tam + 'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; x.fillText(t, W / 2, y, W - 32); }
  function desenha(t) {
    x.fillStyle = '#2B1A12'; x.fillRect(0, 0, W, H); var i, j;
    for (i = 0; i < CO; i++) for (j = 0; j < LI; j++) { x.fillStyle = j % 2 ? '#5A3A26' : '#63412B'; x.fillRect(ox + i * T, oy + j * T, T + .5, T + .5); if ((i * 7 + j * 13) % 11 === 0) bola(i + .2, j - .15, .05, '#7A5439'); }
    pedras.forEach(function (p) { bola(p[0], p[1], .44, '#3C4152'); bola(p[0] - .08, p[1] - .1, .3, '#9AA2B8'); });
    if (legume) desLegume(legume[0], legume[1], legume[2], t);
    for (i = corpo.length - 1; i >= 0; i--) { x.globalAlpha = corpo[i][2] ? .35 : 1; bola(corpo[i][0], corpo[i][1], i ? .36 + .05 * (i % 2) : .47, i % 4 === 2 ? '#FFC9B8' : '#FF9E8F'); }
    x.globalAlpha = 1; var k = corpo[0], dx = dir[0] * .15, dy = dir[1] * .15, lx = dir[1] * .18, ly = dir[0] * .18; [1, -1].forEach(function (s) { bola(k[0] + dx + lx * s, k[1] + dy + ly * s, .13, '#fff'); bola(k[0] + dx * 1.4 + lx * s, k[1] + dy * 1.4 + ly * s, .07, '#1B1320'); });
    brilho.forEach(function (p) { x.globalAlpha = Math.max(0, p.t * 2); bola(p.x - .5, p.y - .5, .09, '#FFD60A'); }); x.globalAlpha = 1;
    x.textAlign = 'left'; x.font = '800 20px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'; x.fillStyle = '#FFF6E6'; x.fillText(pontos + ' pontos', ox + 54, 32); x.textAlign = 'right'; x.fillText('Canteiro ' + canteiro, ox + T * CO, 32);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(ox, 44, T * CO, 6); x.fillStyle = folego > .25 ? '#7CF0B5' : '#FF9AA8'; x.fillRect(ox, 44, T * CO * folego, 6);
    if (estado !== 'jogo') { x.fillStyle = 'rgba(20,10,6,.78)'; x.fillRect(0, 0, W, H); var m = H / 2, g = Math.min(40, W / 11); if (estado === 'inicio') { texto('Minhoca na Horta', m - 50, g); texto('Coma os legumes e desvie das pedras.', m - 8, 18, '#E9D6C3'); texto('Segure A ou toque com dois dedos para cavar fundo.', m + 20, 18, '#E9D6C3'); texto('Toque ou aperte A para começar', m + 66, 20, '#FFD60A'); } else { texto('Fim da escavação', m - 50, g); texto(pontos + ' pontos. Recorde: ' + recorde, m - 6, 20, '#E9D6C3'); texto('Toque ou aperte A para tentar de novo', m + 44, 20, '#FFD60A'); } }
  }
  function quadro(t) { requestAnimationFrame(quadro); var dt = Math.min(.1, (t - antes) / 1000 || 0); antes = t; passo += dt; brilho = brilho.filter(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; return p.t > 0; }); if (estado === 'jogo' && passo >= Math.max(.085, .17 - canteiro * .008)) { passo = 0; anda(); } desenha(t); }
  function comeca() { if (estado === 'jogo' || (estado === 'fim' && passo < .5)) return false; novo(); return true; }
  function vira(d) { var u = fila.length ? fila[fila.length - 1] : dir; if (estado === 'jogo' && fila.length < 2 && (u[0] !== d[0] || u[1] !== d[1])) fila.push(d); }
  addEventListener('keydown', function (e) { if (DIR[e.key]) { e.preventDefault(); vira(DIR[e.key]); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !comeca()) fundo = true; } });
  addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') fundo = false; });
  var dedos = {}; addEventListener('pointerdown', function (e) { dedos[e.pointerId] = [e.clientX, e.clientY]; if (Object.keys(dedos).length > 1) fundo = true; else comeca(); });
  addEventListener('pointermove', function (e) { var d = dedos[e.pointerId]; if (!d) return; var a = e.clientX - d[0], b = e.clientY - d[1]; if (Math.max(Math.abs(a), Math.abs(b)) < 22) return; vira(Math.abs(a) > Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)]); dedos[e.pointerId] = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (t) { addEventListener(t, function (e) { delete dedos[e.pointerId]; if (Object.keys(dedos).length < 2) fundo = false; }); });
  addEventListener('resize', medir); medir(); novo(); estado = 'inicio'; requestAnimationFrame(quadro);
  window.__minhoca = function () { return { estado: estado, corpo: corpo, legume: legume, pedras: pedras, dir: dir, pontos: pontos, canteiro: canteiro }; };
})();
