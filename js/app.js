import { ARTE, letreiro } from './arte.js';
import canaa from './jogos/canaa.js';
import escrito from './jogos/escrito.js';
import galera from './jogos/galera.js';
import infiltrado from './jogos/infiltrado.js';
import rodadas from './jogos/rodadas.js';
import { alternarSom, estaMudo, prepararSom } from './som.js';
import { botao, botaoLeve, folha, h, ICONES, nota, placar, tela, texto, titulo } from './ui.js';
import { criarSorteio, lideres, listar, montarTimes, NIVEIS, NOME_DO_APP } from './util.js';

const JOGOS = [infiltrado, escrito, rodadas, galera, canaa];
const MINIMO = 3;
const MAXIMO = 14;
const VERSAO = 2; // muda quando o formato da partida salva muda
const app = document.getElementById('app');

const memoria = {
  ler(chave) { try { return JSON.parse(localStorage.getItem(`mana:${chave}`)); } catch { return null; } },
  gravar(chave, valor) { try { localStorage.setItem(`mana:${chave}`, JSON.stringify(valor)); } catch { /* modo privado: joga sem salvar */ } },
  apagar(chave) { localStorage.removeItem(`mana:${chave}`); },
};
const sortear = criarSorteio(memoria);
let jogadores = memoria.ler('jogadores') ?? [];
const niveis = memoria.ler('niveis') ?? {}; // por nome, para lembrar de quem sai da roda e volta outro dia
const nivelDe = (nome) => (NIVEIS.some(([v]) => v === niveis[nome.toLowerCase()]) ? niveis[nome.toLowerCase()] : 'misto');
let chaveAtual = null;

/** Troca a tela. A animação e o foco só acontecem quando a etapa muda de verdade. */
function mostrar(no, tema, chave) {
  const mudou = chave !== chaveAtual;
  const rolagem = app.querySelector('.corpo')?.scrollTop ?? 0;
  chaveAtual = chave;
  document.documentElement.dataset.tema = tema;
  app.replaceChildren(no);
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--fundo').trim();
  if (mudou) {
    no.classList.add('entra');
    no.querySelector('h1')?.focus({ preventScroll: true });
  } else {
    const corpo = no.querySelector('.corpo');
    if (corpo) corpo.scrollTop = rolagem;
  }
}

// ---------- navegação: o gesto de voltar do iPhone leva ao início sem perder a partida ----------

function entrar() { if (!history.state?.dentro) history.pushState({ dentro: true }, ''); }
function sair() { if (history.state?.dentro) history.back(); else inicio(); }
window.addEventListener('popstate', () => { document.querySelector('dialog[open]')?.close(); inicio(); });

// ---------- início ----------

function inicio() {
  soltarTela();
  const partida = memoria.ler('partida');
  const jogoSalvo = partida?.versao === VERSAO && JOGOS.find((j) => j.id === partida.jogo);
  const no = h('main', { class: 'inicio' },
    h('header', { class: 'cabeca' },
      h('h1', { class: 'letreiro', 'aria-label': NOME_DO_APP, tabindex: '-1', html: letreiro(NOME_DO_APP) }),
      h('div', { class: 'mascote', html: ARTE.ovelha }),
      botaoDeSom()),
    h('button', { type: 'button', class: 'roda', onclick: () => abrirGalera() },
      h('span', {}, jogadores.length ? listar(jogadores) : 'Quem tá na roda?'),
      h('b', {}, jogadores.length ? 'Mudar' : 'Colocar nomes')),
    jogoSalvo ? h('button', { type: 'button', class: 'continuar', onclick: () => { entrar(); jogar(jogoSalvo, partida.estado); } }, `Continuar ${jogoSalvo.nome}`) : null,
    h('nav', { class: 'jogos', 'aria-label': 'Jogos' }, JOGOS.map((j) =>
      h('button', { type: 'button', class: `jogo ${j.id}`, onclick: () => abrirJogo(j) },
        h('span', { class: 'jogo-arte', html: ARTE[j.id] }),
        h('span', { class: 'jogo-texto' }, h('strong', {}, j.nome), h('span', {}, j.chamada))))),
    h('footer', { class: 'rodape' }, botaoLeve('De onde vêm os versículos', mostrarCreditos),
      h('p', { class: 'assinatura' }, h('b', { 'aria-hidden': 'true' }, h('i', {}, 'L'), h('i', {}, 'F')), h('span', {}, 'feito por ', h('strong', {}, 'Lucas Freitas')))));
  mostrar(no, 'inicio', 'inicio');
}

function botaoDeSom() {
  const b = h('button', { type: 'button', class: 'redondo som', onclick: () => { alternarSom(); pintar(); } });
  const pintar = () => { b.innerHTML = estaMudo() ? ICONES.mudo : ICONES.som; b.setAttribute('aria-label', estaMudo() ? 'Ligar o som' : 'Desligar o som'); };
  pintar();
  return b;
}

function abrirGalera(depois) {
  const lista = h('ul', { class: 'nomes' });
  const aviso = h('p', { class: 'nota', role: 'status' });
  const campo = h('input', { class: 'campo', maxlength: '12', placeholder: 'Nome', 'aria-label': 'Nome de quem vai jogar', autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'next' });
  const pronto = botao('Pronto', () => { dialogo.close(); if (depois) depois(); else inicio(); });
  const desenhar = () => {
    memoria.gravar('jogadores', jogadores);
    lista.replaceChildren(...jogadores.map((nome, i) => h('li', {}, h('span', {}, nome),
      h('button', { type: 'button', 'aria-label': `Tirar ${nome}`, html: ICONES.x, onclick: () => { jogadores.splice(i, 1); desenhar(); } }))));
    const faltam = MINIMO - jogadores.length;
    aviso.textContent = faltam > 0 ? `Dá para jogar com ${MINIMO} ou mais. ${faltam > 1 ? 'Faltam' : 'Falta'} ${faltam}.` : `${jogadores.length} na roda.`;
    pronto.disabled = Boolean(depois) && faltam > 0;
  };
  const colocar = (e) => {
    e.preventDefault();
    const nome = campo.value.trim();
    campo.focus();
    if (!nome) return;
    if (jogadores.some((j) => j.toLowerCase() === nome.toLowerCase())) { aviso.textContent = `Já tem ${nome} na roda. Use um apelido.`; return; }
    if (jogadores.length >= MAXIMO) { aviso.textContent = `O limite é de ${MAXIMO} pessoas.`; return; }
    jogadores.push(nome);
    campo.value = '';
    desenhar();
  };
  const dialogo = folha('Quem tá na roda?',
    h('form', { class: 'novo-nome', onsubmit: colocar }, campo, h('button', { type: 'submit', class: 'botao' }, 'Pôr')),
    aviso, lista, pronto);
  dialogo.addEventListener('close', () => { if (document.documentElement.dataset.tema === 'inicio' && !depois) inicio(); });
  desenhar();
  campo.focus();
}

function abrirJogo(jogo) {
  const seguir = () => { entrar(); preparar(jogo); };
  if (jogadores.length < MINIMO) abrirGalera(seguir); else seguir();
}

// ---------- níveis ----------

function resumoDosNiveis() {
  const grupos = NIVEIS.map(([valor, nome]) => [nome, jogadores.filter((j) => nivelDe(j) === valor)]).filter(([, quem]) => quem.length);
  return grupos.length === 1 ? `${grupos[0][0]} para todo mundo` : grupos.map(([nome, quem]) => `${nome}:\u00a0${quem.join(', ')}`).join(' · ');
}

function abrirNiveis(jogo, aoMudar) {
  const lista = h('div', { class: 'niveis' });
  const linha = (rotulo, quem) => h('div', { class: 'nivel', role: 'group', 'aria-label': `Nível de ${rotulo}` },
    h('span', {}, rotulo),
    h('div', { class: 'segmento' }, NIVEIS.map(([valor, nome]) => h('button', {
      type: 'button', 'aria-pressed': String(quem.every((j) => nivelDe(j) === valor)),
      onclick: () => {
        quem.forEach((j) => { niveis[j.toLowerCase()] = valor; });
        memoria.gravar('niveis', niveis);
        desenhar();
        aoMudar();
      },
    }, nome))));
  const desenhar = () => lista.replaceChildren(...jogadores.map((j) => linha(j, [j])), linha('Todo mundo', jogadores));
  desenhar();
  const dialogo = folha('Nível de cada um', nota(jogo.niveis), lista, nota('Misto deixa o jogo escolher.'), botao('Pronto', () => dialogo.close()));
}

// ---------- preparar ----------

function preparar(jogo) {
  soltarTela();
  const salvo = memoria.ler(`config:${jogo.id}`) ?? {};
  const config = {};
  for (const o of jogo.opcoes()) {
    const validos = o.itens.map(([v]) => v);
    config[o.id] = validos.includes(salvo[o.id]) ? salvo[o.id] : o.padrao ?? validos[0];
  }
  let quantos = 2;
  let times = jogo.times ? montarTimes(jogadores, quantos) : null;
  const redesenhar = () => mostrar(desenho(), jogo.id, `preparar:${jogo.id}`);

  const escolha = (rotulo, itens, atual, aoEscolher) => h('div', { class: 'opcao', role: 'group', 'aria-label': rotulo },
    h('p', {}, rotulo),
    h('div', { class: 'segmento' }, itens.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === atual), onclick: () => { aoEscolher(v); redesenhar(); } }, t))));

  const mudarDeTime = (de, membro) => {
    if (times[de].membros.length < 2) return;
    times[de].membros = times[de].membros.filter((m) => m !== membro);
    times[(de + 1) % times.length].membros.push(membro);
    redesenhar();
  };

  const blocoDeTimes = () => (jogadores.length < 4 ? nota('Com três pessoas, é cada um por si.') : [
    jogadores.length >= 6 ? escolha('Times', [[2, '2 times'], [3, '3 times']], quantos, (v) => { quantos = v; times = montarTimes(jogadores, v); }) : null,
    h('div', { class: 'times' }, times.map((t, i) => h('div', { class: `time ${t.cor}` }, h('strong', {}, t.nome),
      t.membros.map((m) => h('button', { type: 'button', 'aria-label': `Mudar ${jogadores[m]} de time`, onclick: () => mudarDeTime(i, m) }, jogadores[m]))))),
    h('div', { class: 'sob-times' }, nota('Toque num nome para mudar de time.'), botaoLeve('Sortear', () => { times = montarTimes(jogadores, quantos); redesenhar(); })),
  ]);

  const desenho = () => tela({ jogo, sair, regras: () => mostrarRegras(jogo) }, {
    marca: jogadores.length + ' na roda', classe: 'preparar',
    corpo: [h('div', { class: 'capa', html: ARTE[jogo.id] }), titulo(jogo.nome),
      h('ol', { class: 'regras' }, jogo.regras.map((r) => h('li', {}, r))),
      jogo.times ? blocoDeTimes() : null,
      jogo.niveis ? h('div', { class: 'opcao' }, h('p', {}, 'Nível de cada um'),
        h('button', { type: 'button', class: 'roda', onclick: () => abrirNiveis(jogo, redesenhar) }, h('span', {}, resumoDosNiveis()), h('b', {}, 'Mudar'))) : null,
      jogo.opcoes().map((o) => escolha(o.rotulo, o.itens, config[o.id], (v) => { config[o.id] = v; }))],
    acoes: botao('Começar', () => {
      memoria.gravar(`config:${jogo.id}`, config);
      jogar(jogo, jogo.iniciar({ jogadores: [...jogadores], niveis: jogadores.map(nivelDe), config, times, sortear }));
    }),
  });
  redesenhar();
}

function mostrarRegras(jogo) {
  const extras = jogo.extras?.(jogadores.length) ?? [];
  folha('Como se joga', h('ol', { class: 'regras' }, jogo.regras.map((r) => h('li', {}, r))),
    extras.length ? h('h3', {}, 'Poderes') : null, extras.length ? h('ul', { class: 'regras' }, extras.map((x) => h('li', {}, x))) : null);
}

function mostrarCreditos() {
  folha('Os versículos',
    texto('O texto é da Biblica® Open Nova Bíblia Viva™, Copyright © 2007, 2010 Biblica, Inc., licença CC BY-SA 4.0. O original está de graça em www.biblica.com e open.bible.'),
    texto('Algumas frases do “Bíblia ou ditado?” vêm da Bíblia Livre, Copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles, licença CC BY 3.0 BR.'),
    texto('Quando o versículo aparece cortado, as reticências e as aspas foram ajustadas.'));
}

// ---------- jogar ----------

function jogar(jogo, estado) {
  segurarTela();
  const acoesFinais = () => [botao('Jogar de novo', () => { memoria.apagar('partida'); preparar(jogo); }), botaoLeve('Escolher outro jogo', () => { memoria.apagar('partida'); sair(); })];
  const ctx = {
    jogo, sair, sortear, arte: ARTE, acoesFinais,
    regras: () => mostrarRegras(jogo),
    muda(fn) { fn(estado); desenhar(); },
    telaFinal({ nomes, pontos, cores, extra }) {
      const venceram = lideres(pontos).map((i) => nomes[i]);
      return tela(ctx, {
        marca: 'Fim de jogo',
        corpo: [h('div', { class: 'arte-final', html: ARTE[jogo.id] }),
          titulo(venceram.length ? `${listar(venceram)} ${venceram.length > 1 ? 'empataram' : 'venceu'}!` : 'Ninguém pontuou!'),
          venceram.length ? null : texto('Isso também é um recorde.'), placar({ nomes, pontos, cores }), extra],
        acoes: acoesFinais(),
      });
    },
  };
  function desenhar() {
    // Uma contagem ou cronômetro que terminou depois de a pessoa sair não pode trazer o jogo de volta.
    if (!history.state?.dentro) return;
    if (estado.fase === 'fim' && jogo.id !== 'infiltrado') memoria.apagar('partida');
    else memoria.gravar('partida', { versao: VERSAO, jogo: jogo.id, estado });
    mostrar(jogo.ver(estado, ctx), jogo.id, `${jogo.id}:${jogo.chave(estado)}`);
  }
  desenhar();
}

// ---------- aparelho ----------

let trava = null;
async function segurarTela() {
  try { trava = await navigator.wakeLock?.request('screen'); } catch { trava = null; }
}
function soltarTela() { trava?.release?.().catch(() => {}); trava = null; }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && app.querySelector('.tela:not(.preparar)')) segurarTela();
});

// Com o teclado aberto, a tela encolhe para o botão continuar visível.
window.visualViewport?.addEventListener('resize', () => {
  const teclado = window.innerHeight - window.visualViewport.height > 120;
  document.documentElement.style.setProperty('--altura', teclado ? `${window.visualViewport.height}px` : '100dvh');
  if (teclado) window.scrollTo(0, 0);
});

document.addEventListener('pointerdown', prepararSom, { passive: true });
// No site publicado, guarda o jogo para abrir sem internet. No computador, evita ficar preso numa versão antiga.
if ('serviceWorker' in navigator) {
  if (location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  else navigator.serviceWorker.getRegistrations().then((todos) => todos.forEach((r) => r.unregister()));
}

history.replaceState(null, '');
inicio();
