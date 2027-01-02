(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const movesEl = document.getElementById('moves');
  const timeEl = document.getElementById('time');
  const messageEl = document.getElementById('message');

  const W = canvas.width, H = canvas.height, N = 4, CELL = W / N;
  let board, empty, moves, started, startTime, elapsed, over;

  function solved() {
    for (let i = 0; i < N * N - 1; i++) if (board[i] !== i + 1) return false;
    return board[N * N - 1] === 0;
  }

  function shuffle() {
    board = Array.from({ length: N * N }, (_, i) => (i + 1) % (N * N));
    empty = N * N - 1;
    let last = -1;
    for (let s = 0; s < 200; s++) {
      const r = Math.floor(empty / N), c = empty % N;
      const opts = [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([rr,cc]) =>
        rr >= 0 && rr < N && cc >= 0 && cc < N);
      const pick = opts[Math.floor(Math.random() * opts.length)];
      const ni = pick[0] * N + pick[1];
      if (ni === last) continue;
      board[empty] = board[ni]; board[ni] = 0;
      last = empty; empty = ni;
    }
    if (solved()) return shuffle();
    moves = 0; started = false; elapsed = 0; over = false;
    movesEl.textContent = '0'; timeEl.textContent = '0:00';
    messageEl.textContent = 'Toque num número ao lado do espaço vazio.';
    draw();
  }

  function cellFromEvent(e) {
    if (over) return;
    const rect = canvas.getBoundingClientRect();
    const c = Math.floor((e.clientX - rect.left) * (W / rect.width) / CELL);
    const r = Math.floor((e.clientY - rect.top) * (H / rect.height) / CELL);
    if (r < 0 || r >= N || c < 0 || c >= N) return;
    const idx = r * N + c;
    const er = Math.floor(empty / N), ec = empty % N;
    if (Math.abs(er - r) + Math.abs(ec - c) !== 1) return;
    board[empty] = board[idx]; board[idx] = 0; empty = idx;
    if (!started) { started = true; startTime = Date.now(); }
    moves++; movesEl.textContent = String(moves);
    if (solved()) { over = true; const novo = window.__recorde && window.__recorde(moves, true); messageEl.textContent = `Resolvido em ${moves} jogadas!${novo ? ' Novo recorde!' : ''} 🎉`; }
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0a0c1d';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < N * N; i++) {
      const v = board[i];
      if (!v) continue;
      const r = Math.floor(i / N), c = i % N;
      const x = c * CELL, y = r * CELL;
      ctx.save();
      ctx.shadowBlur = 14; ctx.shadowColor = '#4cc9f0';
      ctx.fillStyle = '#1c2750';
      roundRect(ctx, x + 6, y + 6, CELL - 12, CELL - 12, 12); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#eef1ff';
      ctx.font = `700 ${CELL * 0.4}px system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(v), x + CELL / 2, y + CELL / 2 + 2);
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

  function loop() {
    if (started && !over) {
      elapsed = Math.floor((Date.now() - startTime) / 1000);
      const m = Math.floor(elapsed / 60), s = elapsed % 60;
      timeEl.textContent = `${m}:${String(s).padStart(2, '0')}`;
    }
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('click', cellFromEvent);
  document.getElementById('shuffle').addEventListener('click', shuffle);
  document.getElementById('new').addEventListener('click', shuffle);
  shuffle();
  requestAnimationFrame(loop);
})();
