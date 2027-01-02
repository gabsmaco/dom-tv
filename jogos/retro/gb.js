/* Game Boy e Game Boy Color no Dom TV, com o emulador binjgb (MIT, Ben Smith).
   E leve (100 KB), comeca na hora e nao espera o som: no iPhone o som so liga no primeiro toque. */
window.GameBoy = (function () {
  'use strict';
  var RELOGIO = 4194304, L = 160, A = 144, AMOSTRAS = 2048, VOLUME = .5, VOLTA = 4 * 1024 * 1024;
  var CORES = [[62, 'Verde'], [0, 'Cinza'], [38, 'Colorido'], [64, 'Chocolate'], [66, 'Sorvete'], [67, 'Névoa'], [78, 'Lilás'], [82, 'Azul']];
  var M = null, e = 0, som = null, tela = null, pincel = null, img = null, chave = '', colorido = false, fita = 0, dedos = 0, ultimo = 0, sobra = 0, proximo = 0, cor = 0, mudou = false, nova = false, voltando = false, erro = null, vezes = 1;
  var ver = function (p, n) { return new Uint8Array(M.HEAP8.buffer, p, n); };
  var agora = function () { return M._emulator_get_ticks_f64(e); };

  // ---- o que o jogo salva no cartucho, e os pontos salvos pela pessoa
  function comArquivo(a, f) { var b = ver(M._get_file_data_ptr(a), M._get_file_data_size(a)), r = f(a, b); M._file_data_delete(a); M._free(a); return r; }
  function lerCartucho() { return comArquivo(M._ext_ram_file_data_new(e), function (a, b) { M._emulator_write_ext_ram(e, a); return b.slice(); }); }
  function porCartucho(d) { return comArquivo(M._ext_ram_file_data_new(e), function (a, b) { if (b.length !== d.length) return false; b.set(d); M._emulator_read_ext_ram(e, a); return true; }); }
  function ponto() { return comArquivo(M._state_file_data_new(e), function (a, b) { M._emulator_write_state(e, a); return b.slice(); }); }
  function porPonto(d) { var ok = comArquivo(M._state_file_data_new(e), function (a, b) { if (b.length !== d.length) return false; b.set(d); return M._emulator_read_state(e, a) === 0; }); if (ok) { novaFita(); ultimo = sobra = proximo = 0; mudou = true; repor(); desenhar(); } return ok; }
  var repor = function () { if (!colorido) M._emulator_set_builtin_palette(e, CORES[cor][0]); };   // o ponto salvo guarda tambem as cores antigas
  var paraTexto = function (d) { var s = ''; for (var i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192)); return btoa(s); };
  var paraBytes = function (t) { var s = atob(t), d = new Uint8Array(s.length); for (var i = 0; i < d.length; i++) d[i] = s.charCodeAt(i); return d; };
  function guardar() { if (!mudou || !e) return; mudou = false; try { var d = lerCartucho(); if (d.length) localStorage.setItem('cartucho.' + chave, paraTexto(d)); } catch (x) {} }

  // ---- som
  function somar() {
    if (!som || som.state !== 'running' || voltando || vezes > 1) return;   // avancando rapido fica sem som
    var t = som.currentTime; if (proximo < t) proximo = t + .07; if (proximo > t + .3) return;
    var b = som.createBuffer(2, AMOSTRAS, som.sampleRate), x = ver(M._get_audio_buffer_ptr(e), AMOSTRAS * 2), l = b.getChannelData(0), r = b.getChannelData(1), v = VOLUME / 255;
    for (var i = 0; i < AMOSTRAS; i++) { l[i] = x[2 * i] * v; r[i] = x[2 * i + 1] * v; }
    var s = som.createBufferSource(); s.buffer = b; s.connect(som.destination); s.start(proximo); proximo += AMOSTRAS / som.sampleRate;
  }

  // ---- imagem: cada ponto do jogo ocupa um numero inteiro de pontos da tela, para nao borrar
  function medir() { if (!tela) return; var d = window.devicePixelRatio || 1, k = Math.max(1, Math.floor(Math.min(innerWidth * d / L, innerHeight * d / A) + .001)); tela.style.width = L * k / d + 'px'; tela.style.height = A * k / d + 'px'; }
  function desenhar() { img.data.set(ver(M._get_frame_buffer_ptr(e), L * A * 4)); pincel.putImageData(img, 0, 0); }

  // ---- o jogo andando
  function andar(ate) {
    for (;;) {
      var v = M._emulator_run_until_f64(e, ate);
      if (v & 1) { nova = true; if (!voltando) M._rewind_append(fita, e); }
      if (v & 2) somar();
      if (v & 4) break;
    }
    if (M._emulator_was_ext_ram_updated(e)) mudou = true;
  }
  function volta(t) {
    if (erro) return; requestAnimationFrame(volta);
    var s = t / 1000, d = Math.min(Math.max(s - (ultimo || s), 0), 5 / 60); ultimo = s; if (!d) return;
    try { var ate = agora() + d * vezes * RELOGIO - sobra; andar(ate); sobra = agora() - ate; if (nova) { nova = false; desenhar(); } } catch (x) { erro = x; throw x; }
  }
  function novaFita() { if (fita) M._rewind_delete(fita); if (dedos) M._joypad_delete(dedos); dedos = M._joypad_new(); fita = M._rewind_new_simple(e, 45, VOLTA); M._emulator_set_default_joypad_callback(e, dedos); }
  function voltarTempo(seg) {
    var t = agora(), alvo = Math.max(M._rewind_get_oldest_ticks_f64(fita), t - seg * RELOGIO); if (alvo > t - RELOGIO / 2) return false;
    voltando = true; var f = M._rewind_begin(e, fita, dedos), ok = M._rewind_to_ticks_wrapper(f, alvo) === 0; if (ok) andar(alvo);
    M._emulator_set_default_joypad_callback(e, dedos); M._rewind_end(f); voltando = false; ultimo = sobra = proximo = 0; mudou = true; repor(); desenhar(); return ok && Math.max(1, Math.round((t - alvo) / RELOGIO));
  }
  function pintar(i) { cor = (i % CORES.length + CORES.length) % CORES.length; M._emulator_set_builtin_palette(e, CORES[cor][0]); try { localStorage.setItem('cor.' + chave, cor); } catch (x) {} return CORES[cor][1]; }

  function abrir(onde, bytes, nome) {
    chave = nome;
    return Binjgb({ locateFile: function (x) { return 'gb/' + x; } }).then(function (m) {
      M = m; var C = window.AudioContext || window.webkitAudioContext; try { som = C ? new C() : null; } catch (x) { som = null; }
      var n = Math.max(32768, bytes.length + 32767 & ~32767), p = M._malloc(n); if (!p) throw new Error('memoria'); ver(p, n).fill(0).set(bytes);
      e = M._emulator_new_simple(p, n, som ? som.sampleRate : 44100, AMOSTRAS, 2); if (!e) throw new Error('arquivo');
      colorido = (bytes[0x143] & 0x80) !== 0; tela = document.createElement('canvas'); tela.width = L; tela.height = A; tela.className = 'gb'; pincel = tela.getContext('2d', { alpha: false }); img = pincel.createImageData(L, A); onde.appendChild(tela);
      novaFita(); try { var g = localStorage.getItem('cartucho.' + chave); if (g) porCartucho(paraBytes(g)); } catch (x) {}
      var c = 0; try { c = parseInt(localStorage.getItem('cor.' + chave), 10) || 0; } catch (x) {} if (!colorido) pintar(c);
      medir(); addEventListener('resize', medir); setInterval(guardar, 500); addEventListener('pagehide', guardar); requestAnimationFrame(volta);
    });
  }
  function botao(n, sim) { var f = e && M['_set_joyp_' + ({ a: 'A', b: 'B' }[n] || n)]; if (f && /^(a|b|select|start|up|down|left|right)$/.test(n)) f(e, sim ? 1 : 0); }
  return { abrir: abrir, botao: botao, foto: function () { return tela.toDataURL('image/png'); }, ponto: ponto, porPonto: porPonto, voltarTempo: voltarTempo, veloz: function (n) { vezes = n; proximo = 0; }, trocarCor: function () { return pintar(cor + 1); }, colorido: function () { return colorido; }, guardar: guardar, pronto: function () { return !!e; }, segundos: function () { return e ? agora() / RELOGIO : 0; }, som: function () { return som && som.state; } };
})();
