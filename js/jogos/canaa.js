import { CARTAS } from '../dados/cartas.js';
import { DITADOS, EVENTOS, PARADAS, PRAGAS, QUEM_SOU, QUIZ } from '../dados/canaa.js';
import { HISTORIAS } from '../dados/escrito.js';
import { ONDE } from '../dados/onde.js';
import { aleatorio, embaralhar, indices, listar, plural } from '../util.js';
import { som } from '../som.js';
import { abrirVersiculo, botao, botaoLeve, cronometro, h, nota, placar, segredo, tela, texto, titulo, versiculo } from '../ui.js';

const CANAA = PARADAS.length - 1;
const SINAI = PARADAS.findIndex((p) => p.nome === 'Sinai');

const RITMOS = {
  passo: { nome: 'Passo', casas: 1, nivel: 'facil' },
  corrida: { nome: 'Corrida', casas: 2, nivel: 'medio' },
  salto: { nome: 'Salto de fé', casas: 3, nivel: 'dificil' },
};

const TIPOS = {
  quiz: { nome: 'Pergunta', tempo: 30, regra: () => 'Uma pergunta, quatro respostas.', leitor: true },
  escrito: { nome: 'Tá Escrito?', tempo: 45, regra: (n) => `Uma história real com ${n + 1} finais. Só um está na Bíblia.`, leitor: true },
  ditado: { nome: 'Bíblia ou ditado?', tempo: 15, regra: (n) => (n > 1 ? `Acerte ${n} frases seguidas: está na Bíblia ou não?` : 'A frase está na Bíblia ou não?'), leitor: true },
  quemsou: { nome: 'Quem sou eu?', tempo: 45, regra: (n) => `${plural(4 - n, 'pista', 'pistas')} para descobrir o personagem.`, passa: true },
  mimica: { nome: 'Mímica', tempo: 60, regra: (n) => `${plural(n, 'carta', 'cartas')} em mímica para o seu time acertar.`, time: true },
  palavra: { nome: 'Uma palavra só', tempo: 60, regra: (n) => `${plural(n, 'carta', 'cartas')}. Diga uma única palavra por carta para o seu time acertar.`, time: true },
};

const time = (e) => e.times[e.vez];
const jogador = (e) => e.jogadores[time(e).membros[e.membro[e.vez] % time(e).membros.length]];
const nomeDoTime = (e, i) => (e.times[i].membros.length > 1 ? `Time ${e.times[i].nome}` : e.times[i].nome);

export const podeRitmo = (e, ritmo) => ritmo !== 'passo' || e.pos[e.vez] < SINAI;

export function tiposPossiveis(e) {
  return Object.keys(TIPOS).filter((t) => {
    if (TIPOS[t].time && time(e).membros.length < 2) return false;
    return !(t === 'mimica' && e.pragaAtiva === 'trevas'); // de olhos fechados não dá para ver mímica
  });
}

export function criarDesafio(e, ritmo, sortear) {
  const n = RITMOS[ritmo].casas;
  const possiveis = tiposPossiveis(e);
  const novos = possiveis.filter((t) => !e.recentes.includes(t));
  const tipo = embaralhar(novos.length ? novos : possiveis)[0];
  e.recentes = [tipo, ...e.recentes].slice(0, 2);
  const d = { tipo, ritmo, acertos: 0 };
  if (tipo === 'quiz') {
    const { nivel } = RITMOS[ritmo];
    Object.assign(d, { nivel, i: sortear(`quiz-${nivel}`, QUIZ[nivel].length)[0], ordem: embaralhar([0, 1, 2, 3]) });
  } else if (tipo === 'escrito') {
    // Um final verdadeiro (-1) e tantos falsos quantas casas estão em jogo.
    Object.assign(d, { i: sortear('escrito', HISTORIAS.length)[0], ordem: embaralhar([-1, ...embaralhar([0, 1, 2]).slice(0, n)]) });
  } else if (tipo === 'ditado') d.fila = sortear('ditado', DITADOS.length, n);
  else if (tipo === 'quemsou') d.i = sortear('quemsou', QUEM_SOU.length)[0];
  else Object.assign(d, { fila: sortear('cartas', CARTAS.length, n + 5), feitas: [] });
  e.desafio = d;
  e.fase = 'anuncio';
}

const segundos = (e) => TIPOS[e.desafio.tipo].tempo / (PRAGAS[e.pragaAtiva]?.metade ? 2 : 1);
const ligarRelogio = (e) => { e.fim = Date.now() + segundos(e) * 1000; };

/** Anda no mapa, aplica o que há na parada e entrega a praga do salto de fé. */
export function resolver(e, acertou, porTempo = false) {
  const { ritmo } = e.desafio;
  const de = e.pos[e.vez];
  const u = { time: e.vez, acertou, porTempo, de, evento: null, praga: null };
  const ganharPraga = () => {
    const id = Object.keys(PRAGAS)[aleatorio(Object.keys(PRAGAS).length)];
    e.pragas[e.vez].push(id);
    u.praga = id;
  };
  let para = de;
  if (acertou) {
    para = Math.min(CANAA, de + RITMOS[ritmo].casas);
    u.evento = PARADAS[para].evento ?? null;
    if (u.evento === 'elim') para += 1;
    if (u.evento === 'cades') para -= 1;
    if (u.evento === 'mana') e.mana[e.vez] += 1;
    if (ritmo === 'salto' || u.evento === 'praga') ganharPraga();
  } else if (ritmo === 'salto') para = Math.max(0, de - 1);
  e.pos[e.vez] = para;
  u.para = para;
  e.ultimo = u;
  e.pragaAtiva = null;
  e.fase = 'resultado';
  if (acertou) som.certo(); else if (!porTempo) som.errado();
}

/** Todo mundo joga a mesma quantidade de vezes: o fim só chega quando a volta fecha. */
export function passarVez(e) {
  e.membro[e.vez] += 1;
  e.vez += 1;
  e.fase = 'mapa';
  if (e.vez < e.times.length) return;
  e.vez = 0;
  e.volta += 1;
  if (e.pos.includes(CANAA)) e.fase = 'fim';
}

export function jogarPraga(e, dono, qual) {
  const [id] = e.pragas[dono].splice(qual, 1);
  if (PRAGAS[id].recuo) {
    e.pos[e.vez] = Math.max(0, e.pos[e.vez] - PRAGAS[id].recuo);
    e.gafanhotos = true;
  } else e.pragaAtiva = id;
}

// ---------- mapa ----------

const LINHA = 3;
const lugar = (i) => {
  const linha = Math.floor(i / LINHA);
  const coluna = linha % 2 ? LINHA - 1 - (i % LINHA) : i % LINHA;
  return [78 + coluna * 122, 500 - linha * 110];
};

/** A trilha vai e volta; nas pontas faz a curva por fora, para não cobrir os nomes. */
function trilha() {
  return PARADAS.map((_, i) => {
    const [x, y] = lugar(i);
    if (!i) return `M${x} ${y}`;
    const [xa, ya] = lugar(i - 1);
    if (ya === y) return `L${x} ${y}`;
    const fora = x > 200 ? x + 96 : x - 96;
    return `C${fora} ${ya} ${fora} ${y} ${x} ${y}`;
  }).join('');
}

// Recortes de feltro espalhados pelo caminho.
const recorte = (cor, d) => `<path d="${d}" transform="translate(1 3)" fill="#000" opacity=".22"/><path d="${d}" fill="${cor}"/>`;
const CENARIO = [
  recorte('#E0B25C', 'M8 482 36 436 64 482Z') + recorte('#F3D588', 'M44 482 64 450 84 482Z'),
  recorte('#5FB0D6', 'M284 478Q294 462 304 474 314 460 324 474 334 460 344 474 354 462 364 478Z'),
  recorte('#8A4B2A', 'M197 372 201 340H207L205 372Z') + recorte('#8FC25B', 'M204 344Q184 330 176 346 190 340 200 348 186 350 184 364 196 350 204 348 214 350 222 364 222 350 208 346 218 338 232 346 224 330 204 344Z'),
  recorte('#9C8FA8', 'M150 274 186 214 200 230 212 218 250 274Z') + '<path d="M186 214 200 230 194 240 186 232 178 240 174 234Z" fill="#fff" opacity=".85"/>',
  recorte('#5FB0D6', 'M160 40Q172 24 184 38 196 22 208 38 220 24 232 38 238 32 242 40L240 50H162Z'),
].join('');

function mapa(e) {
  const caminho = trilha();
  const paradas = PARADAS.map((p, i) => {
    const [x, y] = lugar(i);
    const fim = i === CANAA;
    const [rx, ry] = fim ? [40, 25] : [27, 17];
    return `<g transform="translate(${x} ${y})">
      <ellipse cx="1" cy="4" rx="${rx}" ry="${ry}" fill="#000" opacity=".25"/>
      <ellipse rx="${rx}" ry="${ry}" fill="${fim ? '#F6C443' : p.evento ? '#F0A0B4' : '#F3E3BC'}"/>
      ${p.selo ? `<text class="selo" y="4.5">${p.selo}</text>` : ''}
      <text class="parada" y="${fim ? 43 : 35}">${p.nome}</text></g>`;
  }).join('');
  const el = h('div', { class: 'mapa', role: 'img', 'aria-label': `Mapa. ${e.times.map((t, i) => `${t.nome} em ${PARADAS[e.pos[i]].nome}`).join('. ')}.`, html:
    `<svg viewBox="0 14 400 530" aria-hidden="true">${CENARIO}<path d="${caminho}" class="trilha"/><path d="${caminho}" class="trilha-costura"/>${paradas}</svg>` });
  const svg = el.firstChild;
  const desvio = (i) => (i - (e.times.length - 1) / 2) * 26;
  const ponto = (i, casa) => { const [x, y] = lugar(casa); return `translate(${x + desvio(i)}px, ${y - 4}px)`; };
  e.times.forEach((t, i) => {
    const tenda = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    tenda.setAttribute('class', `tenda ${t.cor} ${i === e.vez ? 'da-vez' : ''}`);
    tenda.innerHTML = '<path class="tenda-sombra" d="M-14 3 1-24 16 3Z"/><path class="tenda-pano" d="M-15 0 0-27 15 0Z"/><path class="tenda-porta" d="M-5 0 0-13 5 0Z"/>';
    tenda.style.transform = ponto(i, e.pos[i]);
    svg.append(tenda);
    if (e.ultimo?.time === i && !e.ultimo.mostrado && e.ultimo.de !== e.pos[i] && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tenda.animate([{ transform: ponto(i, e.ultimo.de) }, { transform: ponto(i, e.pos[i]) }], { duration: 800, delay: 250, fill: 'backwards', easing: 'cubic-bezier(.3,.9,.3,1)' });
    }
  });
  if (e.ultimo) e.ultimo.mostrado = true;
  return el;
}

// ---------- telas ----------

const avisoDePraga = (e) => (e.pragaAtiva
  ? h('p', { class: 'praga' }, h('strong', {}, `Praga: ${PRAGAS[e.pragaAtiva].nome}. `), PRAGAS[e.pragaAtiva].texto) : null);

const etiqueta = (e) => h('p', { class: `etiqueta ${time(e).cor}` }, nomeDoTime(e, e.vez));

function alternativas(itens, aoEscolher) {
  return h('div', { class: 'alternativas' }, itens.map(({ rotulo, certo }) =>
    h('button', { type: 'button', onclick: () => aoEscolher(certo) }, rotulo)));
}

const DESAFIOS = {
  quiz(e, ctx) {
    const { nivel, i, ordem } = e.desafio;
    const [pergunta, ...opcoes] = QUIZ[nivel][i]; // a última é a referência, que não entra no sorteio
    return { corpo: [titulo(pergunta, 'pergunta'), alternativas(ordem.map((o) => ({ rotulo: opcoes[o], certo: o === 0 })), (ok) => ctx.muda((s) => resolver(s, ok)))] };
  },

  escrito(e, ctx) {
    const { i, ordem } = e.desafio;
    const conto = HISTORIAS[i];
    const [antes, depois] = conto.q.split('______');
    return { corpo: [h('p', { class: 'historia' }, antes, h('span', { class: 'lacuna', role: 'img', 'aria-label': 'lacuna' }), depois),
      alternativas(ordem.map((o) => ({ rotulo: o < 0 ? conto.r : conto.f[o], certo: o < 0 })), (ok) => ctx.muda((s) => resolver(s, ok)))] };
  },

  ditado(e, ctx) {
    const { fila, acertos } = e.desafio;
    const [frase, verdadeira] = DITADOS[fila[acertos]];
    const responder = (disse) => ctx.muda((s) => {
      if (disse !== verdadeira) return resolver(s, false);
      s.desafio.acertos += 1;
      if (s.desafio.acertos === fila.length) return resolver(s, true);
      som.certo();
      ligarRelogio(s);
    });
    return {
      corpo: [fila.length > 1 ? nota(`Frase ${acertos + 1} de ${fila.length}`) : null, h('blockquote', { class: 'historia frase' }, `“${frase}”`)],
      acoes: h('div', { class: 'lado-a-lado' }, botao('Tá na Bíblia', () => responder(true)), botao('É ditado', () => responder(false))),
    };
  },

  quemsou(e, ctx) {
    const { i, ritmo } = e.desafio;
    const [resposta, ...pistas] = QUEM_SOU[i];
    return {
      corpo: [h('ol', { class: 'pistas' }, pistas.slice(0, 4 - RITMOS[ritmo].casas).map(([p]) => h('li', {}, p))),
        segredo({ convite: 'Só quem lê: segure para ver a resposta', conteudo: () => h('strong', { class: 'segredo-palavra' }, resposta) })],
      acoes: h('div', { class: 'lado-a-lado' }, botao('Acertou', () => ctx.muda((s) => resolver(s, true))), botao('Errou', () => ctx.muda((s) => resolver(s, false)))),
    };
  },

  mimica(e, ctx) {
    const { fila, acertos, ritmo } = e.desafio;
    const meta = RITMOS[ritmo].casas;
    return {
      corpo: [h('div', { class: 'carta' }, h('strong', {}, CARTAS[fila[0]])), nota(`${acertos} de ${plural(meta, 'carta', 'cartas')}`)],
      acoes: [botao('Acertou!', () => ctx.muda((s) => {
        s.desafio.acertos += 1;
        s.desafio.feitas.push(s.desafio.fila.shift());
        if (s.desafio.acertos === meta) resolver(s, true); else som.certo();
      }), { class: 'grande' }),
      botaoLeve('Pular', () => ctx.muda((s) => { s.desafio.fila.push(s.desafio.fila.shift()); }))],
    };
  },
};
DESAFIOS.palavra = DESAFIOS.mimica;

/** Depois do desafio: a resposta certa e o versículo dela. */
function explicacao(e) {
  const { tipo, nivel, ritmo, i, fila, acertos, feitas } = e.desafio;
  if (tipo === 'quiz') return [texto('Resposta: ', h('strong', {}, QUIZ[nivel][i][1])), versiculo(QUIZ[nivel][i][5])];
  if (tipo === 'escrito') return [texto('O final verdadeiro: ', h('strong', {}, HISTORIAS[i].r)), versiculo(HISTORIAS[i].ref)];
  if (tipo === 'quemsou') {
    const [resposta, ...pistas] = QUEM_SOU[i];
    const vistas = pistas.slice(0, 4 - RITMOS[ritmo].casas);
    return [texto('Era ', h('strong', {}, resposta), '.'), versiculo(vistas.at(-1)[1]),
      vistas.length > 1 ? h('ul', { class: 'onde' }, vistas.slice(0, -1).map(([pista, ref]) => h('li', {}, h('span', {}, pista), abrirVersiculo(ref)))) : null];
  }
  if (tipo === 'ditado') {
    const ultima = Math.min(acertos, fila.length - 1);
    const [frase, verdadeira, ref, comentario] = DITADOS[fila[ultima]];
    const antes = fila.slice(0, ultima).map((f) => DITADOS[f]);
    return [texto(h('strong', {}, `“${frase}” `), verdadeira ? 'Está na Bíblia.' : comentario), ref ? versiculo(ref) : null,
      antes.length ? h('ul', { class: 'onde' }, antes.map(([f, , r]) => h('li', {}, h('span', {}, f), r ? abrirVersiculo(r) : h('span', {}, 'ditado')))) : null];
  }
  const comRef = feitas.map((f) => CARTAS[f]);
  return comRef.length ? h('ul', { class: 'onde' }, comRef.map((nome) => h('li', {}, h('span', {}, nome), ONDE[nome] ? abrirVersiculo(ONDE[nome]) : null))) : null;
}

const FASES = {
  mapa(e, ctx) {
    const pragas = e.pragaAtiva ? [] : e.times.flatMap((t, dono) => (dono === e.vez ? [] : e.pragas[dono].map((id, qual) =>
      h('button', { type: 'button', class: `jogar-praga ${t.cor}`, onclick: () => ctx.muda((s) => { som.errado(); jogarPraga(s, dono, qual); }) },
        `${t.nome} joga ${PRAGAS[id].nome.toLowerCase()}`))));
    return tela(ctx, {
      marca: `Volta ${e.volta}`, classe: 'viagem',
      corpo: [h('div', { class: 'vez-de' }, etiqueta(e), h('p', {}, time(e).membros.length > 1 ? `${jogador(e)} joga` : 'é a sua vez',
        e.mana[e.vez] ? ` · ${e.mana[e.vez]} maná` : '')),
      mapa(e),
      e.gafanhotos ? h('p', { class: 'praga' }, h('strong', {}, 'Gafanhotos! '), 'Comeram a comida da viagem: volta 1 casa.') : avisoDePraga(e),
      pragas.length ? h('div', { class: 'pragas' }, pragas) : null],
      acoes: [nota(podeRitmo(e, 'passo') ? 'Quanto mais longe, mais difícil. No salto, quem erra volta 1.' : 'Do Sinai em diante só dá para correr ou saltar.'),
        h('div', { class: 'ritmos' }, Object.entries(RITMOS).map(([id, r]) =>
          botao(h('span', {}, h('b', {}, `+${r.casas}`), r.nome), () => ctx.muda((s) => { s.gafanhotos = false; criarDesafio(s, id, ctx.sortear); }), { disabled: !podeRitmo(e, id) })))],
    });
  },

  anuncio(e, ctx) {
    const { tipo, ritmo } = e.desafio;
    const t = TIPOS[tipo];
    let quem = `Só ${jogador(e)} olha a tela.`;
    if (t.leitor) quem = `Alguém lê em voz alta e ${jogador(e)} responde.`;
    if (t.passa) quem = `Passe o celular para outra pessoa ler as pistas. ${jogador(e)} responde.`;
    return tela(ctx, {
      marca: `${RITMOS[ritmo].nome}, +${RITMOS[ritmo].casas}`, classe: 'centro',
      corpo: [etiqueta(e), titulo(t.nome, 'gigante'), texto(t.regra(RITMOS[ritmo].casas)), texto(quem), avisoDePraga(e)],
      acoes: [botao(`Começar ${plural(segundos(e), 'segundo', 'segundos').replace('.', ',')}`, () => ctx.muda((s) => { s.fase = 'desafio'; ligarRelogio(s); })),
        e.mana[e.vez] ? botaoLeve('Usar 1 maná e trocar o desafio', () => ctx.muda((s) => { s.mana[s.vez] -= 1; criarDesafio(s, ritmo, ctx.sortear); })) : null],
    });
  },

  desafio(e, ctx) {
    const { corpo, acoes } = DESAFIOS[e.desafio.tipo](e, ctx);
    return tela(ctx, {
      marca: TIPOS[e.desafio.tipo].nome,
      corpo: [cronometro({ fim: e.fim, segundos: segundos(e), aoAcabar: () => ctx.muda((s) => resolver(s, false, true)) }), avisoDePraga(e), ...corpo],
      acoes,
    });
  },

  resultado(e, ctx) {
    const u = e.ultimo;
    const proximo = (e.vez + 1) % e.times.length;
    const fechou = proximo === 0 && e.pos.includes(CANAA);
    const chegou = u.para === CANAA;
    let manchete = 'Não foi dessa vez';
    if (u.porTempo) manchete = 'O tempo acabou!';
    if (u.acertou) manchete = chegou ? 'Terra à vista!' : 'Acertou!';
    return tela(ctx, {
      marca: nomeDoTime(e, u.time), classe: 'centro',
      corpo: [titulo(manchete), explicacao(e),
        h('p', { class: 'andou' }, u.de === u.para ? `Ficou em: ${PARADAS[u.para].nome}` : `${PARADAS[u.de].nome} → ${PARADAS[u.para].nome}`),
        u.evento ? texto(EVENTOS[u.evento].texto, ' ', abrirVersiculo(EVENTOS[u.evento].ref)) : null,
        u.praga ? h('p', { class: 'praga' }, h('strong', {}, `Praga na mão: ${PRAGAS[u.praga].nome}. `), 'Jogue na vez de outro, lá no mapa. ', abrirVersiculo(PRAGAS[u.praga].ref)) : null,
        chegou && !fechou && proximo !== 0 ? nota('Quem ainda não jogou nesta volta tem a última chance.') : null],
      acoes: botao(fechou ? 'Ver o final' : `Vez de ${nomeDoTime(e, proximo).replace('Time ', '')}`, () => ctx.muda((s) => { passarVez(s); if (s.fase === 'fim') som.festa(); })),
    });
  },

  fim(e, ctx) {
    const chegaram = indices(e.times.length).filter((i) => e.pos[i] === CANAA).map((i) => e.times[i].nome);
    return tela(ctx, {
      marca: 'Fim da viagem',
      corpo: [h('div', { class: 'arte-final', html: ctx.arte.canaa }),
        titulo(`${listar(chegaram)} ${chegaram.length > 1 ? 'chegaram' : 'chegou'} em Canaã!`),
        chegaram.length > 1 ? texto('Na mesma volta. A festa é de todos.') : null,
        placar({ nomes: e.times.map((t) => t.nome), pontos: e.pos, cores: e.times.map((t) => t.cor) }), nota('Casas andadas desde o Egito.')],
      acoes: ctx.acoesFinais(),
    });
  },
};

export default {
  id: 'canaa',
  nome: 'Rumo a Canaã',
  chamada: 'Do Egito à terra prometida, um desafio por parada',
  regras: [
    'Na sua vez, escolha: passo (1 casa, fácil), corrida (2, médio) ou salto de fé (3, difícil).',
    'O desafio é sorteado: pergunta, mímica, quem sou eu e outros. Acertou, andou. Errou o salto, volta 1.',
    'Acertar um salto dá uma praga para jogar nos outros. Quem chegar primeiro em Canaã vence.',
  ],
  times: true,
  opcoes: () => [],
  iniciar({ jogadores, times }) {
    const zeros = () => times.map(() => 0);
    return { jogadores, times, fase: 'mapa', vez: 0, volta: 1, pos: zeros(), mana: zeros(), membro: zeros(), pragas: times.map(() => []), pragaAtiva: null, recentes: [], desafio: null, ultimo: null };
  },
  chave: (e) => `${e.fase}${e.vez}${e.volta}${e.desafio?.tipo}${e.desafio?.acertos}`,
  ver: (e, ctx) => FASES[e.fase](e, ctx),
};
