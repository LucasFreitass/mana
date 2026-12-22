import { CARTAS } from '../dados/cartas.js';
import { ONDE } from '../dados/onde.js';
import { embaralhar, indices, plural } from '../util.js';
import { som } from '../som.js';
import { abrirVersiculo, botao, botaoLeve, cronometro, h, nota, placar, tela, texto, titulo } from '../ui.js';

const RODADAS = [
  { nome: 'Descreva', regra: 'Fale o que quiser, menos o que está escrito na carta.' },
  { nome: 'Uma palavra', regra: 'As mesmas cartas, mas agora você só pode dizer uma palavra por carta.' },
  { nome: 'Mímica', regra: 'As mesmas cartas de novo. Sem falar nada!' },
];

/** Com três pessoas cada uma joga por si; com quatro ou mais, são times. */
const porSi = (e) => e.times.every((t) => t.membros.length === 1);
const timeDaVez = (e) => e.times[e.vez % e.times.length];
export function quemMostra(e) {
  const time = timeDaVez(e);
  return time.membros[Math.floor(e.vez / e.times.length) % time.membros.length];
}

export function acertar(e, quemAcertou = null) {
  e.feitas.push({ carta: e.monte.shift(), quem: quemAcertou, vale: true });
  if (!e.monte.length) e.fase = 'conferir';
}

export function pular(e) {
  e.monte.push(e.monte.shift());
}

/** Soma os pontos da vez e devolve ao monte as cartas anuladas. */
export function confirmarVez(e) {
  const mostrou = quemMostra(e);
  for (const f of e.feitas) {
    if (!f.vale) { e.monte.push(f.carta); continue; }
    if (porSi(e)) { e.pontos[mostrou] += 1; e.pontos[f.quem] += 1; } else e.pontos[e.vez % e.times.length] += 1;
  }
  e.feitas = [];
  e.monte = embaralhar(e.monte);
  e.vez += 1;
  if (e.monte.length) { e.fase = 'vez'; return; }
  e.fase = e.rodada === RODADAS.length - 1 ? 'fim' : 'placar';
}

const pontuacao = (e) => ({ nomes: e.times.map((t) => t.nome), pontos: e.pontos, cores: e.times.map((t) => t.cor) });

const FASES = {
  abertura(e, ctx) {
    const { nome, regra } = RODADAS[e.rodada];
    return tela(ctx, {
      marca: `Rodada ${e.rodada + 1} de 3`, classe: 'centro',
      corpo: [titulo(nome, 'gigante'), texto(regra), nota(plural(e.monte.length, 'carta', 'cartas') + ' no monte.')],
      acoes: botao('Vamos', () => ctx.muda((s) => { s.fase = 'vez'; })),
    });
  },

  vez(e, ctx) {
    const nome = e.jogadores[quemMostra(e)];
    const time = timeDaVez(e);
    return tela(ctx, {
      marca: `${RODADAS[e.rodada].nome} · ${plural(e.monte.length, 'carta', 'cartas')}`, classe: 'centro',
      corpo: [porSi(e) ? null : h('p', { class: `etiqueta ${time.cor}` }, `Time ${time.nome}`),
        texto('Quem mostra é'), titulo(nome, 'gigante'), texto(RODADAS[e.rodada].regra),
        nota(porSi(e) ? 'Os outros dois tentam acertar. Quem acerta e quem mostra ganham 1 ponto.' : 'Só o seu time pode responder.')],
      acoes: botao(`Começar ${e.config.tempo} segundos`, () => ctx.muda((s) => {
        s.fase = 'jogando';
        s.fim = Date.now() + Number(s.config.tempo) * 1000;
      })),
    });
  },

  jogando(e, ctx) {
    const marcar = (quem) => ctx.muda((s) => { som.certo(); acertar(s, quem); });
    const outros = indices(e.jogadores.length).filter((i) => i !== quemMostra(e));
    return tela(ctx, {
      marca: RODADAS[e.rodada].nome,
      corpo: [cronometro({ fim: e.fim, segundos: Number(e.config.tempo), aoAcabar: () => ctx.muda((s) => { s.fase = 'conferir'; }) }),
        h('div', { class: 'carta' }, h('strong', {}, CARTAS[e.monte[0]])),
        nota(`${plural(e.feitas.length, 'acerto', 'acertos')} nesta vez`)],
      acoes: [porSi(e)
        ? h('div', { class: 'lado-a-lado' }, outros.map((i) => botao(`${e.jogadores[i]} acertou`, () => marcar(i))))
        : botao('Acertou!', () => marcar(null), { class: 'grande' }),
      botaoLeve('Pular', () => ctx.muda(pular), { disabled: e.monte.length < 2 })],
    });
  },

  conferir(e, ctx) {
    const valem = e.feitas.filter((f) => f.vale).length;
    return tela(ctx, {
      marca: 'Fim da vez',
      corpo: [titulo(plural(valem, 'acerto', 'acertos')),
        e.feitas.length ? texto('Teve roubo ou engano? Toque na carta para anular.') : texto('Acontece. Na próxima vai!'),
        h('div', { class: 'conferir' }, e.feitas.map((f, i) => h('button', {
          type: 'button', 'aria-pressed': String(f.vale), onclick: () => ctx.muda((s) => { s.feitas[i].vale = !s.feitas[i].vale; }),
        }, CARTAS[f.carta], f.quem != null ? h('small', {}, e.jogadores[f.quem]) : null)))],
      acoes: botao('Confirmar', () => ctx.muda((s) => { confirmarVez(s); if (s.fase !== 'vez') som.festa(); })),
    });
  },

  placar(e, ctx) {
    return tela(ctx, {
      marca: `Fim da rodada ${e.rodada + 1}`,
      corpo: [titulo('Acabou o monte!'), placar(pontuacao(e)), texto(`Agora vem: ${RODADAS[e.rodada + 1].nome.toLowerCase()}.`)],
      acoes: botao('Próxima rodada', () => ctx.muda((s) => {
        s.rodada += 1;
        s.monte = embaralhar(s.baralho);
        s.fase = 'abertura';
      })),
    });
  },

  fim(e, ctx) {
    const cartas = e.baralho.map((c) => CARTAS[c]).filter((nome) => ONDE[nome]);
    return ctx.telaFinal({ ...pontuacao(e), extra: [h('h2', { class: 'subtitulo' }, 'As cartas na Bíblia'),
      h('ul', { class: 'onde' }, cartas.map((nome) => h('li', {}, h('span', {}, nome), abrirVersiculo(ONDE[nome]))))] });
  },
};

export default {
  id: 'rodadas',
  nome: 'Três Rodadas',
  chamada: 'Fale, resuma e faça mímica',
  regras: [
    'São três rodadas com as mesmas cartas, em times. Com três pessoas, é cada um por si.',
    'Na primeira, descreva a carta. Na segunda, só uma palavra. Na terceira, só mímica.',
    'Acerte o máximo antes do tempo acabar. Decorar as cartas da primeira rodada ajuda muito.',
  ],
  times: true,
  opcoes: () => [
    { id: 'cartas', rotulo: 'Cartas', itens: [['12', '12'], ['20', '20'], ['30', '30']], padrao: '20' },
    { id: 'tempo', rotulo: 'Segundos por vez', itens: [['30', '30'], ['45', '45'], ['60', '60']], padrao: '45' },
  ],
  iniciar({ jogadores, times, config, sortear }) {
    const baralho = sortear('cartas', CARTAS.length, Number(config.cartas));
    return { jogadores, times, config, baralho, monte: embaralhar(baralho), fase: 'abertura', rodada: 0, vez: 0, feitas: [], pontos: times.map(() => 0) };
  },
  chave: (e) => `${e.fase}${e.rodada}${e.vez}`,
  ver: (e, ctx) => FASES[e.fase](e, ctx),
};
