/* familia.js: quem esta jogando, o recorde de cada pessoa e a juncao do progresso de dois aparelhos.
   Sem nome escolhido tudo fica como antes, em "jogo.<id>.<chave>". Com um nome, so os recordes mudam de lugar:
   "familia.<nome>.<id>.<chave>". Partidas, fases abertas e pontos salvos continuam de todos. Quem desvia e a ponte.js. */
(function () {
  'use strict';
  var CHAVE = 'domtv.familia', MAX = 12;
  var num = function (n) { return Math.round(n).toLocaleString('pt-BR'); }, dois = function (n) { return (n < 10 ? '0' : '') + n; };
  var tempo = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + dois(s % 60); }, fino = function (s) { return s < 60 ? s.toFixed(1).replace('.', ',') + ' s' : Math.floor(s / 60) + ':' + dois(Math.floor(s % 60)) + ',' + Math.floor(s * 10 % 10); };
  var de = function (um, varios) { return function (v) { return num(v) + ' ' + (v === 1 ? um : varios); }; }, pts = de('ponto', 'pontos');
  var json = function (t) { try { var x = JSON.parse(t); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } };

  // ---------- de onde sai o numero de cada jogo. ch: chaves que sao de cada pessoa. ler(g, lista) -> [{c: categoria, v: valor, m: menor e melhor, t: texto}]
  var um = function (v, t, m, c) { return v > 0 && isFinite(v) ? [{ c: c || '', v: v, m: !!m, t: t(v) }] : []; };
  var simples = function (ch, t, m) { return { ch: [ch], n: 1, m: !!m, ler: function (g) { return um(+g(ch), t, m); } }; };
  var varios = function (l) { return { ch: l.map(function (x) { return x[0]; }), n: 1, m: true, ler: function (g) { return [].concat.apply([], l.map(function (x) { return um(+g(x[0]), tempo, true, x[1]); })); } }; };
  var mesa = { ch: ['conquistas'], ler: function (g) { return um(+((json(g('conquistas')) || {}).contas || {}).v, de('vitória', 'vitórias')); } };
  var maiorDa = function (l, f) { return Array.isArray(l) ? l.reduce(function (m, x) { var v = +f(x); return v > m ? v : m; }, 0) : 0; };
  var JOGOS = {
    hexgl: simples('recorde', function (v) { return fino(v / 1000); }, true),
    carrinhos: { ch: ['volta.*'], n: 1, m: true, ler: function (g, lista) { return [].concat.apply([], lista('volta.').sort().map(function (k) { return um(+g(k), fino, true, 'Pista ' + k.slice(6)); })); } },
    huggers: simples('recorde', function (v) { return 'fase ' + v; }), underrun: simples('recorde', function (v) { return v > 3 ? 'terminou' : 'andar ' + v; }),
    nave: { ch: ['radiusraid'], ler: function (g) { return um(+(json(g('radiusraid')) || {}).score, pts); } },
    onoff: simples('recorde', de('estrela', 'estrelas')), dino: simples('distancia', function (v) { return pts(Math.round(v * .025)); }),
    minhoca: simples('recorde', pts), blocos: simples('recorde', pts), torre: simples('recorde', pts), embaixadinhas: simples('recorde', de('toque', 'toques')),
    pinball: { ch: ['recorde', 'comet-pinball-scores'], ler: function (g) { return um(Math.max(+g('recorde') || 0, maiorDa(json(g('comet-pinball-scores')), function (x) { return x && x.score; })), pts); } },
    golfe: simples('minigolf-best', de('tacada', 'tacadas'), true), bolhas: simples('bubble-best', pts), frutas: simples('fruitCatcherBest', pts), baloes: simples('balloon-best', pts), tres: simples('puzzleBestScore', pts), '2048': simples('bestScore', pts),
    hextris: { ch: ['highscores'], ler: function (g) { return um(maiorDa(json(g('highscores')), Number), pts); } },
    defesa: simples('recorde', de('onda', 'ondas')), cores: simples('simon-best', de('rodada', 'rodadas')), numeros: simples('recorde', de('jogada', 'jogadas'), true),
    memoria: varios([['memory-cards-best-4', '4×4'], ['memory-cards-best-6', '6×6'], ['memory-cards-best-8', '8×8']]),
    sudoku: varios([['sudoku-best-time-easy', 'Fácil'], ['sudoku-best-time-medium', 'Médio'], ['sudoku-best-time-hard', 'Difícil']]),
    minado: simples('recorde', fino, true), caph: simples('recorde', function (v) { return 'fase ' + v; }), xadrez: simples('recorde', function (v) { return 'nível ' + (['fácil', 'médio', 'difícil'][v - 1] || v); }),
    hockey: mesa, damas: mesa, reversi: mesa, quatro: mesa, velha: mesa
  };
  var tem = function (id) { return Object.prototype.hasOwnProperty.call(JOGOS, id); };
  var bate = function (ch, k) { return ch.slice(-1) === '*' ? k.indexOf(ch.slice(0, -1)) === 0 : ch === k; };
  var dele = function (id, k) { return tem(id) && JOGOS[id].ch.some(function (c) { return bate(c, String(k)); }); };

  // ---------- os nomes
  function limpo(n) { return String(n == null ? '' : n).replace(/[.<>"\\|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 14).trim(); }
  var igual = function (a, b) { return a.toLocaleLowerCase('pt-BR') === b.toLocaleLowerCase('pt-BR'); };
  function estado() {
    var e = null, n = []; try { e = json(localStorage.getItem(CHAVE)); } catch (x) {} e = e || {};
    (Array.isArray(e.n) ? e.n : []).forEach(function (x) { x = limpo(x); if (x && n.length < MAX && !n.some(function (y) { return igual(x, y); })) n.push(x); });
    return { n: n, q: n.indexOf(e.q) >= 0 ? e.q : '' };
  }
  var guarda = function (e) { localStorage.setItem(CHAVE, JSON.stringify({ n: e.n, q: e.q })); };
  var achar = function (l, n) { return l.filter(function (x) { return igual(x, n); })[0] || ''; };
  function escolher(n) { var e = estado(); e.q = achar(e.n, String(n || '')); guarda(e); return e.q; }
  function criar(n) { n = limpo(n); if (!n) return ''; var e = estado(), ja = achar(e.n, n); if (!ja) { if (e.n.length >= MAX) return ''; e.n.push(n); ja = n; } e.q = ja; guarda(e); return ja; }
  function chaves(pre) { var r = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(pre) === 0) r.push(k); } return r; }
  function tirar(n) { var e = estado(); chaves('familia.' + n + '.').forEach(function (k) { localStorage.removeItem(k); }); e.n = e.n.filter(function (x) { return x !== n; }); if (e.q === n) e.q = ''; guarda(e); }
  var pasta = function (nome, id) { return nome ? 'familia.' + nome + '.' + id + '.' : 'jogo.' + id + '.'; };
  var onde = function (id, k, nome) { return pasta(nome && dele(id, k) ? nome : '', id) + k; };

  // ---------- placar: por jogo e categoria, do melhor para o pior. Nome vazio = recorde de quando ninguem tinha nome
  function placar(id) {
    if (!tem(id)) return []; var cats = [];
    [''].concat(estado().n).forEach(function (nome) {
      var p = pasta(nome, id), l = JOGOS[id].ler(function (k) { return localStorage.getItem(p + k); }, function (c) { return chaves(p + c).map(function (k) { return k.slice(p.length); }); });
      l.forEach(function (x) { var c = cats.filter(function (y) { return y.c === x.c; })[0]; if (!c) cats.push(c = { c: x.c, l: [] }); c.l.push({ n: nome, v: x.v, m: x.m, t: x.t }); });
    });
    cats.forEach(function (c) { c.l.sort(function (a, b) { return a.m ? a.v - b.v : b.v - a.v; }); c.l.forEach(function (x, i) { x.p = i && c.l[i - 1].v === x.v ? c.l[i - 1].p : i + 1; }); });
    return cats;
  }

  // ---------- juntar: o que fica quando os dois aparelhos tem a mesma chave. null = o que chegou nao presta
  var bom = function (v) { return isFinite(v) && v > 0; }, natural = function (o) { var r = {}; Object.keys(o || {}).forEach(function (k) { if (k !== '__proto__') r[k] = o[k]; }); return r; };
  function somarVerdades(a, b) { var r = natural(a); Object.keys(natural(b)).forEach(function (k) { var x = r[k], y = b[k]; r[k] = x && y && typeof x === 'object' && typeof y === 'object' ? somarVerdades(x, y) : x === undefined || x === false || (typeof y === 'number' && typeof x === 'number' && y > x) ? y : x; }); return r; }
  var ESPECIAL = {
    conquistas: function (a, b) { var r = { contas: natural(a.contas), ganhas: natural(a.ganhas) }; Object.keys(natural(b.contas)).forEach(function (k) { var v = +b.contas[k]; if (bom(v) && !(r.contas[k] >= v)) r.contas[k] = v; }); Object.keys(natural(b.ganhas)).forEach(function (k) { r.ganhas[k] = 1; }); return r; },
    radiusraid: function (a, b) { return +b.score > (+a.score || 0) ? b : a; },
    highscores: function (a, b) { return [].concat(a, b).map(Number).filter(bom).sort(function (x, y) { return y - x; }).filter(function (x, i, l) { return !i || l[i - 1] !== x; }).slice(0, 3); },
    'comet-pinball-scores': function (a, b) { var v = {}; return [].concat(a, b).filter(function (x) { var k = x && JSON.stringify(x); if (!x || !bom(+x.score) || v[k]) return false; return v[k] = true; }).sort(function (x, y) { return y.score - x.score; }).slice(0, 10); },
    'libre-arcade:grugnetto-go:progress': somarVerdades,
    desafio: function (a, b) { return String(b.dia || '') > String(a.dia || '') ? b : a; }
  };
  function juntar(id, k, velho, novo) {
    novo = String(novo);
    if (Object.prototype.hasOwnProperty.call(ESPECIAL, k) && (k !== 'highscores' || id === 'hextris')) {
      var b = json(novo); if (!b) return null; var vazio = Array.isArray(b) ? [] : {}, a = velho === null ? vazio : json(velho) || vazio; if (Array.isArray(a) !== Array.isArray(b)) a = vazio;
      try { return JSON.stringify(ESPECIAL[k](a, b)); } catch (e) { return null; }
    }
    if (dele(id, k)) { if (!bom(+novo)) return null; if (velho === null || !bom(+velho)) return novo; return (JOGOS[id].m ? +novo < +velho : +novo > +velho) ? novo : velho; }
    return novo;
  }
  // da os recordes sem nome para alguem. Fica sempre o melhor
  function passar(nome) {
    nome = achar(estado().n, String(nome)); if (!nome) return 0; var n = 0;
    Object.keys(JOGOS).forEach(function (id) { var p = pasta('', id), foi = false; chaves(p).forEach(function (c) { var k = c.slice(p.length); if (!dele(id, k)) return; var v = juntar(id, k, localStorage.getItem(pasta(nome, id) + k), localStorage.getItem(c)); if (v !== null) localStorage.setItem(pasta(nome, id) + k, v); localStorage.removeItem(c); foi = true; }); if (foi) n++; });
    return n;
  }
  window.Familia = { tem: tem, dele: dele, onde: onde, pasta: pasta, estado: estado, quem: function () { return estado().q; }, limpo: limpo, achar: achar, escolher: escolher, criar: criar, tirar: tirar, chaves: chaves, placar: placar, juntar: juntar, passar: passar, jogos: Object.keys(JOGOS), MAX: MAX, CHAVE: CHAVE };
})();
