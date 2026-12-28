/* O baralho espanhol, desenhado para este jogo. Número grande no canto, cor por naipe e a pinta na moldura:
   ouros inteira, copas com um corte, espadas com dois, bastos com três. */
const Cartas = (function () {
  'use strict';
  const COR = { o: '#8A5600', c: '#A31621', e: '#174A85', b: '#1F5E2A' };
  const NOME = { o: 'ouros', c: 'copas', e: 'espadas', b: 'bastos' };
  const NUM = { 1: 'ás', 2: 'dois', 3: 'três', 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 10: 'sota', 11: 'cavalo', 12: 'rei' };

  /* naipes em volta do zero. Ouro e copa ocupam 100 x 100; espada e basto, 50 x 140 */
  const petalas = (n, r, w, cor) => Array.from({ length: n }, (_, i) => `<ellipse rx="${w}" ry="${r / 2}" cy="${-r / 2}" transform="rotate(${i * 360 / n})" fill="${cor}"/>`).join('');
  const PIP = {
    o: `<circle r="48" fill="#F3BC2B" stroke="#8A5600" stroke-width="4"/><circle r="37" fill="#FFE08A" stroke="#B97A08" stroke-width="3"/>${petalas(8, 32, 7, '#C9402F')}<circle r="13" fill="#F3BC2B" stroke="#8A5600" stroke-width="3"/>`,
    c: `<path d="M-13 14L-9 32Q-30 34 -33 47H33Q30 34 9 32L13 14Z" fill="#F3BC2B" stroke="#7E1019" stroke-width="4" stroke-linejoin="round"/><path d="M-42 -40Q-42 18 0 20Q42 18 42 -40Z" fill="#D2303A" stroke="#7E1019" stroke-width="4" stroke-linejoin="round"/><path d="M-37 -14Q0 2 37 -14L34 0Q0 15 -34 0Z" fill="#F3BC2B"/><ellipse cy="-40" rx="42" ry="9" fill="#F3BC2B" stroke="#7E1019" stroke-width="4"/>`,
    e: `<path d="M0 -69L11 -52L9 28H-9L-11 -52Z" fill="#8FC0EA" stroke="#123A69" stroke-width="4" stroke-linejoin="round"/><path d="M0 -62V24" stroke="#fff" stroke-width="3.500"/><path d="M-25 26Q-27 38 -18 38H18Q27 38 25 26Q12 31 0 28Q-12 31 -25 26Z" fill="#F3BC2B" stroke="#7A4B00" stroke-width="3.500" stroke-linejoin="round"/><rect x="-6.500" y="38" width="13" height="20" rx="3" fill="#C9402F" stroke="#7E1019" stroke-width="3"/><circle cy="63" r="7" fill="#F3BC2B" stroke="#7A4B00" stroke-width="3"/>`,
    b: `<path d="M-9 67Q-13 20 -20 -28Q-25 -58 -8 -67Q8 -73 18 -60Q28 -44 20 -14Q12 24 10 67Q0 72 -9 67Z" fill="#4C9A4E" stroke="#1B4A22" stroke-width="4" stroke-linejoin="round"/><path d="M-6 58Q-6 10 -11 -32M5 20Q12 -20 10 -48" stroke="#8FCB7C" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cx="-17" cy="-12" rx="8" ry="10" fill="#E5C079" stroke="#1B4A22" stroke-width="3.500"/><ellipse cx="19" cy="-26" rx="8" ry="10" fill="#E5C079" stroke="#1B4A22" stroke-width="3.500"/><ellipse cx="13" cy="20" rx="7" ry="8" fill="#E5C079" stroke="#1B4A22" stroke-width="3.500"/>`
  };
  /* espada pequena sai mais larga, para não virar um risco na mesa */
  const pip = (p, x, y, t) => { const k = t / (p === 'o' || p === 'c' ? 100 : 140); return `<g transform="translate(${x} ${y}) scale(${(k * (p === 'e' && t < 105 ? 1.4 : p === 'e' && t < 200 ? 1.15 : 1)).toFixed(3)} ${k.toFixed(3)})">${PIP[p]}</g>`; };

  /* lugar de cada pinta: [x, y, tamanho] */
  const REDONDO = {
    1: [[100, 172, 146]], 2: [[100, 116, 96], [100, 228, 96]], 3: [[104, 88, 72], [104, 168, 72], [104, 248, 72]],
    4: [[60, 128, 76], [140, 128, 76], [60, 230, 76], [140, 230, 76]], 5: [[55, 118, 66], [145, 118, 66], [100, 177, 66], [55, 238, 66], [145, 238, 66]],
    6: [[60, 110, 63], [140, 110, 63], [60, 176, 63], [140, 176, 63], [60, 242, 63], [140, 242, 63]],
    7: [[53, 112, 57], [147, 112, 57], [100, 144, 57], [53, 178, 57], [147, 178, 57], [53, 244, 57], [147, 244, 57]]
  };
  const COMPRIDO = {
    1: [[104, 168, 236]], 2: [[66, 178, 190], [136, 178, 190]], 3: [[104, 116, 134], [56, 218, 134], [148, 218, 134]],
    4: [[62, 130, 98], [138, 130, 98], [62, 234, 98], [138, 234, 98]], 5: [[50, 128, 94], [150, 128, 94], [100, 180, 94], [50, 236, 94], [150, 236, 94]],
    6: [[48, 130, 98], [100, 130, 98], [152, 130, 98], [48, 236, 98], [100, 236, 98], [152, 236, 98]],
    7: [[64, 116, 78], [136, 116, 78], [44, 180, 78], [100, 180, 78], [156, 180, 78], [64, 246, 78], [136, 246, 78]]
  };

  /* figuras: a cor da roupa acompanha o naipe */
  const PANO = { o: ['#D9962A', '#9C5F0B', '#C9402F'], c: ['#C9303A', '#861720', '#2F6DB3'], e: ['#2F6DB3', '#1B4678', '#C9402F'], b: ['#3E8A46', '#22592A', '#E0A030'] };
  const PELE = '#F0C6A0', TR = '#2E2A26', mao = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="${PELE}" stroke="${TR}" stroke-width="2.500"/>`;
  function rosto(x, y, barba) {
    return `<path d="M${x - 17} ${y - 8}Q${x - 18} ${y + 20} ${x} ${y + 21}Q${x + 18} ${y + 20} ${x + 17} ${y - 8}Z" fill="${PELE}" stroke="${TR}" stroke-width="2.500"/>` +
      (barba ? `<path d="M${x - 17} ${y + 2}Q${x - 22} ${y + 38} ${x} ${y + 42}Q${x + 22} ${y + 38} ${x + 17} ${y + 2}Q${x + 9} ${y + 12} ${x} ${y + 9}Q${x - 9} ${y + 12} ${x - 17} ${y + 2}Z" fill="#8C6A48" stroke="${TR}" stroke-width="2.500"/>` : `<path d="M${x - 6} ${y + 12}Q${x} ${y + 16} ${x + 6} ${y + 12}" stroke="#A24A3C" stroke-width="2.500" fill="none" stroke-linecap="round"/>`) +
      `<circle cx="${x - 7}" cy="${y + 1}" r="2.300" fill="${TR}"/><circle cx="${x + 7}" cy="${y + 1}" r="2.300" fill="${TR}"/>`;
  }
  function sota(p) {
    const [a, b, c] = PANO[p];
    return `<path d="M82 214L78 274M112 214L118 274" stroke="${c}" stroke-width="17"/><path d="M66 286Q66 270 88 270V286ZM130 286Q130 270 108 270V286Z" fill="${TR}"/>` +
      `<path d="M66 150Q60 200 56 226H140Q136 196 130 150Q98 138 66 150Z" fill="${a}" stroke="${TR}" stroke-width="3"/><path d="M92 145L88 226H108L104 145Z" fill="${b}"/><path d="M60 196H136" stroke="#F3D27A" stroke-width="8"/>` +
      `<path d="M68 154Q44 172 52 200" stroke="${b}" stroke-width="16" stroke-linecap="round" fill="none"/>${mao(54, 206)}<path d="M128 154Q150 160 150 180" stroke="${b}" stroke-width="16" stroke-linecap="round" fill="none"/>` +
      `<path d="M76 106Q70 136 80 142M120 106Q126 136 116 142" stroke="#6B4526" stroke-width="10" fill="none" stroke-linecap="round"/>${rosto(98, 116)}<path d="M82 144Q98 154 114 144L112 152Q98 160 84 152Z" fill="#fff" stroke="${TR}" stroke-width="2"/>` +
      `<path d="M72 110Q72 84 100 84Q128 84 126 110Q98 98 72 110Z" fill="${a}" stroke="${TR}" stroke-width="3"/><path d="M118 92Q142 70 152 84Q146 98 122 100Z" fill="${c}" stroke="${TR}" stroke-width="2.500"/>` +
      pip(p, 156, 160, p === 'o' || p === 'c' ? 50 : 116) + mao(152, p === 'o' || p === 'c' ? 190 : 200);
  }
  function rei(p) {
    const [a, b, c] = PANO[p];
    return `<path d="M60 150Q34 210 34 286H164Q164 210 138 150Z" fill="${b}" stroke="${TR}" stroke-width="3"/><path d="M68 150Q58 220 58 286H140Q140 220 130 150Z" fill="${a}" stroke="${TR}" stroke-width="3"/><path d="M90 160H108V286H88Z" fill="${c}"/>` +
      `<path d="M58 270H140V286H58Z" fill="#FFF6DE" stroke="${TR}" stroke-width="2.500"/><path d="M72 278h.1M88 278h.1M104 278h.1M122 278h.1" stroke="${TR}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M62 156Q99 136 136 156L130 174Q99 158 68 174Z" fill="#FFF6DE" stroke="${TR}" stroke-width="2.500"/><path d="M62 166Q46 188 72 206" stroke="${b}" stroke-width="17" stroke-linecap="round" fill="none"/>${mao(78, 208)}<path d="M136 166Q152 172 152 190" stroke="${b}" stroke-width="17" stroke-linecap="round" fill="none"/>` +
      `${rosto(99, 112, true)}<path d="M76 104L70 72L86 86L99 66L112 86L128 72L122 104Q99 96 76 104Z" fill="#F3BC2B" stroke="#7A4B00" stroke-width="3" stroke-linejoin="round"/><circle cx="99" cy="88" r="4.500" fill="#C9402F"/>` +
      pip(p, 156, 168, p === 'o' || p === 'c' ? 50 : 116) + mao(152, p === 'o' || p === 'c' ? 198 : 206);
  }
  function cavalo(p) {
    const [a, b, c] = PANO[p], pl = '#D9CDBB', ps = '#A8977E';
    return `<path d="M142 212Q172 214 166 262" stroke="${ps}" stroke-width="12" fill="none" stroke-linecap="round"/>` +
      `<path d="M76 236L62 262L70 286M96 240L92 286M126 240L132 264L124 286M142 232L152 286" stroke="${TR}" stroke-width="17" fill="none" stroke-linejoin="round"/><path d="M76 236L62 262L70 284M96 240L92 284M126 240L132 264L124 284M142 232L152 284" stroke="${pl}" stroke-width="12" fill="none" stroke-linejoin="round"/>` +
      `<path d="M62 210Q58 178 46 160Q30 172 20 172Q12 164 24 150Q36 126 56 126L62 116L68 130Q88 150 92 190H140Q158 200 152 226Q146 248 108 246Q66 248 62 210Z" fill="${pl}" stroke="${TR}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M66 128Q88 150 90 186" stroke="${ps}" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="43" cy="146" r="3.200" fill="${TR}"/><path d="M26 164Q56 172 94 176" stroke="#7A3B1E" stroke-width="3.500" fill="none"/>` +
      `<path d="M94 192H136V216H94Z" fill="${c}" stroke="${TR}" stroke-width="2.500"/><path d="M110 188Q92 206 98 236" stroke="${b}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M86 246Q86 234 104 234V246Z" fill="${TR}"/>` +
      `<path d="M94 140Q90 172 94 196H136Q138 166 130 140Q112 130 94 140Z" fill="${a}" stroke="${TR}" stroke-width="3"/><path d="M98 148Q84 164 90 176" stroke="${b}" stroke-width="13" fill="none" stroke-linecap="round"/>${mao(91, 178)}<path d="M128 146Q146 150 150 162" stroke="${b}" stroke-width="13" fill="none" stroke-linecap="round"/>` +
      `${rosto(112, 110)}<path d="M84 104Q86 94 96 94Q98 80 114 80Q128 80 128 94Q140 94 140 104Q112 96 84 104Z" fill="${a}" stroke="${TR}" stroke-width="3" stroke-linejoin="round"/>` +
      pip(p, 162, 142, p === 'o' || p === 'c' ? 46 : 108) + mao(154, p === 'o' || p === 'c' ? 168 : 172);
  }

  function moldura(p) {
    const cortes = { o: [], c: [100], e: [72, 128], b: [52, 100, 148] }[p], v = 11;
    const linha = y => { let x = 24, d = ''; for (const c of cortes) { d += `M${x} ${y}H${c - v}`; x = c + v; } return d + `M${x} ${y}H176`; };
    return `<path d="${linha(12)}${linha(298)}M12 24V286M188 24V286M24 12Q12 12 12 24M176 12Q188 12 188 24M12 286Q12 298 24 298M188 286Q188 298 176 298" stroke="${COR[p]}" stroke-width="4" fill="none"/>`;
  }
  const numero = (n, cor) => `<text x="${n > 9 ? 17 : 21}" y="70" font-size="${n > 9 ? 58 : 66}" font-weight="800" font-style="normal" font-family="system-ui,Roboto,'Segoe UI',Arial,sans-serif" letter-spacing="${n > 9 ? -5 : 0}" fill="${cor}">${n}</text>`;

  const feitas = {};
  function desenho(c) {
    if (feitas[c]) return feitas[c];
    const n = parseInt(c, 10), p = c.slice(-1), cor = COR[p];
    const meio = n < 10 ? (p === 'o' || p === 'c' ? REDONDO : COMPRIDO)[n].map(([x, y, t]) => pip(p, x, y, t)).join('') : n === 10 ? sota(p) : n === 11 ? cavalo(p) : rei(p);
        return (feitas[c] = `<svg viewBox="0 0 200 310" role="img" aria-label="${NUM[n]} de ${NOME[p]}"><rect x="1" y="1" width="198" height="308" rx="16" fill="#FFFEFA" stroke="#B9B2A0" stroke-width="2"/>${moldura(p)}${meio}${numero(n, cor)}</svg>`);
  }
  const verso = `<svg viewBox="0 0 200 310" aria-hidden="true"><rect x="1" y="1" width="198" height="308" rx="16" fill="#FFFEFA" stroke="#B9B2A0" stroke-width="2"/><rect x="13" y="13" width="174" height="284" rx="9" fill="#9E2A2B"/><path d="${Array.from({ length: 12 }, (_, i) => `M13 ${13 + i * 44}L${187} ${13 + i * 44 - 174}M13 ${-160 + i * 44}L187 ${14 + i * 44}`).join('')}" stroke="#E9C9A8" stroke-width="5" fill="none" clip-path="url(#v)"/><clipPath id="v"><rect x="13" y="13" width="174" height="284" rx="9"/></clipPath><rect x="13" y="13" width="174" height="284" rx="9" fill="none" stroke="#6E1A1B" stroke-width="4"/></svg>`;
  const nome = c => NUM[parseInt(c, 10)] + ' de ' + NOME[c.slice(-1)];
  return { desenho, verso, nome, pip: p => `<svg viewBox="-60 -72 120 144">${PIP[p]}</svg>` };
})();
