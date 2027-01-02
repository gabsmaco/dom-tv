(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const youEl = document.getElementById('you');
  const aiEl = document.getElementById('ai');
  const targetEl = document.getElementById('target');
  const messageEl = document.getElementById('message');
  const restartEl = document.getElementById('restart');

  const W = canvas.width, H = canvas.height;
  const PR = 28, PU = 13, TARGET = 7, GOL = 110;   // GOL: metade da largura do gol
  // vel: passo do computador por quadro; volta: rapidez para ir e vir; mira: quanto ele adivinha para onde o disco vai
  const NIVEIS = [{ vel: 2.2, volta: .03, mira: 0 }, { vel: 3.6, volta: .05, mira: 0 }, { vel: 6, volta: .09, mira: 1 }];

  let you, ai, puck, youScore, aiScore, over;
  const mesa = Mesa({ depois: restartEl, conquistas: Mesa.basicas('no hockey', false).concat([
    ['dificil', 'Mestre do gelo', 'Vença no nível Difícil.', Mesa.so((c, p) => p.quem === 1 && p.nivel === 2)],
    ['zero', 'Goleiro de ferro', 'Vença sem levar nenhum gol.', Mesa.so((c, p) => p.quem === 1 && p.levou === 0)]]) });

  function resetPuck(dir) {
    puck = { x: W / 2, y: H / 2, vx: (Math.random() * 2 - 1) * 3, vy: dir * 3.2, r: PU };
  }

  function newGame() {
    you = { x: W / 2, y: H - 70, r: PR };
    ai = { x: W / 2, y: 70, r: PR };
    youScore = 0; aiScore = 0; over = false; mesa.comecou(); targetEl.textContent = String(TARGET);
    youEl.textContent = '0'; aiEl.textContent = '0';
    messageEl.textContent = 'Arraste o dedo para mover o seu disco.';
    for (const p of [you, ai]) { p.px = p.x; p.py = p.y; p.vx = p.vy = 0; }
    resetPuck(Math.random() < 0.5 ? 1 : -1);
    draw();
  }

  function collide(p, pad) {
    const dx = p.x - pad.x, dy = p.y - pad.y;
    const d = Math.hypot(dx, dy);
    if (d < p.r + pad.r && d > 0) {
      const nx = dx / d, ny = dy / d;
      const overlap = p.r + pad.r - d;
      p.x += nx * overlap; p.y += ny * overlap;
      const dot = (p.vx - pad.vx) * nx + (p.vy - pad.vy) * ny;   // conta tambem a forca de quem bate
      if (dot >= 0) return;   // ja esta indo embora: nao puxa de volta
      p.vx -= 2 * dot * nx; p.vy -= 2 * dot * ny;
      p.vx = Math.max(-12, Math.min(12, p.vx * 1.06));
      p.vy = Math.max(-12, Math.min(12, p.vy * 1.06));
    }
  }

  function update() {
    if (over || mesa.aberta()) return;
    for (const p of [you, ai]) { p.vx = (p.vx + p.x - p.px) / 2; p.vy = (p.vy + p.y - p.py) / 2; p.px = p.x; p.py = p.y; }
    if (Math.abs(puck.vy) < .8) puck.vy = puck.vy < 0 ? -.8 : .8;   // nunca para num canto que ninguem alcanca
    puck.x += puck.vx; puck.y += puck.vy;
    if (puck.x < puck.r) { puck.x = puck.r; puck.vx *= -1; }
    if (puck.x > W - puck.r) { puck.x = W - puck.r; puck.vx *= -1; }
    // no meio fica o gol; fora dele, o disco bate na parede
    if (Math.abs(puck.x - W / 2) > GOL) {
      if (puck.y < puck.r || puck.y > H - puck.r) puck.vx = Math.max(-12, Math.min(12, puck.vx + Math.random() * 2 - 1));   // sem isto o disco pode repetir o mesmo caminho para sempre
      if (puck.y < puck.r) { puck.y = puck.r; puck.vy = Math.abs(puck.vy); }
      if (puck.y > H - puck.r) { puck.y = H - puck.r; puck.vy = -Math.abs(puck.vy); }
    }

    collide(puck, you);
    collide(puck, ai);

    // AI movement
    const nv = NIVEIS[mesa.nivel()], tempo = puck.vy < 0 ? (puck.y - ai.y) / -puck.vy : 0;
    let targetX = puck.x + puck.vx * Math.max(0, Math.min(60, tempo)) * nv.mira;
    if (targetX < PU) targetX = 2 * PU - targetX; if (targetX > W - PU) targetX = 2 * (W - PU) - targetX;   // conta a batida na parede do lado
    const dir = Math.sign(targetX - ai.x) || 1;
    ai.x += dir * Math.min(nv.vel, Math.abs(targetX - ai.x));
    ai.x = Math.max(PR, Math.min(W - PR, ai.x));
    ai.y += (Math.max(60, Math.min(puck.y - 40, H / 2 - PR - 10)) - ai.y) * nv.volta;

    // goals
    if (puck.y < 0) { youScore++; youEl.textContent = String(youScore); checkWin(1); }
    else if (puck.y > H) { aiScore++; aiEl.textContent = String(aiScore); checkWin(-1); }
  }

  function checkWin(dir) {
    if (youScore >= TARGET) { over = true; messageEl.textContent = 'Você venceu! 🎉'; mesa.acabou(1, { levou: aiScore }); }
    else if (aiScore >= TARGET) { over = true; messageEl.textContent = 'O computador venceu!'; mesa.acabou(2); }
    else resetPuck(dir);
  }

  function draw() {
    ctx.fillStyle = '#0a0c1d'; ctx.fillRect(0, 0, W, H);
    // table markings
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2;
    ctx.strokeRect(PR, PR, W - 2 * PR, H - 2 * PR);
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 60, 0, Math.PI * 2); ctx.stroke();
    // goals
    ctx.fillStyle = 'rgba(128,237,153,0.7)'; ctx.fillRect(W / 2 - GOL, 0, 2 * GOL, 10);
    ctx.fillStyle = 'rgba(255,94,126,0.7)'; ctx.fillRect(W / 2 - GOL, H - 10, 2 * GOL, 10);

    // puck
    ctx.save(); ctx.shadowBlur = 14; ctx.shadowColor = '#ffe66d';
    ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    // paddles
    for (const [p, col] of [[you, '#80ed99'], [ai, '#ff5e7e']]) {
      ctx.save(); ctx.shadowBlur = 14; ctx.shadowColor = col;
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (W / rect.width);
    const y = (e.clientY - rect.top) * (H / rect.height);
    you.x = Math.max(PR, Math.min(W - PR, x));
    you.y = Math.max(H / 2 + PR, Math.min(H - PR, y));
  });
  restartEl.addEventListener('click', newGame);

  // 60 passos por segundo em qualquer tela: sem isto, num celular de 120 Hz o jogo corre em dobro
  let antes = 0, sobra = 0;
  function loop(t) { sobra = Math.min(100, sobra + Math.max(0, t - (antes || t))); antes = t; while (sobra >= 16) { update(); sobra -= 1000 / 60; } draw(); requestAnimationFrame(loop); }
  newGame(); requestAnimationFrame(loop);
})();
