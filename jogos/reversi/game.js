(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const youEl = document.getElementById('you');
  const aiEl = document.getElementById('ai');
  const turnEl = document.getElementById('turn');
  const messageEl = document.getElementById('message');
  const restartEl = document.getElementById('restart');

  const W = canvas.width, H = canvas.height, N = 8, T = W / N;
  // 0 empty, 1 you (black ●), 2 ai (white ○)
  let board, turn, over, passando, partida = 0;
  const mesa = Mesa({ depois: restartEl, dupla: true, aoMudarModo: () => newGame(), conquistas: Mesa.basicas('no reversi', true).concat([
    ['dificil', 'Mestre do reversi', 'Vença no nível Difícil.', Mesa.so((c, p) => p.quem === 1 && p.nivel === 2)],
    ['goleada', 'Mesa tomada', 'Vença o computador com 45 peças ou mais.', Mesa.so((c, p) => p.quem === 1 && p.pecas >= 45)]]) });

  const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

  function inB(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }

  function newGame() {
    board = Array.from({ length: N }, () => new Array(N).fill(0));
    board[3][3] = 2; board[4][4] = 2; board[3][4] = 1; board[4][3] = 1;
    turn = 1; over = passando = false; partida++; mesa.comecou();
    youEl.previousElementSibling.textContent = nome(1) + ' (●)'; aiEl.previousElementSibling.textContent = nome(2) + ' (○)';
    nextTurn();
  }

  function flips(r, c, p) {
    if (board[r][c]) return [];
    const opp = p === 1 ? 2 : 1; const out = [];
    for (const [dr, dc] of DIRS) {
      const line = []; let nr = r + dr, nc = c + dc;
      while (inB(nr, nc) && board[nr][nc] === opp) { line.push([nr, nc]); nr += dr; nc += dc; }
      if (line.length && inB(nr, nc) && board[nr][nc] === p) out.push(...line);
    }
    return out;
  }

  function legalFor(p) {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const f = flips(r, c, p); if (f.length) out.push({ r, c, flips: f }); }
    return out;
  }

  function place(r, c, p) {
    const f = flips(r, c, p);
    board[r][c] = p;
    for (const [fr, fc] of f) board[fr][fc] = p;
  }

  function count(p) { let n = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (board[r][c] === p) n++; return n; }

  function update() {
    youEl.textContent = String(count(1)); aiEl.textContent = String(count(2));
    turnEl.textContent = nome(turn);
  }

  const nome = (p) => mesa.dupla() ? (p === 1 ? 'Preto' : 'Branco') : p === 1 ? 'Você' : 'Computador';
  // espera um pouco e segue, se a partida ainda for a mesma
  function daqui(ms, f) { const esta = partida; setTimeout(() => { if (esta === partida) f(); }, ms); }

  function nextTurn(passou) {
    const pode = legalFor(turn).length, outro = legalFor(3 - turn).length;
    if (!pode && !outro) {
      over = true; const y = count(1), a = count(2), q = y > a ? 1 : a > y ? 2 : 0;
      messageEl.textContent = !q ? 'Empate!' : mesa.dupla() ? 'O ' + nome(q).toLowerCase() + ' venceu! 🎉' : q === 1 ? 'Você venceu! 🎉' : 'O computador venceu!';
      update(); draw(); mesa.acabou(q, { pecas: y }); return;
    }
    if (!pode) { passando = true; messageEl.textContent = nome(turn) + ' sem jogada: passou a vez.'; update(); draw(); daqui(1100, () => { passando = false; turn = 3 - turn; nextTurn(true); }); return; }
    update(); draw();
    if (turn === 2 && !mesa.dupla()) daqui(450, aiMove);
    else messageEl.textContent = (passou ? nome(3 - turn) + ' passou. ' : '') + (mesa.dupla() ? (turn === 1 ? 'Vez do preto (●).' : 'Vez do branco (○).') : 'Sua vez (●).');
  }

  function onClick(e) {
    if (over || passando || (turn !== 1 && !mesa.dupla())) return;
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) * (W / rect.width) / T);
    const r = Math.floor((e.clientY - rect.top) * (H / rect.height) / T);
    if (!inB(r, c)) return;
    const moves = legalFor(turn);
    const mv = moves.find(m => m.r === r && m.c === c);
    if (!mv) return;
    place(r, c, turn); turn = 3 - turn; nextTurn();
  }

  // o computador da valor aos cantos e foge das casas ruins. No Facil ele joga quase sempre em qualquer casa; no Dificil, pensa varias jogadas a frente
  const P = [[99,-8,8,6,6,8,-8,99],[-8,-24,-4,-3,-3,-4,-24,-8],[8,-4,7,4,4,7,-4,8],[6,-3,4,0,0,4,-3,6],[6,-3,4,0,0,4,-3,6],[8,-4,7,4,4,7,-4,8],[-8,-24,-4,-3,-3,-4,-24,-8],[99,-8,8,6,6,8,-8,99]];
  function umaAFrente(moves) {
    let best = moves[0], nota = -Infinity;
    for (const m of moves) {
      const antes = board.map((l) => l.slice()); place(m.r, m.c, 2); const resp = legalFor(1); let v = P[m.r][m.c] - resp.length * 3 - Math.max(0, ...resp.map((x) => P[x.r][x.c])); if (!resp.length) v += 40; board = antes; if (v > nota) { nota = v; best = m; }
    }
    return best;
  }
  function pensar(moves, ms) {
    const ate = performance.now() + ms, vazias = count(0); let best = umaAFrente(moves); const inicio = board;   // umaAFrente troca o tabuleiro por uma copia
    const nota = (p) => { let s = 0; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const v = board[r][c]; if (v) s += v === p ? P[r][c] : -P[r][c]; } return s + 5 * (legalFor(p).length - legalFor(3 - p).length); };
    const busca = (p, prof, alfa, beta, passou) => {
      if (performance.now() > ate) throw 0; const l = legalFor(p);
      if (!l.length) return passou ? 1000 * (count(p) - count(3 - p)) : -busca(3 - p, prof, -beta, -alfa, true);
      if (prof <= 0) return nota(p); l.sort((a, b) => P[b.r][b.c] - P[a.r][a.c]); const antes = board;
      for (const m of l) { board = antes.map((x) => x.slice()); place(m.r, m.c, p); const v = -busca(3 - p, prof - 1, -beta, -alfa, false); board = antes; if (v > alfa) { alfa = v; if (alfa >= beta) break; } }
      return alfa;
    };
    try { for (let prof = 1; prof <= Math.min(12, vazias); prof++) {
      let m1 = best, v1 = -Infinity;
      for (const m of [best].concat(moves.filter((x) => x !== best))) { board = inicio.map((x) => x.slice()); place(m.r, m.c, 2); const v = -busca(1, prof - 1, -Infinity, -v1, false); if (v > v1) { v1 = v; m1 = m; } }
      best = m1;
    } } catch (e) { if (e !== 0) throw e; } finally { board = inicio; }
    return best;
  }

  function aiMove() {
    const moves = legalFor(2), nv = mesa.nivel();
    const m = nv === 2 ? pensar(moves, 700) : nv === 0 && Math.random() < .7 ? moves[Math.floor(Math.random() * moves.length)] : umaAFrente(moves);
    place(m.r, m.c, 2); turn = 1; nextTurn();
  }

  function draw() {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#1b6b3a'); g.addColorStop(1, '#0f3a22');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5;
    for (let i = 0; i <= N; i++) {
      ctx.beginPath(); ctx.moveTo(i * T, 0); ctx.lineTo(i * T, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * T); ctx.lineTo(W, i * T); ctx.stroke();
    }
    const moves = (turn === 1 || mesa.dupla()) && !over ? legalFor(turn) : [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = c * T, y = r * T, cx = x + T / 2, cy = y + T / 2;
      if (board[r][c]) {
        const col = board[r][c] === 1 ? '#1a1a2e' : '#f5f5ff';
        ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, T * 0.38, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (moves.some(m => m.r === r && m.c === c)) {
        ctx.fillStyle = 'rgba(128,237,153,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, T * 0.12, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  canvas.addEventListener('click', onClick);
  restartEl.addEventListener('click', newGame);
  newGame();
})();
