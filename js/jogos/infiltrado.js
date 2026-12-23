import { PARES } from '../dados/infiltrado.js';
import { ONDE } from '../dados/onde.js';
import { aleatorio, embaralhar, indices, listar, sortearPorNivel } from '../util.js';
import { som } from '../som.js';
import { abrirVersiculo, botao, botaoLeve, contagem, escolherPessoa, h, nota, placar, segredo, tela, texto, titulo, versiculo } from '../ui.js';

const NIVEIS_DOS_PARES = PARES.map((p) => p[3]);
const MISTURA = ['facil', 'facil', 'medio', 'medio', 'medio', 'dificil'];

const PODERES = {
  tome: { nome: 'Tomé', texto: 'Uma vez, diga “só acredito vendo!” e exija mais uma dica de alguém.' },
  pedro: { nome: 'Pedro', texto: 'Se você for o mais votado, vai negar e escapar uma vez.' },
  profeta: { nome: 'Profeta', texto: 'Ajude o grupo sem dar bandeira. Se o infiltrado cair e descobrir você, ele vence.' },
};

export function poderesPara(n) {
  if (n >= 6) return ['tome', 'pedro', 'profeta'];
  if (n === 5) return ['tome', 'pedro'];
  return n === 4 ? ['tome'] : [];
}

/** Todo mundo recebe a mesma palavra, então vale o nível mais fácil: ninguém pode ficar sem saber o que é. */
export function nivelDaRoda(niveis = []) {
  const maisFacil = ['facil', 'medio'].find((n) => niveis.includes(n));
  if (maisFacil) return maisFacil;
  return niveis.length && niveis.every((n) => n === 'dificil') ? 'dificil' : 'misto';
}

/** Sorteia uma rodada nova mantendo o placar. */
export function novaRodada(estado, sortear) {
  const n = estado.jogadores.length;
  const [sorteado] = sortearPorNivel(sortear, 'infiltrado', NIVEIS_DOS_PARES, [nivelDaRoda(estado.niveis)], MISTURA);
  const [tema, uma, outra] = PARES[sorteado];
  const [grupo, parecida] = embaralhar([uma, outra]);
  const infiltrado = aleatorio(n);
  const nomes = estado.config.poderes === 'sim' ? poderesPara(n) : [];
  const poderes = {};
  // O infiltrado pode ter um poder, menos o de Profeta: o Profeta sabe quem ele é.
  if (nomes.includes('profeta')) {
    poderes.profeta = embaralhar(indices(n).filter((i) => i !== infiltrado))[0];
  }
  const livres = embaralhar(indices(n).filter((i) => i !== poderes.profeta));
  nomes.filter((p) => p !== 'profeta').forEach((p, i) => { poderes[p] = livres[i]; });
  return Object.assign(estado, {
    fase: 'palavras', vez: 0, visto: false, tema, grupo, parecida, infiltrado, poderes,
    comeca: aleatorio(n), dicas: 1, negou: false, venceu: null, pego: false, ganhos: null,
  });
}

function encerrar(e, venceu) {
  e.venceu = venceu;
  e.ganhos = e.jogadores.map((_, i) => (venceu === 'infiltrado' ? (i === e.infiltrado ? 3 : 0) : (i === e.infiltrado ? 0 : 1)));
  e.ganhos.forEach((g, i) => { e.pontos[i] += g; });
  e.fase = 'fim';
  som.festa();
}

/** O que acontece com a pessoa mais votada. */
export function julgar(e, votado) {
  if (votado === e.poderes.pedro && !e.negou) {
    e.negou = true;
    e.votado = votado;
    e.fase = 'negou';
    return;
  }
  e.pego = votado === e.infiltrado;
  e.votado = votado;
  if (!e.pego) return encerrar(e, 'infiltrado');
  if (e.poderes.profeta != null || e.config.modo === 'classico') { e.fase = 'chance'; return; }
  encerrar(e, 'grupo');
}

const classico = (e) => e.config.modo === 'classico';
const poderDe = (e, i) => Object.keys(e.poderes).find((p) => e.poderes[p] === i);

function cartaSecreta(e) {
  const i = e.vez;
  const linhas = [];
  if (i === e.infiltrado && classico(e)) {
    linhas.push(h('strong', { class: 'segredo-palavra' }, 'Você é o infiltrado'), h('span', {}, `Tema: ${e.tema}. Disfarce!`));
  } else {
    linhas.push(h('span', {}, e.tema), h('strong', { class: 'segredo-palavra' }, i === e.infiltrado ? e.parecida : e.grupo));
  }
  const poder = poderDe(e, i);
  if (poder) {
    linhas.push(h('span', { class: 'segredo-poder' },
      h('strong', {}, `Seu poder: ${PODERES[poder].nome}`),
      poder === 'profeta' ? h('span', {}, `Infiltrado: ${e.jogadores[e.infiltrado]}.`) : null,
      h('span', {}, PODERES[poder].texto)));
  }
  return linhas;
}

const FASES = {
  palavras(e, ctx) {
    const nome = e.jogadores[e.vez];
    const proximo = e.jogadores[e.vez + 1];
    const seguir = botao(proximo ? `Já vi. Passar para ${proximo}` : 'Já vi. Começar as dicas', () => ctx.muda((s) => {
      if (proximo) s.vez += 1; else s.fase = 'dicas';
    }), { disabled: true });
    return tela(ctx, {
      marca: `${e.vez + 1} de ${e.jogadores.length}`,
      corpo: [titulo(nome), texto('Só você olha. Segure o cartão e guarde a palavra na cabeça.'),
        segredo({ conteudo: () => cartaSecreta(e), aoVer: () => { seguir.disabled = false; } })],
      acoes: seguir,
    });
  },

  dicas(e, ctx) {
    const n = e.jogadores.length;
    const ordem = indices(n).map((i) => e.jogadores[(e.comeca + i) % n]);
    const poderes = Object.keys(e.poderes).map((p) => PODERES[p].nome);
    return tela(ctx, {
      marca: `Dicas, volta ${e.dicas}`,
      corpo: [titulo('Uma palavra cada'),
        texto(classico(e) ? 'Deem uma dica que prove que vocês sabem a palavra, sem entregar para o infiltrado.'
          : 'Deem uma dica sobre a sua palavra. Alguém recebeu uma parecida e não sabe. Pode ser você!'),
        h('ol', { class: 'ordem' }, ordem.map((nome) => h('li', {}, nome))),
        poderes.length ? nota(`Poderes nesta rodada: ${listar(poderes)}.`) : null],
      acoes: [botao('Votar', async () => { await contagem('Aponta!'); ctx.muda((s) => { s.fase = 'votar'; }); }),
        botaoLeve('Mais uma volta de dicas', () => ctx.muda((s) => { s.dicas += 1; }))],
    });
  },

  votar(e, ctx) {
    return tela(ctx, {
      marca: 'Votação',
      corpo: [titulo('Quem foi o mais apontado?'),
        escolherPessoa({ nomes: e.jogadores, aoEscolher: (i) => ctx.muda((s) => julgar(s, i)) })],
      acoes: botaoLeve('Empatou: mais uma volta de dicas', () => ctx.muda((s) => { s.fase = 'dicas'; s.dicas += 1; })),
    });
  },

  negou(e, ctx) {
    return tela(ctx, {
      marca: 'O galo ainda não cantou',
      corpo: [titulo('“Não conheço esse homem!”'),
        texto(`${e.jogadores[e.votado]} tem o poder de Pedro e escapou desta vez. Isso não quer dizer que seja inocente.`),
        texto('Conversem e votem de novo. A negação não funciona duas vezes.'), versiculo('Mateus 26:72')],
      acoes: botao('Votar de novo', async () => { await contagem('Aponta!'); ctx.muda((s) => { s.fase = 'votar'; }); }),
    });
  },

  chance(e, ctx) {
    const nome = e.jogadores[e.infiltrado];
    if (e.poderes.profeta != null) {
      return tela(ctx, {
        marca: 'Última chance',
        corpo: [titulo(`Pegaram ${nome}!`),
          texto(`Mas ainda dá para roubar a vitória. ${nome}, quem é o Profeta?`),
          escolherPessoa({
            nomes: e.jogadores, quem: indices(e.jogadores.length).filter((i) => i !== e.infiltrado),
            aoEscolher: (i) => ctx.muda((s) => encerrar(s, i === s.poderes.profeta ? 'infiltrado' : 'grupo')),
          })],
      });
    }
    return tela(ctx, {
      marca: 'Última chance',
      corpo: [titulo(`Pegaram ${nome}!`),
        texto(`${nome}, diga em voz alta qual era a palavra do grupo. O tema é ${e.tema.toLowerCase()}.`),
        segredo({ convite: 'Depois do palpite, segure para conferir', conteudo: () => h('strong', { class: 'segredo-palavra' }, e.grupo) })],
      acoes: [botao('Acertou a palavra', () => ctx.muda((s) => encerrar(s, 'infiltrado'))),
        botaoLeve('Errou', () => ctx.muda((s) => encerrar(s, 'grupo')))],
    });
  },

  fim(e, ctx) {
    const nome = e.jogadores[e.infiltrado];
    const poderes = Object.entries(e.poderes).map(([p, i]) => `${PODERES[p].nome}: ${e.jogadores[i]}`);
    let resumo = `Vocês apontaram ${e.jogadores[e.votado]}, mas o infiltrado era ${nome}.`;
    if (e.pego) resumo = e.venceu === 'grupo' ? `O infiltrado era ${nome}, e vocês acertaram.` : `${nome} caiu na votação, mas acertou no final e roubou a vitória.`;
    return tela(ctx, {
      marca: 'Resultado',
      corpo: [titulo(e.venceu === 'grupo' ? 'O grupo venceu!' : `${nome} venceu!`), texto(resumo),
        h('div', { class: 'par' },
          h('div', {}, h('span', {}, 'Grupo'), h('strong', {}, e.grupo)),
          h('div', {}, h('span', {}, nome), h('strong', {}, classico(e) ? 'sem palavra' : e.parecida),
            !classico(e) && ONDE[e.parecida] ? abrirVersiculo(ONDE[e.parecida]) : null)),
        ONDE[e.grupo] ? versiculo(ONDE[e.grupo]) : null,
        poderes.length ? nota(poderes.join(' · ')) : null,
        placar({ nomes: e.jogadores, pontos: e.pontos, ganhos: e.ganhos })],
      acoes: botao('Mais uma rodada', () => ctx.muda((s) => novaRodada(s, ctx.sortear))),
    });
  },
};

export default {
  id: 'infiltrado',
  nome: 'Infiltrado',
  chamada: 'Alguém tem a palavra errada',
  regras: [
    'Cada um vê sua palavra em segredo. Uma pessoa recebe uma parecida, e nem ela sabe.',
    'Na ordem, cada um diz uma palavra como dica. Dica óbvia demais entrega o jogo; vaga demais levanta suspeita.',
    'No três, todo mundo aponta para quem acha que é o infiltrado.',
  ],
  niveis: 'A palavra é a mesma para a galera, então vale o nível mais fácil da roda. Assim ninguém fica perdido.',
  extras: (n) => poderesPara(n).map((p) => `${PODERES[p].nome}: ${PODERES[p].texto}`),
  opcoes: () => [
    { id: 'modo', rotulo: 'O infiltrado', itens: [['parecida', 'Recebe palavra parecida'], ['classico', 'Sabe que é ele']] },
    { id: 'poderes', rotulo: 'Poderes (4 pessoas ou mais)', itens: [['sim', 'Com poderes'], ['nao', 'Sem poderes']] },
  ],
  iniciar: ({ jogadores, niveis, config, sortear }) => novaRodada({ jogadores, niveis, config, pontos: jogadores.map(() => 0) }, sortear),
  chave: (e) => `${e.fase}${e.vez}${e.dicas}`,
  ver: (e, ctx) => FASES[e.fase](e, ctx),
};
