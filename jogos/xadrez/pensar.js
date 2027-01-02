/* o computador pensa aqui, fora da tela, para nada travar */
importScripts('chess.js', 'bitboard.js', 'zobrist.js', 'move.js', 'position.js', 'ai.js');
onmessage = function (e) {
  var p = new Chess.Position(); e.data.lances.forEach(function (i) { p.makeMove(p.getMoves()[i]); });
  var l = p.getMoves(), m = new Chess.AI().search(p, e.data.nivel), i = m ? l.findIndex(function (x) { return x.getFrom() === m.getFrom() && x.getTo() === m.getTo() && x.getKind() === m.getKind(); }) : 0;
  postMessage({ vez: e.data.vez, lance: Math.max(0, i) });
};
