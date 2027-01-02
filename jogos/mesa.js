/* mesa.js: o que os jogos de mesa do Dom TV tem em comum: nivel do computador, modo para duas pessoas e conquistas.
   Cada jogo chama Mesa({...}) e recebe os botoes prontos. O que fica guardado e so daquele jogo (ponte.js separa). */
(function () {
  'use strict';
  var NIVEIS = ['Fácil', 'Médio', 'Difícil'];
  var le = function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  var poe = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var cria = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  var CSS = '.mesa-fundo{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(4,5,12,.82)}' +
    '.mesa-caixa{width:100%;max-width:430px;max-height:100%;overflow:auto;box-sizing:border-box;padding:18px;border-radius:18px;background:#141a3a;border:1px solid rgba(255,255,255,.16);color:#eef1ff;text-align:left}' +
    '.mesa-caixa h2{margin:0 0 10px;font-size:1.2rem}.mesa-caixa ul{list-style:none;margin:0 0 14px;padding:0}.mesa-caixa li{display:flex;gap:12px;align-items:center;padding:9px 0;border-top:1px solid rgba(255,255,255,.1)}' +
    '.mesa-caixa li i{font-style:normal;font-size:1.35rem;flex:none}.mesa-caixa li.nao i{filter:grayscale(1);opacity:.45}.mesa-caixa li b{display:block;font-size:1rem}.mesa-caixa li small{display:block;color:#b6bcd8;font-size:.86rem}' +
    '.mesa-caixa .btn{display:block;width:100%;min-height:52px}.btn:focus-visible{outline:3px solid #FFD60A;outline-offset:3px}' +
    '.mesa-aviso{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:21;width:max-content;max-width:92vw;box-sizing:border-box;padding:11px 18px;border-radius:14px;background:#FFD60A;color:#191500;font-weight:700;text-align:center;pointer-events:none}' +
    '.controls{flex-wrap:wrap!important}@media (max-width:480px) and (orientation:portrait){.controls .btn{padding:11px 14px!important}}';

  /* op: depois (botao "Novo jogo"), niveis (true/false), dupla (true/false), nivel (o de comeco), aoMudarNivel, aoMudarModo,
     conquistas: lista de [id, nome, explicacao, funcao(contas, partida) -> ganhou?] */
  window.Mesa = function (op) {
    var st = cria('style'); st.textContent = CSS; document.head.appendChild(st);
    var nivel = +le('nivel', op.nivel === undefined ? 1 : op.nivel), dupla = !!op.dupla && le('modo', '1') === '2', menor, fila = [], tAviso = 0, caixa = null;
    if (!(nivel >= 0 && nivel <= 2)) nivel = 1; menor = nivel;
    var contas = { v: 0, d: 0, e: 0, seguidas: 0, maior: 0, dupla: 0 }, ganhas = {};
    try { var g = JSON.parse(le('conquistas', '{}')) || {}; Object.keys(contas).forEach(function (k) { if (g.contas && g.contas[k] > 0) contas[k] = Math.floor(g.contas[k]); }); if (g.ganhas && typeof g.ganhas === 'object') ganhas = g.ganhas; } catch (e) {}

    var bModo = cria('button', 'btn'), bNivel = cria('button', 'btn'), bConq = cria('button', 'btn'); [bModo, bNivel, bConq].forEach(function (b) { b.type = 'button'; });
    var total = function () { return op.conquistas.filter(function (c) { return ganhas[c[0]]; }).length; };
    function pinta() {
      bModo.textContent = dupla ? 'Duas pessoas' : 'Uma pessoa'; bModo.setAttribute('aria-label', dupla ? 'Modo: duas pessoas. Mudar para jogar contra o computador' : 'Modo: uma pessoa. Mudar para duas pessoas');
      bNivel.textContent = 'Nível: ' + NIVEIS[nivel]; bNivel.style.display = dupla ? 'none' : '';
      bConq.textContent = '🏆 ' + total() + '/' + op.conquistas.length; bConq.setAttribute('aria-label', 'Conquistas: ' + total() + ' de ' + op.conquistas.length);
      window.dispatchEvent(new Event('resize'));   // os botoes mudaram de tamanho: o tabuleiro se ajeita
    }
    var ant = op.depois; if (op.dupla) { ant.after(bModo); ant = bModo; } if (op.niveis !== false) { ant.after(bNivel); ant = bNivel; } ant.after(bConq);
    bModo.onclick = function () { dupla = !dupla; poe('modo', dupla ? '2' : '1'); pinta(); op.aoMudarModo(); };
    bNivel.onclick = function () { nivel = (nivel + 1) % 3; menor = Math.min(menor, nivel); poe('nivel', nivel); pinta(); if (op.aoMudarNivel) op.aoMudarNivel(); };

    function avisa() {
      if (tAviso || !fila.length) return; var a = cria('div', 'mesa-aviso', '🏆 Conquista: ' + fila.shift()); a.setAttribute('role', 'status'); document.body.appendChild(a);
      tAviso = setTimeout(function () { a.remove(); tAviso = 0; avisa(); }, 2800);
    }
    function fecha() { if (caixa) { caixa.remove(); caixa = null; bConq.focus({ preventScroll: true }); } }
    bConq.onclick = function () {
      if (caixa) return; caixa = cria('div', 'mesa-fundo'); var c = cria('div', 'mesa-caixa'), ul = cria('ul'), b = cria('button', 'btn', 'Fechar'); b.type = 'button';
      c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', 'Conquistas'); c.appendChild(cria('h2', '', 'Conquistas: ' + total() + ' de ' + op.conquistas.length));
      op.conquistas.forEach(function (q) { var li = cria('li', ganhas[q[0]] ? '' : 'nao'), t = cria('span'), i = cria('i', '', ganhas[q[0]] ? '🏆' : '🔒'); i.setAttribute('aria-hidden', 'true'); t.appendChild(cria('b', '', q[1])); t.appendChild(cria('small', '', (ganhas[q[0]] ? 'Conseguida. ' : '') + q[2] + (q[4] && !ganhas[q[0]] ? ' (' + Math.min(contas[q[4]], q[5]) + ' de ' + q[5] + ')' : ''))); li.appendChild(i); li.appendChild(t); ul.appendChild(li); });
      c.appendChild(ul); c.appendChild(b); caixa.appendChild(c); document.body.appendChild(caixa); b.onclick = fecha; caixa.onclick = function (e) { if (e.target === caixa) fecha(); }; b.focus({ preventScroll: true });
    };

    var mesa = {
      nivel: function () { return nivel; }, dupla: function () { return dupla; }, aberta: function () { return !!caixa; },
      comecou: function () { menor = nivel; },
      /* quem: 1 voce (ou o primeiro jogador), 2 computador (ou o segundo), 0 empate. Trocar para um nivel mais facil no meio vale o mais facil. */
      acabou: function (quem, mais) {
        var p = Object.assign({ quem: quem, nivel: menor, dupla: dupla }, mais || {});
        if (dupla) contas.dupla++;
        else if (quem === 1) { contas.v++; contas.seguidas++; contas.maior = Math.max(contas.maior, contas.seguidas); } else { contas.seguidas = 0; if (quem === 2) contas.d++; else contas.e++; }
        op.conquistas.forEach(function (c) { if (!ganhas[c[0]] && c[3](contas, p)) { ganhas[c[0]] = 1; fila.push(c[1]); } });
        poe('conquistas', JSON.stringify({ contas: contas, ganhas: ganhas })); pinta(); avisa();
      }
    };
    pinta(); return mesa;
  };
  var so = function (f) { return function (c, p) { return !p.dupla && f(c, p); }; };
  window.Mesa.so = so;
  /* as que todo jogo tem; o nome do jogo entra no texto */
  window.Mesa.basicas = function (onde, comDupla) {
    return [
      ['primeira', 'Primeira vitória', 'Vença o computador uma vez.', function (c) { return c.v >= 1; }],
      ['dez', '10 vitórias ' + onde, 'Vença o computador 10 vezes.', function (c) { return c.v >= 10; }, 'v', 10],
      ['tres', 'Três seguidas', 'Vença três partidas sem perder nem empatar.', function (c) { return c.maior >= 3; }, 'maior', 3]
    ].concat(comDupla ? [['dupla', 'Em boa companhia', 'Termine uma partida no modo para duas pessoas.', function (c) { return c.dupla >= 1; }]] : []);
  };
})();
