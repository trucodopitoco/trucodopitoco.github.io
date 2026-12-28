/* O Pitoco sentado ao lado da mesa. O rosto é o mesmo do Bah Farm. Só reage ao que todos viram: nunca entrega carta. */
const Pitoco = (function () {
  'use strict';
  const P = { pelo: '#C98B4B', sombra: '#A86F37', orelha: '#8A5A2B', claro: '#FBF3E4', preto: '#2B2A27', lingua: '#E2707A', lingua2: '#C4545F' };
  /* pisca 0 a 1, boca 0 a 1, orelha em graus, olhar [x, y], lingua 0 a 1, sobe 0 a 1 (sobrancelha), patas: tapam os olhos, sono */
  const HUMOR = {
    calmo: { boca: 0.35, lingua: 0.1 },
    atento: { boca: 0.05, orelha: 34, sobe: 1, lingua: 0, olhar: [0, -0.6] },
    feliz: { boca: 0.95, lingua: 0.7, sobe: 0.7, orelha: 14, pisca: 0.9 },
    tapa: { boca: 0, lingua: 0, orelha: -8, patas: 1 },
    cochila: { boca: 0, lingua: 0, orelha: -10, pisca: 1, sono: 1 },
    avisa: { boca: 0.7, lingua: 0.2, orelha: 26, sobe: 1, olhar: [-0.5, 1] }
  };
  const pata = x => `<g transform="translate(${x} 0)"><path d="M-34 300Q-40 200 -26 158Q0 128 26 158Q40 200 34 300Z" fill="${P.pelo}" stroke="${P.sombra}" stroke-width="4"/><path d="M-27 176Q-28 142 0 140Q28 142 27 176Q0 192 -27 176Z" fill="${P.claro}"/><path d="M-9 146v18M9 146v18" stroke="${P.sombra}" stroke-width="5" stroke-linecap="round"/></g>`;
  function rosto(o) {
    o = Object.assign({ pisca: 0, boca: 0.6, orelha: 0, olhar: [0, 0], lingua: 0.5, sobe: 0 }, o);
    const b = o.boca, ox = o.olhar[0] * 5, oy = o.olhar[1] * 4, L = 26 + 46 * o.lingua;
    const olho = x => o.pisca > 0.7 ? `<path d="M${x - 24} ${o.sono ? 166 : 174}Q${x} ${o.sono ? 188 : 148} ${x + 24} ${o.sono ? 166 : 174}" stroke="${P.preto}" stroke-width="9" stroke-linecap="round" fill="none"/>`
      : `<g class="olho" style="transform-origin:${x}px 168px"><g transform="translate(${x} 168)"><ellipse rx="25" ry="28" fill="${P.preto}"/><ellipse cx="${ox}" cy="${oy}" rx="18" ry="21" fill="#5A3A1E"/><ellipse cx="${ox}" cy="${oy}" rx="11.500" ry="14" fill="${P.preto}"/><circle cx="${8 + ox * 0.5}" cy="${-10 + oy * 0.5}" r="8" fill="#fff"/><circle cx="${-8 + ox * 0.5}" cy="${9 + oy * 0.5}" r="3.500" fill="#fff" opacity=".8"/></g></g>`;
    const orelha = (x, s) => `<g transform="translate(${x} 92) scale(${s} 1) rotate(${o.orelha})"><path d="M-8 -26Q-66 -34 -92 12Q-116 62 -98 118Q-88 142 -66 126Q-36 98 -20 52Q-6 14 18 0Z" fill="${P.orelha}"/><path d="M-22 -10Q-66 -6 -82 34Q-94 72 -86 104Q-58 80 -40 40Q-30 12 -8 2Z" fill="${P.sombra}" opacity=".55"/></g>`;
    return `<path d="M200 44Q296 44 312 138Q322 214 282 262Q246 304 200 304Q154 304 118 262Q78 214 88 138Q104 44 200 44Z" fill="${P.pelo}"/><path d="M200 46Q220 46 222 92Q222 132 236 176Q200 160 164 176Q178 132 178 92Q180 46 200 46Z" fill="${P.claro}"/>` + orelha(118, 1) + orelha(282, -1) +
      `<path d="M200 ${246 + 14 * b}Q${166 - 4 * b} ${250 + 8 * b} 150 246Q156 ${262 + 52 * b} 200 ${262 + 54 * b}Q244 ${262 + 52 * b} 250 246Q${234 + 4 * b} ${250 + 8 * b} 200 ${246 + 14 * b}Z" fill="#6E2A26"/>` +
      (b > 0.15 ? `<path d="M176 262Q174 ${262 + L} 200 ${266 + L}Q226 ${262 + L} 224 262Q200 274 176 262Z" fill="${P.lingua}"/><path d="M200 270V${252 + L}" stroke="${P.lingua2}" stroke-width="4" stroke-linecap="round"/>` : '') +
      `<path d="M200 176Q246 176 262 214Q270 252 234 262Q210 266 200 250Q190 266 166 262Q130 252 138 214Q154 176 200 176Z" fill="${P.claro}"/><path d="M200 218V250Q190 266 166 262M200 250Q210 266 234 262" fill="none" stroke="${P.sombra}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M168 196Q170 182 200 182Q230 182 232 196Q230 218 200 224Q170 218 168 196Z" fill="${P.preto}"/><ellipse cx="188" cy="193" rx="10" ry="4.500" fill="#77716A"/>` +
      olho(142) + olho(258) +
      `<path d="M120 ${128 - 9 * o.sobe}Q138 ${114 - 11 * o.sobe} 160 ${124 - 5 * o.sobe}M280 ${128 - 9 * o.sobe}Q262 ${114 - 11 * o.sobe} 240 ${124 - 5 * o.sobe}" stroke="${P.orelha}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
  }
  /* corpo sentado, de frente: rabo, tronco, coxas, patas da frente e o lenço vermelho */
  function corpo(o) {
    const frente = x => `<path d="M${x - 26} 372Q${x - 30} 470 ${x - 26} 540H${x + 26}Q${x + 30} 470 ${x + 26} 372Z" fill="${P.pelo}"/><path d="M${x - 38} 552Q${x - 38} 524 ${x} 522Q${x + 38} 524 ${x + 38} 552Z" fill="${P.claro}" stroke="${P.sombra}" stroke-width="4"/><path d="M${x - 11} 534v16M${x + 11} 534v16" stroke="${P.sombra}" stroke-width="5" stroke-linecap="round"/>`;
    return `<path class="rabo" d="M296 500Q372 500 366 420Q362 396 346 404Q350 452 290 462Z" fill="${P.pelo}" stroke="${P.sombra}" stroke-width="4"/>` +
      `<path d="M118 300Q84 380 78 470Q74 552 134 552H266Q326 552 322 470Q316 380 282 300Z" fill="${P.pelo}"/><path d="M150 300Q138 400 156 470H244Q262 400 250 300Z" fill="${P.claro}"/>` +
      `<path d="M84 552Q56 470 104 448Q150 446 148 552ZM316 552Q344 470 296 448Q250 446 252 552Z" fill="${P.sombra}"/>` + (o.patas ? '' : frente(166) + frente(234)) +
      `<path d="M112 280Q200 344 288 280L292 312Q200 370 108 312Z" fill="#C2462C"/><path d="M200 344L172 398L200 386L228 398Z" fill="#A8361F"/><circle cx="200" cy="344" r="15" fill="#F6CF5B" stroke="#B98E22" stroke-width="4"/>`;
  }
  function desenho(humor) {
    const o = HUMOR[humor] || HUMOR.calmo;
    return `<svg viewBox="-22 14 444 546" class="pit ${humor}" aria-hidden="true">${corpo(o)}<g class="cabeca">${rosto(o)}</g>${o.patas ? `<g>${pata(148)}${pata(252)}</g>` : ''}${o.sono ? '<g class="zz" fill="#1F3A2A" font-family="system-ui,Roboto,Arial,sans-serif" font-weight="800"><text x="300" y="92" font-size="60">z</text><text x="340" y="50" font-size="44">z</text></g>' : ''}</svg>`;
  }
  const cabeca = humor => `<svg viewBox="-24 26 448 300" aria-hidden="true">${rosto(HUMOR[humor] || HUMOR.calmo)}</svg>`;
  return { HUMOR, desenho, cabeca };
})();
if (typeof module === 'object' && module.exports) module.exports = Pitoco;
