/* Regras do truco cego, mano a mano. Fonte: MTG/RS, Regulamento de Esportes Campeiros (abril de 2026), Art. 23.
   Este arquivo não conhece a tela: recebe uma ação, muda o estado e devolve a lista do que aconteceu.
   Jogadores são 0 e 1. Carta é texto: número + naipe (o ouros, c copas, e espadas, b bastos). Exemplo: '7e'. */
(function (raiz, monta) {
  if (typeof module === 'object' && module.exports) module.exports = monta(); else raiz.Regras = monta();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NAIPES = ['o', 'c', 'e', 'b'];
  const NUMEROS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
  const BARALHO = NAIPES.flatMap(p => NUMEROS.map(n => n + p));
  const PARTIDAS = {
    9: { alvo: 9, vira: 0 }, 12: { alvo: 12, vira: 0 }, 18: { alvo: 18, vira: 9 }, 24: { alvo: 24, vira: 12 }
  };

  const num = c => parseInt(c, 10);
  const naipe = c => c.slice(-1);
  const branca = c => (num(c) < 10 ? num(c) : 0);        // as negras (10, 11 e 12) não contam ponto
  const outro = p => 1 - p;

  /* XVI: ordem das cartas para o truco, da maior (14) para a menor (1) */
  const ESPECIAIS = { '1e': 14, '1b': 13, '7e': 12, '7o': 11, '1c': 8, '1o': 8, '7c': 4, '7b': 4 };
  const COMUNS = { 3: 10, 2: 9, 12: 7, 11: 6, 10: 5, 6: 3, 5: 2, 4: 1 };
  const forca = c => ESPECIAIS[c] || COMUNS[num(c)];

  /* XIV: pontos do envido. Duas do mesmo naipe somam vinte; sem par vale a maior branca; só negras, a maior delas */
  function pontosEnvido(cartas) {
    let par = -1;
    for (let i = 0; i < cartas.length; i++) for (let k = i + 1; k < cartas.length; k++)
      if (naipe(cartas[i]) === naipe(cartas[k])) par = Math.max(par, 20 + branca(cartas[i]) + branca(cartas[k]));
    if (par >= 0) return par;
    const brancas = Math.max(...cartas.map(branca));
    return brancas > 0 ? brancas : Math.max(...cartas.map(num)) - 13;   // rei -1, cavalo -2, sota -3
  }
  const cantoEnvido = v => (v === -1 ? 'Rei' : v === -2 ? 'Cavalo' : v === -3 ? 'Sota' : v === 1 ? 'Ás' : String(v));

  /* IX: flor são três do mesmo naipe; vale vinte mais as brancas */
  const temFlor = cartas => cartas.length === 3 && cartas.every(c => naipe(c) === naipe(cartas[0]));
  const pontosFlor = cartas => 20 + cartas.reduce((s, c) => s + branca(c), 0);

  const VALE = { envido: 2, real: 3 };
  const TRUCOS = ['truco', 'retruco', 'vale4'];

  /* ---------- partida e volta ---------- */
  function novaPartida(tamanho, sorteio) {
    const t = PARTIDAS[tamanho] || PARTIDAS[9];
    const st = { alvo: t.alvo, vira: t.vira, tentos: [0, 0], mao: sorteio() < 0.5 ? 0 : 1, volta: 0, ganhou: null };
    novaVolta(st, sorteio, true);
    return st;
  }

  function embaralha(sorteio) {
    const b = BARALHO.slice();
    for (let i = b.length - 1; i > 0; i--) { const k = Math.floor(sorteio() * (i + 1)); [b[i], b[k]] = [b[k], b[i]]; }
    return b;
  }

  function novaVolta(st, sorteio, primeira) {
    if (st.ganhou !== null) throw new Error('a partida acabou');
    if (!primeira) st.mao = outro(st.mao);
    const b = embaralha(sorteio), cartas = [[], []];
    for (let i = 0; i < 6; i++) cartas[i % 2 ? outro(st.mao) : st.mao].push(b[i]);
    distribui(st, cartas);
  }

  /* separado para os testes poderem escolher as cartas */
  function distribui(st, cartas) {
    st.volta++;
    st.cartas = cartas.map(x => x.slice());
    st.naMao = cartas.map(x => x.slice());
    st.vazas = [{ sai: st.mao, j: [null, null], ganhou: null }];
    st.truco = { nivel: 0, sobe: null, pend: null, abriu: null };       // nivel: 0 nada, 1 truco, 2 retruco, 3 vale quatro
    st.canto = { fechado: false, tipo: null, seq: [], de: null, pend: null, flor: [false, false], res: null, aPagar: false };
    st.vez = st.mao;
    st.fim = null;
    return st;
  }

  const vazaAtual = st => st.vazas[st.vazas.length - 1];
  const jogou = (st, p) => st.vazas[0].j[p] !== null;                   // já pôs a primeira carta na mesa
  const falta = st => st.alvo - Math.max(st.tentos[0], st.tentos[1]);   // XV c: o que falta para quem vai na frente
  const soma = seq => seq.reduce((s, x) => s + (VALE[x] || 0), 0);

  /* ---------- o que cada um pode fazer agora ---------- */
  function aumentosEnvido(st) {
    const s = st.canto.seq, conta = x => s.filter(y => y === x).length, ops = [];
    if (s.includes('falta')) return ops;
    if (!conta('real') && conta('envido') < 2) ops.push('envido');      // envido não é rebote de real envido
    if (conta('real') < 2) ops.push('real');
    // XV c: quem já apostou não volta para um número menor de tentos; quem ainda não apostou nesta disputa (as falas se alternam) pode
    if (s.length < 2 || falta(st) >= soma(s)) ops.push('falta');
    return ops;
  }
  const florPossivel = (st, p) => !st.canto.fechado && !st.canto.flor[p] && !jogou(st, p) && temFlor(st.cartas[p]);

  function acoes(st, p) {
    if (st.fim || st.ganhou !== null || st.vez !== p) return [];
    const c = st.canto, t = st.truco;
    if (c.pend) {
      if (c.tipo === 'envido') return florPossivel(st, p) ? ['flor'] : ['quero', 'naoquero', ...aumentosEnvido(st)];
      if (c.pend === 'flor') return ['flor', 'contraflor', 'resto', 'achico'];
      if (c.pend === 'florflor') return ['segue', 'resto'];
      if (c.pend === 'contraflor') return ['quero', 'naoquero', 'resto'];
      return ['quero', 'naoquero'];                                     // contraflor e o resto
    }
    const ops = [], livre = !c.fechado && !jogou(st, p) && t.nivel === 0;
    const flor = livre && florPossivel(st, p);
    if (flor) ops.push('flor');
    // XVI: quem trucou antes de jogar a primeira carta não abre envido; o outro ainda pode, antes do quero
    if (livre && !flor && t.abriu !== p) ops.push(...aumentosEnvido(st));
    if (t.pend) {
      ops.push('quero', 'naoquero');
      if (t.pend.nivel < 3) ops.push(TRUCOS[t.pend.nivel]);             // "quero retruco", "quero vale quatro"
      return ops;
    }
    if (t.nivel < 3 && (t.nivel === 0 || t.sobe === p)) ops.push(TRUCOS[t.nivel]);
    ops.push('baralho', ...st.naMao[p]);
    return ops;
  }

  /* ---------- tentos ---------- */
  function paga(st, ev, p, n, por) {
    if (st.ganhou !== null || n <= 0) return;
    st.tentos[p] = Math.min(st.alvo, st.tentos[p] + n);
    ev.push({ t: 'tentos', quem: p, n, por });
    if (st.tentos[p] >= st.alvo) {
      st.ganhou = p;                                                    // XII: quem sai com o canto não joga o truco
      if (!st.fim) st.fim = { ganhou: p, n: 0, por: 'saiu' };
      ev.push({ t: 'fimPartida', quem: p });
    }
  }

  const melhor = (st, v) => (v[0] === v[1] ? st.mao : v[0] > v[1] ? 0 : 1);   // empate é do mão

  function pagaFlorPendente(st, ev) {
    if (!st.canto.aPagar) return;
    st.canto.aPagar = false;
    const v = st.cartas.map(pontosFlor), g = melhor(st, v);
    st.canto.res = { tipo: 'flor', ganhou: g, n: 6, v, querido: true };
    ev.push({ t: 'flores', v, quem: g });
    paga(st, ev, g, 6, 'flor');
  }

  function encerraVolta(st, ev, g, n, por) {
    st.fim = { ganhou: g, n, por };
    st.vez = null;
    pagaFlorPendente(st, ev);                                           // o canto conta antes do truco
    paga(st, ev, g, n, 'truco');
    ev.push({ t: 'fimVolta', quem: g, n, por });
  }

  /* fecha o envido ou a flor e devolve a palavra a quem deve jogar ou responder ao truco */
  function fechaCanto(st, res) {
    const c = st.canto;
    c.fechado = true; c.pend = null; c.res = res;
    if (st.ganhou !== null) { st.vez = null; return; }
    st.vez = st.truco.pend ? outro(st.truco.pend.de) : quemJoga(st);
  }
  function quemJoga(st) { const v = vazaAtual(st); return v.j[v.sai] === null ? v.sai : outro(v.sai); }

  /* ---------- agir ---------- */
  function agir(st, p, acao) {
    if (!acoes(st, p).includes(acao)) throw new Error('jogada não permitida: ' + acao);
    const ev = [], c = st.canto, t = st.truco, o = outro(p);

    if (BARALHO.includes(acao)) { jogaCarta(st, ev, p, acao); return ev; }
    ev.push({ t: 'fala', quem: p, acao });

    if (acao === 'baralho') {
      const quieto = !jogou(st, p) && !c.fechado && !c.seq.length && t.nivel === 0;
      const flor = quieto && !jogou(st, o) && temFlor(st.cartas[o]);
      if (flor) {                                                       // VIII a: três da flor e um do truco
        c.fechado = true; c.flor[o] = true; c.res = { tipo: 'flor', ganhou: o, n: 3, v: null, querido: false };
        paga(st, ev, o, 3, 'flor');
      } else if (quieto) {                                              // um do envido e um do truco, não queridos
        c.fechado = true; c.res = { tipo: 'envido', ganhou: o, n: 1, v: null, querido: false };
        paga(st, ev, o, 1, 'envido');
      }
      encerraVolta(st, ev, o, t.nivel + 1, 'baralho');
      return ev;
    }

    if (c.pend) { respondeCanto(st, ev, p, acao); return ev; }

    if (acao === 'flor') { cantaFlor(st, ev, p); return ev; }
    if (acao === 'envido' || acao === 'real' || acao === 'falta') { abreEnvido(st, p, acao); return ev; }

    if (acao === 'naoquero') { encerraVolta(st, ev, o, t.pend.nivel, 'fugiu'); return ev; }
    if (acao === 'quero') {
      t.nivel = t.pend.nivel; t.sobe = p; t.pend = null; c.fechado = true;
      st.vez = quemJoga(st);
      return ev;
    }
    // truco, retruco ou vale quatro. Vindo como resposta, vale antes o "quero"
    const nivel = TRUCOS.indexOf(acao) + 1;
    if (t.pend) { t.nivel = t.pend.nivel; c.fechado = true; }
    if (nivel === 1 && !jogou(st, p)) t.abriu = p;
    t.pend = { nivel, de: p };
    st.vez = o;
    return ev;
  }

  function abreEnvido(st, p, acao) {
    const c = st.canto;
    c.tipo = 'envido'; c.seq.push(acao); c.de = p; c.pend = 'envido';
    st.vez = outro(p);
  }

  function cantaFlor(st, ev, p) {
    const c = st.canto, o = outro(p);
    c.tipo = 'flor'; c.seq = ['flor']; c.flor[p] = true; c.de = p;      // a flor anula o envido
    if (florPossivel(st, o)) { c.pend = 'flor'; st.vez = o; return; }
    ev.push({ t: 'fala', quem: o, acao: 'boa' });
    paga(st, ev, p, 3, 'flor');
    fechaCanto(st, { tipo: 'flor', ganhou: p, n: 3, v: null, querido: false });
  }

  function respondeCanto(st, ev, p, acao) {
    const c = st.canto, o = outro(p);
    if (c.tipo === 'envido') {
      if (acao === 'flor') { cantaFlor(st, ev, p); return; }
      if (acao === 'quero') {
        const v = st.cartas.map(pontosEnvido), g = melhor(st, v), n = c.seq.includes('falta') ? falta(st) : soma(c.seq);
        ev.push({ t: 'pontos', v, quem: g, mao: st.mao });
        paga(st, ev, g, n, 'envido');
        fechaCanto(st, { tipo: 'envido', ganhou: g, n, v, querido: true });
        return;
      }
      if (acao === 'naoquero') {
        const n = Math.max(1, soma(c.seq.slice(0, -1)));
        paga(st, ev, o, n, 'envido');
        fechaCanto(st, { tipo: 'envido', ganhou: o, n, v: null, querido: false, fugiu: p });
        return;
      }
      abreEnvido(st, p, acao);
      return;
    }
    // flor
    if (c.pend === 'flor') {
      c.flor[p] = true;
      if (acao === 'achico') { recusaFlor(st, ev, o, 4, p); return; }
      if (acao === 'flor') { c.pend = 'florflor'; c.seq.push('flor'); st.vez = o; return; }
      c.antes = 4;
    } else if (c.pend === 'florflor') {
      if (acao === 'segue') { c.aPagar = true; fechaCanto(st, { tipo: 'flor', ganhou: null, n: 6, v: null, querido: true }); return; }
      c.antes = 6;
    } else if (acao === 'naoquero') { recusaFlor(st, ev, o, c.antes, p); return; }
    else if (acao === 'quero') {
      const v = st.cartas.map(pontosFlor), g = melhor(st, v), n = 6 + (c.pend === 'resto' ? falta(st) : 0);
      ev.push({ t: 'flores', v, quem: g });
      paga(st, ev, g, n, 'flor');
      fechaCanto(st, { tipo: 'flor', ganhou: g, n, v, querido: true });
      return;
    } else c.antes = 6;                                                 // resto em cima da contraflor
    c.pend = acao; c.seq.push(acao); c.de = p; st.vez = o;
  }
  function recusaFlor(st, ev, g, n, fugiu) {
    paga(st, ev, g, n, 'flor');
    fechaCanto(st, { tipo: 'flor', ganhou: g, n, v: null, querido: false, fugiu });
  }

  function jogaCarta(st, ev, p, carta) {
    const v = vazaAtual(st);
    v.j[p] = carta;
    st.naMao[p] = st.naMao[p].filter(x => x !== carta);
    ev.push({ t: 'carta', quem: p, c: carta });
    if (v.j[outro(p)] === null) { st.vez = outro(p); return; }
    const a = forca(v.j[0]), b = forca(v.j[1]);
    v.ganhou = a === b ? -1 : a > b ? 0 : 1;
    ev.push({ t: 'vaza', n: st.vazas.length, quem: v.ganhou });
    const g = ganhador(st.vazas.map(x => x.ganhou), st.mao);
    if (g !== null) { encerraVolta(st, ev, g, st.truco.nivel + 1, 'cartas'); return; }
    const sai = v.ganhou === -1 ? v.sai : v.ganhou;                     // vaza empatada: sai quem foi mão nela
    st.vazas.push({ sai, j: [null, null], ganhou: null });
    st.vez = sai;
  }

  /* XVI: quem ganha a volta. r é a lista das vazas: 0, 1 ou -1 para empatada. Devolve null se ainda não decidiu */
  function ganhador(r, mao) {
    const [a, b, c] = r;
    if (r.length < 2) return null;
    if (a === -1 && b === -1) return r.length < 3 ? null : c === -1 ? mao : c;
    if (a === -1) return b;
    if (b === -1 || a === b) return a;
    return r.length < 3 ? null : c === -1 ? a : c;
  }

  /* ---------- o que um jogador enxerga: nada das cartas do outro que ainda não foram à mesa ---------- */
  function visao(st, p) {
    const o = outro(p), r = st.canto.res;
    const cantado = [null, null];
    if (r && r.tipo === 'envido' && r.v) {                              // o mão canta; o outro só canta se matar
      cantado[st.mao] = { v: r.v[st.mao] };
      cantado[outro(st.mao)] = r.ganhou === st.mao ? { ate: r.v[st.mao] } : { v: r.v[outro(st.mao)] };
    }
    const flores = r && r.tipo === 'flor' && r.v ? r.v.slice() : null;
    return {
      eu: p, mao: st.mao, alvo: st.alvo, tentos: st.tentos.slice(),
      cartas: st.cartas[p].slice(), naMao: st.naMao[p].slice(), dele: st.naMao[o].length,
      vazas: st.vazas.map(v => ({ sai: v.sai, j: v.j.slice(), ganhou: v.ganhou })),
      truco: { nivel: st.truco.nivel, sobe: st.truco.sobe, pend: st.truco.pend && { ...st.truco.pend } },
      canto: {
        fechado: st.canto.fechado, tipo: st.canto.tipo, seq: st.canto.seq.slice(), pend: st.canto.pend, de: st.canto.de,
        florDele: st.canto.flor[o], antes: st.canto.antes || 0, apostado: soma(st.canto.seq),
        fugiu: r && r.fugiu !== undefined ? r.fugiu : null
      },
      cantado: cantado[o], florCantada: flores ? flores[o] : null,
      falta: falta(st), acoes: acoes(st, p)
    };
  }

  /* a partida que veio da memória do aparelho está inteira? Se não estiver, é melhor começar outra do que travar no meio */
  function inteira(st) {
    const n = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, dois = x => Array.isArray(x) && x.length === 2, talvez = x => x === null || n(x, 0, 1);
    try {
      const t = PARTIDAS[st.alvo], c = st.canto, r = c.res, k = st.truco, todas = st.cartas.flat();
      if (!t || st.vira !== t.vira || !dois(st.tentos) || !st.tentos.every(x => n(x, 0, st.alvo)) || !n(st.mao, 0, 1) || !n(st.volta, 1, 1e6) || !talvez(st.ganhou)) return false;
      if (!dois(st.cartas) || st.cartas.some(x => x.length !== 3) || new Set(todas).size !== 6 || !todas.every(x => BARALHO.includes(x)) || !dois(st.naMao)) return false;
      if (!n(st.vazas.length, 1, 3) || !st.vazas.every(v => n(v.sai, 0, 1) && dois(v.j) && (v.ganhou === null || n(v.ganhou, -1, 1)))) return false;
      for (const p of [0, 1]) {
        const foram = st.vazas.map(v => v.j[p]).filter(x => x !== null);
        if (!foram.every(x => st.cartas[p].includes(x)) || st.naMao[p].length + foram.length !== 3 || !st.cartas[p].every(x => st.naMao[p].includes(x) !== foram.includes(x))) return false;
      }
      if (!n(k.nivel, 0, 3) || !talvez(k.sobe) || !talvez(k.abriu) || !(k.pend === null || n(k.pend.nivel, 1, 3) && n(k.pend.de, 0, 1))) return false;
      if (typeof c.fechado !== 'boolean' || typeof c.aPagar !== 'boolean' || !dois(c.flor) || !talvez(c.de) || ![null, 'envido', 'flor'].includes(c.tipo) || ![null, 'envido', 'flor', 'florflor', 'contraflor', 'resto'].includes(c.pend)) return false;
      if (!c.seq.every(x => ['envido', 'real', 'falta', 'flor', 'contraflor', 'resto'].includes(x)) || c.pend && (!c.seq.length || !c.tipo) || ['contraflor', 'resto'].includes(c.pend) && !n(c.antes, 1, 6)) return false;
      if (r !== null && (!['envido', 'flor'].includes(r.tipo) || !talvez(r.ganhou) || !n(r.n, 0, 48) || !(r.v === null || dois(r.v) && r.v.every(Number.isInteger)))) return false;
      if (st.fim !== null) return n(st.fim.ganhou, 0, 1) && n(st.fim.n, 0, 4) && ['cartas', 'fugiu', 'baralho', 'saiu'].includes(st.fim.por);
      return st.ganhou === null && n(st.vez, 0, 1) && acoes(st, st.vez).length > 0 && !!visao(st, 0) && !!visao(st, 1);
    } catch (e) { return false; }
  }

  return {
    inteira, BARALHO, PARTIDAS, NAIPES, NUMEROS, num, naipe, forca, pontosEnvido, cantoEnvido, temFlor, pontosFlor,
    novaPartida, novaVolta, distribui, acoes, agir, ganhador, visao, falta, soma, jogou, outro
  };
});
