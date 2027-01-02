/* Damas com as regras brasileiras: captura obrigatoria e pela maioria, pedra come para tras, dama anda a distancia.
   Tela da GameLabz (MIT); regras, computador e modo para duas pessoas (mesa.js) feitos para o Dom TV. */
(() => {
  'use strict';
  const el = (i) => document.getElementById(i), N = 8, D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const dentro = (r, c) => r >= 0 && r < N && c >= 0 && c < N, lado = (p) => (p ? (p % 2 ? 1 : 2) : 0), ehDama = (p) => p > 2;   // 1 e 3 sao suas, 2 e 4 do computador
  function inicio() { const b = []; for (let r = 0; r < N; r++) { b.push([]); for (let c = 0; c < N; c++) b[r].push((r + c) % 2 ? (r < 3 ? 2 : r > 4 ? 1 : 0) : 0); } return b; }
  function capturas(b, r, c) {
    const p = b[r][c], eu = lado(p), dama = ehDama(p), out = [], livre = (i, j) => dentro(i, j) && (!b[i][j] || (i === r && j === c));
    const anda = (y, x, passos, caps) => {
      let segue = false;
      for (const [dy, dx] of D) {
        let i = y + dy, j = x + dx;
        if (dama) while (livre(i, j)) { i += dy; j += dx; }
        if (!dentro(i, j) || livre(i, j) || lado(b[i][j]) === eu || caps.some((k) => k[0] === i && k[1] === j)) continue;
        const cap = [i, j]; i += dy; j += dx;
        while (livre(i, j)) { segue = true; anda(i, j, passos.concat([[i, j]]), caps.concat([cap])); if (!dama) break; i += dy; j += dx; }
      }
      if (!segue && caps.length) out.push({ de: [r, c], passos, caps });
    };
    anda(r, c, [], []); return out;
  }
  function jogadas(b, quem) {
    let caps = [], l = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (lado(b[r][c]) === quem) caps = caps.concat(capturas(b, r, c));
    if (caps.length) { const m = Math.max(...caps.map((x) => x.caps.length)); return caps.filter((x) => x.caps.length === m); }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const p = b[r][c]; if (lado(p) !== quem) continue;
      for (const [dy, dx] of D) { if (!ehDama(p) && dy !== (quem === 1 ? -1 : 1)) continue; let i = r + dy, j = c + dx; while (dentro(i, j) && !b[i][j]) { l.push({ de: [r, c], passos: [[i, j]], caps: [] }); if (!ehDama(p)) break; i += dy; j += dx; } }
    }
    return l;
  }
  function aplicar(b, m) {
    const n = b.map((x) => x.slice()), p = n[m.de[0]][m.de[1]], f = m.passos[m.passos.length - 1]; n[m.de[0]][m.de[1]] = 0; m.caps.forEach((k) => { n[k[0]][k[1]] = 0; });
    n[f[0]][f[1]] = p === 1 && f[0] === 0 ? 3 : p === 2 && f[0] === N - 1 ? 4 : p; return n;
  }
  function nota(b) { let s = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = b[r][c]; if (!p) continue; const v = ehDama(p) ? 320 : 100 + (p === 2 ? r : 7 - r) * 4 + (c > 1 && c < 6 ? 3 : 0) + ((p === 2 && r === 0) || (p === 1 && r === 7) ? 8 : 0); s += lado(p) === 2 ? v : -v; } return s; }
  let fimTempo = 0;
  function busca(b, quem, prof, alfa, beta) {
    if (performance.now() > fimTempo) throw 0;
    const l = jogadas(b, quem); if (!l.length) return -9000 - prof; if (prof <= 0 && !l[0].caps.length) return quem === 2 ? nota(b) : -nota(b); if (prof < -6) return quem === 2 ? nota(b) : -nota(b);
    l.sort((x, y) => y.caps.length - x.caps.length); for (const m of l) { const v = -busca(aplicar(b, m), quem === 1 ? 2 : 1, prof - 1, -beta, -alfa); if (v > alfa) { alfa = v; if (alfa >= beta) break; } } return alfa;
  }
  function escolher(b, ms, profMax) {
    const l = jogadas(b, 2); if (l.length < 2) return l[0]; fimTempo = performance.now() + ms; let melhor = l[0];
    try { for (let p = 1; p <= profMax; p++) { let m1 = null, v1 = -Infinity; const ord = [melhor].concat(l.filter((x) => x !== melhor).sort(() => Math.random() - .5)); for (const m of ord) { const v = -busca(aplicar(b, m), 1, p - 1, -Infinity, -v1); if (v > v1) { v1 = v; m1 = m; } } melhor = m1; if (v1 > 8000) break; } } catch (e) { if (e !== 0) throw e; }
    return melhor;
  }
  if (typeof document === 'undefined' || window.__soRegras) { window.__damas = { inicio, jogadas, aplicar, escolher, lado }; return; }

  const canvas = el('game'), ctx = canvas.getContext('2d'), W = canvas.width, T = W / N, NIVEIS = [[60, 1], [250, 4], [700, 9]];   // tempo para pensar e jogadas a frente
  let b, vez, fim, sel, feitos, minhas, seco, ultimo;
  const mesa = Mesa({ depois: el('restart'), dupla: true, aoMudarModo: () => novo(), conquistas: Mesa.basicas('nas damas', true).concat([
    ['dificil', 'Mestre das damas', 'Vença no nível Difícil.', Mesa.so((c, p) => p.quem === 1 && p.nivel === 2)],
    ['folga', 'Vitória folgada', 'Vença o computador com 8 peças ou mais na mesa.', Mesa.so((c, p) => p.quem === 1 && p.sobrou >= 8)]]) });
  const nome = (q) => mesa.dupla() ? (q === 1 ? 'Vermelho' : 'Azul') : q === 1 ? 'Você' : 'Computador';
  const conta = (q) => b.reduce((s, l) => s + l.filter((p) => lado(p) === q).length, 0), diz = (t) => { el('message').textContent = t; };
  function novo() { b = inicio(); vez = 1; fim = 0; sel = null; feitos = []; seco = 0; ultimo = null; mesa.comecou(); minhaVez(1); }
  // a vez de uma pessoa: quem = 1 (embaixo) ou 2 (em cima, so no modo para duas pessoas)
  function minhaVez(quem) { vez = quem; sel = null; feitos = []; minhas = jogadas(b, quem); painel(); if (!minhas.length) return acabou(3 - quem); if (seco >= 40) return acabou(3); diz(mesa.dupla() ? 'Vez do ' + nome(quem).toLowerCase() + (minhas[0].caps.length ? ': tem que capturar.' : '.') : minhas[0].caps.length ? 'Você tem que capturar.' : 'Sua vez.'); desenha(); }
  function painel() { el('you').textContent = conta(1); el('ai').textContent = conta(2); el('turn').textContent = nome(vez); ['you', 'ai'].forEach((i, k) => { el(i).previousElementSibling.textContent = nome(k + 1); }); }
  function acabou(q) { fim = q; painel(); diz(q === 3 ? 'Empate: 20 jogadas sem captura.' : mesa.dupla() ? 'O ' + nome(q).toLowerCase() + ' venceu! 🎉' : q === 1 ? 'Você venceu! 🎉' : 'O computador venceu!'); desenha(); mesa.acabou(q === 3 ? 0 : q, { sobrou: conta(1) }); }
  function joga(m) { const dama = ehDama(b[m.de[0]][m.de[1]]); b = aplicar(b, m); seco = m.caps.length || !dama ? 0 : seco + 1; ultimo = [m.de, m.passos[m.passos.length - 1]]; }
  const valem = () => minhas.filter((m) => m.de[0] === sel[0] && m.de[1] === sel[1] && feitos.every((f, i) => m.passos[i] && m.passos[i][0] === f[0] && m.passos[i][1] === f[1]));
  function toque(e) {
    if (fim || (vez !== 1 && !mesa.dupla())) return; const q = canvas.getBoundingClientRect(), c = Math.floor((e.clientX - q.left) / q.width * N), r = Math.floor((e.clientY - q.top) / q.height * N); if (!dentro(r, c)) return;
    if (sel) {
      const v = valem().filter((m) => m.passos[feitos.length] && m.passos[feitos.length][0] === r && m.passos[feitos.length][1] === c);
      if (v.length) { feitos.push([r, c]); const pronto = v.find((m) => m.passos.length === feitos.length); if (pronto) { joga(pronto); if (mesa.dupla()) return minhaVez(3 - vez); sel = null; feitos = []; vez = 2; painel(); desenha(); if (!jogadas(b, 2).length) return acabou(1); diz('Pensando…'); setTimeout(maquina, 320); } else { diz('Continue a captura.'); desenha(); } return; }
      if (feitos.length) return;
    }
    if (lado(b[r][c]) === vez) { if (minhas.some((m) => m.de[0] === r && m.de[1] === c)) { sel = [r, c]; } else { sel = null; diz(minhas[0].caps.length ? 'Tem que capturar com a peça marcada.' : 'Essa peça não tem para onde ir.'); } desenha(); }
  }
  function maquina() { if (fim || vez !== 2 || mesa.dupla()) return; joga(escolher(b, ...NIVEIS[mesa.nivel()])); minhaVez(1); }
  function peca(x, y, p, apagada) {
    const col = lado(p) === 1 ? '#ff5e7e' : '#4cc9f0'; ctx.save(); ctx.globalAlpha = apagada ? .3 : 1; ctx.shadowBlur = 10; ctx.shadowColor = col; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, T * .37, 0, 7); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x + T / 2, y + T / 2, T * .23, 0, 7); ctx.fill();
    if (ehDama(p)) { ctx.fillStyle = '#ffe66d'; ctx.font = `bold ${T * .46}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', x + T / 2, y + T / 2 + 1); } ctx.restore();
  }
  function desenha() {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { ctx.fillStyle = (r + c) % 2 ? '#2c2f52' : '#11132e'; ctx.fillRect(c * T, r * T, T, T); }
    if (ultimo) { ctx.fillStyle = 'rgba(255,230,109,.13)'; ultimo.forEach((u) => ctx.fillRect(u[1] * T, u[0] * T, T, T)); }
    const v = sel ? valem() : [], onde = sel ? feitos[feitos.length - 1] || sel : null, comidas = feitos.length && v[0] ? v[0].caps.slice(0, feitos.length) : [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const p = b[r][c]; if (p && !(sel && sel[0] === r && sel[1] === c)) peca(c * T, r * T, p, comidas.some((k) => k[0] === r && k[1] === c)); }
    if ((vez === 1 || mesa.dupla()) && !fim && !sel && minhas[0] && minhas[0].caps.length) minhas.forEach((m) => { ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(m.de[1] * T + T / 2, m.de[0] * T + T / 2, T * .43, 0, 7); ctx.stroke(); });
    if (sel) { peca(onde[1] * T, onde[0] * T, b[sel[0]][sel[1]]); ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3; ctx.strokeRect(onde[1] * T + 2, onde[0] * T + 2, T - 4, T - 4); v.forEach((m) => { const s = m.passos[feitos.length]; if (s) { ctx.fillStyle = 'rgba(128,237,153,.75)'; ctx.beginPath(); ctx.arc(s[1] * T + T / 2, s[0] * T + T / 2, T * .17, 0, 7); ctx.fill(); } }); }
  }
  canvas.addEventListener('click', toque); el('restart').addEventListener('click', novo); novo();
  window.__teste = () => ({ b, vez, fim, minhas, sel, feitos, seco });
})();
