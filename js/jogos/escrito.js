import { HISTORIAS } from '../dados/escrito.js';
import { embaralhar, entregaAVerdade, indices, listar, semAcento, sortearPorNivel } from '../util.js';
import { som } from '../som.js';
import { botao, botaoLeve, contagem, h, nota, placar, tela, texto, titulo, versiculo } from '../ui.js';

const NIVEIS_DAS_HISTORIAS = HISTORIAS.map((x) => x.nivel);
const MISTURA = ['medio', 'dificil'];

const historia = (e) => HISTORIAS[e.fila[e.rodada]];

/** Até quatro pessoas, todo mundo escreve e vota. Com mais, três escrevem e o resto vota. */
export function papeis(n, rodada, modo) {
  if (modo === 'relampago') return { escribas: [], votantes: indices(n) };
  if (n <= 4) return { escribas: indices(n), votantes: indices(n) };
  const escribas = indices(3).map((i) => (rodada * 3 + i) % n);
  return { escribas, votantes: indices(n).filter((i) => !escribas.includes(i)) };
}

/** Diz para quem é cada história. A pessoa sempre pode votar nela, e a vez roda por igual. */
export function donosDasHistorias(n, rodadas, modo) {
  const tentar = () => {
    const vezes = indices(n).map(() => 0);
    const donos = indices(rodadas).map((r) => {
      const { votantes } = papeis(n, r, modo);
      const menos = Math.min(...votantes.map((i) => vezes[i]));
      const dono = embaralhar(votantes.filter((i) => vezes[i] === menos))[0];
      vezes[dono] += 1;
      return dono;
    });
    return { donos, diferenca: Math.max(...vezes) - Math.min(...vezes) };
  };
  // Com cinco pessoas só duas votam por rodada, e um sorteio azarado deixaria alguém sem história. Fica o mais justo de vários.
  return indices(30).map(tentar).sort((a, b) => a.diferenca - b.diferenca)[0].donos;
}

export function comecarRodada(e) {
  Object.assign(e, papeis(e.jogadores.length, e.rodada, e.config.modo), {
    fase: 'historia', vez: 0, mentiras: {}, opcoes: null, votos: {}, ganhos: null,
  });
  if (e.config.modo === 'relampago') montarOpcoes(e);
  return e;
}

export function montarOpcoes(e) {
  const h1 = historia(e);
  const falsas = e.config.modo === 'relampago'
    ? h1.f.map((t) => ({ t, autor: null }))
    : e.escribas.map((i) => ({ t: e.mentiras[i], autor: i }));
  e.opcoes = embaralhar([{ t: h1.r, verdade: true }, ...falsas]);
}

/** 2 pontos para quem acha a verdade, 1 para cada pessoa que caiu na sua mentira. */
export function apurar(e) {
  e.ganhos = e.jogadores.map(() => 0);
  for (const [votante, escolha] of Object.entries(e.votos)) {
    const opcao = e.opcoes[escolha];
    if (opcao.verdade) e.ganhos[votante] += 2;
    else if (opcao.autor != null && opcao.autor !== Number(votante)) e.ganhos[opcao.autor] += 1;
  }
  e.ganhos.forEach((g, i) => { e.pontos[i] += g; });
}

/** Devolve o motivo para recusar a mentira, ou null se ela serve. */
export function recusar(textoDigitado, h1, outras) {
  const limpo = semAcento(textoDigitado);
  if (limpo.length < 3) return 'Escreva um final para a história.';
  if (entregaAVerdade(textoDigitado, h1)) return 'Quase! Isso está muito perto da resposta verdadeira. Invente outra coisa.';
  if (outras.some((o) => semAcento(o) === limpo)) return 'Alguém já escreveu isso. Tente outro final.';
  return null;
}

function frase(h1, final) {
  const [antes, depois] = h1.q.split('______');
  return h('p', { class: 'historia' }, antes, final
    ? h('mark', {}, final) : h('span', { class: 'lacuna', role: 'img', 'aria-label': 'lacuna' }), depois);
}

const marca = (e) => `História ${e.rodada + 1} de ${e.fila.length}`;

const FASES = {
  historia(e, ctx) {
    const relampago = e.config.modo === 'relampago';
    const nomes = e.escribas.map((i) => e.jogadores[i]);
    return tela(ctx, {
      marca: marca(e),
      corpo: [titulo('Leia em voz alta'), frase(historia(e)),
        relampago ? null : texto(nomes.length === e.jogadores.length
          ? 'Cada um inventa um final em segredo, com cara de verdade.'
          : `${listar(nomes)} vão inventar um final em segredo. O resto vota.`),
        e.donos ? nota(`Esta é para ${e.jogadores[e.donos[e.rodada]]}, mas todo mundo joga.`) : null],
      acoes: relampago
        ? botao('Ver os finais', () => ctx.muda((s) => { s.fase = 'ler'; }))
        : botao(`Passar para ${nomes[0]}`, () => ctx.muda((s) => { s.fase = 'passar'; })),
    });
  },

  passar(e, ctx) {
    const nome = e.jogadores[e.escribas[e.vez]];
    return tela(ctx, {
      marca: marca(e), classe: 'centro',
      corpo: [texto('Passe o celular para'), titulo(nome, 'gigante')],
      acoes: botao(`Sou eu, ${nome}`, () => ctx.muda((s) => { s.fase = 'escrever'; })),
    });
  },

  escrever(e, ctx) {
    const autor = e.escribas[e.vez];
    const erro = h('p', { class: 'erro', role: 'alert' });
    const campo = h('textarea', { class: 'campo', rows: '3', maxlength: '80', placeholder: 'Seu final inventado', 'aria-label': 'Seu final inventado', autocapitalize: 'none', enterkeyhint: 'done' });
    const guardar = () => {
      const digitado = campo.value.replace(/\s+/g, ' ').trim().replace(/\.+$/, '');
      const motivo = recusar(digitado, historia(e), Object.values(e.mentiras));
      if (motivo) { erro.textContent = motivo; campo.focus(); return; }
      ctx.muda((s) => {
        s.mentiras[autor] = digitado;
        s.vez += 1;
        if (s.vez < s.escribas.length) { s.fase = 'passar'; return; }
        montarOpcoes(s);
        s.fase = 'ler';
      });
    };
    campo.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); guardar(); } });
    return tela(ctx, {
      marca: `${e.jogadores[autor]} escreve`,
      corpo: [frase(historia(e)), campo, erro, nota('Capriche: cada pessoa que cair vale 1 ponto para você.')],
      acoes: botao('Guardar e esconder', guardar),
    });
  },

  ler(e, ctx) {
    return tela(ctx, {
      marca: marca(e),
      corpo: [frase(historia(e)),
        h('ol', { class: 'finais' }, e.opcoes.map((o, i) => h('li', {}, h('b', {}, String(i + 1)), h('span', {}, o.t)))),
        nota('Leia todos em voz alta. No três, cada um mostra com os dedos o número que acha verdadeiro.')],
      acoes: botao('Contar até três', async () => { await contagem('Mostra!'); ctx.muda((s) => { s.fase = 'votos'; }); }),
    });
  },

  votos(e, ctx) {
    const faltam = e.votantes.length - Object.keys(e.votos).length;
    return tela(ctx, {
      marca: marca(e),
      corpo: [titulo('Quem votou em quê?'),
        e.escribas.length === e.jogadores.length ? nota('Votar no próprio final não vale ponto.') : null,
        h('div', { class: 'votos' }, e.votantes.map((i) => h('div', { class: 'voto', role: 'group', 'aria-label': `Voto de ${e.jogadores[i]}` },
          h('span', {}, e.jogadores[i]),
          h('div', {}, e.opcoes.map((_, o) => h('button', {
            type: 'button', 'aria-pressed': String(e.votos[i] === o), onclick: () => ctx.muda((s) => { s.votos[i] = o; }),
          }, String(o + 1)))))))],
      acoes: botao(faltam ? `Faltam ${faltam}` : 'Revelar a verdade', () => ctx.muda((s) => {
        apurar(s);
        s.fase = 'verdade';
        som.festa();
      }), { disabled: faltam > 0 }),
    });
  },

  verdade(e, ctx) {
    const h1 = historia(e);
    const ultima = e.rodada === e.fila.length - 1;
    const acertaram = e.votantes.filter((i) => e.opcoes[e.votos[i]].verdade).map((i) => e.jogadores[i]);
    const votantes = (o) => e.votantes.filter((i) => e.votos[i] === o).map((i) => e.jogadores[i]);
    return tela(ctx, {
      marca: marca(e),
      corpo: [titulo('Tá escrito!'), frase(h1, h1.r),
        h('p', { class: 'acertaram' }, acertaram.length ? `${listar(acertaram)} ${acertaram.length > 1 ? 'acertaram' : 'acertou'}` : 'Ninguém acertou'),
        versiculo(h1.ref),
        h('ul', { class: 'apuracao' }, e.opcoes.map((o, i) => {
          const quem = votantes(i);
          if (o.verdade || (!quem.length && o.autor == null)) return null;
          return h('li', {}, h('span', {}, o.t),
            h('small', {}, [o.autor != null ? `Inventado por ${e.jogadores[o.autor]}` : null, quem.length ? `enganou ${listar(quem)}` : 'não enganou ninguém'].filter(Boolean).join(', ')));
        })),
        placar({ nomes: e.jogadores, pontos: e.pontos, ganhos: e.ganhos })],
      acoes: botao(ultima ? 'Ver quem ganhou' : 'Próxima história', () => ctx.muda((s) => {
        if (ultima) { s.fase = 'fim'; som.festa(); return; }
        s.rodada += 1;
        comecarRodada(s);
      })),
    });
  },

  fim: (e, ctx) => ctx.telaFinal({ nomes: e.jogadores, pontos: e.pontos }),
};

export default {
  id: 'escrito',
  nome: 'Tá Escrito?',
  chamada: 'Histórias reais, finais inventados',
  regras: [
    'Aparece uma história da Bíblia bem estranha, com o final em branco.',
    'Quem escreve inventa um final com cara de verdade. Depois todos os finais são lidos em voz alta.',
    'No três, cada um mostra com os dedos o que acha verdadeiro. Acertar vale 2; enganar alguém vale 1.',
  ],
  niveis: 'Cada história é para uma pessoa, no nível dela, e a vez vai rodando. Todo mundo joga em todas.',
  opcoes: () => [
    { id: 'modo', rotulo: 'Finais falsos', itens: [['inventar', 'A galera inventa'], ['relampago', 'Prontos, sem digitar']] },
    { id: 'rodadas', rotulo: 'Histórias', itens: [['4', '4'], ['6', '6'], ['10', '10']], padrao: '6' },
  ],
  iniciar({ jogadores, niveis, config, sortear }) {
    const donos = donosDasHistorias(jogadores.length, Number(config.rodadas), config.modo);
    const fila = sortearPorNivel(sortear, 'escrito', NIVEIS_DAS_HISTORIAS, donos.map((i) => niveis[i]), MISTURA);
    const comNivel = niveis.some((n) => n !== 'misto');
    return comecarRodada({ jogadores, config, rodada: 0, pontos: jogadores.map(() => 0), fila, donos: comNivel ? donos : null });
  },
  chave: (e) => `${e.fase}${e.rodada}${e.vez}`,
  ver: (e, ctx) => FASES[e.fase](e, ctx),
};
