/* Jogos do PC: guarda o endereco do PC e os jogos, mede a resposta da rede e abre o jogo
   no Moonlight Web que roda no PC do dono. Nada daqui vai para servidor nenhum: fica no aparelho. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, GUARDA = 'domtv.pc';
  var QUAL = { leve: { bitrate: 5000, w: 1280, h: 720 }, media: { bitrate: 10000, w: 1920, h: 1080 }, alta: { bitrate: 25000, w: 1920, h: 1080 } };
  var est = limpar(ler()), rede = { nivel: 'nada' }, editando = null, recebido = null, pedido = 0, medindo = null;

  function ler() { try { return JSON.parse(localStorage.getItem(GUARDA)); } catch (e) { return null; } }
  function gravar() { try { localStorage.setItem(GUARDA, JSON.stringify(est)); } catch (e) { avisar('Este navegador não deixou salvar. Saia da aba anônima.'); } }
  var tAviso; function avisar(t) { $('aviso').textContent = t; $('aviso').classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(function () { $('aviso').classList.remove('on'); }, 3500); }

  // ---------- enderecos. So http(s), sem usuario e senha no meio.
  function url(t) { t = String(t || '').trim(); if (!t) return null; if (!/^[a-z][a-z\d+.-]*:\/\//i.test(t)) t = 'https://' + t; try { var u = new URL(t); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u : null; } catch (e) { return null; } }
  function basePc(t) { var u = url(t); return u ? u.origin + u.pathname.replace(/(stream|index|admin)\.html$/, '').replace(/\/*$/, '/') : ''; }
  function idsJogo(t) { var u = url(t); if (!u) return null; var h = u.searchParams.get('hostId'), a = u.searchParams.get('appId'); return /^\d{1,12}$/.test(h || '') && /^\d{1,12}$/.test(a || '') ? { h: h, a: a, base: basePc(t) } : null; }
  function steamId(t) { var m = /(?:\/app\/|^\s*)(\d{1,9})(?:\/|\?|\s*$)/.exec(String(t || '')); return m ? m[1] : ''; }

  // o que vem do aparelho ou de um link passa todo por aqui antes de ser usado
  function limpar(x) {
    x = x && typeof x === 'object' ? x : {};
    var base = basePc(typeof x.base === 'string' ? x.base : ''), vistos = {};
    var jogos = (Array.isArray(x.jogos) ? x.jogos : []).slice(0, 200).filter(function (j) { return j && typeof j.nome === 'string' && j.nome.trim() && /^\d{1,12}$/.test(j.h) && /^\d{1,12}$/.test(j.a) && !vistos[j.h + '-' + j.a] && (vistos[j.h + '-' + j.a] = 1); })
      .map(function (j) { return { nome: j.nome.trim().slice(0, 60), h: String(j.h), a: String(j.a), steam: /^\d{1,9}$/.test(j.steam) ? String(j.steam) : '', visto: +j.visto || 0 }; });
    return { base: base, jogos: base ? jogos : [], qual: x.qual === 'auto' || Object.prototype.hasOwnProperty.call(QUAL, x.qual) ? x.qual : 'auto', compat: x.compat === true };
  }

  // ---------- rede: tempo de ida e volta ate o PC. Mede resposta, nao velocidade.
  function bater(base, prazo) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, prazo), i = performance.now();
    return fetch(base + 'manifest.json?t=' + Date.now() + Math.random(), { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: c.signal }).then(function () { return performance.now() - i; }).finally(function () { clearTimeout(t); });
  }
  function medir() {
    if (medindo) return medindo;
    var base = est.base; if (!base) { rede = { nivel: 'nada' }; sinal(); return Promise.resolve(rede); }
    if (/^http:/.test(base)) { rede = { nivel: 'semteste' }; sinal(); return Promise.resolve(rede); }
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
      if (est.base !== base) return medir();   // trocou de PC no meio
      rede = r; sinal(); return r;
    })();
    medindo = feito; return feito;
  }
  function sinal() {
    $('bSinal').dataset.nivel = rede.nivel;
    $('tSinal').textContent = { nada: 'PC não configurado', medindo: 'Procurando o PC…', semteste: 'Rede de casa, sem teste', fora: 'PC não respondeu', boa: 'Conexão boa, ' + rede.ms + ' ms', media: 'Conexão média, ' + rede.ms + ' ms', ruim: 'Conexão ruim, ' + rede.ms + ' ms' }[rede.nivel];
  }

  // ---------- abrir o jogo
  function linkJogo(j) {
    var n = est.qual !== 'auto' ? est.qual : { boa: 'alta', ruim: 'leve' }[rede.nivel] || 'media', q = QUAL[n], u = new URL(est.base + 'stream.html');
    var p = { hostId: j.h, appId: j.a, bitrate: q.bitrate, fps: 60, videoSize: 'custom', 'videoSizeCustom.width': q.w, 'videoSizeCustom.height': q.h, language: 'pt-BR' }; if (est.compat) p.dataTransport = 'websocket';
    Object.keys(p).forEach(function (k) { u.searchParams.set(k, p[k]); }); return u.href;
  }
  function mostrar(texto, parado) { $('aTexto').textContent = texto; $('dAbrindo').classList.toggle('parado', !!parado); $('aTentar').hidden = $('aMesmo').hidden = !parado; if (parado) $('aTentar').focus(); }
  function ir(j) { j.visto = Date.now(); gravar(); mostrar('Abrindo no seu PC…'); location.href = linkJogo(j); }
  async function jogar(j) {
    var meu = ++pedido; $('aNome').textContent = j.nome; mostrar('Procurando o PC…'); if (!$('dAbrindo').open) $('dAbrindo').showModal();
    $('aTentar').onclick = function () { jogar(j); }; $('aMesmo').onclick = function () { ir(j); };
    var r = await medir(); if (meu !== pedido) return;
    if (r.nivel === 'fora') return mostrar(navigator.onLine === false ? 'Este aparelho está sem internet.' : 'O PC não respondeu. Veja se ele está ligado, com o Moonlight Web aberto, e se o Tailscale está conectado aqui e no PC. Se o navegador pediu acesso à rede local, permita.', true);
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
  function abrirJogo(j) { editando = j; $('jT').textContent = j ? 'Editar jogo' : 'Adicionar jogo'; $('jNome').value = j ? j.nome : ''; $('jUrl').value = j ? est.base + 'stream.html?hostId=' + j.h + '&appId=' + j.a : ''; $('jSteam').value = j ? j.steam : ''; $('jErro').textContent = ''; $('jTirar').hidden = !j; $('dJogo').showModal(); }
  function fechar() { document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); }); }

  $('fEndereco').onsubmit = function (e) {
    e.preventDefault(); var b = basePc($('eUrl').value), i = idsJogo($('eUrl').value);
    if (!b) { $('eErro').textContent = 'Esse endereço não está certo. Ele começa com https://.'; return; }
    est.base = b; gravar(); fechar(); desenhar(); medir();
    if (/^http:/.test(b)) avisar('Sem https, o controle Bluetooth não funciona no navegador.');
    if (i && !est.jogos.some(function (j) { return j.h === i.h && j.a === i.a; })) { abrirJogo(null); $('jUrl').value = $('eUrl').value.trim(); }
  };
  $('fJogo').onsubmit = function (e) {
    e.preventDefault(); var n = $('jNome').value.trim(), i = idsJogo($('jUrl').value), s = $('jSteam').value.trim(), sid = steamId(s), erro = '';
    if (!n) erro = 'Escreva o nome do jogo.';
    else if (!i) erro = 'Esse link não é de um jogo. Ele tem hostId e appId no final.';
    else if (i.base !== est.base) erro = 'Esse link é de outro PC. O seu está em ' + est.base;
    else if (s && !sid) erro = 'Não achei o jogo nesse link da Steam. Deixe vazio para usar uma capa simples.';
    else if (est.jogos.some(function (j) { return j !== editando && j.h === i.h && j.a === i.a; })) erro = 'Esse jogo já está na lista.';
    $('jErro').textContent = erro; if (erro) return;
    var j = editando || { visto: 0 }; j.nome = n; j.h = i.h; j.a = i.a; j.steam = sid; if (!editando) est.jogos.push(j);
    gravar(); fechar(); desenhar();
  };
  $('jTirar').onclick = function () { est.jogos = est.jogos.filter(function (j) { return j !== editando; }); gravar(); fechar(); desenhar(); };

  $('bSinal').onclick = function () { est.base ? medir() : abrirEndereco(); };
  $('bPreparar').onclick = $('oPreparar').onclick = function () { fechar(); $('dPreparar').showModal(); };
  $('bTenho').onclick = $('pEndereco').onclick = $('oEndereco').onclick = abrirEndereco;
  $('bOpcoes').onclick = function () { $('oQual').value = est.qual; $('oCompat').checked = est.compat; $('oBiblioteca').hidden = $('oPassar').hidden = !est.base; $('dOpcoes').showModal(); };
  $('oQual').onchange = function () { est.qual = this.value; gravar(); }; $('oCompat').onchange = function () { est.compat = this.checked; gravar(); };
  $('oBiblioteca').onclick = function () { window.open(est.base, '_blank', 'noopener'); };
  document.querySelectorAll('[data-fechar]').forEach(function (b) { b.onclick = function () { b.closest('dialog').close(); }; });
  $('aCancelar').onclick = parar; $('dAbrindo').addEventListener('cancel', function () { pedido++; });

  // ---------- passar a lista para outro aparelho. Vai depois do #, que o navegador nao manda ao site.
  function empacotar(o) { return btoa(Array.from(new TextEncoder().encode(JSON.stringify(o)), function (b) { return String.fromCharCode(b); }).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function abrirPacote(t) { var s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, function (c) { return c.charCodeAt(0); }))); }
  $('oPassar').onclick = async function () {
    var l = location.origin + location.pathname + '#pc=' + empacotar(est);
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
  addEventListener('pageshow', function (e) { if (e.persisted) { parar(); desenhar(); medir(); } });
  addEventListener('online', medir); addEventListener('offline', function () { if (est.base) { rede = { nivel: 'fora' }; sinal(); } });
  desenhar(); sinal(); receber(); if (!$('dReceber').open) medir();
})();
