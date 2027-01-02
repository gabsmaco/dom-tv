/* progresso.js: placar da familia e o progresso dos jogos indo de um aparelho para outro, por arquivo ou pelo QR code da TV.
   So saem daqui as chaves dos jogos ("jogo." e "familia."), os nomes e os pontos salvos. O resto que o site guarda
   neste navegador (a chave do link, o login, os addons) fica de fora, na ida e na volta. */
(function () {
  'use strict';
  var F = window.Familia, $ = function (i) { return document.getElementById(i); }, q = new URLSearchParams(location.search), NA_TV = q.get('tv') === '1', NO_APP = q.get('app') === '1', DENTRO = window.parent !== window;
  var COM_CEL = q.get('cel') === '1', COM_ARQ = !NO_APP;      // o que o Dom TV em volta sabe fazer
  var JOGO = /^jogo\.([\w-]{1,40})\.([^]{1,300})$/, DELE = /^familia\.([^.]{1,14})\.([\w-]{1,40})\.([^]{1,300})$/, MAX_CHAVE = 3e6;
  var deJogo = function (k) { return (JOGO.test(k) || DELE.test(k)) && !/\.ejs-/.test(k); };
  var manda = function (o, para) { window.parent.postMessage(o, para || '*'); };

  // ---------- pontos salvos dos retros: o mesmo banco do retro/tocar.html
  function banco(modo, f) {
    return new Promise(function (ok, no) {
      var r = indexedDB.open('domtv-retro', 1); r.onupgradeneeded = function () { ['jogos', 'pontos'].forEach(function (n) { r.result.createObjectStore(n, { keyPath: 'nome' }); }); }; r.onerror = function () { no(r.error); };
      r.onsuccess = function () { var d = r.result, t, x; try { t = d.transaction('pontos', modo); x = f(t.objectStore('pontos')); } catch (e) { d.close(); return no(e); } t.oncomplete = function () { d.close(); ok(x && x.result); }; t.onerror = t.onabort = function () { d.close(); no(t.error || new Error('banco')); }; };
    });
  }
  var lerPontos = function () { return banco('readonly', function (s) { return s.getAll(); }).then(function (l) { return (l || []).filter(function (p) { return p && typeof p.nome === 'string' && p.dados; }); }); };
  var bytes = function (d) { return d instanceof Uint8Array ? d : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : new Uint8Array(0); };
  function paraTexto(d) { var r = []; for (var i = 0; i < d.length; i += 24576) { var s = '', p = d.subarray(i, i + 24576); for (var j = 0; j < p.length; j += 8192) s += String.fromCharCode.apply(null, p.subarray(j, j + 8192)); r.push(btoa(s)); } return r.join(''); }
  function paraBytes(t) { var s = atob(t), d = new Uint8Array(s.length); for (var i = 0; i < d.length; i++) d[i] = s.charCodeAt(i); return d; }

  // ---------- juntar tudo o que vai. limite: quantas letras cabem (pelo QR code); sem ele vai tudo
  function coletar(limite) {
    return lerPontos().then(function (l) { return [l, false]; }, function () { return [[], true]; }).then(function (par) {
      var l = par[0], cabe = limite || Infinity, d = { domtv: 'progresso', v: 1, quando: new Date().toISOString(), nomes: F.estado().n, chaves: {}, tempos: {}, pontos: [], faltou: 0, semPontos: par[1] }, ks = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (deJogo(k)) ks.push([k, localStorage.getItem(k)]); }
      ks.sort(function (a, b) { return a[1].length - b[1].length; }).forEach(function (x) { var t = JSON.stringify(x).length; if (t > cabe) { d.faltou++; return; } cabe -= t; d.chaves[x[0]] = x[1]; });
      l.sort(function (a, b) { return (b.quando || 0) - (a.quando || 0); }).forEach(function (p) {
        d.tempos[p.nome] = p.quando || 0; var b = bytes(p.dados), foto = typeof p.foto === 'string' ? p.foto : '', t = Math.ceil(b.length / 3) * 4 + foto.length + p.nome.length + 90;
        if (!b.length) return; if (t > cabe) { d.faltou++; return; } cabe -= t; d.pontos.push({ nome: p.nome, quando: p.quando || 0, foto: foto, dados: paraTexto(b) });
      });
      return d;
    });
  }
  function jogosDe(d) { var j = {}; Object.keys(d.chaves).forEach(function (k) { var m = DELE.exec(k); j[m ? m[2] : JOGO.exec(k)[1]] = 1; }); return Object.keys(j).length; }
  var contar = function (n, um, varios) { return n + ' ' + (n === 1 ? um : varios); };
  function resumo(d) { var r = [], j = jogosDe(d), p = d.pontos.length; if (j) r.push(contar(j, 'jogo', 'jogos')); if (p) r.push(contar(p, 'ponto salvo', 'pontos salvos')); return r.join(' e '); }

  // ---------- conferir o que chegou: e um arquivo, entao pode ter qualquer coisa
  function conferir(d) {
    if (!d || typeof d !== 'object' || d.domtv !== 'progresso' || !d.chaves || typeof d.chaves !== 'object') throw new Error('Este arquivo não é do progresso dos jogos do Dom TV.');
    if (d.v !== 1) throw new Error('Este arquivo é de uma versão mais nova do Dom TV. Feche e abra o Dom TV e tente de novo.');
    var r = { nomes: [], chaves: {}, tempos: {}, pontos: [] };
    (Array.isArray(d.nomes) ? d.nomes : []).slice(0, 50).forEach(function (n) { n = F.limpo(n); if (n) r.nomes.push(n); });
    Object.keys(d.chaves).forEach(function (k) { var v = d.chaves[k]; if (deJogo(k) && typeof v === 'string' && v.length <= MAX_CHAVE) r.chaves[k] = v; });
    if (d.tempos && typeof d.tempos === 'object') Object.keys(d.tempos).forEach(function (k) { if (d.tempos[k] > 0) r.tempos[k] = +d.tempos[k]; });
    (Array.isArray(d.pontos) ? d.pontos : []).forEach(function (p) {
      if (!p || typeof p.nome !== 'string' || !p.nome || p.nome.length > 400 || typeof p.dados !== 'string') return; var b; try { b = paraBytes(p.dados); } catch (e) { return; }
      if (b.length) r.pontos.push({ nome: p.nome, quando: p.quando > 0 ? +p.quando : 0, foto: typeof p.foto === 'string' && /^data:image\/(png|jpeg);base64,[\w+\/=]*$/.test(p.foto) ? p.foto : '', dados: b });
    });
    if (!Object.keys(r.chaves).length && !r.pontos.length) throw new Error('Não há progresso de jogo neste arquivo.');
    return r;
  }

  // ---------- trazer. Devolve o texto do que chegou; se algo falhar no meio, volta tudo como estava
  var antes = null;      // {chaves: {k: valor ou null}, pontos: [nomes], velhos: [pontos]}
  function desfazer(a) {
    Object.keys(a.chaves).forEach(function (k) { if (a.chaves[k] === null) localStorage.removeItem(k); });      // primeiro tira, para abrir espaco
    Object.keys(a.chaves).forEach(function (k) { if (a.chaves[k] !== null) localStorage.setItem(k, a.chaves[k]); });
    return a.pontos.length ? banco('readwrite', function (s) { a.pontos.forEach(function (n) { s.delete(n); }); a.velhos.forEach(function (p) { s.put(p); }); }) : Promise.resolve();
  }
  function trazer(cru) {
    var d = conferir(cru), a = { chaves: {}, pontos: [], velhos: [] };
    return lerPontos().catch(function () { if (d.pontos.length) throw new Error('Este navegador não deixa guardar os pontos salvos. Nada mudou.'); return []; }).then(function (l) {
      var meus = Object.create(null), foram = {}, nomes = Object.create(null), e = F.estado(); l.forEach(function (p) { meus[p.nome] = p; });
      var por = function (k, v) { var velho = localStorage.getItem(k); if (v === null || v === velho) return false; if (!(k in a.chaves)) a.chaves[k] = velho; localStorage.setItem(k, v); return true; };
      try {
        Object.keys(d.chaves).forEach(function (k) { var m = DELE.exec(k); if (m && F.limpo(m[1]) === m[1]) d.nomes.push(m[1]); });
        d.nomes.forEach(function (n) { var ja = F.achar(e.n, n); if (!ja && e.n.length < F.MAX) { e.n.push(n); ja = n; } nomes[n] = ja; });
        if (d.nomes.length) por(F.CHAVE, JSON.stringify({ n: e.n, q: e.q }));
        Object.keys(d.chaves).forEach(function (k) {
          var m = DELE.exec(k), id, c, para;
          if (m) { if (!nomes[m[1]] || !F.dele(m[2], m[3])) return; id = m[2]; c = m[3]; para = F.onde(id, c, nomes[m[1]]); } else { m = JOGO.exec(k); id = m[1]; c = m[2]; para = k; }
          if (c.indexOf('cartucho.') === 0 && localStorage.getItem(para) !== null) {      // o que o jogo salva sozinho no cartucho: fica o do aparelho que jogou por ultimo
            var ini = c.slice(9) + '|', hora = function (o, f) { return Object.keys(o).reduce(function (x, n) { return n.indexOf(ini) === 0 ? Math.max(x, f(o[n])) : x; }, 0); };
            if (hora(meus, function (p) { return p.quando || 0; }) > hora(d.tempos, Number)) return;
          }
          if (por(para, F.juntar(id, c, localStorage.getItem(para), d.chaves[k]))) foram[id] = 1;
        });
      } catch (x) { return desfazer(a).then(function () { throw x; }); }
      var novos = d.pontos.filter(function (p) { return !meus[p.nome] || p.quando > (meus[p.nome].quando || 0); });
      return (novos.length ? banco('readwrite', function (s) { novos.forEach(function (p) { s.put(p); }); }) : Promise.resolve()).then(function () {
        novos.forEach(function (p) { a.pontos.push(p.nome); if (meus[p.nome]) a.velhos.push(meus[p.nome]); });
        var r = [], n = Object.keys(foram).length; if (n) r.push(contar(n, 'jogo', 'jogos')); if (novos.length) r.push(contar(novos.length, 'ponto salvo', 'pontos salvos'));
        if (r.length || Object.keys(a.chaves).length) antes = a;
        return r.length ? 'Chegou o progresso de ' + r.join(' e ') + '.' : 'Este aparelho já tinha tudo.';
      }, function (x) { return desfazer(a).then(function () { throw x; }); });
    }).catch(function (x) { throw x && (x.name === 'QuotaExceededError' || x.code === 22) ? new Error('Não há espaço livre neste aparelho. Nada mudou.') : x; });
  }

  // ---------- conversa com o Dom TV, que abre esta pagina escondida para mandar e receber pelo QR code
  addEventListener('message', function (ev) {
    var d = ev.data || {}; if (!DENTRO || ev.source !== window.parent || !d.domtvJogo) return;
    var casa = ev.origin === location.origin, app = NO_APP && (ev.origin === 'null' || ev.origin === 'file://');
    if (d.domtvJogo === 'lerProgresso' && casa) coletar(d.limite).then(function (x) { manda({ domtvJogo: 'progressoLido', dados: x, jogos: jogosDe(x), pontos: x.pontos.length, faltou: x.faltou }, location.origin); }, function () { manda({ domtvJogo: 'progressoLido' }, location.origin); });
    if (d.domtvJogo === 'porProgresso' && (casa || app)) trazer(d.dados).then(function (t) { manda({ domtvJogo: 'progressoPosto', ok: true, texto: t }); }, function (x) { manda({ domtvJogo: 'progressoPosto', ok: false, texto: textoDoErro(x) }); });
    if (d.domtvJogo === 'voltar') voltar();
    if (d.domtvJogo === 'bordas') ['t', 'r', 'b', 'l'].forEach(function (k) { document.documentElement.style.setProperty('--s' + k, Math.max(0, Math.min(120, +d[k] || 0)) + 'px'); });
    if (d.domtvJogo === 'tecla' && d.sim) { if (d.n === 'a') { if (document.activeElement) document.activeElement.click(); } else andar(d.n); }
  });
  var textoDoErro = function (x) { return x && x.name === 'Error' && /[.]$/.test(x.message) ? x.message : 'Não deu certo. Nada mudou. Tente de novo.'; };
  if (q.get('quieto') === '1') { if (DENTRO) manda({ domtvJogo: 'progressoPronto' }); return; }      // sem tela

  // ---------- a tela
  var nomeDe = {}, pacote = null;
  function diz(t, ruim) { $('diz').textContent = t; $('diz').className = ruim ? 'ruim' : ''; if (t && $('diz').scrollIntoView) $('diz').scrollIntoView({ block: 'nearest' }); }
  var cria = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function pintarPlacar() {
    var c = $('placar'), soltos = 0; c.textContent = '';
    F.jogos.forEach(function (id) {
      var cats = F.placar(id); if (!cats.length) return; var s = cria('div', 'jogo'); if (NA_TV) s.tabIndex = 0; s.appendChild(cria('h3', '', nomeDe[id] || id));
      cats.forEach(function (x) { if (x.c) s.appendChild(cria('h4', '', x.c)); var ol = cria('ol'); x.l.forEach(function (l) { if (!l.n) soltos++; var li = cria('li', l.p === 1 ? 'p1' : ''); li.appendChild(cria('i', '', l.p + 'º')); li.appendChild(cria('b', '', l.n || 'Sem nome')); li.appendChild(cria('span', '', l.t)); ol.appendChild(li); }); s.appendChild(ol); }); c.appendChild(s);
    });
    $('semPlacar').hidden = !!c.firstChild; pintarNomes(soltos);
  }
  function duasVezes(b, t, f) { var n = b.textContent, certeza = false; b.onclick = function () { if (certeza) return f(); certeza = true; b.textContent = t; b.classList.add('certeza'); }; b.onblur = function () { certeza = false; b.textContent = n; b.classList.remove('certeza'); }; }
  function pintarNomes(soltos) {
    var c = $('nomes'), l = F.estado().n; c.textContent = ''; $('cNomes').hidden = !l.length && !soltos;
    $('tNomes').textContent = l.length ? (soltos ? 'Os recordes sem nome são de antes de escolher quem joga. Você pode dar todos eles a uma pessoa.' : 'Escolha quem joga no botão “Quem joga?”, antes de começar cada jogo.') : 'Para separar os recordes, toque em “Quem joga?” antes de começar um jogo.';
    l.forEach(function (n) {
      var d = cria('div', 'nome'); d.appendChild(cria('b', '', n));
      if (soltos) { var p = cria('button', 'btn', 'Dar os sem nome'); p.setAttribute('aria-label', 'Dar os recordes sem nome para ' + n); duasVezes(p, 'Toque de novo', function () { var k = F.passar(n); mudou(); diz('Recordes de ' + contar(k, 'jogo passados', 'jogos passados') + ' para ' + n + '.'); foco($('voltar')); }); d.appendChild(p); }
      var t = cria('button', 'btn', 'Tirar'); t.setAttribute('aria-label', 'Tirar ' + n + ' e os recordes'); duasVezes(t, 'Apagar os recordes?', function () { F.tirar(n); mudou(); diz(n + ' saiu do placar.'); foco($('voltar')); }); d.appendChild(t); c.appendChild(d);
    });
  }
  function foco(e) { if (NA_TV) e.focus(); }
  function mudou() { antes = null; $('desfaz').hidden = true; pintarPlacar(); preparar(); }
  // o arquivo fica pronto antes do toque: o iPhone so abre a folha de compartilhar dentro do toque
  function preparar() {
    pacote = null; $('guardar').disabled = true;
    return coletar().then(function (d) {
      var t = resumo(d); $('resumo').textContent = (t ? 'Neste aparelho: ' + t + '.' : 'Ainda não há progresso de jogo neste aparelho.') + (d.semPontos ? ' Não consegui ler os pontos salvos.' : ''); delete d.semPontos; delete d.faltou;
      if (t) { pacote = { nome: 'dom-tv-jogos-' + d.quando.slice(0, 10) + '.json', texto: JSON.stringify(d) }; $('guardar').disabled = false; } $('guardar').hidden = !t;
    }).catch(function () { $('resumo').textContent = 'Não consegui ler o progresso deste aparelho.'; $('guardar').hidden = true; });
  }
  function baixar(b) { var u = URL.createObjectURL(b), a = cria('a'); a.href = u; a.download = pacote.nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); diz('Pronto. Procure ' + pacote.nome + ' nos downloads.'); }
  function guardar() {
    if (!pacote) return;
    var iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), b = new Blob([pacote.texto], { type: 'application/json' }), f = null;
    try { f = new File([b], pacote.nome, { type: 'application/json' }); } catch (e) {}
    if (iphone && f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).then(function () { diz('Pronto. O arquivo se chama ' + pacote.nome + '.'); }, function (e) { if (e && e.name !== 'AbortError') baixar(b); }); else baixar(b);
  }
  function abrirArquivo(f) {
    diz('Lendo o arquivo…');
    new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; r.readAsText(f); }).then(function (t) { var d; try { d = JSON.parse(t); } catch (e) { d = null; } return trazer(d); })
      .then(function (t) { pintarPlacar(); preparar(); $('desfaz').hidden = !antes; diz(t); }, function (x) { diz(textoDoErro(x), true); });
  }
  function voltar() { if (q.get('j')) location.replace('jogar.html' + location.search); else if (DENTRO) manda({ domtvJogo: 'sair' }); else if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) history.back(); else location.href = '../'; }
  function andar(n) {
    var s = { up: -1, left: -1, down: 1, right: 1 }[n]; if (!s) return; var l = Array.from(document.querySelectorAll('button,[tabindex]')).filter(function (e) { return !e.disabled && e.offsetWidth; }), i = l.indexOf(document.activeElement), a = i < 0 ? l[0] : l[i + s];
    if (a) { a.focus({ preventScroll: true }); a.scrollIntoView({ block: 'center' }); }
  }
  addEventListener('keydown', function (e) {
    if (/^(Escape|GoBack|BrowserBack)$/.test(e.key) || e.keyCode === 461 || e.keyCode === 10009) { e.preventDefault(); voltar(); return; }
    var n = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (n) { e.preventDefault(); andar(n); }
  });
  if (NA_TV) document.body.classList.add('tv');
  $('voltar').onclick = voltar; $('guardar').onclick = guardar; $('trazer').onclick = function () { $('arquivo').click(); }; $('arquivo').onchange = function () { var f = this.files[0]; this.value = ''; if (f) abrirArquivo(f); };
  $('desfaz').onclick = function () { var a = antes; if (!a) return; desfazer(a).then(function () { mudou(); diz('Desfeito. Voltou como estava.'); }, function () { diz('Não consegui desfazer tudo.', true); }); };
  $('qr').onclick = function () { manda({ domtvJogo: 'celular' }); };
  $('comArquivo').hidden = NA_TV || !COM_ARQ; $('comTv').hidden = !COM_CEL; $('qr').hidden = !NA_TV; $('semNada').hidden = NA_TV || COM_ARQ;
  $('tTv').textContent = NA_TV ? 'Para trazer do celular: mostre o código, aponte a câmera e toque em Mandar favoritos, vídeos e jogos.' : 'Para levar à TV: nela, abra Conectar o celular, aponte a câmera para o código e toque em Mandar favoritos, vídeos e jogos.';
  fetch('lista.json').then(function (r) { return r.json(); }).then(function (l) { l.jogos.forEach(function (j) { nomeDe[j.id] = j.nome; }); }).catch(function () {}).then(function () { pintarPlacar(); return preparar(); }).then(function () { foco($('voltar')); document.body.dataset.pronto = '1'; });
  if (DENTRO) manda({ domtvJogo: 'pronto' });
})();
