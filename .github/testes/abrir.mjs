/* Abre o login e cada jogo num navegador e avisa o que quebrou. Uso: node .github/testes/abrir.mjs [jogo jogo...]
   Nao entra no Dom TV: nao usa senha nem chave. Servidor local; pedidos para fora do site sao cortados e contam como erro. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
// No ar o site fica em /dom-tv/; a 404.html usa esse caminho, entao o servidor daqui aceita com e sem ele
const S = path.resolve(process.env.SITE || path.join(path.dirname(fileURLToPath(import.meta.url)), '../..')), so = process.argv.slice(2);
const TIPO = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', wasm: 'application/wasm', ogg: 'audio/ogg', mp3: 'audio/mpeg', wav: 'audio/wav', woff: 'font/woff', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = path.join(S, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/dom-tv\//, '/')); if (!f.startsWith(S)) { r.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TIPO[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const B = 'http://127.0.0.1:' + srv.address().port + '/', nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ruins = [];
async function testar(nome, endereco, fazer, celular) {
  const erros = [], c = await nav.newContext({ viewport: celular ? { width: 390, height: 844 } : { width: 1280, height: 720 }, hasTouch: !!celular, serviceWorkers: 'block', locale: 'pt-BR' }), p = await c.newPage();
  await c.route((u) => !u.href.startsWith(B) && /^(http|ws)/.test(u.protocol), (r) => { erros.push('pediu para fora: ' + new URL(r.request().url()).host); r.abort(); });
  p.on('pageerror', (e) => erros.push('erro: ' + String(e.message || e).slice(0, 160)));
  p.on('response', (r) => { if (r.status() >= 400 && !/\/favicon\.ico$/.test(r.url())) erros.push('falta: ' + r.url().slice(B.length)); });
  p.on('dialog', (d) => d.dismiss().catch(() => {}));
  try { await p.goto(B + endereco, { waitUntil: 'load', timeout: 30000 }); await fazer(p); } catch (e) { erros.push('nao abriu: ' + String(e.message).split('\n')[0].slice(0, 160)); }
  await c.close(); if (erros.length) ruins.push(nome + '\n  ' + [...new Set(erros)].slice(0, 6).join('\n  ')); console.log((erros.length ? 'RUIM  ' : 'certo ') + nome);
}
const jogos = JSON.parse(fs.readFileSync(path.join(S, 'jogos/lista.json'), 'utf8')).jogos, fila = [];
const jogar = (celular) => async (p) => {
  await p.waitForFunction(() => window.__tocador && window.__tocador.estado().rodando && document.getElementById('girando').hidden, null, { timeout: 40000 });
  await p.waitForFunction(() => { const d = document.getElementById('jogo').contentDocument; return d && d.body && d.body.querySelector('canvas,button,svg,img,div,iframe'); }, null, { timeout: 15000 });
  await p.waitForTimeout(1500); if (!celular) { await p.keyboard.press('Enter'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700); }
};
if (!so.length) {
  fila.push(['login: entrar', 'entrar.html', async (p) => {
    await p.locator('#entrar').waitFor({ state: 'visible', timeout: 8000 }); await p.fill('#l1', 'teste-inexistente'); await p.fill('#s1', 'senha-de-teste-1'); await p.click('#b1');
    await p.waitForFunction(() => /não confere/.test(document.getElementById('e1').textContent), null, { timeout: 40000 });
  }, 1]);
  fila.push(['login: primeiro acesso', 'entrar.html#primeiro', async (p) => {
    await p.locator('#criar').waitFor({ state: 'visible', timeout: 8000 }); await p.fill('#l2', 'teste'); await p.fill('#s2', 'senha-de-teste-1'); await p.fill('#s3', 'senha-de-teste-1'); await p.click('#b2');
    await p.waitForFunction(() => /^DOMTV1\.[\w-]{300,}$/.test(document.getElementById('cod').value), null, { timeout: 40000 });
  }, 1]);
  fila.push(['inicio: pede o link', 'index.html', (p) => p.waitForFunction(() => location.pathname.endsWith('entrar.html') || !document.getElementById('trancado').hidden, null, { timeout: 8000 }), 1]);
  fila.push(['pagina de erro', 'dom-tv/404.html', async (p) => { await p.click('#voltar'); await p.waitForURL((u) => /^\/dom-tv\/(entrar\.html)?$/.test(u.pathname), { timeout: 8000 }); }, 1]);
}
for (const j of jogos) if (!so.length || so.includes(j.id)) { fila.push(['jogo: ' + j.id, 'jogos/jogar.html?ja=1&j=' + j.id, jogar(false)]); }
if (!so.length) for (const i of ['velha', 'hextris']) fila.push(['celular: ' + i, 'jogos/jogar.html?ja=1&j=' + i, jogar(true), 1]);
const total = fila.length; await Promise.all(Array.from({ length: +process.env.JUNTOS || 4 }, async () => { let t; while ((t = fila.shift())) await testar(...t); }));
await nav.close(); srv.close();
console.log(ruins.length ? '\n' + ruins.length + ' de ' + total + ' com problema:\n' + ruins.join('\n') : '\nos ' + total + ' testes passaram'); process.exit(ruins.length ? 1 : 0);
