/* Dom TV sem internet: guarda a pagina (que continua trancada) e os jogos que a pessoa baixou.
   Com internet vale sempre a versao do site; a copia guardada so entra quando a rede falha ou demora.
   logins.json e app/ nunca passam por aqui: bloqueio de login e versao nova tem de vir do site. */
"use strict";
const PAGINA = "domtv-pagina-1", JOGOS = "domtv-jogos-1", RAIZ = new URL("./", self.location).pathname;
const GUARDAR = ["index.html", "entrar.html", "icone.png", "pagina.bin"];
let semRedeAte = 0;      // depois de uma falha, usa a copia direto por um tempo, para nao esperar arquivo por arquivo

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(PAGINA).then((c) => Promise.all(GUARDAR.map((n) => fetch(RAIZ + n, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(n + " " + r.status); return c.put(RAIZ + n, r); })))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((n) => /^domtv-/.test(n) && n !== PAGINA && n !== JOGOS).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== self.location.origin || u.pathname.indexOf(RAIZ) !== 0) return;
  const n = u.pathname.slice(RAIZ.length);
  if (n.indexOf("jogos/") === 0) return e.respondWith(atender(e, JOGOS, u.pathname.replace(/\/$/, "/index.html"), false, 6000));
  if (n === "" || GUARDAR.indexOf(n) >= 0) return e.respondWith(atender(e, PAGINA, RAIZ + (n || "index.html"), true, n === "pagina.bin" ? 8000 : 4000));
  if (/^[\w-]+\.webmanifest$|^manifest[\w-]*\.json$/.test(n) || n.indexOf("icons/") === 0) return e.respondWith(atender(e, PAGINA, u.pathname, true, 4000));
});

// sempre: guarda tudo o que passar. Nos jogos so renova o que a pessoa ja baixou.
async function atender(e, nome, chave, sempre, espera) {
  const c = await caches.open(nome), copia = await c.match(chave);
  if (copia && (navigator.onLine === false || Date.now() < semRedeAte)) return daCopia(copia, e.request);
  const rede = fetch(e.request).then((r) => {
    semRedeAte = 0;
    if (r.status === 200 && !r.redirected && (sempre || copia)) e.waitUntil(c.put(chave, r.clone()).catch(() => {}));
    return r;
  });
  if (!copia) return rede;
  let relogio;
  const demora = new Promise((ok, no) => { relogio = setTimeout(() => no(new Error("demorou")), espera); });
  e.waitUntil(rede.catch(() => {}));
  try {
    const r = await Promise.race([rede, demora]);
    return r.status >= 500 ? daCopia(copia, e.request) : r;
  } catch (er) { semRedeAte = Date.now() + 15000; return daCopia(copia, e.request); }
  finally { clearTimeout(relogio); }
}
// Som e video pedem so um pedaco do arquivo, e o Safari nao aceita o arquivo inteiro como resposta.
async function daCopia(r, pedido) {
  const h = new Headers(r.headers), m = /^bytes=(\d*)-(\d*)$/.exec(pedido.headers.get("range") || "");
  h.set("x-domtv-copia", "1");
  if (!m || (!m[1] && !m[2])) return new Response(r.body, { status: 200, headers: h });
  const b = await r.arrayBuffer(), t = b.byteLength, de = m[1] ? +m[1] : Math.max(0, t - m[2]), ate = m[1] && m[2] ? Math.min(+m[2], t - 1) : t - 1;
  if (de > ate) return new Response(null, { status: 416, headers: { "content-range": "bytes */" + t } });
  h.set("content-range", "bytes " + de + "-" + ate + "/" + t); h.set("content-length", String(ate - de + 1)); h.delete("content-encoding");
  return new Response(b.slice(de, ate + 1), { status: 206, headers: h });
}
