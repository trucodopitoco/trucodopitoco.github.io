/* A mesa: mostra o estado, recebe os toques e passa a palavra ao adversário. As regras ficam em regras.js. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), EU = 0, ELE = 1, CHAVE = 'truco-do-pitoco-v1';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const espera = ms => new Promise(r => setTimeout(r, ms * RITMO));
  const RITMO = /[?&]rapido/.test(location.search) ? 0.02 : 1;          // usado pelos testes

  /* sorteio do próprio aparelho, que ninguém prevê */
  const sorteio = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; };
  const um = l => l[Math.floor(sorteio() * l.length)];

  /* ---------- o que fica guardado ---------- */
  let G = null;
  const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(G)); } catch (e) { /* sem espaço: segue jogando */ } };
  const NIVEIS = { manso: 'Manso', parelho: 'Parelho', cancheiro: 'Cancheiro' };
  const TAMANHOS = { 9: ['9 direto', ''], 12: ['12 direto', ''], 18: ['18 tentos', 'vira em 9'], 24: ['24 tentos', 'vira em 12'] };
  /* o que volta da memória é conferido peça por peça: o que presta se aproveita, o que não presta volta ao padrão */
  function confere(x) {
    const g = { v: 1, partida: null, rival: 'adao', nivel: 'parelho', tamanho: 9, som: true, letra: 'normal', nomes: {}, placar: {} };
    const obj = o => (o !== null && typeof o === 'object' && !Array.isArray(o) ? o : {}), quem = Personagens.lista.map(p => p.id), niveis = Object.keys(NIVEIS);
    x = obj(x); const n = obj(x.nomes), a = obj(x.placar), p = obj(x.partida);
    if (quem.includes(x.rival)) g.rival = x.rival;
    if (niveis.includes(x.nivel)) g.nivel = x.nivel;
    if (Object.keys(TAMANHOS).map(Number).includes(x.tamanho)) g.tamanho = x.tamanho;
    if (typeof x.som === 'boolean') g.som = x.som;
    if (['normal', 'grande', 'maior'].includes(x.letra)) g.letra = x.letra;
    for (const k of ['eu', ...quem]) if (typeof n[k] === 'string' && n[k].trim()) g.nomes[k] = n[k].trim().slice(0, 14);
    for (const k of quem) if (Array.isArray(a[k]) && a[k].length === 2 && a[k].every(v => Number.isInteger(v) && v >= 0)) g.placar[k] = a[k];
    if (x.v === 1 && quem.includes(p.rival) && niveis.includes(p.nivel) && Regras.inteira(p.st)) g.partida = { st: p.st, rival: p.rival, nivel: p.nivel, contada: p.contada === true };
    return g;
  }
  try { G = confere(JSON.parse(localStorage.getItem(CHAVE))); } catch (e) { G = confere(null); }
  const nomeEu = () => G.nomes.eu || 'Tu';
  const nomeDe = id => G.nomes[id] || Personagens.de(id).nome;
  const placarDe = id => G.placar[id] || [0, 0];
  const nTentos = n => (n === 1 ? '1 tento' : n + ' tentos');
  let trocou = 0; const troca = () => { trocou = performance.now(); };
  let st = null, ocupado = false, menuAberto = null, humor = 'calmo', rodada = 0, sono = 0;

  /* ---------- palavras ---------- */
  const DIZ = { envido: 'Envido!', real: 'Real envido!', falta: 'Falta envido!', truco: 'Truco!', retruco: 'Quero retruco!', vale4: 'Quero vale quatro!', quero: 'Quero!', naoquero: 'Não quero.', flor: 'Flor!', contraflor: 'Contraflor!', resto: 'Contraflor e o resto!', achico: 'Com flor me achico.', segue: 'Seguimos.', boa: 'É boa.', baralho: 'Vou ao baralho.' };
  const BOTAO = { quero: ['Quero', 'sim'], naoquero: ['Não quero', ''], truco: ['Truco', 'truco'], retruco: ['Retruco', 'truco'], vale4: ['Vale quatro', 'truco'], flor: ['Flor', 'flor'], contraflor: ['Contraflor', 'flor'], resto: ['Contraflor e o resto', 'flor'], achico: ['Me achico', ''], segue: ['Seguir', 'sim'], baralho: ['Ir ao baralho', 'leve'], envido: ['Envido', 'envido'], real: ['Real envido', 'envido'], falta: ['Falta envido', 'envido'] };
  const CANTOS = ['envido', 'real', 'falta'];

  /* encolhe a letra até caber, sem nunca passar de 22 px para baixo */
  function cabe(e, soLargura) {
    e.style.fontSize = ''; let f = parseFloat(getComputedStyle(e).fontSize);
    const passa = () => e.scrollWidth > e.clientWidth + 1 || !soLargura && e.scrollHeight > e.clientHeight + 1;
    while (passa() && f > 22) { f = Math.max(22, f - 1); e.style.fontSize = f + 'px'; }
    return !passa();
  }
  const cabeTudo = () => $('acoes').querySelectorAll('button, .texto').forEach(e => cabe(e));
  function cabeBalao() {
    const b = $('balao'), s = b.querySelector('strong'), baixa = (e, ate) => { e.style.fontSize = ''; for (let f = parseFloat(getComputedStyle(e).fontSize); b.offsetHeight > b.parentNode.clientHeight && f > ate;) { f = Math.max(ate, f - 1); e.style.fontSize = f + 'px'; } };
    if (!s) return; s.style.fontSize = ''; baixa(b, 22); if (b.offsetHeight > b.parentNode.clientHeight) baixa(s, 22);
    if (b.offsetHeight > b.parentNode.clientHeight) b.replaceChildren(s);                        // não coube: fica só o canto, que é o que importa
  }
  function ajeita() { if ($('mesa').hidden || !st) return; mostraPlacar(); cabeBalao(); cabe($('aviso')); cabeTudo(); }   // a letra ou a tela mudou

  /* ---------- desenho da mesa ---------- */
  function lado(p, nome, novo) {
    const t = st.tentos[p], metade = st.vira || st.alvo;
    const grupo = (ini, fim) => { let h = ''; for (let i = ini; i < fim; i += 3) h += '<i>' + [0, 1, 2].map(k => `<b class="${i + k < t ? 'tem' : ''}${novo && i + k < t && i + k >= t - novo ? ' novo' : ''}"></b>`).join('') + '</i>'; return h; };
    const marcas = st.vira ? `<div class="tentos"><div class="metade">${grupo(0, metade)}</div><div class="metade">${grupo(metade, st.alvo)}</div></div>` : `<div class="tentos">${grupo(0, st.alvo)}</div>`;
    const n = !st.vira ? t : t < st.vira ? `${t} <small>malos</small>` : `${t - st.vira} <small>buenos</small>`;
    const e = $('lado' + p); e.className = 'lado' + (st.vira ? ' dois' : '') + (st.vez === p && !st.fim ? ' vez' : '');
    e.innerHTML = `<div class="nome">${esc(nome)}</div>` + (st.vira ? `<div class="n">${n}</div>${marcas}` : `<div class="quem"><span class="n">${n}</span>${marcas}</div>`);
    const q = e.querySelector('.nome'); if (!cabe(q, true) && /\s/.test(nome)) { q.textContent = nomeCurto(nome); cabe(q, true); }
  }
  const mostraPlacar = (p, novo) => { lado(0, nomeEu(), p === 0 ? novo : 0); lado(1, nomeDe(G.partida.rival), p === 1 ? novo : 0); };

  function mostraVazas(cai) {
    const h = [0, 1, 2].map(i => {
      const v = st.vazas[i], c = (p, k) => { const x = v && v.j[p]; if (!x) return ''; const g = v.ganhou; return `<div class="c ${k}${g === p ? ' ganha' : g !== null && g !== -1 ? ' perde' : ''}${cai === x ? ' cai' : ''}">${Cartas.desenho(x)}</div>`; };
      return `<div class="vaza">${c(ELE, 'dele')}${c(EU, 'minha')}</div>`;
    });
    $('vazas').innerHTML = h.join('');
    const v = $('vale'); v.hidden = !st.truco.nivel; v.textContent = 'Vale ' + (st.truco.nivel + 1);
  }
  function mostraCara(h) { $('cara').innerHTML = Personagens.rosto(G.partida.rival, h) + `<div class="leque">${st.naMao[ELE].map(() => `<span>${Cartas.verso}</span>`).join('')}</div>`; }
  function mostraPitoco(h) { if (h === humor && $('pitoco').firstChild) return; humor = h; $('pitoco').innerHTML = Pitoco.desenho(h); }
  function mostraMao() {
    const pode = minhaVez() && !esperaResposta(), m = $('mao');
    m.className = 'mao' + (pode ? '' : ' espera');
    m.innerHTML = st.cartas[EU].map(c => st.naMao[EU].includes(c) ? `<button data-c="${c}" aria-label="${Cartas.nome(c)}">${Cartas.desenho(c)}</button>` : '<div></div>').join('');
  }
  /* nome que não coube: fica a primeira palavra, e o tratamento sai ("Seu Adão" vira "Adão", "Antônio Carlos" vira "Antônio") */
  const nomeCurto = n => { const [a, b] = n.split(/\s+/); return b && /^(seu|dona|dom|vô|vó|vo|vovô|vovó|tio|tia|comadre|compadre|primo|prima)$/i.test(a) && !/^d[aeo]s?$/i.test(b) ? b : a; };
  function aviso(t, curto) {
    const e = $('aviso'); e.textContent = t; if (cabe(e)) return;
    e.textContent = curto || [nomeEu(), nomeDe(G.partida.rival)].reduce((x, n) => x.replace(n, () => nomeCurto(n)), t); cabe(e);
  }
  function balao(forte, frase) { const b = $('balao'); b.innerHTML = `<strong>${esc(forte)}</strong>${frase ? esc(frase) : ''}`; b.className = 'balao'; cabeBalao(); b.className = 'balao nova' + (/ruco!|quatro!|Falta|resto/.test(forte) ? ' forte' : ''); }
  const minhaVez = () => st && !st.fim && st.ganhou === null && st.vez === EU && !ocupado;
  const esperaResposta = () => !!(st.canto.pend || st.truco.pend);
  const possoFlor = () => R('acoes').includes('flor') && !st.canto.pend;
  const R = f => Regras[f](st, EU);

  function botoes() {
    const e = $('acoes');
    if (!minhaVez()) { e.innerHTML = ''; return; }
    const a = R('acoes').filter(x => !Regras.BARALHO.includes(x)), cantos = a.filter(x => CANTOS.includes(x)), b = [];
    const poe = (x, rot, cls, extra) => b.push(`<button class="b ${cls || BOTAO[x][1]}${extra || ''}" data-a="${x}">${rot || BOTAO[x][0]}</button>`);
    if (menuAberto === 'envido') {
      cantos.forEach(x => poe(x, x === 'falta' ? `Falta envido (${Regras.falta(st)})` : null));
      poe('volta', 'Voltar', 'leve', cantos.length % 2 ? '' : ' largo');
    } else if (st.canto.pend === 'envido' || st.canto.pend && st.canto.tipo === 'flor' || st.truco.pend) {
      for (const x of ['quero', 'naoquero', 'flor', 'contraflor', 'resto', 'achico', 'segue']) if (a.includes(x)) poe(x, x === 'flor' && st.canto.pend === 'flor' ? 'Tenho flor' : null);
      const t = a.find(x => x === 'retruco' || x === 'vale4'); if (t) poe(t);
      if (cantos.length) poe('menuEnvido', st.canto.pend ? 'Aumentar' : 'Envido', 'envido');
      if (b.length % 2) b[b.length - 1] = b[b.length - 1].replace('class="b ', 'class="b largo ');
    } else {
      if (a.includes('flor')) poe('flor'); else if (cantos.length) poe('menuEnvido', 'Envido', 'envido');
      const t = a.find(x => x === 'truco' || x === 'retruco' || x === 'vale4'); if (t) poe(t, null, null, b.length ? '' : ' largo');
      if (b.length === 1) b[0] = b[0].replace('class="b ', 'class="b largo ').replace(' largo"', '"');
      poe('baralho', null, null, ' largo');
    }
    e.innerHTML = b.join(''); cabeTudo(); troca();
  }
  function avisoDaVez() {
    if (menuAberto === 'envido') return `Teus pontos: ${Regras.cantoEnvido(Regras.pontosEnvido(st.cartas[EU]))}`;
    const c = st.canto;
    if (c.pend === 'envido') return R('acoes')[0] === 'flor' ? 'Tu tem flor. Canta!' : 'Responde ao envido';
    if (c.pend === 'florflor') return 'As duas flores contam no fim';
    if (c.pend) return `Tua flor tem ${Regras.pontosFlor(st.cartas[EU])}`;
    if (possoFlor()) return 'Tu tem flor!';
    if (st.truco.pend) return `Responde ao ${['', 'truco', 'retruco', 'vale quatro'][st.truco.pend.nivel]}`;
    return st.volta === 1 && st.vazas.length === 1 && st.mao === EU && !st.vazas[0].j[EU] ? 'Tu é mão. Toca numa carta' : 'Tua vez';
  }
  function atualiza(cai) { mostraVazas(cai); mostraMao(); botoes(); if (minhaVez()) aviso(avisoDaVez()); }

  /* ---------- contar o que aconteceu ---------- */
  function humorDaVez() { return st.truco.pend ? 'atento' : minhaVez() && possoFlor() ? 'avisa' : 'calmo'; }
  function textoPontos(ev, tentos) {
    const eu = esc(nomeEu()), ele = esc(nomeDe(G.partida.rival)), flor = ev.t === 'flores', d = v => (flor ? String(v) : Regras.cantoEnvido(v));
    const o = 1 - st.mao, matou = ev.quem === o || flor, x = p => `${p === EU ? eu : ele}: ${d(ev.v[p])}`;
    const pontos = matou ? `${x(st.mao)}. ${x(o)}.` : `${x(st.mao)}. ${o === EU ? 'Não mata.' : ele + ' disse que é bom.'}`;
    return `${flor ? 'Flores. ' : ''}${pontos}<br>${ev.quem === EU ? eu : ele} leva ${nTentos(tentos)}.`;
  }
  function seguir(texto) {
    return new Promise(r => { $('acoes').innerHTML = `<div class="texto">${texto}</div><button class="b sim largo" data-a="seguir">Seguir</button>`; cabeTudo(); troca(); $('acoes').querySelector('button').onclick = ev => { ev.stopPropagation(); Som.toca('toque'); $('acoes').innerHTML = ''; r(); }; });
  }

  async function conta(evs, r) {
    const pers = Personagens.de(G.partida.rival); let pontos = null;
    for (const e of evs) {
      if (r !== rodada) return;
      if (e.t === 'fala') {
        const forte = e.acao.startsWith('truco') || e.acao === 'retruco' || e.acao === 'vale4';
        if (e.quem === ELE) {
          balao(DIZ[e.acao], um(pers.falas[e.acao] || ['']));
          mostraCara(forte || CANTOS.includes(e.acao) ? 'ri' : e.acao === 'naoquero' ? 'brabo' : 'calmo');
        } else { $('balao').classList.add('velha'); if (e.acao !== 'boa') aviso(`${nomeEu() === 'Tu' ? 'Tu disse' : nomeEu()}: ${DIZ[e.acao]}`, DIZ[e.acao]); }
        Som.toca(forte ? 'truco' : 'canto');
        if (forte) { mostraPitoco('atento'); if (e.quem === ELE && navigator.vibrate) navigator.vibrate(60); }
        await espera(e.quem === ELE ? 900 : 650);
      } else if (e.t === 'carta') {
        Som.toca('carta'); mostraVazas(e.c); mostraMao(); if (e.quem === ELE) mostraCara('calmo');
        await espera(520);
      } else if (e.t === 'vaza') {
        mostraVazas(); aviso(e.quem === -1 ? 'Empardou' : e.quem === EU ? 'Essa é tua' : `${nomeDe(G.partida.rival)} fez essa`);
        await espera(950);
      } else if (e.t === 'pontos' || e.t === 'flores') pontos = e;
      else if (e.t === 'tentos') {
        mostraPlacar(e.quem, e.n); Som.toca('tento', e.n);
        if (e.por !== 'truco') {
          if (pontos) { if (pontos.t === 'pontos' && e.quem === EU) balao('É bom.', um(pers.falas.ebom)); mostraPitoco(e.quem === EU ? 'feliz' : 'tapa'); await seguir(textoPontos(pontos, e.n)); if (r !== rodada) return; pontos = null; mostraPitoco(humorDaVez()); }
          else { aviso(`${e.quem === EU ? nomeEu() : nomeDe(G.partida.rival)} leva ${nTentos(e.n)}`); await espera(1100); }
        } else await espera(500);
      }
    }
  }

  /* ---------- andamento ---------- */
  async function faz(p, acao) {
    const r = rodada; ocupado = true; menuAberto = null; acorda();
    const evs = Regras.agir(st, p, acao);
    if (st.ganhou !== null && !G.partida.contada) { G.partida.contada = true; const a = placarDe(G.partida.rival).slice(); a[st.ganhou]++; G.placar[G.partida.rival] = a; }
    guarda(); mostraMao(); $('acoes').innerHTML = '';
    await conta(evs, r);
    if (r !== rodada) return;
    ocupado = false; segue();
  }
  async function segue() {
    const r = rodada; mostraPlacar();
    if (st.fim) { fimDaVolta(); return; }
    mostraPitoco(humorDaVez()); atualiza();
    if (st.vez === EU) { if (humor === 'avisa') Som.toca('chama'); return; }
    ocupado = true; mostraMao(); $('acoes').innerHTML = ''; aviso(`${nomeDe(G.partida.rival)} está pensando`);
    await espera(750 + sorteio() * 900);
    if (r !== rodada) return;
    const a = Cabeca.decide(Regras.visao(st, ELE), G.partida.nivel, Personagens.de(G.partida.rival).jeito, sorteio);
    faz(ELE, a);
  }
  function comecaVolta() {
    menuAberto = null; ocupado = false; fecha(); mostraCara('calmo'); mostraPlacar(); Som.toca('baralha');
    $('balao').innerHTML = '';
    if (st.volta === 1) balao(um(Personagens.de(G.partida.rival).falas.chega), ''); else balao(st.mao === EU ? 'Tu é mão.' : 'Eu sou mão.', '');
    guarda(); segue();
  }
  function novaPartida() {
    rodada++; st = Regras.novaPartida(G.tamanho, sorteio); G.partida = { st, rival: G.rival, nivel: G.nivel, contada: false };
    abreMesa(); comecaVolta();
  }
  function abreMesa() { troca(); $('inicio').hidden = true; $('mesa').hidden = false; fecha(); telaAcesa(); }
  function continua() { rodada++; st = G.partida.st; ocupado = false; menuAberto = null; abreMesa(); mostraCara('calmo'); $('balao').innerHTML = ''; repete(); mostraPlacar(); atualiza(); segue(); }
  /* ao reabrir no meio de um canto, o adversário diz de novo o que está esperando resposta */
  function repete() {
    if (st.fim || st.vez !== EU) return;
    const c = st.canto, t = st.truco.pend, dito = c.pend ? c.seq[c.seq.length - 1] : t ? ['', 'truco', 'retruco', 'vale4'][t.nivel] : null;
    if (dito) balao(DIZ[dito], ''); else if (st.volta) balao(st.mao === EU ? 'Tu é mão.' : 'Eu sou mão.', '');
  }

  /* fim da mão: as cartas ficam à vista e o resultado aparece embaixo, até ele tocar */
  const NOMES = ['Cartas', 'Truco', 'Retruco', 'Vale quatro'];
  function fimDaVolta() {
    const acabou = st.ganhou !== null, g = acabou ? st.ganhou : st.fim.ganhou, venci = g === EU, f = Personagens.de(G.partida.rival).falas;
    ocupado = true; balao(um(venci ? f.perdeu : f.ganhou), '');
    if (acabou) Som.toca(venci ? 'ganhou' : 'perdeu'); else Som.toca(venci ? 'latido' : 'perde');
    desenhaFim(g, acabou);
  }
  function desenhaFim(g, acabou) {
    const ele = nomeDe(G.partida.rival), quem = p => (p === EU ? nomeEu() : ele), c = st.canto.res, l = [];
    mostraVazas(); mostraPitoco(g === EU ? 'feliz' : 'tapa'); mostraCara(g === EU ? 'brabo' : 'ri');
    if (c && c.n && c.ganhou !== null) l.push(`${c.tipo === 'flor' ? 'Flor' : 'Envido'}: ${esc(quem(c.ganhou))} +${c.n}`);
    if (st.fim.n) l.push(`${st.fim.por === 'baralho' ? 'Baralho' : NOMES[st.fim.por === 'fugiu' ? st.fim.n : st.truco.nivel]}: ${esc(quem(st.fim.ganhou))} +${st.fim.n}`);
    // XIV: quem ganhou o canto mostra as cartas. As minhas eu já sei
    const mostra = c && c.ganhou === ELE && (c.v || c.tipo === 'flor');
    if (mostra) { $('mao').className = 'mao espera'; $('mao').innerHTML = st.cartas[ELE].map(x => `<button disabled aria-label="${Cartas.nome(x)}">${Cartas.desenho(x)}</button>`).join(''); } else mostraMao();
    aviso(mostra ? `${ele} mostrou as dele` : st.fim.por === 'saiu' || acabou ? `${quem(g)} fechou a partida` : `${quem(g)} ganhou a mão`);
    $('acoes').innerHTML = `<div class="texto">${l.join('<br>')}</div><button class="b sim largo" data-f="${acabou ? 'final' : 'proxima'}">${acabou ? 'Seguir' : 'Próxima mão'}</button>`; cabeTudo(); troca();
  }
  function folhaFinal() {
    const pers = Personagens.de(G.partida.rival), ele = esc(nomeDe(pers.id)), eu = esc(nomeEu()), venci = st.ganhou === EU, [a, b] = placarDe(pers.id);
    abre(`<div class="topo"><h2>${venci ? eu : ele} ganhou a partida!</h2><div class="fig">${venci ? Pitoco.cabeca('feliz') : Personagens.rosto(pers.id, 'ri')}</div></div>
      <p class="resultado">${eu} ${st.tentos[EU]} x ${st.tentos[ELE]} ${ele}</p><p>${ele}: “${um(venci ? pers.falas.fimPerdeu : pers.falas.fimGanhou)}”</p>
      <ul class="conta"><li><span>Partidas ganhas</span><b>${eu} ${a} x ${b} ${ele}</b></li></ul>
      <div class="botoes"><button class="b sim" data-f="revanche">Revanche</button><button class="b leve" data-f="escolher">Outra partida</button><button class="b leve" data-f="inicio">Início</button></div>`);
  }

  /* ---------- toques na mesa ---------- */
  /* quem toca duas vezes seguidas não pode acertar, no segundo toque, o que apareceu no lugar: a tela trocou, espera meio segundo */
  $('app').addEventListener('click', ev => { if (performance.now() - trocou < 500 * RITMO) ev.stopPropagation(); }, true);
  function querJogar(acao) {                                            // quem tem flor é avisado antes de perder a vez de cantar
    const perde = possoFlor() && ['quero', 'naoquero', 'truco', 'retruco', 'vale4', 'baralho'].concat(st.naMao[EU]).includes(acao);
    if (perde) { mostraPitoco('avisa'); Som.toca('chama'); depoisDaFlor = acao; abre(`<div class="topo"><h2>Tu tem flor!</h2><div class="fig">${Pitoco.cabeca('avisa')}</div></div><p>Se tu seguir agora, não dá mais pra cantar.</p><div class="botoes"><button class="b flor" data-f="cantaFlor">Cantar flor</button><button class="b leve" data-f="semFlor">Seguir sem cantar</button></div>`); return; }
    vai(acao);
  }
  let depoisDaFlor = null;
  function vai(acao) {
    if (acao === 'baralho') {
      const quieto = !Regras.jogou(st, EU) && !st.canto.fechado && !st.truco.nivel, n = quieto ? 2 : st.truco.nivel + 1, flores = st.canto.aPagar;
      // com flores por contar, elas entram antes: se podem fechar a partida para mim, não dá para dizer que ele ganha
      const perco = st.tentos[ELE] + n >= st.alvo && !(flores && st.tentos[EU] + 6 >= st.alvo);
      abre(`<h2>Ir ao baralho?</h2><p>${esc(nomeDe(G.partida.rival))} leva ${nTentos(n)}${perco ? ' e ganha a partida' : quieto && !Regras.jogou(st, ELE) ? ', ou 4 se tiver flor' : ''}.${flores ? ' As duas flores também são contadas agora.' : ''}</p><div class="botoes par"><button class="b" data-f="baralho">Ir ao baralho</button><button class="b sim" data-f="fecha">Ficar</button></div>`); return;
    }
    faz(EU, acao);
  }
  $('mao').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !minhaVez()) return;
    acorda();
    if (esperaResposta()) { aviso(avisoDaVez()); Som.toca('toque'); return; }
    querJogar(b.dataset.c);                                             // um toque só: a carta vai para a mesa
  });
  $('acoes').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !minhaVez()) return;
    const a = b.dataset.a; Som.toca('toque'); acorda();
    if (a === 'menuEnvido' || a === 'volta') { menuAberto = a === 'volta' ? null : 'envido'; mostraMao(); botoes(); aviso(avisoDaVez()); return; }
    if (R('acoes').includes(a)) querJogar(a);
  });
  $('menu').addEventListener('click', () => { Som.toca('toque'); abre(`<h2>Pausa</h2><p>A partida fica guardada.</p><div class="botoes"><button class="b sim" data-f="fecha">Voltar ao jogo</button><button class="b leve" data-f="regras">Regras</button><button class="b leve" data-f="ajustes">Ajustes</button><button class="b leve" data-f="inicio">Sair da mesa</button></div>`, true); });

  /* ---------- Pitoco cochila se a partida para ---------- */
  function acorda() { clearTimeout(sono); if (humor === 'cochila') mostraPitoco(humorDaVez()); sono = setTimeout(() => { if (!$('mesa').hidden && minhaVez()) mostraPitoco('cochila'); }, 45000 * (RITMO === 1 ? 1 : 0.1)); }

  /* ---------- painel ---------- */
  let podeFechar = false;
  function abre(h, livre) { podeFechar = !!livre || /data-f="fecha"/.test(h); $('folha').innerHTML = h; $('painel').hidden = false; $('folha').scrollTop = 0; $('folha').querySelectorAll('.b').forEach(e => cabe(e)); troca(); }
  function fecha() {
    const nomes = $('folha').querySelector('input');
    if (!$('painel').hidden) troca(); $('painel').hidden = true; $('folha').innerHTML = '';
    if (nomes) { if ($('mesa').hidden) inicio(); else mostraPlacar(); }   // os nomes podem ter mudado
  }
  /* o nome fica guardado enquanto se escreve: quem toca em voltar não perde nada */
  $('folha').addEventListener('input', ev => { const k = ev.target.dataset.n, v = ev.target.value.trim().slice(0, 14); if (!k) return; if (v) G.nomes[k] = v; else delete G.nomes[k]; guarda(); });
  const volta = fecha;                                                  // sai de Regras ou Ajustes para onde estava
  const BV = '<div class="botoes fixo"><button class="b sim" data-f="volta">Voltar</button></div>';
  function regras() { abre(Textos.regras + BV, true); $('folha').querySelector('.forte').innerHTML = ['1e', '1b', '7e', '7o'].map(c => `<span>${Cartas.desenho(c)}</span>`).join(''); }
  const sobre = () => abre(Textos.sobre + BV, true);
  const op = (g, v, atual, h, cls) => `<button class="op ${cls || ''}" role="radio" aria-checked="${String(v) === String(atual)}" data-g="${g}" data-v="${v}">${h}</button>`;
  function ajustes() {
    abre(`<h2>Ajustes</h2><h3>Som</h3><div class="esc par" role="radiogroup" aria-label="Som">${op('som', true, G.som, 'Ligado', 'meio')}${op('som', false, G.som, 'Desligado', 'meio')}</div>
      <h3>Tamanho da letra</h3><div class="esc tres" role="radiogroup" aria-label="Tamanho da letra">${op('letra', 'normal', G.letra, 'Normal', 'meio')}${op('letra', 'grande', G.letra, 'Grande', 'meio')}${op('letra', 'maior', G.letra, 'Maior', 'meio')}</div>
      <div class="botoes"><button class="b leve" data-f="nomes">Trocar os nomes</button>${botaoInstalar()}<button class="b leve" data-f="sobre">Sobre o jogo</button><button class="b sim" data-f="volta">Pronto</button></div>`, true);
  }
  function nomes() {
    const c = (k, t, p) => `<label>${t}<input data-n="${k}" maxlength="14" autocomplete="off" value="${esc(G.nomes[k] || '')}" placeholder="${esc(p)}"></label>`;
    abre(`<h2>Nomes</h2><p>Ficam só neste aparelho.</p>${c('eu', 'Quem joga', 'Tu')}${Personagens.lista.map(p => c(p.id, `${p.nome}, ${p.oficio}`, p.nome)).join('')}<div class="botoes"><button class="b sim" data-f="guardaNomes">Guardar</button></div>`, true);
  }
  function escolher() {
    abre(`<h2>Nova partida</h2><h3>Contra quem?</h3><div class="esc" role="radiogroup" aria-label="Adversário">${Personagens.lista.map(p => { const [a, b] = placarDe(p.id); return op('rival', p.id, G.rival, `<span class="f">${Personagens.rosto(p.id)}</span><span>${esc(nomeDe(p.id))}<small>${p.sobre}${a + b ? ` ${esc(nomeEu())} ${a} x ${b}.` : ''}</small></span>`, 'pessoa'); }).join('')}</div>
      <h3>Nível</h3><div class="esc tres" role="radiogroup" aria-label="Nível">${Object.keys(NIVEIS).map(n => op('nivel', n, G.nivel, NIVEIS[n], 'meio')).join('')}</div>
      <h3>Até quantos tentos?</h3><div class="esc par" role="radiogroup" aria-label="Tamanho da partida">${Object.keys(TAMANHOS).map(n => op('tamanho', n, G.tamanho, `<span>${TAMANHOS[n][0]}${TAMANHOS[n][1] ? `<small>${TAMANHOS[n][1]}</small>` : ''}</span>`, 'meio')).join('')}</div>
      <div class="botoes par fixo"><button class="b leve" data-f="inicio">Voltar</button><button class="b sim" data-f="comecar">Começar</button></div>`, true);
  }
  const emAndamento = () => G.partida && G.partida.st && G.partida.st.ganhou === null;
  function inicio() {
    rodada++; ocupado = false; clearTimeout(sono); fecha(); $('mesa').hidden = true; $('inicio').hidden = false; soltaTela(); troca();
    const p = G.partida, meio = emAndamento();
    $('inicio').innerHTML = `<h1>Truco do Pitoco</h1><div class="capa"><div class="k">${Cartas.desenho('1e')}</div><div>${Pitoco.desenho('calmo')}</div><div class="k">${Cartas.desenho('7o')}</div></div><div class="botoes">` +
      (meio ? `<button class="b sim" data-f="continuar">Continuar<small>Contra ${esc(nomeDe(p.rival))}, ${p.st.tentos[EU]} a ${p.st.tentos[ELE]}</small></button><button class="b" data-f="escolher">Nova partida</button>`
        : `<button class="b sim" data-f="comecar">Jogar<small>Contra ${esc(nomeDe(G.rival))}, ${TAMANHOS[G.tamanho][0]}</small></button><button class="b" data-f="escolher">Escolher a partida</button>`) +
      `<div class="botoes par"><button class="b leve" data-f="regras">Regras</button><button class="b leve" data-f="ajustes">Ajustes</button></div>${botaoInstalar()}</div>`;
  }

  /* ---------- instalar no aparelho ---------- */
  /* o Chrome só libera a instalação direta (beforeinstallprompt) depois de um toque e uns 30 segundos na página. No celular o botão aparece
     sempre: se ainda não liberou, mostra os passos pelo menu. Some quando o jogo já está instalado. Aberto como arquivo, não aparece */
  const NAV = navigator.userAgent, APPLE = /iP(hone|ad|od)/.test(NAV) || /Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1, TELEFONE = APPLE || /Android|Mobi/.test(NAV);
  let liberado = null, instalou = false;
  const podeInstalar = () => location.protocol.startsWith('http') && !instalou && !matchMedia('(display-mode: standalone)').matches && navigator.standalone !== true && !!(liberado || TELEFONE);
  function botaoInstalar() { return podeInstalar() ? `<button class="b leve" data-f="instala">Instalar no ${TELEFONE ? 'celular' : 'computador'}</button>` : ''; }
  function instala() {
    if (liberado) { const p = liberado; liberado = null; p.prompt(); fecha(); p.userChoice.then(mudouInstalar, mudouInstalar); return; }
    const partilha = '<svg class="partilha" viewBox="0 0 24 24" role="img" aria-label="Compartilhar"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const passos = APPLE ? ['Abre esta página no Safari.', `Toca em ${partilha}, o botão de compartilhar.`, 'Escolhe <b>Adicionar à Tela de Início</b>.'] : ['Toca nos <b>três pontos</b>, no alto da tela.', 'Escolhe <b>Adicionar à tela inicial</b>.', 'Toca em <b>Instalar</b>.'];
    abre(`<h2>Instalar no celular</h2><ol class="passos">${passos.map(x => `<li><span>${x}</span></li>`).join('')}</ol><p>O jogo fica junto dos outros aplicativos e abre sem internet.</p>${APPLE ? '' : '<p>Se já instalou, procura o Pitoco na tela do celular.</p>'}` + BV, true);
  }
  function mudouInstalar() {                                            // o navegador liberou, ou o jogo acabou de ser instalado
    if ($('folha').querySelector('.passos')) { if (liberado) abre('<h2>Instalar no celular</h2><p class="passos">O jogo fica junto dos outros aplicativos e abre sem internet.</p><div class="botoes"><button class="b sim" data-f="instala">Instalar</button><button class="b leve" data-f="volta">Voltar</button></div>', true); else fecha(); }
    if (!$('inicio').hidden && $('painel').hidden && !!$('inicio').querySelector('[data-f=instala]') !== podeInstalar()) inicio();
  }
  window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); liberado = ev; mudouInstalar(); });
  window.addEventListener('appinstalled', () => { liberado = null; instalou = true; mudouInstalar(); });
  const FAZ = {
    fecha, volta, regras, sobre, ajustes, nomes, escolher, inicio, continuar: continua,
    comecar: () => { if (emAndamento() && $('mesa').hidden && !confirmou) { confirmou = true; abre(`<h2>Largar a outra?</h2><p>Tem uma partida no meio, contra ${esc(nomeDe(G.partida.rival))}.</p><div class="botoes"><button class="b sim" data-f="continuar">Continuar a outra</button><button class="b" data-f="comecar">Começar a nova</button></div>`, true); return; } confirmou = false; novaPartida(); },
    final: folhaFinal,
    proxima: () => { Regras.novaVolta(st, sorteio); comecaVolta(); },
    revanche: () => { G.rival = G.partida.rival; G.nivel = G.partida.nivel; G.tamanho = st.alvo; novaPartida(); },   // a mesma partida que acabou
    baralho: () => { fecha(); faz(EU, 'baralho'); }, cantaFlor: () => { fecha(); faz(EU, 'flor'); }, semFlor: () => { fecha(); vai(depoisDaFlor); },
    guardaNomes: () => { fecha(); ajustes(); },
    instala
  };
  let confirmou = false;
  $('app').addEventListener('click', ev => {
    const f = ev.target.closest('[data-f]'), g = ev.target.closest('[data-g]');
    if (f) { Som.toca('toque'); if (f.dataset.f !== 'comecar') confirmou = false; FAZ[f.dataset.f](); return; }
    if (g) {
      const k = g.dataset.g, v = g.dataset.v; G[k] = k === 'som' ? v === 'true' : k === 'tamanho' ? +v : v; guarda(); aplica(); ajeita(); Som.toca('toque');
      g.parentNode.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-checked', x === g)); return;
    }
    if (ev.target === $('painel') && podeFechar && !$('mesa').hidden) volta();
  });
  function aplica() { Som.liga(G.som); document.documentElement.dataset.letra = G.letra; }

  /* ---------- celular: tela acesa, botão voltar ---------- */
  let trava = null;
  async function telaAcesa() { try { if (navigator.wakeLock && !trava) { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); } } catch (e) { /* o aparelho não deixou */ } }
  function soltaTela() { if (trava) trava.release().catch(() => {}); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('mesa').hidden) telaAcesa(); });
  /* o "voltar" do Android anda uma tela para trás e nunca fecha o jogo */
  const segura = () => { if (!history.state || !history.state.jogo) history.pushState({ jogo: 1 }, ''); };
  segura(); document.addEventListener('pointerdown', segura, true);
  window.addEventListener('popstate', () => {
    segura();
    if (!$('painel').hidden) { if (podeFechar) { if ($('mesa').hidden) fecha(); else volta(); } return; }
    if (!$('mesa').hidden) $('menu').click();
  });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  addEventListener('resize', ajeita);
  $('prateleira').innerHTML = Bolicho.prateleira;
  aplica(); inicio();
  if (/[?&]teste/.test(location.search)) window.TESTE = { G, estado: () => st, ocupado: () => ocupado };
})();
