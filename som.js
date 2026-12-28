/* Sons feitos na hora pelo navegador, sem arquivo de áudio. Só tocam depois do primeiro toque na tela. */
const Som = (function () {
  'use strict';
  let X = null, mestre = null, liberado = false, ligado = true, RU = null;
  const saida = c => { const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = 1.5; k.threshold.value = -14; k.ratio.value = 6; g.connect(k); k.connect(c.destination); return g; };
  const env = (c, t, d, v, a) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (a || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); return g; };
  function nota(c, o, t, f, d, v, tipo, f2, a) { const s = c.createOscillator(), g = env(c, t, d, v, a); s.type = tipo || 'triangle'; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(g); g.connect(o); s.start(t); s.stop(t + d + 0.02); }
  function chiado(c) { if (RU) return RU; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (RU = b); }
  function ruido(c, o, t, d, v, tipo, f, q, f2, a) { const s = c.createBufferSource(), w = c.createBiquadFilter(), g = env(c, t, d, v, a); s.buffer = chiado(c); s.loop = true; w.type = tipo; w.frequency.setValueAtTime(f, t); w.Q.value = q || 0.8; if (f2) w.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(w); w.connect(g); g.connect(o); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); }
  function voz(c, o, t, fs, d, v, formante) { const s = c.createOscillator(), w = c.createBiquadFilter(), g = env(c, t, d, v, d * 0.18); s.type = 'sawtooth'; s.frequency.setValueAtTime(fs[0], t); for (let i = 1; i < fs.length; i++) s.frequency.linearRampToValueAtTime(fs[i], t + d * i / (fs.length - 1)); w.type = 'bandpass'; w.frequency.value = formante; w.Q.value = 1.1; s.connect(w); w.connect(g); g.connect(o); s.start(t); s.stop(t + d + 0.02); }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const seq = (c, o, t, ms, passo, d, v) => ms.forEach((m, i) => { if (m) nota(c, o, t + i * passo, hz(m), d, v, 'triangle'); });
  const batida = (c, o, t, v) => { nota(c, o, t, 150, 0.16, v, 'sine', 70); ruido(c, o, t, 0.07, v * 0.9, 'lowpass', 900, 0.7, 250); };
  const F = {
    toque: (c, o, t) => nota(c, o, t, 620, 0.06, 0.1, 'triangle', 480),
    carta: (c, o, t) => { ruido(c, o, t, 0.09, 0.4, 'bandpass', 2400, 0.8, 1300, 0.01); batida(c, o, t + 0.05, 0.2); },
    baralha: (c, o, t) => { for (let i = 0; i < 9; i++) ruido(c, o, t + i * 0.055, 0.05, 0.16, 'bandpass', 2600 + 130 * i, 1); },
    canto: (c, o, t) => { nota(c, o, t, hz(72), 0.3, 0.2); nota(c, o, t + 0.12, hz(79), 0.4, 0.2); },
    truco: (c, o, t) => { batida(c, o, t, 0.75); batida(c, o, t + 0.17, 0.6); batida(c, o, t + 0.34, 0.8); },
    tento: (c, o, t, n) => { for (let i = 0; i < Math.min(n || 1, 9); i++) { nota(c, o, t + i * 0.13, 880, 0.09, 0.18, 'triangle', 700); ruido(c, o, t + i * 0.13, 0.03, 0.12, 'highpass', 3000); } },
    latido: (c, o, t) => [0, 0.2].forEach(x => { voz(c, o, t + x, [340, 560, 260], 0.12, 0.6, 950); ruido(c, o, t + x, 0.09, 0.2, 'bandpass', 1300, 1.2); }),
    chama: (c, o, t) => voz(c, o, t, [420, 620, 480], 0.16, 0.32, 1100),
    perde: (c, o, t) => seq(c, o, t, [67, 64, 60], 0.16, 0.32, 0.14),
    ganhou: (c, o, t) => { seq(c, o, t, [67, 72, 76, 79, 76, 79, 84], 0.13, 0.4, 0.2); [60, 64, 67].forEach(m => nota(c, o, t + 0.95, hz(m), 1, 0.09)); },
    perdeu: (c, o, t) => seq(c, o, t, [72, 71, 67, 64, 0, 67], 0.17, 0.4, 0.15)
  };
  function contexto() {
    if (!ligado || !liberado) return null;
    if (!X) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { X = new A(); } catch (e) { return null; } mestre = saida(X); }
    if (X.state !== 'running' && X.state !== 'closed' && !document.hidden) X.resume();
    return X;
  }
  ['pointerdown', 'keydown'].forEach(e => document.addEventListener(e, () => { liberado = true; }, true));
  document.addEventListener('visibilitychange', () => { if (X) { if (document.hidden) X.suspend(); else if (ligado) X.resume(); } });
  return { toca(n, x) { const c = contexto(); if (c && F[n]) F[n](c, mestre, c.currentTime + 0.01, x); }, liga(v) { ligado = v; }, F };
})();
