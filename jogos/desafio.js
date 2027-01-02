/* desafio.js: desafio do dia. O tabuleiro sai da data do aparelho, entao e o mesmo para todo mundo, sem internet.
   Guarda so a primeira vez que o dia foi vencido e quantos dias seguidos a pessoa fez (inicio.js mostra na tela de inicio). */
(function () {
  'use strict';
  var MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var dois = function (n) { return (n < 10 ? '0' : '') + n; }, texto = function (d) { return d.getFullYear() + '-' + dois(d.getMonth() + 1) + '-' + dois(d.getDate()); };
  var partes = function (dia) { return dia.split('-').map(Number); }, antes = function (dia) { var p = partes(dia); return texto(new Date(p[0], p[1] - 1, p[2] - 1, 12)); };
  function le(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function poe(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  window.Desafio = {
    hoje: function () { return texto(new Date()); },        // new Date() e a hora de verdade; Date.now() desconta a pausa
    nome: function (dia) { var p = partes(dia); return p[2] + ' de ' + MES[p[1] - 1]; },
    // numeros sempre iguais para o mesmo texto, no lugar do Math.random
    sorteio: function (t) {
      var h = 2166136261, i; for (i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
      return function () { h = (h + 0x6D2B79F5) | 0; var x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    },
    // segundos do dia ja vencido, ou null
    feito: function (dia) { var d = le('desafio'); return d.dia === dia ? d.tempo : null; },
    venceu: function (dia, tempo) {
      var d = le('desafio'); if (d.dia >= dia) return { novo: false, seguidos: d.seguidos || 1 };
      d = { dia: dia, tempo: tempo, seguidos: d.dia === antes(dia) ? (d.seguidos || 0) + 1 : 1, total: (d.total || 0) + 1 }; poe('desafio', d); return { novo: true, seguidos: d.seguidos };
    },
    partida: function (dia) { var p = le('desafio-partida'); return p.dia === dia ? p : null; },
    guarda: function (p) { poe('desafio-partida', p); },
    seguidos: function (n) { return n > 1 ? ' ' + n + ' dias seguidos!' : ''; }
  };
})();
