/* Os três adversários: jeito de jogar, falas e rosto. Fala de morador: "tu quer", nunca "tu queres". Frase curta. */
const Personagens = (function () {
  'use strict';
  const lista = [
    {
      id: 'adao', nome: 'Seu Adão', oficio: 'bolicheiro', jeito: 'calmo', sobre: 'Calmo. Só canta com jogo.',
      falas: {
        chega: ['Puxa um banco, vivente.', 'O bolicho tá aberto.', 'Vamos sem pressa.'],
        envido: ['Tenho uns pontinhos.', 'Olhei e gostei.'], real: ['Esse eu canto firme.'], falta: ['Agora é tudo ou nada.'],
        truco: ['Pensei bem antes.', 'Não canto à toa.'], retruco: ['Tu mexeu com o bolicho.'], vale4: ['Fecha a porta e vamos.'],
        quero: ['Vamos ver.', 'Pode vir.'], naoquero: ['Essa eu te deixo.', 'Fico pra próxima.'],
        flor: ['Olha que buquê.'], contraflor: ['A minha é mais cheirosa.'], resto: ['O jardim inteiro.'], achico: ['Baixo a crista.'], segue: ['Mostramos no fim.'],
        boa: ['Bonita, a tua.'], ebom: ['Levou essa.'], baralho: ['Guardo as minhas.'],
        ganhou: ['Devagar se vai longe.', 'Jogo de paciência.'], perdeu: ['Tu joga bem, tchê.', 'Essa foi bem ganha.'],
        fimGanhou: ['Outra, pra tirar a teima?'], fimPerdeu: ['Hoje o café é por minha conta.']
      }
    },
    {
      id: 'zulma', nome: 'Comadre Zulma', oficio: 'doceira', jeito: 'envido', sobre: 'Forte no envido e boa de prosa.',
      falas: {
        chega: ['Trouxe pastel e baralho.', 'Hoje eu tô inspirada.', 'Senta, que a prosa é boa.'],
        envido: ['Conta aí os teus.', 'Tô com uma coisinha aqui.', 'Será que tu tem mais?'], real: ['Agora capricha.'], falta: ['Quem não arrisca, não petisca.'],
        truco: ['E agora, hein?', 'Te peguei pensando.'], retruco: ['Achou que eu ia calar?'], vale4: ['Bota fogo no tacho!'],
        quero: ['Quero e quero bem.', 'Claro que sim.'], naoquero: ['Hoje não, meu bem.', 'Deixa passar.'],
        flor: ['Do meu jardim.'], contraflor: ['Tenho uma maior.'], resto: ['Levo até o vaso.'], achico: ['A minha é um botãozinho.'], segue: ['No fim a gente mede.'],
        boa: ['Que lindeza, essa.'], ebom: ['Tu contou bem.'], baralho: ['Vou é passar um café.'],
        ganhou: ['Eita, que eu tô afiada!', 'Essa foi no capricho.'], perdeu: ['Ah, mas tu é ligeiro!', 'Me passou a perna, bonito.'],
        fimGanhou: ['Quer a revanche ou o pastel?'], fimPerdeu: ['Leva um doce, tu mereceu.']
      }
    },
    {
      id: 'juvencio', nome: 'Juvêncio', oficio: 'tropeiro', jeito: 'blefe', sobre: 'Blefa. Truca até com quatro.',
      falas: {
        chega: ['Cheguei de longe, mas acordado.', 'Hoje eu vim pra trucar.', 'Aperta a cincha, tchê.'],
        envido: ['Se tu tem medo, corre.', 'Canto e não me explico.'], real: ['Aumentei a tropa.'], falta: ['Porteira aberta!'],
        truco: ['Bah, essa é minha!', 'Será que eu tenho?', 'Olha bem na minha cara.'], retruco: ['Tu não me assusta.'], vale4: ['Solta a tropa inteira!'],
        quero: ['Quero até dormindo.', 'Vem, que eu te espero.'], naoquero: ['O cavalo refugou.', 'Essa eu pulo.'],
        flor: ['Achei na estrada.'], contraflor: ['A minha tem espinho.'], resto: ['Vai a tropa e o tropeiro.'], achico: ['Murchou na viagem.'], segue: ['No fim eu te mostro.'],
        boa: ['Essa eu respeito.'], ebom: ['Contou direito.'], baralho: ['Fui dar água pro cavalo.'],
        ganhou: ['Tu acreditou em mim?', 'Tropeiro velho não erra.'], perdeu: ['Tu leu a minha cara!', 'Bah, caí do cavalo.'],
        fimGanhou: ['Monta de novo, que tem mais.'], fimPerdeu: ['Vou contar isso na estrada.']
      }
    }
  ];
  const de = id => lista.find(p => p.id === id) || lista[0];

  /* ---------- rostos: calmo, ri, brabo ---------- */
  const L = '#3A2A20';
  const boca = (h, cor) => h === 'ri' ? `<path d="M78 132Q100 158 122 132Q100 138 78 132Z" fill="#fff" stroke="${cor}" stroke-width="4" stroke-linejoin="round"/>` : h === 'brabo' ? `<path d="M84 142Q100 132 116 142" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/>` : `<path d="M84 136Q100 144 116 136" stroke="${cor}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  const olhos = h => (h === 'ri' ? `<path d="M70 98Q78 88 86 98M114 98Q122 88 130 98" stroke="${L}" stroke-width="5" stroke-linecap="round" fill="none"/>` : `<ellipse cx="78" cy="98" rx="5.500" ry="7" fill="${L}"/><ellipse cx="122" cy="98" rx="5.500" ry="7" fill="${L}"/><circle cx="80" cy="95" r="2" fill="#fff"/><circle cx="124" cy="95" r="2" fill="#fff"/>`);
  const sobr = (h, cor) => h === 'brabo' ? `<path d="M64 80L88 88M136 80L112 88" stroke="${cor}" stroke-width="7" stroke-linecap="round"/>` : `<path d="M64 ${h === 'ri' ? 80 : 84}Q76 ${h === 'ri' ? 72 : 77} 88 ${h === 'ri' ? 80 : 84}M136 ${h === 'ri' ? 80 : 84}Q124 ${h === 'ri' ? 72 : 77} 112 ${h === 'ri' ? 80 : 84}" stroke="${cor}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
  const base = (pele, s) => `<path d="M80 150V178Q100 194 120 178V150Z" fill="${s}"/><ellipse cx="50" cy="104" rx="10" ry="14" fill="${s}"/><ellipse cx="150" cy="104" rx="10" ry="14" fill="${s}"/><path d="M100 44Q152 44 150 102Q148 164 100 166Q52 164 50 102Q48 44 100 44Z" fill="${pele}"/>`;
  const nariz = s => `<path d="M98 102Q88 120 102 122" stroke="${s}" stroke-width="5" stroke-linecap="round" fill="none"/>`;
  const ROSTO = {
    adao: h => `<path d="M18 200Q22 168 76 164H124Q178 168 182 200Z" fill="#E9E4D6"/><path d="M62 166L74 200H126L138 166Q100 190 62 166Z" fill="#3F6B4A"/>${base('#EBBE97', '#D39C76')}` +
      `<path d="M50 96Q44 74 56 60Q60 84 54 104ZM150 96Q156 74 144 60Q140 84 146 104Z" fill="#E8E4DC"/>${olhos(h)}${sobr(h, '#DAD5CA')}${nariz('#C98B66')}${boca(h, '#8E4A3A')}<path d="M66 128Q82 112 100 122Q118 112 134 128Q118 134 100 130Q82 134 66 128Z" fill="#F3F0E8" stroke="#CFC9BB" stroke-width="2.500"/>` +
      `<circle cx="78" cy="98" r="17" fill="none" stroke="#5B5146" stroke-width="3.500"/><circle cx="122" cy="98" r="17" fill="none" stroke="#5B5146" stroke-width="3.500"/><path d="M95 96Q100 92 105 96" stroke="#5B5146" stroke-width="3.500" fill="none"/>` +
      `<path d="M46 72Q44 26 100 24Q156 26 154 72Q100 50 46 72Z" fill="#2B2F38"/><path d="M42 74Q100 48 158 74Q160 82 150 80Q100 62 50 80Q40 82 42 74Z" fill="#1B1E25"/>`,
    zulma: h => `<path d="M34 118Q16 40 100 26Q184 40 166 118Q172 150 150 156H50Q28 150 34 118Z" fill="#8E8A86"/><path d="M18 200Q22 170 76 164H124Q178 170 182 200Z" fill="#B5476B"/><path d="M66 166Q100 196 134 166L126 162Q100 182 74 162Z" fill="#F3D27A"/>${base('#D9A27C', '#BF8560')}` +
      `<path d="M48 100Q44 48 100 44Q156 48 152 100Q142 70 112 64Q74 66 48 100Z" fill="#A5A19C"/><circle cx="100" cy="24" r="21" fill="#A5A19C" stroke="#8E8A86" stroke-width="4"/>${olhos(h)}${sobr(h, '#6B625B')}${nariz('#B57850')}` +
      `<ellipse cx="66" cy="122" rx="10" ry="7" fill="#D9705F" opacity=".45"/><ellipse cx="134" cy="122" rx="10" ry="7" fill="#D9705F" opacity=".45"/>${boca(h, '#A02F45')}<circle cx="49" cy="122" r="6" fill="#F3BC2B" stroke="#B97A08" stroke-width="2"/><circle cx="151" cy="122" r="6" fill="#F3BC2B" stroke="#B97A08" stroke-width="2"/>`,
    juvencio: h => `<path d="M18 200Q22 168 76 164H124Q178 168 182 200Z" fill="#6B4A2F"/><path d="M62 160Q100 196 138 160L146 176Q100 214 54 176Z" fill="#C2272D"/><path d="M96 186L84 200H116L106 186Z" fill="#9A1C22"/>${base('#C98D62', '#AE744C')}` +
      `<path d="M50 84Q50 120 54 132Q60 112 58 84ZM150 84Q150 120 146 132Q140 112 142 84Z" fill="#2A211C"/>${olhos(h)}${sobr(h, '#2A211C')}${nariz('#A0683F')}${boca(h, '#7E3A2C')}<path d="M62 134Q72 116 100 124Q128 116 138 134Q134 140 126 132Q112 128 100 131Q88 128 74 132Q66 140 62 134Z" fill="#2A211C"/>` +
      `<path d="M54 66Q58 18 82 22Q100 30 118 22Q142 18 146 66Q100 50 54 66Z" fill="#8A6238"/><path d="M54 66Q100 50 146 66L146 56Q100 40 54 56Z" fill="#3B2A1C"/><path d="M12 74Q30 56 54 62Q100 48 146 62Q170 56 188 74Q160 90 100 68Q40 90 12 74Z" fill="#A5784A" stroke="#6E4A28" stroke-width="3"/>`
  };
  const rosto = (id, humor) => `<svg viewBox="0 0 200 200" aria-hidden="true">${ROSTO[id](humor || 'calmo')}</svg>`;
  return { lista, de, rosto };
})();
if (typeof module === 'object' && module.exports) module.exports = Personagens;
