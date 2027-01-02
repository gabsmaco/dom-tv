(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('status');
  const messageEl = document.getElementById('message');
  const youEl = document.getElementById('you');
  const aiEl = document.getElementById('ai');
  const newBtn = document.getElementById('new');

  const COLS = 7, ROWS = 6;
  const W = canvas.width, H = canvas.height;
  const CELL = Math.min(W / COLS, H / ROWS);
  const OX = (W - CELL * COLS) / 2, OY = (H - CELL * ROWS) / 2;

  let board, current, over, winLine, pecas, partida = 0;
  const mesa = Mesa({ depois: newBtn, dupla: true, aoMudarModo: () => newGame(), conquistas: Mesa.basicas('no quatro em linha', true).concat([
    ['dificil', 'Mestre das fichas', 'Vença no nível Difícil.', Mesa.so((c, p) => p.quem === 1 && p.nivel === 2)],
    ['rapida', 'Vitória relâmpago', 'Vença o computador usando no máximo 7 peças.', Mesa.so((c, p) => p.quem === 1 && p.pecas <= 7)]]) });

  function emptyBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function dropRow(col) {
    for (let r = ROWS - 1; r >= 0; r--) if (board[r][col] === 0) return r;
    return -1;
  }

  function wins(b, p) {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        if (c + 3 < COLS && [0,1,2,3].every(k => b[r][c+k] === p)) return [[r,c],[r,c+3]];
        if (r + 3 < ROWS && [0,1,2,3].every(k => b[r+k][c] === p)) return [[r,c],[r+3,c]];
        if (c + 3 < COLS && r + 3 < ROWS && [0,1,2,3].every(k => b[r+k][c+k] === p)) return [[r,c],[r+3,c+3]];
        if (c - 3 >= 0 && r + 3 < ROWS && [0,1,2,3].every(k => b[r+k][c-k] === p)) return [[r,c],[r+3,c-3]];
      }
    return null;
  }

  function full(b) { return b.every(row => row.every(v => v)); }

  function scoreWindow(arr, p) {
    let s = 0;
    const opp = p === 1 ? 2 : 1;
    const c = arr.filter(v => v === p).length;
    const o = arr.filter(v => v === opp).length;
    const e = arr.filter(v => v === 0).length;
    if (c && !o) { if (c === 4) s += 100; else if (c === 3 && e) s += 8; else if (c === 2 && e) s += 2; }
    else if (o && !c) { if (o === 3 && e) s -= 12; }
    return s;
  }

  function evaluate(b, p) {
    let s = 0;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c <= COLS - 4; c++)
        s += scoreWindow([b[r][c],b[r][c+1],b[r][c+2],b[r][c+3]], p);
    for (let c = 0; c < COLS; c++)
      for (let r = 0; r <= ROWS - 4; r++)
        s += scoreWindow([b[r][c],b[r+1][c],b[r+2][c],b[r+3][c]], p);
    for (let r = 0; r <= ROWS - 4; r++)
      for (let c = 0; c <= COLS - 4; c++)
        s += scoreWindow([b[r][c],b[r+1][c+1],b[r+2][c+2],b[r+3][c+3]], p);
    for (let r = 0; r <= ROWS - 4; r++)
      for (let c = 3; c < COLS; c++)
        s += scoreWindow([b[r][c],b[r+1][c-1],b[r+2][c-2],b[r+3][c-3]], p);
    return s;
  }

  // erra: de quantas em quantas jogadas ele solta em qualquer coluna; fundo: jogadas a frente; ms: tempo para pensar
  const NIVEIS = [{ erra: .35, fundo: 1, ms: 200 }, { erra: 0, fundo: 4, ms: 400 }, { erra: 0, fundo: 12, ms: 700 }];
  function aiMove() {
    const nv = NIVEIS[mesa.nivel()], ord = [3, 2, 4, 1, 5, 0, 6], solta = (b, c, p) => { for (let r = ROWS - 1; r >= 0; r--) if (!b[r][c]) { b[r][c] = p; return r; } return -1; };
    const ate = performance.now() + nv.ms, livres = ord.filter((c) => dropRow(c) >= 0);
    if (Math.random() < nv.erra) return livres[Math.floor(Math.random() * livres.length)];
    const busca = (b, p, prof, alfa, beta) => {
      if (performance.now() > ate) throw 0; let jogou = false;
      for (const c of ord) { const r = solta(b, c, p); if (r < 0) continue; jogou = true; const v = wins(b, p) ? 1000 + prof : prof <= 1 ? evaluate(b, p) : -busca(b, 3 - p, prof - 1, -beta, -alfa); b[r][c] = 0; if (v > alfa) alfa = v; if (alfa >= beta) break; }
      return jogou ? alfa : 0;
    };
    let bestCol = livres[0];
    try { for (let prof = 1; prof <= nv.fundo; prof++) {   // pensa cada vez mais longe; se o tempo acaba, fica com a ultima conta inteira
      let best = -Infinity, col = bestCol; const b = board.map(row => row.slice());
      for (const c of [bestCol].concat(livres.filter((x) => x !== bestCol))) { const r = solta(b, c, 2), v = wins(b, 2) ? 5000 : -busca(b, 1, prof, -Infinity, -best); b[r][c] = 0; if (v > best) { best = v; col = c; } }
      bestCol = col; if (best >= 1000) break;
    } } catch (e) { if (e !== 0) throw e; }
    return bestCol;
  }

  function play(col, p) {
    const r = dropRow(col);
    if (r < 0) return false;
    board[r][col] = p;
    return true;
  }

  // solta a peca e diz se a partida acabou
  function jogou(col, p) {
    play(col, p); pecas[p]++; winLine = wins(board, p);
    if (!winLine && !full(board)) return false;
    over = true;
    if (!winLine) { messageEl.textContent = 'Empate!'; statusEl.textContent = 'Empate'; }
    else if (mesa.dupla()) { messageEl.textContent = (p === 1 ? 'O vermelho' : 'O amarelo') + ' venceu! 🎉'; statusEl.textContent = 'Fim'; }
    else { messageEl.textContent = p === 1 ? 'Você venceu! 🎉' : 'O computador venceu!'; statusEl.textContent = p === 1 ? 'Venceu' : 'Perdeu'; }
    draw(); mesa.acabou(winLine ? p : 0, { pecas: pecas[p] }); return true;
  }

  function vezDe(p) {
    current = p;
    if (mesa.dupla()) { statusEl.textContent = p === 1 ? 'Vermelho' : 'Amarelo'; messageEl.textContent = p === 1 ? 'Vez do vermelho.' : 'Vez do amarelo.'; }
    else { statusEl.textContent = p === 1 ? 'Sua vez' : 'Pensando…'; messageEl.textContent = p === 1 ? 'Sua vez, vermelho!' : 'O computador está pensando.'; }
    draw();
  }

  function cellFromEvent(e) {
    if (over || (current !== 1 && !mesa.dupla())) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (W / rect.width);
    const col = Math.floor((x - OX) / CELL);
    if (col < 0 || col >= COLS) return;
    if (dropRow(col) < 0) return;
    if (jogou(col, current)) return;
    vezDe(3 - current);
    if (!mesa.dupla()) { const esta = partida; setTimeout(() => { if (esta === partida) aiTurn(); }, 350); }
  }

  function aiTurn() { if (!over && !jogou(aiMove(), 2)) vezDe(1); }

  function draw() {
    ctx.fillStyle = '#0a0c1d';
    ctx.fillRect(0, 0, W, H);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const x = OX + c * CELL, y = OY + r * CELL;
        ctx.fillStyle = '#101a3a';
        roundRect(ctx, x + 4, y + 4, CELL - 8, CELL - 8, 10); ctx.fill();
        const v = board[r][c];
        if (v) {
          ctx.save();
          ctx.shadowBlur = 16;
          ctx.shadowColor = v === 1 ? '#ff5a7a' : '#ffd166';
          ctx.fillStyle = v === 1 ? '#ff5a7a' : '#ffd166';
          ctx.beginPath();
          ctx.arc(x + CELL / 2, y + CELL / 2, CELL / 2 - 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    if (winLine) {
      ctx.strokeStyle = '#80ed99';
      ctx.lineWidth = 5;
      ctx.shadowBlur = 14; ctx.shadowColor = '#80ed99';
      ctx.beginPath();
      const a = winLine[0], b = winLine[1];
      ctx.moveTo(OX + a[1] * CELL + CELL / 2, OY + a[0] * CELL + CELL / 2);
      ctx.lineTo(OX + b[1] * CELL + CELL / 2, OY + b[0] * CELL + CELL / 2);
      ctx.stroke();
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function newGame() {
    board = emptyBoard();
    over = false; winLine = null; pecas = [0, 0, 0]; partida++; mesa.comecou();
    youEl.previousElementSibling.textContent = mesa.dupla() ? 'Jogador 1' : 'Você'; aiEl.previousElementSibling.textContent = mesa.dupla() ? 'Jogador 2' : 'Computador';
    vezDe(1);
  }

  canvas.addEventListener('click', cellFromEvent);
  newBtn.addEventListener('click', newGame);
  newGame();
})();
