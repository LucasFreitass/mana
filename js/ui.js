import { som } from './som.js';
import { VERSICULOS } from './dados/versiculos.js';
import { indices } from './util.js';

export function h(tag, props, ...filhos) {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props ?? {})) {
    if (valor == null || valor === false) continue;
    if (chave === 'class') el.className = valor;
    else if (chave === 'html') el.innerHTML = valor;
    else if (chave.startsWith('on')) el.addEventListener(chave.slice(2), valor);
    else if (chave in el && typeof valor !== 'string') el[chave] = valor;
    else el.setAttribute(chave, valor === true ? '' : valor);
  }
  el.append(...filhos.flat(Infinity).filter((f) => f != null && f !== false));
  return el;
}

export const botao = (texto, onclick, props = {}) =>
  h('button', { type: 'button', ...props, class: `botao ${props.class ?? ''}`, onclick }, texto);

export const botaoLeve = (texto, onclick, props = {}) =>
  h('button', { type: 'button', ...props, class: 'leve', onclick }, texto);

export const titulo = (texto, classe = '') => h('h1', { class: `titulo ${classe}`, tabindex: '-1' }, texto);
export const texto = (...t) => h('p', { class: 'texto' }, ...t);
export const nota = (...t) => h('p', { class: 'nota' }, ...t);

/** Tela padrão: barra de cima, miolo e ações embaixo, ao alcance do polegar. */
export function tela(ctx, { marca, corpo, acoes = [], classe = '' }) {
  return h('main', { class: `tela ${classe}` },
    h('header', { class: 'barra' },
      h('button', { type: 'button', class: 'redondo', 'aria-label': 'Voltar ao início', onclick: ctx.sair, html: ICONES.casa }),
      h('p', { class: 'marca' }, marca ?? ctx.jogo.nome),
      h('button', { type: 'button', class: 'redondo', 'aria-label': 'Como se joga', onclick: ctx.regras }, '?')),
    h('div', { class: 'corpo' }, ...[corpo].flat()),
    h('footer', { class: 'acoes' }, ...[acoes].flat()));
}

/** Cartão secreto: só mostra enquanto o dedo está em cima. */
export function segredo({ conteudo, convite = 'Segure para ver', aoVer }) {
  let visto = false;
  const carta = h('button', { type: 'button', class: 'segredo' },
    h('span', { class: 'segredo-capa' }, h('span', { class: 'segredo-olho', html: ICONES.olho }), convite),
    h('span', { class: 'segredo-dentro', 'aria-live': 'polite' }));
  const dentro = carta.lastChild;
  const abrir = (e) => {
    e.preventDefault();
    if (carta.classList.contains('aberto')) return;
    if (e.pointerId != null) carta.setPointerCapture?.(e.pointerId);
    dentro.replaceChildren(...[conteudo()].flat());
    carta.classList.add('aberto');
    if (!visto) { visto = true; aoVer?.(); }
  };
  const fechar = () => { carta.classList.remove('aberto'); dentro.replaceChildren(); };
  carta.addEventListener('pointerdown', abrir);
  ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((ev) => carta.addEventListener(ev, fechar));
  carta.addEventListener('contextmenu', (e) => e.preventDefault());
  carta.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') abrir(e); });
  carta.addEventListener('keyup', fechar);
  return carta;
}

/** Barra de tempo. Para sozinha quando sai da tela. */
export function cronometro({ fim, segundos, aoAcabar }) {
  const numero = h('span', { class: 'tempo-numero' });
  const barra = h('span', { class: 'tempo-barra' }, h('span'));
  const el = h('div', { class: 'tempo', role: 'timer' }, numero, barra);
  let anterior = null;
  let entrou = false;
  const passo = () => {
    if (el.isConnected) entrou = true;
    else if (entrou) return clearInterval(relogio);
    const falta = Math.max(0, fim - Date.now());
    const s = Math.ceil(falta / 1000);
    barra.firstChild.style.transform = `scaleX(${Math.min(1, falta / (segundos * 1000))})`;
    if (s !== anterior) {
      numero.textContent = s;
      el.classList.toggle('apertado', s <= 10);
      if (entrou && s <= 5 && s > 0) som.tique();
      anterior = s;
    }
    if (entrou && falta === 0) { clearInterval(relogio); som.acabou(); aoAcabar(); }
  };
  const relogio = setInterval(passo, 100);
  passo();
  return el;
}

/** Contagem "1, 2, 3, já!" em tela cheia. */
export function contagem(palavraFinal) {
  return new Promise((pronto) => {
    const capa = h('div', { class: 'contagem', role: 'status' });
    const passos = ['1', '2', '3', palavraFinal];
    const bater = (i) => {
      if (i === passos.length) { capa.remove(); return pronto(); }
      const ultimo = i === passos.length - 1;
      capa.replaceChildren(h('span', { class: `contagem-numero ${ultimo ? 'final' : ''}` }, passos[i]));
      if (ultimo) som.ja(); else som.conta();
      setTimeout(bater, ultimo ? 1500 : 750, i + 1);
    };
    document.body.append(capa);
    bater(0);
  });
}

/** Grade com os nomes da turma. */
export function escolherPessoa({ nomes, quem = indices(nomes.length), marcados = [], aoEscolher }) {
  return h('div', { class: 'pessoas' }, quem.map((i) =>
    h('button', {
      type: 'button', class: 'pessoa', 'aria-pressed': String(marcados.includes(i)), onclick: () => aoEscolher(i),
    }, nomes[i])));
}

/** Placar do maior para o menor. */
export function placar({ nomes, pontos, ganhos, cores }) {
  const ordem = indices(nomes.length).sort((a, b) => pontos[b] - pontos[a]);
  return h('ol', { class: 'placar' }, ordem.map((i) =>
    h('li', { class: pontos[i] === pontos[ordem[0]] && pontos[i] > 0 ? 'lider' : '' },
      cores && h('span', { class: `bandeira ${cores[i]}` }),
      h('span', { class: 'placar-nome' }, nomes[i]),
      ganhos?.[i] ? h('span', { class: 'placar-ganho' }, `+${ganhos[i]}`) : null,
      h('span', { class: 'placar-pontos' }, String(pontos[i])))));
}

export function folha(tituloDaFolha, ...conteudo) {
  const dialogo = h('dialog', { class: 'folha', 'aria-label': tituloDaFolha },
    h('div', { class: 'folha-topo' }, h('h2', {}, tituloDaFolha),
      h('button', { type: 'button', class: 'redondo', 'aria-label': 'Fechar', onclick: () => dialogo.close(), html: ICONES.x })),
    h('div', { class: 'folha-corpo' }, ...conteudo));
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  dialogo.showModal();
  return dialogo;
}

/** O versículo escrito, com a referência embaixo. Sem texto (capítulos inteiros), mostra só a referência. */
export function versiculo(ref) {
  const nome = nomeDaRef(ref);
  if (!VERSICULOS[ref]) return h('p', { class: 'versiculo' }, h('cite', {}, nome));
  return h('blockquote', { class: 'versiculo' }, h('p', {}, VERSICULOS[ref]), h('cite', {}, nome));
}

const nomeDaRef = (ref) => ref.replace(/ BL$/, '');

/** Botão que abre o versículo. */
export const abrirVersiculo = (ref, rotulo = nomeDaRef(ref)) =>
  h('button', { type: 'button', class: 'ref', onclick: () => folha(nomeDaRef(ref), h('blockquote', { class: 'versiculo' }, h('p', {}, VERSICULOS[ref]))) }, rotulo);

const traco = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICONES = {
  casa: traco('<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/>'),
  x: traco('<path d="M6 6l12 12M18 6 6 18"/>'),
  olho: traco('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'),
  som: traco('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.8a7.5 7.5 0 0 1 0 10.4"/>'),
  mudo: traco('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM16 9.5l5 5M21 9.5l-5 5"/>'),
};
