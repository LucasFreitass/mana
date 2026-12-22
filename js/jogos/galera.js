import { VOTACOES } from '../dados/galera.js';
import { indices, lideres, listar, plural } from '../util.js';
import { som } from '../som.js';
import { botao, contagem, escolherPessoa, h, nota, tela, texto, titulo, versiculo } from '../ui.js';

const votacao = (e) => VOTACOES[e.fila[e.rodada]];
const marca = (e) => `Pergunta ${e.rodada + 1} de ${e.fila.length}`;

export function darTitulo(e, vencedores) {
  e.vencedores = vencedores;
  vencedores.forEach((i) => e.titulos[i].push(votacao(e)[1]));
  e.fase = 'resultado';
}

export function votoSecreto(e, escolhido) {
  e.votos[escolhido] += 1;
  e.vez += 1;
  if (e.vez === e.jogadores.length) darTitulo(e, lideres(e.votos));
  else e.fase = 'passar';
}

function proxima(e) {
  if (e.rodada === e.fila.length - 1) { e.fase = 'fim'; return; }
  e.rodada += 1;
  Object.assign(e, { fase: 'pergunta', vez: 0, votos: e.jogadores.map(() => 0), marcados: [] });
}

const FASES = {
  pergunta(e, ctx) {
    const secreto = e.config.modo === 'secreto';
    return tela(ctx, {
      marca: marca(e), classe: 'centro',
      corpo: [titulo(votacao(e)[0], 'pergunta')],
      acoes: secreto
        ? botao(`Passar para ${e.jogadores[0]}`, () => ctx.muda((s) => { s.fase = 'passar'; }))
        : botao('Contar até três', async () => { await contagem('Aponta!'); ctx.muda((s) => { s.fase = 'apontar'; }); }),
    });
  },

  apontar(e, ctx) {
    return tela(ctx, {
      marca: marca(e),
      corpo: [titulo('Quem foi mais apontado?'), texto('Se empatou, marque todos.'),
        escolherPessoa({
          nomes: e.jogadores, marcados: e.marcados,
          aoEscolher: (i) => ctx.muda((s) => { s.marcados = s.marcados.includes(i) ? s.marcados.filter((m) => m !== i) : [...s.marcados, i]; }),
        })],
      acoes: botao('Dar o título', () => ctx.muda((s) => { darTitulo(s, s.marcados); som.festa(); }), { disabled: !e.marcados.length }),
    });
  },

  passar(e, ctx) {
    const nome = e.jogadores[e.vez];
    return tela(ctx, {
      marca: marca(e), classe: 'centro',
      corpo: [texto('Passe o celular para'), titulo(nome, 'gigante')],
      acoes: botao(`Sou eu, ${nome}`, () => ctx.muda((s) => { s.fase = 'votar'; })),
    });
  },

  votar(e, ctx) {
    return tela(ctx, {
      marca: `Voto de ${e.jogadores[e.vez]}`,
      corpo: [titulo(votacao(e)[0], 'media'), escolherPessoa({
        nomes: e.jogadores,
        aoEscolher: (i) => ctx.muda((s) => { votoSecreto(s, i); if (s.fase === 'resultado') som.festa(); }),
      }), nota('Ninguém vai saber em quem você votou.')],
    });
  },

  resultado(e, ctx) {
    const [, nomeDoTitulo, ref] = votacao(e);
    const nomes = e.vencedores.map((i) => e.jogadores[i]);
    const votos = e.config.modo === 'secreto' ? ` com ${plural(e.votos[e.vencedores[0]], 'voto', 'votos')}${nomes.length > 1 ? ' cada' : ''}` : '';
    const ultima = e.rodada === e.fila.length - 1;
    return tela(ctx, {
      marca: marca(e), classe: 'centro',
      corpo: [titulo(listar(nomes), nomes.length > 2 ? '' : 'gigante'), texto(`${nomes.length > 1 ? 'ganharam' : 'ganhou'} o título de`),
        h('p', { class: 'medalha' }, nomeDoTitulo), texto(`da galera${votos}.`), versiculo(ref)],
      acoes: botao(ultima ? 'Ver todos os títulos' : 'Próxima pergunta', () => ctx.muda((s) => { proxima(s); if (s.fase === 'fim') som.festa(); })),
    });
  },

  fim(e, ctx) {
    const ordem = indices(e.jogadores.length).sort((a, b) => e.titulos[b].length - e.titulos[a].length);
    return tela(ctx, {
      marca: 'Fim de jogo',
      corpo: [titulo('Os títulos da galera'),
        h('ul', { class: 'titulos' }, ordem.map((i) => h('li', {}, h('strong', {}, e.jogadores[i]),
          h('span', {}, e.titulos[i].length ? e.titulos[i].join(' · ') : 'Passou sem título. Suspeito.'))))],
      acoes: ctx.acoesFinais(),
    });
  },
};

export default {
  id: 'galera',
  nome: 'Quem da Galera?',
  chamada: 'Quem dormiria na pregação?',
  regras: [
    'Alguém lê a pergunta em voz alta: “Quem dormiria na pregação e cairia da janela?”',
    'No três, todo mundo aponta para uma pessoa. Dá para apontar para si mesmo.',
    'O mais apontado ganha o título do personagem. No fim aparece a lista de cada um.',
  ],
  opcoes: () => [
    { id: 'modo', rotulo: 'Votação', itens: [['apontar', 'Apontar no três'], ['secreto', 'Voto secreto']] },
    { id: 'rodadas', rotulo: 'Perguntas', itens: [['6', '6'], ['10', '10'], ['15', '15']], padrao: '10' },
  ],
  iniciar: ({ jogadores, config, sortear }) => ({
    jogadores, config, fase: 'pergunta', rodada: 0, vez: 0, marcados: [], vencedores: [],
    votos: jogadores.map(() => 0), titulos: jogadores.map(() => []), fila: sortear('galera', VOTACOES.length, Number(config.rodadas)),
  }),
  chave: (e) => `${e.fase}${e.rodada}${e.vez}`,
  ver: (e, ctx) => FASES[e.fase](e, ctx),
};
