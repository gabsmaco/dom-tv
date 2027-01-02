/* Botao "Baixar para jogar sem internet" na tela de inicio do jogo. Quem entrega a copia depois e o ../sw.js. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), id = q.get('j') || '', LOJA = 'domtv-jogos-1', BASE = new URL('./', location.href).pathname, MARCA = BASE + '__baixado/';
  if (q.get('app') === '1' || !('serviceWorker' in navigator) || !window.caches) return;      // no app instalado ainda nao foi testado
  var bt = document.createElement('button'), lista = null, meu = null, tenho = '', ocupado = false, certeza = 0;
  bt.className = 'btn'; bt.id = 'iBaixar'; bt.hidden = true; document.getElementById('iJogar').insertAdjacentElement('afterend', bt);
  var diz = function (t) { bt.textContent = t; };
  var mb = function (b) { return (b < 1048576 ? '1' : String(Math.round(b / 1048576))) + ' MB'; };
  function pintar() {
    certeza = 0; bt.hidden = false;
    diz(!tenho ? 'Baixar para jogar sem internet (' + mb(meu.b) + ')' : tenho !== meu.v && navigator.onLine !== false ? 'Atualizar o jogo baixado (' + mb(meu.b) + ')' : '✓ Abre sem internet. Apagar');
  }
  function marca(c, x) { return c.match(MARCA + x).then(function (r) { return r ? r.text() : ''; }); }
  async function baixar() {
    var c = await caches.open(LOJA), fila = lista.comum.concat(meu.a), total = fila.length, feitos = 0, erro = null;
    await navigator.serviceWorker.register('../sw.js', { scope: '../' });
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    async function um() {
      while (fila.length && !erro) {
        var n = fila.shift();
        try { var r = await fetch(n, { cache: 'no-cache' }); if (r.status === 200) await c.put(BASE + n, r); else if (r.status !== 404) throw new Error('http ' + r.status); }
        catch (e) { erro = e; return; }
        diz('Baixando… ' + Math.floor(++feitos / total * 100) + '%');
      }
    }
    await Promise.all([um(), um(), um(), um()]);
    if (erro) throw erro;
    await c.put(MARCA + id, new Response(meu.v)); tenho = meu.v;
  }
  async function apagar() {
    var c = await caches.open(LOJA), usa = {}, ids = Object.keys(lista.jogos), i;
    await c.delete(MARCA + id); tenho = '';
    lista.comum.forEach(function (n) { usa[n] = 1; });
    for (i = 0; i < ids.length; i++) if (await marca(c, ids[i])) lista.jogos[ids[i]].a.forEach(function (n) { usa[n] = 1; });      // o que outro jogo baixado tambem usa fica
    await Promise.all(meu.a.filter(function (n) { return !usa[n]; }).map(function (n) { return c.delete(BASE + n); }));
  }
  bt.onclick = async function () {
    if (ocupado) return;
    var tira = tenho && (tenho === meu.v || navigator.onLine === false);
    if (tira && !certeza) { certeza = 1; diz('Toque de novo para apagar do aparelho'); setTimeout(function () { if (certeza) pintar(); }, 4000); return; }
    certeza = 0; ocupado = true;
    try { if (tira) await apagar(); else { diz('Baixando… 0%'); await baixar(); } pintar(); }
    catch (e) { diz(e && e.name === 'QuotaExceededError' ? 'Sem espaço no aparelho. Apague outro jogo.' : 'Não baixou. Confira a internet e toque de novo.'); }
    ocupado = false;
  };
  fetch('offline.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(async function (l) {
    lista = l; meu = l.jogos[id]; if (!meu) return;
    tenho = await marca(await caches.open(LOJA), id); pintar();
  }).catch(function () {});
})();
