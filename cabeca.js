/* A cabeça do adversário. Recebe só a visão dele (Regras.visao): as próprias cartas, a mesa e o que foi dito.
   Nunca recebe as cartas de quem joga. Sorteia mãos que o outro poderia ter, conta em quantas ganharia e decide. */
(function (raiz, monta) {
  if (typeof module === 'object' && module.exports) module.exports = monta(require('./regras.js')); else raiz.Cabeca = monta(raiz.Regras);
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';

  /* amostras: quantas mãos imagina. ruido: erro na conta. infere: 0 não repara no que foi dito, 1 repara no que é certo, 2 desconfia também.
     erra: chance de jogar carta sem pensar. placar: leva os tentos em conta */
  const NIVEIS = {
    manso: { amostras: 16, ruido: 0.17, infere: 0, erra: 0.25, placar: false },
    parelho: { amostras: 60, ruido: 0.07, infere: 1, erra: 0.04, placar: true },
    cancheiro: { amostras: 220, ruido: 0, infere: 2, erra: 0, placar: true }
  };
  /* limites para cantar por ter jogo, frequência dos blefes e vontade: das vezes em que tem jogo, em quantas canta */
  const JEITOS = {
    calmo: { truco: 0.68, envido: 0.66, blefeTruco: 0.02, blefeEnvido: 0.03, aceita: -0.01, vontade: 0.4 },
    envido: { truco: 0.62, envido: 0.50, blefeTruco: 0.05, blefeEnvido: 0.22, aceita: 0, vontade: 0.5 },
    blefe: { truco: 0.56, envido: 0.60, blefeTruco: 0.20, blefeEnvido: 0.08, aceita: 0.015, vontade: 0.8 }
  };

  /* ---------- quanto vale um placar: chance de ganhar a partida a partir dele ---------- */
  const TABELAS = {};
  const PASSOS = [[1, 0.34], [2, 0.34], [3, 0.16], [4, 0.08], [6, 0.08]];
  function tabela(alvo) {
    if (TABELAS[alvo]) return TABELAS[alvo];
    const w = Array.from({ length: alvo + 1 }, () => new Array(alvo + 1).fill(0));
    for (let a = alvo; a >= 0; a--) for (let b = alvo; b >= 0; b--) {
      if (a === alvo) { w[a][b] = 1; continue; }
      if (b === alvo) { w[a][b] = 0; continue; }
      let s = 0;
      for (const [d, p] of PASSOS) s += 0.5 * p * (w[Math.min(alvo, a + d)][b] + w[a][Math.min(alvo, b + d)]);
      w[a][b] = s;
    }
    return (TABELAS[alvo] = w);
  }
  function placar(v, nivel) {
    const a = v.tentos[v.eu], b = v.tentos[1 - v.eu], w = tabela(v.alvo), m = x => Math.min(v.alvo, x);
    if (nivel.placar) return (ganho, perda) => w[m(a + ganho)][m(b + perda)];
    return (ganho, perda) => 0.5 + (ganho - perda) / 30;               // o manso só soma tentos
  }

  /* ---------- mãos que o outro poderia ter ---------- */
  function peso(cheia, v, infere, o) {
    let w = 1;
    const c = v.canto, pts = R.pontosEnvido(cheia), flor = R.temFlor(cheia);
    if (infere < 1) return 1;
    if (v.florCantada !== null) { if (!flor || R.pontosFlor(cheia) !== v.florCantada) return 0; }
    else if (c.florDele) { if (!flor) return 0; }
    else if (flor && v.cantado) return 0;                               // quem tem flor não canta envido
    else if (flor && (c.fechado || v.vazas[0].j[o] !== null || c.de === o)) return 0.02;   // teve como cantar e não cantou
    if (v.cantado) { if (v.cantado.v !== undefined ? pts !== v.cantado.v : pts > v.cantado.ate) return 0; }
    // a falta pode valer a partida: quem canta falta quase sempre tem ponto, e isso o parelho também sabe
    const pediu = c.tipo === 'envido' && c.fugiu !== o && c.de === o ? (pts >= 27 ? 1 : pts >= 24 ? 0.7 : pts >= 20 ? 0.4 : 0.25) : 1;
    if (infere < 2) return !v.cantado && !c.florDele && c.seq.includes('falta') ? w * pediu : w;
    if (!v.cantado && !c.florDele) {
      if (c.tipo === 'envido' && c.fugiu === o) w *= pts >= 30 ? 0.1 : pts >= 27 ? 0.4 : 1;
      else if (c.tipo === 'envido' && c.de === o) w *= pediu;
      else if (!c.seq.length && v.vazas[0].j[o] !== null) w *= pts >= 30 ? 0.45 : pts >= 27 ? 0.7 : 1;
    }
    const t = v.truco, dele = t.pend && t.pend.de === o ? t.pend.nivel : t.nivel > 0 && t.sobe === v.eu ? t.nivel : 0;
    if (dele) {
      const f = cheia.map(R.forca).sort((x, y) => y - x), forte = f[0] >= 12 || f[1] >= 9, media = f[0] >= 9;
      w *= forte ? 1 : media ? (dele > 1 ? 0.35 : 0.6) : (dele > 1 ? 0.12 : 0.35);
    }
    return w;
  }
  function imagina(v, nivel, sorteio) {
    const o = 1 - v.eu, jogadas = v.vazas.map(x => x.j[o]).filter(Boolean);
    const fora = new Set([...v.cartas, ...jogadas]), livres = R.BARALHO.filter(c => !fora.has(c)), k = v.dele, quer = nivel.amostras;
    const saida = [];
    const poe = resto => saida.push({ resto: resto.map(R.forca), pts: R.pontosEnvido([...jogadas, ...resto]), cheia: [...jogadas, ...resto] });
    if (k === 0) { poe([]); return saida; }
    if (k === 3) {                                                      // sorteio direto, aceitando conforme o peso
      const n = livres.length, tentativas = v.cantado || v.canto.florDele ? 9000 : quer * 30;
      for (let i = 0; i < tentativas && saida.length < quer; i++) {
        const a = Math.floor(sorteio() * n); let b = a, c = a;
        while (b === a) b = Math.floor(sorteio() * n);
        while (c === a || c === b) c = Math.floor(sorteio() * n);
        const r = [livres[a], livres[b], livres[c]], w = peso(r, v, nivel.infere, o);
        if (w > 0 && sorteio() < w) poe(r);
      }
      if (saida.length >= quer / 4) return saida;
      saida.length = 0;
    }
    const todas = [], ac = []; let s = 0;                               // poucas mãos possíveis: lista todas e sorteia pelo peso
    const junta = (ini, r) => {
      if (r.length === k) { const w = peso([...jogadas, ...r], v, nivel.infere, o); if (w > 0) { s += w; todas.push(r); ac.push(s); } return; }
      for (let i = ini; i < livres.length; i++) junta(i + 1, [...r, livres[i]]);
    };
    junta(0, []);
    if (!todas.length) return imagina(v, { ...nivel, infere: 0 }, sorteio);
    for (let i = 0; i < quer; i++) { const x = sorteio() * s; let a = 0, b = ac.length - 1; while (a < b) { const m = (a + b) >> 1; if (ac[m] < x) a = m + 1; else b = m; } poe(todas[a = Math.min(a, ac.length - 1)]); }
    return saida;
  }

  /* ---------- quem ganharia a volta, com as duas mãos abertas. m e d: forças que restam a mim e a ele ---------- */
  function resolve(m, d, r, sai, mesa, mao) {
    // r: vazas feitas (1 minha, 0 dele, -1 parda). sai: 1 se eu saio. mesa: força já posta por quem saiu, ou 0. mao: 1 se sou mão
    const g = decidiu(r, mao);
    if (g !== null) return g;
    const minha = (sai === 1) === (mesa === 0), minhas = minha ? m : d;
    let melhor = minha ? 0 : 1;
    for (let i = 0; i < minhas.length; i++) {
      const f = minhas[i], resto = minhas.length === 1 ? [] : minhas.filter((_, k) => k !== i);
      let x;
      if (mesa === 0) x = minha ? resolve(resto, d, r, sai, f, mao) : resolve(m, resto, r, sai, f, mao);
      else {
        const eu = minha ? f : mesa, ele = minha ? mesa : f, v = eu === ele ? -1 : eu > ele ? 1 : 0;
        x = resolve(minha ? resto : m, minha ? d : resto, [...r, v], v === -1 ? sai : v, 0, mao);
      }
      if (minha ? x > melhor : x < melhor) melhor = x;
      if (melhor === (minha ? 1 : 0)) return melhor;
    }
    return melhor;
  }
  function decidiu(r, mao) {
    if (r.length < 2) return null;
    const a = r[0], b = r[1], c = r[2];
    if (a === -1 && b === -1) return r.length < 3 ? null : c === -1 ? mao : c;
    if (a === -1) return b;
    if (b === -1 || a === b) return a;
    return r.length < 3 ? null : c === -1 ? a : c;
  }
  function situacao(v) {
    const eu = v.eu, at = v.vazas[v.vazas.length - 1], fim = at.ganhou !== null;
    const r = v.vazas.filter(x => x.ganhou !== null).map(x => (x.ganhou === -1 ? -1 : x.ganhou === eu ? 1 : 0));
    const posta = fim ? null : at.j[at.sai];
    return { r, sai: at.sai === eu ? 1 : 0, mesa: posta ? R.forca(posta) : 0, mao: v.mao === eu ? 1 : 0 };
  }
  function chance(v, mundos) {
    const s = situacao(v), m = v.naMao.map(R.forca);
    let g = 0;
    for (const w of mundos) g += resolve(m, w.resto, s.r, s.sai, s.mesa, s.mao);
    return g / mundos.length;
  }
  function chanceCarta(v, mundos, carta) {
    const s = situacao(v), f = R.forca(carta), m = v.naMao.filter(c => c !== carta).map(R.forca);
    let g = 0;
    for (const w of mundos) {
      if (s.mesa === 0) g += resolve(m, w.resto, s.r, s.sai, f, s.mao);
      else { const x = f === s.mesa ? -1 : f > s.mesa ? 1 : 0; g += resolve(m, w.resto, [...s.r, x], x === -1 ? s.sai : x, 0, s.mao); }
    }
    return g / mundos.length;
  }

  /* ---------- decisões ---------- */
  const entre = (x, a, b) => Math.max(a, Math.min(b, x));
  function normal(sorteio) { return (sorteio() + sorteio() + sorteio() + sorteio() - 2) * 1.73; }
  const borra = (x, nivel, sorteio) => (nivel.ruido ? entre(x + nivel.ruido * normal(sorteio), 0, 1) : x);
  const melhorDe = ops => ops.reduce((a, b) => (b[1] > a[1] ? b : a))[0];

  /* blefe aceito e perdido custa 2 tentos: quem olha o placar não blefa quando isso entrega a partida */
  const blefeEntrega = (v, nivel) => nivel.placar && v.tentos[1 - v.eu] + 2 >= v.alvo;

  function ganhaPontos(meu, dele, souMao) { return meu > dele || (meu === dele && souMao); }

  function envido(v, mundos, nivel, jeito, W, sorteio) {
    const meu = R.pontosEnvido(v.cartas), souMao = v.mao === v.eu, abre = !v.canto.pend;
    const taxa = l => (l.length ? l.filter(w => ganhaPontos(meu, w.pts, souMao)).length / l.length : 0.5);
    const q = borra(taxa(mundos), nivel, sorteio), fortes = mundos.filter(w => w.pts >= 25);
    const qForte = entre(Math.min(q, taxa(fortes) + (q - taxa(mundos))), 0, 1), foge = entre(1 - fortes.length / mundos.length, 0.15, 0.6);
    const vale = a => (a === 'falta' ? v.falta : v.canto.apostado + (a === 'real' ? 3 : 2));
    const aposta = v.canto.seq.includes('falta') ? v.falta : v.canto.apostado;
    const sobe = a => { const s = vale(a), f = abre ? foge : foge * 0.6; return f * W(abre ? 1 : aposta, 0) + (1 - f) * (qForte * W(s, 0) + (1 - qForte) * W(0, s)); };
    const aumentos = v.acoes.filter(a => a === 'envido' || a === 'real' || a === 'falta');
    if (abre) {
      if (!aumentos.length) return null;
      const arma = q > 0.85 && souMao && nivel.infere === 2 && sorteio() < 0.2;         // com muito ponto, às vezes espera o outro cantar
      if (q >= jeito.envido && !arma) {
        const bons = aumentos.filter(a => a === 'envido' || (a === 'real' ? q > 0.8 : v.falta <= 3 || q > 0.93)).map(a => [a, sobe(a) - (a === 'envido' || v.falta <= 3 ? 0 : 0.03)]);
        const m = bons.length ? melhorDe(bons) : null;
        return m && (sobe(m) > W(0, 0) || !nivel.placar) ? m : null;
      }
      return !blefeEntrega(v, nivel) && sorteio() < jeito.blefeEnvido && aumentos.includes('envido') ? 'envido' : null;
    }
    const recusa = Math.max(1, v.canto.seq.slice(0, -1).reduce((s, x) => s + (x === 'real' ? 3 : 2), 0));
    const ops = [['quero', q * W(aposta, 0) + (1 - q) * W(0, aposta) + jeito.aceita]];
    if (v.tentos[1 - v.eu] + recusa < v.alvo) ops.push(['naoquero', W(0, recusa)]);
    if (q > 0.66 || sorteio() < jeito.blefeEnvido * 0.3) for (const a of aumentos) ops.push([a, sobe(a)]);
    return melhorDe(ops);
  }

  function flor(v, mundos, nivel, jeito, W, sorteio) {
    const meu = R.pontosFlor(v.cartas), souMao = v.mao === v.eu, com = mundos.filter(w => R.temFlor(w.cheia));
    const base = com.length ? com.filter(w => ganhaPontos(meu, R.pontosFlor(w.cheia), souMao)).length / com.length : entre((meu - 20) / 18, 0, 1);
    const q = borra(base, nivel, sorteio), F = 6 + v.falta, luta = n => q * W(n, 0) + (1 - q) * W(0, n);
    const ops = [];
    for (const a of v.acoes) {
      if (a === 'flor' || a === 'segue') ops.push([a, luta(6)]);
      if (a === 'achico') { if (v.tentos[1 - v.eu] + 4 < v.alvo) ops.push([a, W(0, 4)]); }
      if (a === 'contraflor') ops.push([a, 0.3 * W(4, 0) + 0.7 * luta(6)]);
      if (a === 'resto') { const f = 0.4, g = v.canto.pend === 'flor' ? 4 : 6; if (q > 0.6) ops.push([a, f * W(g, 0) + (1 - f) * luta(F)]); }
      if (a === 'quero') ops.push([a, luta(v.canto.pend === 'resto' ? F : 6) + jeito.aceita]);
      if (a === 'naoquero') { const n = v.canto.antes; if (v.tentos[1 - v.eu] + n < v.alvo) ops.push([a, W(0, n)]); }
    }
    return melhorDe(ops);
  }

  function respondeTruco(v, mundos, nivel, jeito, W, sorteio) {
    const n = v.truco.pend.nivel, p = borra(chance(v, mundos), nivel, sorteio), luta = (x, k) => x * W(k, 0) + (1 - x) * W(0, k);
    const ops = [['quero', luta(p, n + 1) + jeito.aceita]];
    if (v.tentos[1 - v.eu] + n < v.alvo) ops.push(['naoquero', W(0, n)]);                // fugir para perder a partida não serve
    const sobe = n < 3 ? (n === 1 ? 'retruco' : 'vale4') : null;
    if (sobe && (p > jeito.truco + 0.08 || sorteio() < jeito.blefeTruco * 0.25)) ops.push([sobe, 0.3 * W(n + 1, 0) + 0.7 * luta(entre(p - 0.1, 0, 1), n + 2)]);
    const a = melhorDe(ops);
    // vai aceitar, e perder aceitando já entrega a partida: aumentar não custa nada e pode valer mais
    return a === 'quero' && sobe && nivel.placar && v.tentos[1 - v.eu] + n + 1 >= v.alvo && v.tentos[v.eu] + n + 1 < v.alvo ? sobe : a;
  }

  function propoeTruco(v, mundos, nivel, jeito, W, sorteio) {
    const a = v.acoes.find(x => x === 'truco' || x === 'retruco' || x === 'vale4');
    if (!a) return null;
    const n = v.truco.nivel + 1, p = borra(chance(v, mundos), nivel, sorteio), luta = (x, k) => x * W(k, 0) + (1 - x) * W(0, k);
    const cala = luta(p, n), canta = 0.3 * W(n, 0) + 0.7 * luta(entre(p - 0.08, 0, 1), n + 1);
    if (nivel.placar && v.tentos[1 - v.eu] + n >= v.alvo && v.tentos[v.eu] + n < v.alvo) return a;    // perder a volta já perde a partida: trucar não custa nada
    if (nivel.placar && v.dele === 0 && v.tentos[v.eu] + n < v.alvo && chance(v, mundos) === 1) return a;              // a última carta do outro já está na mesa e a minha ganha
    const cedo = v.vazas.length === 1 && v.vazas[0].j[0] === null && v.vazas[0].j[1] === null;
    if (p >= jeito.truco + (n - 1) * 0.08 && canta > cala) return sorteio() < (cedo ? 0.5 : 1) * jeito.vontade ? a : null;
    if (p > 0.03 && p < 0.42 && n === 1 && !blefeEntrega(v, nivel) && sorteio() < jeito.blefeTruco) return a;
    return null;
  }

  function carta(v, mundos, nivel, sorteio) {
    if (sorteio() < nivel.erra) return v.naMao[Math.floor(sorteio() * v.naMao.length)];
    const ops = v.naMao.map(c => [c, chanceCarta(v, mundos, c), R.forca(c)]);
    const topo = Math.max(...ops.map(x => x[1]));
    // sem chance nenhuma e sem custo a mais: vai ao baralho e não mostra as cartas
    const livre = v.canto.fechado || v.vazas[0].j[v.eu] !== null;
    if (topo === 0 && livre && v.vazas.length > 1 && v.acoes.includes('baralho') && nivel.infere > 0 && sorteio() < 0.6) return 'baralho';
    return ops.filter(x => x[1] >= topo - 0.012).sort((a, b) => a[2] - b[2])[0][0];     // empatou na conta: guarda a mais forte
  }

  function decide(v, nomeNivel, nomeJeito, sorteio) {
    const nivel = NIVEIS[nomeNivel], jeito = JEITOS[nomeJeito], tem = a => v.acoes.includes(a);
    if (v.acoes.length === 1) return v.acoes[0];
    if (tem('flor') && v.canto.pend !== 'flor') return 'flor';
    const W = placar(v, nivel), mundos = imagina(v, nivel, sorteio);
    if (v.canto.pend === 'envido') return envido(v, mundos, nivel, jeito, W, sorteio);
    if (v.canto.pend) return flor(v, mundos, nivel, jeito, W, sorteio);
    const e = tem('envido') || tem('real') || tem('falta') ? envido(v, mundos, nivel, jeito, W, sorteio) : null;
    if (e) return e;
    if (v.truco.pend) return respondeTruco(v, mundos, nivel, jeito, W, sorteio);
    return propoeTruco(v, mundos, nivel, jeito, W, sorteio) || carta(v, mundos, nivel, sorteio);
  }

  return { decide, NIVEIS, JEITOS, tabela, chance, imagina, ganhaPontos };
});
