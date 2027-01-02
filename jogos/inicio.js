/* inicio.js: o que a tela de inicio do jogo mostra: o recorde, o desafio de hoje e o que cada botao faz.
   So le o que os jogos ja guardaram (ponte.js poe "jogo.<id>." na frente de cada nome). Quem chama e o jogar.js. */
(function () {
  'use strict';
  var num = function (n) { return Math.round(n).toLocaleString('pt-BR'); }, dois = function (n) { return (n < 10 ? '0' : '') + n; };
  var tempo = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + dois(s % 60); }, fino = function (s) { return s < 60 ? s.toFixed(1).replace('.', ',') + ' s' : Math.floor(s / 60) + ':' + dois(Math.floor(s % 60)) + ',' + Math.floor(s * 10 % 10); };
  var pontos = function (chave) { return function (g) { var v = +g(chave); return v > 0 ? 'Seu recorde: ' + num(v) + (v === 1 ? ' ponto' : ' pontos') : ''; }; };
  var json = function (t) { try { return JSON.parse(t); } catch (e) { return null; } };
  var vitorias = function (g) { var c = (json(g('conquistas')) || {}).contas || {}; return c.v > 0 ? 'Suas vitórias: ' + num(c.v) + (c.maior > 1 ? '. Melhor sequência: ' + num(c.maior) : '') : ''; };
  var tempos = function (l) { return function (g) { var t = l.filter(function (x) { return +g(x[0]) > 0; }).map(function (x) { return x[1] + ' em ' + tempo(+g(x[0])); }); return t.length ? 'Seu recorde: ' + t.join(', ') : ''; }; };
  var valor = function (f) { return function (g) { var v = +g('recorde'); return v > 0 ? f(v) : ''; }; };

  // cada jogo guarda de um jeito; jogo fora desta lista nao tem recorde para mostrar
  var LER = {
    hexgl: valor(function (v) { return 'Sua melhor corrida: ' + fino(v / 1000); }),
    carrinhos: function (g, chaves) { var m = null; chaves('volta.').forEach(function (k) { var v = +g(k); if (v > 0 && (!m || v < m[0])) m = [v, k.slice(6)]; }); return m ? 'Sua melhor volta: ' + fino(m[0]) + ' na pista ' + m[1] : ''; },
    porquinho: function (g) { var n = 0, p = json(g('libre-arcade:grugnetto-go:progress')) || {}; Object.keys(p).forEach(function (m) { if (p[m] && typeof p[m] === 'object') Object.keys(p[m]).forEach(function (f) { if (p[m][f] === true) n++; }); }); return n ? 'Fases vencidas: ' + n + ' de 32' : ''; },
    huggers: valor(function (v) { return v > 1 ? 'Seu recorde: chegou à fase ' + v : ''; }),
    underrun: valor(function (v) { return v > 3 ? 'Você já terminou os 3 andares' : v > 1 ? 'Seu recorde: chegou ao andar ' + v + ' de 3' : ''; }),
    nave: function (g) { var s = (json(g('radiusraid')) || {}).score; return s > 0 ? 'Seu recorde: ' + num(s) + ' pontos' : ''; },
    onoff: valor(function (v) { return v >= 25 ? 'Você já pegou as 25 estrelas' : 'Seu recorde: ' + v + (v === 1 ? ' estrela' : ' estrelas') + ' de 25'; }),
    dino: function (g) { var v = +g('distancia'); return v > 0 ? 'Seu recorde: ' + num(v * .025) + ' pontos' : ''; },
    minhoca: pontos('recorde'), blocos: pontos('recorde'), torre: pontos('recorde'),
    embaixadinhas: valor(function (v) { return 'Seu recorde: ' + num(v) + (v === 1 ? ' toque' : ' toques'); }),
    pinball: function (g) { var l = json(g('comet-pinball-scores')), v = +g('recorde') || 0; if (Array.isArray(l)) l.forEach(function (x) { if (x && x.score > v) v = x.score; }); return v > 0 ? 'Seu recorde: ' + num(v) + ' pontos' : ''; },
    golfe: function (g) { var v = +g('minigolf-best'); return v > 0 ? 'Seu recorde: ' + v + (v === 1 ? ' tacada' : ' tacadas') : ''; },
    bolhas: pontos('bubble-best'), frutas: pontos('fruitCatcherBest'), baloes: pontos('balloon-best'), tres: pontos('puzzleBestScore'), '2048': pontos('bestScore'),
    hextris: function (g) { var l = json(g('highscores')), v = Array.isArray(l) ? Math.max.apply(null, l.map(Number).concat(0)) : 0; return v > 0 ? 'Seu recorde: ' + num(v) + ' pontos' : ''; },
    defesa: valor(function (v) { return 'Seu recorde: ' + v + (v === 1 ? ' onda vencida' : ' ondas vencidas'); }),
    cores: function (g) { var v = +g('simon-best'); return v > 0 ? 'Seu recorde: ' + v + (v === 1 ? ' rodada' : ' rodadas') : ''; },
    numeros: valor(function (v) { return 'Seu recorde: ' + num(v) + ' jogadas'; }),
    memoria: tempos([['memory-cards-best-4', '4×4'], ['memory-cards-best-6', '6×6'], ['memory-cards-best-8', '8×8']]),
    sudoku: tempos([['sudoku-best-time-easy', 'fácil'], ['sudoku-best-time-medium', 'médio'], ['sudoku-best-time-hard', 'difícil']]),
    minado: valor(function (v) { return 'Seu recorde: ' + fino(v); }),
    caph: valor(function (v) { return v >= 25 ? 'Você já resolveu a última fase' : 'Seu recorde: resolveu até a fase ' + v + ' de 25'; }),
    xadrez: valor(function (v) { return 'Você já venceu no nível ' + (['fácil', 'médio', 'difícil'][v - 1] || 'fácil'); }),
    hockey: vitorias, damas: vitorias, reversi: vitorias, quatro: vitorias, velha: vitorias
  };
  var DIARIO = { sudoku: 1, minado: 1 };

  function recorde(id) {
    if (!LER[id]) return ''; var F = window.Familia, quem = F ? F.quem() : '', onde = function (k) { return F ? F.onde(id, k, quem) : 'jogo.' + id + '.' + k; }, g = function (k) { return localStorage.getItem(onde(k)); }, t = [];
    try {
      t.push(LER[id](g, function (c) { var r = []; var ini = onde(c); for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(ini) === 0) r.push(c + k.slice(ini.length)); } return r; }) || 'Ainda sem recorde. O primeiro pode ser hoje.');
      if (DIARIO[id]) {
        var d = json(g('desafio')) || {}, a = new Date(), dia = function (x) { return x.getFullYear() + '-' + dois(x.getMonth() + 1) + '-' + dois(x.getDate()); }, hoje = dia(a), ontem = dia(new Date(a.getFullYear(), a.getMonth(), a.getDate() - 1, 12));
        t.push(d.dia === hoje ? 'Desafio de hoje feito em ' + tempo(d.tempo) + (d.seguidos > 1 ? '. ' + d.seguidos + ' dias seguidos!' : '') : 'O desafio de hoje espera por você' + (d.dia === ontem && d.seguidos > 1 ? '. Você fez ' + d.seguidos + ' dias seguidos' : ''));
      }
    } catch (e) { return ''; }
    return t.join('\n');
  }

  // ---------- o que cada botao faz. dir = as direcoes; o resto tem o nome do botao do controle
  var LANCA = 'Lança a bola', PE = 'Palheta esquerda', PD = 'Palheta direita';
  var FAZ = {
    hexgl: { dir: 'Lados viram, cima acelera e baixo freia' }, carrinhos: { dir: 'Lados viram, cima acelera e baixo dá ré' },
    porquinho: { dir: 'Anda para os lados', a: 'Pula', teclas: [['← →', 'Anda'], ['↑', 'Pula']] },
    huggers: { dir: 'Anda para os lados', teclas: [['← →', 'Anda'], ['↑', 'Pula'], ['Z', 'Atira'], ['X', 'Rola'], ['C', 'Joga bomba']] },
    underrun: { dir: 'Anda', mira: 1 }, nave: { dir: 'Anda', mira: 1 },
    onoff: { dir: 'Anda para os lados', a: 'Pula', b: 'Troca entre o mundo claro e o escuro', teclas: [['← →', 'Anda'], ['↑', 'Pula'], ['Espaço', 'Troca entre o mundo claro e o escuro']] },
    freedoom: { dir: 'Anda e vira' }, dino: { dir: 'Cima pula e baixo abaixa', a: 'Pula', teclas: [['Espaço', 'Pula'], ['↓', 'Abaixa']] },
    minhoca: { dir: 'Vira a minhoca', a: 'Segure para cavar por baixo' },
    embaixadinhas: { dir: 'Escolhe o lado do chute', a: 'Chuta a bola', teclas: [['← →', 'Escolhe o lado do chute'], ['Espaço', 'Chuta a bola']] },
    pinball: { dir: 'Lados batem as palhetas e baixo lança a bola', a: LANCA, l: PE, x: PE, r: PD, b: PD, start: 'Pausa', teclas: [['←', PE], ['→', PD], ['Espaço', LANCA]] },
    hextris: { dir: 'Lados giram e baixo apressa', a: 'Começa', l: 'Gira', r: 'Gira', start: 'Pausa', teclas: [['← →', 'Gira'], ['↓', 'Apressa'], ['P', 'Pausa']] },
    frutas: { dir: 'Move a cesta', a: 'Começa', teclas: [['← →', 'Move a cesta'], ['Enter', 'Começa']] },
    '2048': { dir: 'Empurra os números', y: 'Começa de novo', start: 'Começa de novo', teclas: [['← ↑ ↓ →', 'Empurra os números'], ['R', 'Começa de novo']] },
    minado: { a: 'Abre a casa', b: 'Marca uma bomba', x: 'Marca uma bomba' },
    tobu: { dir: 'Anda para os lados', a: 'Pula e dá impulso no ar', start: 'Começa' }, renegade: { dir: 'Dirige', a: 'Usa a arma' }, tuff: { dir: 'Anda', a: 'Pula' }, porklike: { dir: 'Anda e ataca' },
    rebound: { dir: 'Move a bola', a: 'Quica mais alto' }, carazu: { dir: 'Anda', a: 'Pula', b: 'Usa a ação' }, wyrmhole: { dir: 'Desvia', a: 'Atira' }, ucity: { dir: 'Move o cursor', a: 'Constrói', b: 'Volta', select: 'Abre as opções' },
    libbet: { dir: 'Rola a bola' }, waternet: { dir: 'Escolhe o cano', a: 'Gira o cano' }, shock: { dir: 'Escolhe o par de golpes', a: 'Usa o golpe A do par', b: 'Usa o golpe B do par', select: 'Mostra os detalhes', start: 'Começa e pausa' }
  };
  var PAUSA = 'Pausa e mostra as opções', TV = { l: 'CH −', r: 'CH +', zl: 'CH −', zr: 'CH +', start: '▶❙❙' };
  /* como: tela, pad, tv ou teclado. botoes: [{n: nome, l: letra no controle, t: o que faz}]. Devolve [{b: [letras], n: nome, t: texto}] ou nada, quando a tela de inicio ja diz tudo */
  function ajuda(j, como, botoes, noApp) {
    var f = FAZ[j.id] || {}, c = j.ctl || {}, r = [], seta = !!j.ponteiro;
    var poe = function (b, n, t) { var x = r.find(function (y) { return y.t === t; }); if (x) { if (x.b.indexOf(b) < 0) x.b.push(b); } else r.push({ b: [b], n: n, t: t }); };
    var acao = botoes.map(function (b) { return { n: b.n, l: b.l, t: f[b.n] || (/^Botão .* do jogo$/.test(b.t) ? '' : b.t.replace(/ \([A-Za-z]+\)$/, '')) }; });
    Object.keys(f).forEach(function (n) { if (/^(a|b|x|y|l|r|zl|zr|select|start)$/.test(n) && !acao.some(function (b) { return b.n === n; })) acao.push({ n: n, l: '', t: f[n] }); });
    var util = acao.filter(function (b) { return b.t && !/clique$/.test(b.t); });
    if (como === 'tela') {
      if (!(c.bot || j.rom)) return null;
      if (f.dir) poe('dir', c.esq === 'manche' ? 'manche' : 'cruz', f.dir);
      if (c.dir === 'mira') poe('dir', 'manche', 'Lado direito: mira e atira');
      util.forEach(function (b) { if (!j.rom || /^(a|b|select|start)$/.test(b.n)) poe((c.letras && c.letras[b.n]) || (b.n === 'select' || b.n === 'start' ? ((c.meio || {})[b.n] || (b.n === 'start' ? 'Start' : 'Select')) : b.n.toUpperCase()), b.n, b.t); });
    } else if (como === 'pad') {
      if (seta) poe('dir', 'manche', 'Move a seta na tela'); else if (f.dir) poe('dir', 'manche', f.dir);
      if (f.mira) poe('dir', 'manche', 'Manche direito: mira e atira');
      util.forEach(function (b) { if (b.l && !(j.rom && /^(x|y|l|r|zl|zr)$/.test(b.n))) poe(b.l, b.n, seta && b.t === 'Clicar' ? 'Clica. Segure para arrastar' : b.t); });
    } else if (como === 'tv') {
      if (seta) poe('dir', 'cruz', 'Move a seta na tela'); else if (f.dir) poe('dir', 'cruz', f.dir);
      util.forEach(function (b) { if (b.n === 'a') poe('OK', 'ok', seta && !f.a ? 'Clica. Segure para arrastar' : b.t); });
      if (!seta) util.forEach(function (b) { if (TV[b.n] && (b.n === 'start' || /^z/.test(b.n) === !!noApp)) poe(TV[b.n], 'pil', b.t); });
      // no app, CH + e CH − sao os gatilhos: quando eles fazem o mesmo que L e R, o texto vem de la
      if (!seta && noApp && j.mapa) ['l', 'r'].forEach(function (n) { var z = 'z' + n, b = util.find(function (x) { return x.n === n; }); if (b && j.mapa[z] && j.mapa[z] === j.mapa[n]) poe(TV[z], 'pil', b.t); });
    } else {
      if (f.teclas) f.teclas.forEach(function (x) { poe(x[0], 'tecla', x[1]); });
      else if (!seta && j.mapa) {
        var TEC = { Enter: 'Enter', Escape: 'Esc', Space: 'Espaço' }, seg = { up: 1, down: 1, left: 1, right: 1 };
        if (f.dir) poe('← ↑ ↓ →', 'tecla', f.dir);
        util.forEach(function (b) { var k = j.mapa[b.n]; if (k && !seg[b.n] && !/^Arrow/.test(k)) poe(TEC[k] || k.replace(/^Key|^Digit/, ''), 'tecla', b.t); });
      }
      if (f.mira) poe('Mouse', 'tecla', 'Mira e atira');
      return r.length ? r : null;
    }
    // avanco rapido dos retros (retro/tocar.html): um toque liga, outro desliga. Na TV, so o app manda o CH + como gatilho
    var gz = botoes.find(function (b) { return b.n === 'zr'; }), rapido = !j.rom ? '' : como === 'tela' ? '»' : como === 'pad' ? gz && gz.l : noApp ? 'CH +' : '';
    if (rapido) poe(rapido, 'pil', 'Avança rápido. Aperte de novo para parar');
    if (!r.length) return null;
    poe(como === 'tv' ? 'Voltar' : como === 'tela' ? '❙❙' : LIGA, 'pil', PAUSA); return r;
  }
  var LIGA = 'Select + Start';

  function desenhar(caixa, itens) {
    caixa.textContent = '';
    itens.forEach(function (x) {
      var l = document.createElement('li'), g = document.createElement('span'), t = document.createElement('span'); g.className = 'aj-bs'; t.textContent = x.t;
      x.b.forEach(function (b) { var i = document.createElement('i'); if (b === 'dir') { i.className = 'aj-' + x.n; i.innerHTML = x.n === 'manche' ? '<u></u>' : '<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>'; i.setAttribute('role', 'img'); i.setAttribute('aria-label', x.n === 'manche' ? 'Manche' : 'Setas'); } else { i.className = b.length > 2 || x.n === 'pil' || x.n === 'tecla' ? 'pil' : 'bot ' + x.n; i.textContent = b; } g.appendChild(i); });
      l.appendChild(g); l.appendChild(t); caixa.appendChild(l);
    });
  }
  window.Inicio = { recorde: recorde, ajuda: ajuda, desenhar: desenhar };
})();
