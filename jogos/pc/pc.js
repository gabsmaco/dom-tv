/* Jogos do PC: mostra os jogos que o dono guardou, testa se o PC responde e abre o jogo no
   Moonlight-Web que roda no PC dele. Nada daqui vai para servidor nenhum: fica no aparelho.
   O endereco e a lista sao os mesmos da aba Jogos do Dom TV (domtv_pc e domtv_pc_jogos). */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var rede = { nivel: 'nada' }, editando = null, recebido = null, pedido = 0, medindo = null;

  function ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var tAviso; function avisar(t) { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(function () { $('aviso').classList.remove('on'); }, 3500); }

  // ---------- enderecos. So http(s), sem usuario e senha no meio.
  function url(t) { t = String(t || '').trim(); if (!t) return null; if (!/^[a-z][a-z\d+.-]*:\/\//i.test(t)) t = 'https://' + t; try { var u = new URL(t); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u : null; } catch (e) { return null; } }
  function basePc(t) { var u = url(t); return u ? u.origin + u.pathname : ''; }
  // o Moonlight-Web da a cada jogo um link que termina em #go= e 10 letras ou numeros
  function linkJogo(t) { var u = url(t), m = u && /^#(?:.*&)?go=([A-Za-z0-9]{10})(?:&|$)/.exec(u.hash); return m ? { url: u.origin + u.pathname + '#go=' + m[1], go: m[1] } : null; }
  // pela internet o endereco e de uma pagina de entrada, nao do PC: medir ali nao diz nada do PC
  function entrada(base) { return /(^|\.)moonlightweb\.top$/.test(new URL(base).hostname); }
  function steamId(t) { var m = /(?:\/app\/|^\s*)(\d{1,9})(?:\/|\?|\s*$)/.exec(String(t || '')); return m ? m[1] : ''; }

  // o que vem do aparelho ou de um link passa todo por aqui antes de ser usado
  function limpar(x) {
    x = x && typeof x === 'object' ? x : {}; var vistos = {}, cego = {};
    var jogos = (Array.isArray(x.jogos) ? x.jogos : []).map(function (j) {
      var l = j && typeof j.nome === 'string' && j.nome.trim() && typeof j.url === 'string' ? linkJogo(j.url) : null; if (!l || vistos[l.go]) return null; vistos[l.go] = 1;
      return { nome: j.nome.trim().slice(0, 60), url: l.url, go: l.go, steam: /^\d{1,9}$/.test(j.steam) ? String(j.steam) : '', visto: +j.visto || 0 };
    }).filter(Boolean).slice(0, 60);
    (Array.isArray(x.cego) ? x.cego : []).slice(0, 20).forEach(function (b) { if (typeof b === 'string') cego[b] = 1; });
    return { base: basePc(typeof x.base === 'string' ? x.base : '') || (jogos[0] ? basePc(jogos[0].url) : ''), jogos: jogos, cego: cego };
  }
  function carregar() {
    var mais = ler('domtv.pc') || {}, info = mais.jogos || {}, l = ler('domtv_pc_jogos');
    return limpar({ base: ler('domtv_pc'), cego: mais.cego, jogos: (Array.isArray(l) ? l : []).map(function (j) { var k = j && linkJogo(j.url), m = (k && info[k.go]) || {}; return { nome: j && j.nome, url: j && j.url, steam: m.steam, visto: m.visto }; }) });
  }
  function gravar() {
    var info = {}; est.jogos.forEach(function (j) { info[j.go] = { steam: j.steam, visto: j.visto }; });
    try {
      localStorage.setItem('domtv_pc', JSON.stringify(est.base)); localStorage.setItem('domtv_pc_jogos', JSON.stringify(est.jogos.map(function (j) { return { nome: j.nome, url: j.url }; })));
      localStorage.setItem('domtv.pc', JSON.stringify({ jogos: info, cego: Object.keys(est.cego) }));
    } catch (e) { avisar('Este navegador não deixou salvar. Saia da aba anônima.'); }
  }
  var est = carregar();

  // ---------- rede: tempo de ida e volta ate o PC. Mede resposta, nao velocidade.
  function bater(base, prazo) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, prazo), i = performance.now();
    return fetch(new URL('/manifest.webmanifest?t=' + Date.now() + Math.random(), base).href, { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: c.signal }).then(function () { return performance.now() - i; }).finally(function () { clearTimeout(t); });
  }
  function medir(alvo) {
    var base = alvo || est.base;
    if (medindo) return medindo.base === base ? medindo.feito : medindo.feito.then(function () { return medir(base); });
    if (!base) { rede = { nivel: 'nada' }; sinal(); return Promise.resolve(rede); }
    if (/^http:/.test(base) || entrada(base)) { rede = { nivel: 'semteste' }; sinal(); return Promise.resolve(rede); }
    rede = { nivel: 'medindo' }; sinal();
    var feito = (async function () {
      var r;
      try {
        await bater(base, 8000);   // a primeira abre a conexao e nao conta
        var v = []; for (var i = 0; i < 5; i++) v.push(await bater(base, 3000));
        v.sort(function (a, b) { return a - b; }); var ms = Math.round(v[2]), pulo = v[4] - v[0];
        r = { nivel: ms <= 40 && pulo <= 40 ? 'boa' : ms <= 90 && pulo <= 120 ? 'media' : 'ruim', ms: ms };
      } catch (e) { r = { nivel: 'fora' }; }
      medindo = null;
      if (r.nivel !== 'fora' && est.cego[base]) { delete est.cego[base]; gravar(); }
      rede = r; sinal(); return r;
    })();
    medindo = { base: base, feito: feito }; return feito;
  }
  function sinal() {
    $('bSinal').dataset.nivel = rede.nivel;
    $('tSinal').textContent = { nada: 'PC não configurado', medindo: 'Procurando o PC…', semteste: 'Conexão sem teste', fora: 'PC não respondeu', boa: 'Conexão boa, ' + rede.ms + ' ms', media: 'Conexão média, ' + rede.ms + ' ms', ruim: 'Conexão ruim, ' + rede.ms + ' ms' }[rede.nivel];
  }

  // ---------- abrir o jogo
  function mostrar(texto, parado) { $('aTexto').textContent = texto; $('dAbrindo').classList.toggle('parado', !!parado); $('aTentar').hidden = $('aMesmo').hidden = !parado; if (parado) $('aTentar').focus(); }
  function ir(j) { j.visto = Date.now(); gravar(); mostrar('Abrindo no seu PC…'); location.href = j.url; }
  async function jogar(j) {
    var meu = ++pedido, base = basePc(j.url); $('aNome').textContent = j.nome; mostrar('Procurando o PC…'); if (!$('dAbrindo').open) $('dAbrindo').showModal();
    $('aTentar').onclick = function () { jogar(j); }; $('aMesmo').onclick = function () { if (rede.nivel === 'fora') est.cego[base] = 1; ir(j); };
    var r = await medir(base); if (meu !== pedido) return;
    // ha navegador que recusa o teste por causa do certificado do PC, mesmo com o jogo abrindo: quem ja passou por cima nao para aqui de novo
    if (r.nivel === 'fora' && !est.cego[base]) return mostrar(navigator.onLine === false ? 'Este aparelho está sem internet.' : 'Não consegui falar com o PC. Veja se ele está ligado e se este aparelho está no mesmo Wi-Fi. Se é a primeira vez aqui, toque em Abrir mesmo assim, aceite o aviso do certificado e digite o PIN.', true);
    if (r.nivel === 'ruim') return mostrar('A conexão está lenta ou instável (' + r.ms + ' ms) e o jogo pode travar. Chegue perto do roteador ou use o Wi-Fi de 5 GHz.', true);
    ir(j);
  }
  function parar() { pedido++; if ($('dAbrindo').open) $('dAbrindo').close(); }

  // ---------- tela
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function steam(id, arq) { return 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + id + '/' + arq; }
  function tom(s) { var n = 0; for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 360; return 'linear-gradient(160deg,hsl(' + n + ' 45% 38%),hsl(' + (n + 40) % 360 + ' 50% 16%))'; }
  function capa(j) {
    var c = el('span', 'capa'), l = el('span', '', j.nome.split(/\s+/).slice(0, 2).map(function (p) { return Array.from(p)[0]; }).join('').toUpperCase()); l.setAttribute('aria-hidden', 'true'); c.style.background = tom(j.nome); c.appendChild(l);
    if (j.steam) { var i = el('img'); i.alt = ''; i.loading = 'lazy'; i.onerror = function () { i.remove(); }; i.src = steam(j.steam, 'library_600x900.jpg'); c.appendChild(i); }
    return c;
  }
  function desenhar() {
    var tem = !!est.base, lista = est.jogos.slice().sort(function (a, b) { return b.visto - a.visto; }), d = lista[0], g = $('grade');
    $('vazio').hidden = tem; $('biblioteca').hidden = !tem; $('destaque').hidden = !d; g.textContent = '';
    if (d) { $('dRotulo').textContent = d.visto ? 'Jogado por último' : 'Pronto para jogar'; $('dNome').textContent = d.nome; $('destaque').style.backgroundImage = (d.steam ? 'url("' + steam(d.steam, 'library_hero.jpg') + '"),' : '') + tom(d.nome); $('dJogar').onclick = function () { jogar(d); }; }
    lista.forEach(function (j) {
      var c = el('div', 'cartao'), b = el('button', 'abrir'), e = el('button', 'editar', '•••'); b.append(capa(j), el('span', 'nome', j.nome)); b.onclick = function () { jogar(j); };
      e.setAttribute('aria-label', 'Editar ' + j.nome); e.onclick = function () { abrirJogo(j); }; c.append(b, e); g.appendChild(c);
    });
    var m = el('div', 'cartao mais'), mb = el('button', 'abrir'); mb.append(el('span', 'capa', '+'), el('span', 'nome', 'Adicionar jogo')); mb.onclick = function () { abrirJogo(null); }; m.appendChild(mb); g.appendChild(m);
  }

  function abrirEndereco() { fechar(); $('eUrl').value = est.base; $('eErro').textContent = ''; $('dEndereco').showModal(); }
  function abrirJogo(j) { editando = j; $('jT').textContent = j ? 'Editar jogo' : 'Adicionar jogo'; $('jNome').value = j ? j.nome : ''; $('jUrl').value = j ? j.url : ''; $('jSteam').value = j ? j.steam : ''; $('jErro').textContent = ''; $('jTirar').hidden = !j; $('dJogo').showModal(); }
  function fechar() { document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); }); }

  $('fEndereco').onsubmit = function (e) {
    e.preventDefault(); var t = $('eUrl').value, b = basePc(t), l = linkJogo(t);
    if (!b) { $('eErro').textContent = 'Esse endereço não está certo. Ele é parecido com https://192.168.0.10.'; return; }
    est.base = b; gravar(); fechar(); desenhar(); medir();
    if (l && !est.jogos.some(function (j) { return j.go === l.go; })) { abrirJogo(null); $('jUrl').value = l.url; }
  };
  $('fJogo').onsubmit = function (e) {
    e.preventDefault(); var n = $('jNome').value.trim(), i = linkJogo($('jUrl').value), s = $('jSteam').value.trim(), sid = steamId(s), erro = '';
    if (!n) erro = 'Escreva o nome do jogo.';
    else if (!i) erro = 'Esse link não é de um jogo. O link do jogo tem #go= no fim.';
    else if (s && !sid) erro = 'Não achei o jogo nesse link da Steam. Deixe vazio para usar uma capa simples.';
    else if (est.jogos.some(function (j) { return j !== editando && j.go === i.go; })) erro = 'Esse jogo já está na lista.';
    $('jErro').textContent = erro; if (erro) return;
    var j = editando || { visto: 0 }; j.nome = n; j.url = i.url; j.go = i.go; j.steam = sid; if (!editando) est.jogos.push(j);
    gravar(); fechar(); desenhar();
  };
  $('jTirar').onclick = function () { est.jogos = est.jogos.filter(function (j) { return j !== editando; }); gravar(); fechar(); desenhar(); };

  $('bSinal').onclick = function () { est.base ? medir() : abrirEndereco(); };
  $('bPreparar').onclick = $('oPreparar').onclick = function () { fechar(); $('dPreparar').showModal(); };
  $('bTenho').onclick = $('pEndereco').onclick = $('oEndereco').onclick = abrirEndereco;
  $('bOpcoes').onclick = function () { $('oBiblioteca').hidden = $('oPassar').hidden = !est.base; $('dOpcoes').showModal(); };
  $('oBiblioteca').onclick = function () { window.open(est.base, '_blank', 'noopener'); };
  document.querySelectorAll('[data-fechar]').forEach(function (b) { b.onclick = function () { b.closest('dialog').close(); }; });
  $('aCancelar').onclick = parar; $('dAbrindo').addEventListener('cancel', function () { pedido++; });

  // ---------- passar a lista para outro aparelho. Vai depois do #, que o navegador nao manda ao site.
  function empacotar(o) { return btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), function (b) { return String.fromCharCode(b); }).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function abrirPacote(t) { var s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, function (c) { return c.charCodeAt(0); }))); }
  $('oPassar').onclick = async function () {
    var l = location.origin + location.pathname + '#pc=' + empacotar({ base: est.base, jogos: est.jogos });
    try { await navigator.clipboard.writeText(l); avisar('Link copiado. Abra no outro aparelho.'); $('dOpcoes').close(); } catch (e) { window.prompt('Copie este link:', l); }
  };
  function receber() {
    var m = /^#pc=([\w-]+)$/.exec(location.hash); if (!m) return; try { history.replaceState(null, '', location.pathname); } catch (e) {}
    try { recebido = limpar(abrirPacote(m[1])); } catch (e) { recebido = null; }
    if (!recebido || !recebido.base) { avisar('Esse link está incompleto. Copie de novo.'); return; }
    fechar(); $('rTexto').textContent = 'PC ' + new URL(recebido.base).host + ', com ' + recebido.jogos.length + (recebido.jogos.length === 1 ? ' jogo.' : ' jogos.'); $('dReceber').showModal();
  }
  $('rSim').onclick = function () { est = recebido; gravar(); fechar(); desenhar(); medir(); };
  addEventListener('hashchange', receber);

  // ---------- controle e setas: o foco anda para o botao mais perto naquela direcao
  function andar(dx, dy) {
    var abertos = document.querySelectorAll('dialog[open]'), raiz = abertos.length ? abertos[abertos.length - 1] : document.body, a = document.activeElement;
    var itens = Array.from(raiz.querySelectorAll('button,input,select,a[href]')).filter(function (e) { return e.getClientRects().length && (abertos.length || !e.closest('dialog')); }); if (!itens.length) return;
    if (itens.indexOf(a) < 0) { (raiz === document.body && !$('destaque').hidden ? $('dJogar') : itens[0]).focus(); return; }
    var r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, melhor = null, nota = 1e9;
    itens.forEach(function (e) { if (e === a) return; var q = e.getBoundingClientRect(), ex = q.left + q.width / 2 - x, ey = q.top + q.height / 2 - y, f = ex * dx + ey * dy, l = Math.abs(ex * dy) + Math.abs(ey * dx); if (f < 8) return; var n = f + l * 2; if (n < nota) { nota = n; melhor = e; } });
    if (melhor) { melhor.focus(); melhor.scrollIntoView({ block: 'nearest' }); }
  }
  addEventListener('keydown', function (e) { var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], a = document.activeElement; if (!d || (a && (a.tagName === 'SELECT' || (a.tagName === 'INPUT' && a.type !== 'checkbox' && d[0])))) return; e.preventDefault(); andar(d[0], d[1]); });
  var antes = {}, proximo = 0;
  function controle(t) {
    var p = null; try { p = Array.from(navigator.getGamepads()).find(Boolean); } catch (e) {}
    if (p && !document.hidden) {
      var b = function (i) { return !!(p.buttons[i] && p.buttons[i].pressed); }, x = p.axes[0] || 0, y = p.axes[1] || 0, a = document.activeElement;
      var d = b(12) || y < -.6 ? [0, -1] : b(13) || y > .6 ? [0, 1] : b(14) || x < -.6 ? [-1, 0] : b(15) || x > .6 ? [1, 0] : null;
      if (!d) proximo = 0; else if (t >= proximo) { andar(d[0], d[1]); proximo = t + (proximo ? 140 : 380); }
      if (b(0) && !antes.a && a && a !== document.body) { if (a.tagName === 'SELECT') { a.selectedIndex = (a.selectedIndex + 1) % a.options.length; a.dispatchEvent(new Event('change')); } else a.click(); }
      if (b(1) && !antes.b) { if ($('dAbrindo').open) parar(); else fechar(); }
      antes = { a: b(0), b: b(1) };
    }
    requestAnimationFrame(controle);
  }
  if (navigator.getGamepads) requestAnimationFrame(controle);

  // voltar do jogo pode trazer a pagina como estava, presa em "Abrindo"
  addEventListener('pageshow', function (e) { if (e.persisted) { parar(); est = carregar(); desenhar(); medir(); } });
  addEventListener('online', medir); addEventListener('offline', function () { if (est.base) { rede = { nivel: 'fora' }; sinal(); } });
  desenhar(); sinal(); receber(); if (!$('dReceber').open) medir();
})();
