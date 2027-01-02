/* Tabuleiro do Dom TV por cima das regras do JavaScript Chess. Você joga com as brancas. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, NIVEIS = [['Fácil', 1], ['Médio', 2], ['Difícil', 3]], PECAS = '♟♞♝♜♛♚';
  var pos, lances, sel = null, vez = 0, pensando = false, op = null, nivel = 0, casas = [];
  try { nivel = +localStorage.getItem('nivel') || 0; } catch (e) {} if (!NIVEIS[nivel]) nivel = 0;
  function guarda() { try { localStorage.setItem('partida', JSON.stringify(lances)); localStorage.setItem('nivel', nivel); } catch (e) {} }
  function refaz(l) { pos = new Chess.Position(); lances = []; l.forEach(function (i) { var m = pos.getMoves()[i]; if (!m) throw 0; pos.makeMove(m); lances.push(i); }); }
  function peca(i) { var p = pos.getPieceAtOrNull(i); return p === null ? null : { p: p, branca: pos.getColorBitboard(Chess.PieceColor.WHITE).isSet(i) }; }
  function minhaVez() { return !pensando && pos.getTurnColor() === Chess.PieceColor.WHITE && pos.getStatus() === 0; }
  for (var n = 0; n < 64; n++) (function (i) { var b = document.createElement('button'); b.className = Chess.isLight(Chess.getRank(i), Chess.getFile(i)) ? 'cl' : 'es'; b.dataset.base = b.className; b.onclick = function () { tocar(i); }; casas[i] = b; $('tab').appendChild(b); })((7 - (n >> 3)) * 8 + (n & 7));
  function pintar(recado) {
    var ult = pos.getLastMove(), dest = {}, st = pos.getStatus(), xeque = pos.isKingInCheck();
    if (sel !== null) pos.getMoves().forEach(function (m) { if (m.getFrom() === sel) dest[m.getTo()] = m; });
    casas.forEach(function (b, i) {
      var x = peca(i), c = b.dataset.base; b.textContent = x ? PECAS[x.p] + '\uFE0E' : ''; if (x) c += x.branca ? ' pb' : ' pp';
      if (ult && (ult.getFrom() === i || ult.getTo() === i)) c += ' ult'; if (dest[i]) c += ' pode' + (x ? ' come' : ''); if (xeque && x && x.p === Chess.Piece.KING && x.branca === (pos.getTurnColor() === Chess.PieceColor.WHITE)) c += ' xeque'; if (sel === i) c += ' sel';
      b.className = c; b.setAttribute('aria-label', Chess.getAlgebraicFromIndex(i));
    });
    $('nivel').textContent = 'Nível: ' + NIVEIS[nivel][0]; $('desfaz').disabled = pensando || lances.length < 2;
    $('msg').textContent = recado || (st === 1 ? (pos.getTurnColor() === Chess.PieceColor.WHITE ? 'Xeque-mate. O computador venceu.' : 'Xeque-mate. Você venceu!') : st ? 'Empate.' : pensando ? 'O computador está pensando…' : xeque ? 'Xeque! Proteja o rei.' : 'Sua vez. Você joga com as brancas.');
  }
  function jogar(m) { var l = pos.getMoves(), i = l.findIndex(function (x) { return x.getFrom() === m.getFrom() && x.getTo() === m.getTo() && x.getKind() === m.getKind(); }); pos.makeMove(l[i]); lances.push(i); sel = null; guarda(); computador(); }
  function computador() {
    if (pos.getStatus()) { if (pos.getStatus() === 1 && pos.getTurnColor() !== Chess.PieceColor.WHITE && window.__recorde) window.__recorde(nivel + 1); pintar(); return; } pensando = true; pintar(); var v = ++vez, ini = Date.now();
    if (!op) { op = new Worker('pensar.js'); op.onmessage = function (e) { if (e.data.vez !== vez) return; var v = vez; setTimeout(function () { if (v !== vez) return; pensando = false; pos.makeMove(pos.getMoves()[e.data.lance]); lances.push(e.data.lance); guarda(); pintar(); }, Math.max(0, 450 - (Date.now() - op.ini))); }; op.onerror = function () { op = null; pensando = false; pintar('O computador não respondeu. Toque em Voltar lance.'); }; }
    op.ini = ini; op.postMessage({ vez: v, lances: lances, nivel: NIVEIS[nivel][1] });
  }
  function tocar(i) {
    if (!minhaVez()) return; var ms = pos.getMoves(), x = peca(i);
    if (sel !== null) { var l = ms.filter(function (m) { return m.getFrom() === sel && m.getTo() === i; }); if (l.length > 1) return promover(l); if (l.length) return jogar(l[0]); }
    sel = x && x.branca && sel !== i ? i : null; pintar(x && x.branca && sel === i && !ms.some(function (m) { return m.getFrom() === i; }) ? 'Essa peça não tem para onde ir agora.' : '');
  }
  function promover(l) { $('quais').textContent = ''; [[4, 'Dama'], [3, 'Torre'], [2, 'Bispo'], [1, 'Cavalo']].forEach(function (o) { var m = l.find(function (x) { return x.getPromotedPiece() === o[0]; }); if (!m) return; var b = document.createElement('button'); b.textContent = o[1]; b.onclick = function () { $('promo').hidden = true; jogar(m); }; $('quais').appendChild(b); }); $('promo').hidden = false; }
  $('novo').onclick = function () { vez++; pensando = false; sel = null; refaz([]); guarda(); pintar(); };
  $('nivel').onclick = function () { nivel = (nivel + 1) % 3; guarda(); pintar(); };
  $('desfaz').onclick = function () { if (pensando) return; var q = pos.getTurnColor() === Chess.PieceColor.WHITE ? 2 : 1; sel = null; refaz(lances.slice(0, -q)); guarda(); pintar(); };
  try { refaz(JSON.parse(localStorage.getItem('partida') || '[]')); } catch (e) { refaz([]); }
  pintar(); if (pos.getTurnColor() !== Chess.PieceColor.WHITE) computador();
})();
