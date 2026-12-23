import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { criarSorteio, entregaAVerdade, montarTimes, indices, semAcento, sortearPorNivel } = await import('../js/util.js');
const { ONDE } = await import('../js/dados/onde.js');
const { VERSICULOS } = await import('../js/dados/versiculos.js');
const { referencias, limpar } = await import('../ferramentas/versiculos.js');
const { PARES } = await import('../js/dados/infiltrado.js');
const { HISTORIAS } = await import('../js/dados/escrito.js');
const { VOTACOES } = await import('../js/dados/galera.js');
const { CARTAS, NIVEIS_DAS_CARTAS } = await import('../js/dados/cartas.js');
const { QUIZ, DITADOS, QUEM_SOU, PARADAS } = await import('../js/dados/canaa.js');
const infiltrado = await import('../js/jogos/infiltrado.js');
const escrito = await import('../js/jogos/escrito.js');
const rodadas = await import('../js/jogos/rodadas.js');
const galera = await import('../js/jogos/galera.js');
const canaa = await import('../js/jogos/canaa.js');

const memoria = () => { const m = new Map(); return { ler: (k) => m.get(k) ?? null, gravar: (k, v) => m.set(k, v) }; };
const turma = (n) => indices(n).map((i) => `P${i}`);
const VEZES = 300;
const contar = (lista) => lista.reduce((soma, x) => ({ ...soma, [x]: (soma[x] ?? 0) + 1 }), {});

test('conteúdo: sem repetição e bem formado', () => {
  const unicos = (lista) => assert.equal(new Set(lista).size, lista.length);
  unicos(CARTAS); unicos(HISTORIAS.map((x) => x.q)); unicos(VOTACOES.map((v) => v[0])); unicos(VOTACOES.map((v) => v[1]));
  unicos(DITADOS.map((x) => x[0])); unicos(QUEM_SOU.map((x) => x[0])); unicos(Object.values(QUIZ).flat().map((q) => q[0]));
  PARES.forEach((p) => { assert.equal(p.length, 4); assert.notEqual(p[1], p[2]); });
  Object.values(QUIZ).flat().forEach((q) => { assert.equal(q.length, 6); unicos(q); });
  HISTORIAS.forEach((x) => {
    assert.equal(x.q.split('______').length, 2, x.q);
    assert.equal(x.f.length, 3);
    assert.ok(entregaAVerdade(x.r, x));
    x.f.forEach((f) => assert.ok(!entregaAVerdade(f, x), `falso parece verdadeiro: ${f}`));
  });
});

test('versículos: toda resposta tem referência, e o texto dela está gravado', () => {
  const semTexto = referencias().filter((r) => !VERSICULOS[r]);
  assert.deepEqual(semTexto, ['Êxodo 7 a 12'], 'rode: npm run versiculos');
  assert.deepEqual(Object.keys(VERSICULOS).filter((r) => !referencias().includes(r)), []);
  Object.values(VERSICULOS).forEach((t) => {
    assert.doesNotMatch(t, /[[\]]|\s[,.;:]|\s{2}/);
    assert.equal((t.match(/“/g) ?? []).length, (t.match(/”/g) ?? []).length, t);
  });
  Object.values(QUIZ).flat().forEach((q) => assert.match(q[5], /\d/));
  QUEM_SOU.forEach(([nome, ...pistas]) => { assert.equal(pistas.length, 3); pistas.forEach((p) => assert.match(p[1], /\d+:\d+/, nome)); });
});

test('bíblia ou ditado: a frase verdadeira está mesmo no versículo mostrado', () => {
  for (const [frase, verdadeira, ref] of DITADOS) {
    const f = semAcento(frase).replace(/^nao (?=atirem)/, '');
    if (verdadeira) assert.ok(semAcento(VERSICULOS[ref]).includes(f), `${frase} (${ref})`);
    else assert.ok(!Object.values(VERSICULOS).some((t) => semAcento(t).includes(f)), frase);
  }
});

test('palavras e cartas: só a vida da igreja fica sem versículo', () => {
  const daIgreja = ['Culto de domingo', 'Culto de jovens', 'Coral', 'Retiro', 'Retiro da igreja', 'Escola dominical', 'Baterista da igreja', 'Cantina da igreja'];
  const nomes = new Set([...CARTAS, ...PARES.flatMap((p) => p.slice(1, 3))]);
  assert.deepEqual([...nomes].filter((n) => !ONDE[n]).sort(), daIgreja.sort());
  assert.deepEqual(Object.keys(ONDE).filter((n) => !nomes.has(n)), []);
});

test('limpeza do texto cortado', () => {
  assert.equal(limpar('e [o ] lançaram na cova ,'), '…e o lançaram na cova…');
  assert.equal(limpar('Ele disse: “Venham'), 'Ele disse: “Venham…”');
});

test('sorteio só repete depois de gastar o baralho', () => {
  const sortear = criarSorteio(memoria());
  const saiu = [...sortear('x', 10, 4), ...sortear('x', 10, 4), ...sortear('x', 10, 2)];
  assert.equal(new Set(saiu).size, 10);
  const virada = criarSorteio(memoria());
  virada('y', 5, 3);
  assert.equal(new Set(virada('y', 5, 4)).size, 4);
  assert.equal(virada('y', 5, 9).length, 5);
});

test('níveis: todo item tem um, e cada nível enche a maior partida', () => {
  const baralhos = [[PARES.map((p) => p[3]), 20], [NIVEIS_DAS_CARTAS, 30], [HISTORIAS.map((x) => x.nivel), 20]];
  for (const [niveis, minimo] of baralhos) {
    const quantos = contar(niveis);
    assert.deepEqual(Object.keys(quantos).sort(), ['dificil', 'facil', 'medio']);
    Object.entries(quantos).forEach(([nivel, n]) => assert.ok(n >= minimo, `${nivel}: ${n}`));
  }
});

test('níveis: o sorteio respeita o pedido, e um nível gasto não faz os outros repetirem', () => {
  const m = memoria();
  const sortear = criarSorteio(m);
  const baralho = ['facil', 'facil', 'facil', 'medio', 'medio', 'dificil'];
  const pedir = (...pedidos) => sortearPorNivel(sortear, 'x', baralho, pedidos, ['medio']);
  const [medio] = pedir('medio');
  const saiu = [...pedir('facil', 'facil'), ...pedir('facil')];
  assert.deepEqual([...saiu].sort(), [0, 1, 2]);
  assert.equal(new Set(pedir('facil', 'facil', 'facil')).size, 3);
  assert.deepEqual([medio, ...pedir('misto')].sort(), [3, 4]);
  for (let v = 0; v < VEZES; v++) { const leva = pedir('facil', 'misto', 'dificil', 'facil', 'misto'); assert.equal(new Set(leva).size, 5); }
});

test('níveis no infiltrado: vale o mais fácil da roda', () => {
  const casos = [[['dificil', 'medio', 'facil'], 'facil'], [['dificil', 'medio', 'misto'], 'medio'], [['dificil', 'dificil', 'dificil'], 'dificil'],
    [['dificil', 'misto', 'misto'], 'misto'], [['misto', 'misto', 'misto'], 'misto'], [undefined, 'misto']];
  casos.forEach(([niveis, certo]) => assert.equal(infiltrado.nivelDaRoda(niveis), certo));
  const sortear = criarSorteio(memoria());
  const nivelDoPar = (e) => PARES.find((p) => p.includes(e.grupo) && p.includes(e.parecida) && p[0] === e.tema)[3];
  const e = infiltrado.default.iniciar({ jogadores: turma(3), niveis: ['dificil', 'medio', 'facil'], config: { modo: 'parecida', poderes: 'sim' }, sortear });
  for (let v = 0; v < 40; v++) { assert.equal(nivelDoPar(e), 'facil'); infiltrado.novaRodada(e, sortear); }
});

test('níveis no tá escrito: a história segue o dono, que sempre vota, e a vez roda por igual', () => {
  for (let n = 3; n <= 14; n++) for (const modo of ['inventar', 'relampago']) for (const rodadas of ['4', '6', '10']) {
    const niveis = indices(n).map((i) => ['facil', 'medio', 'dificil'][i % 3]);
    const e = escrito.default.iniciar({ jogadores: turma(n), niveis, config: { modo, rodadas }, sortear: criarSorteio(memoria()) });
    assert.equal(new Set(e.fila).size, Number(rodadas));
    e.fila.forEach((h, r) => {
      assert.equal(HISTORIAS[h].nivel, niveis[e.donos[r]]);
      assert.ok(escrito.papeis(n, r, modo).votantes.includes(e.donos[r]));
    });
    const vezes = indices(n).map((i) => e.donos.filter((d) => d === i).length);
    assert.ok(Math.max(...vezes) - Math.min(...vezes) <= 1, `${n} pessoas, ${modo}, ${rodadas}: ${vezes}`);
  }
  const semNivel = escrito.default.iniciar({ jogadores: turma(4), niveis: turma(4).map(() => 'misto'), config: { modo: 'inventar', rodadas: '10' }, sortear: criarSorteio(memoria()) });
  assert.equal(semNivel.donos, null);
  assert.ok(semNivel.fila.every((h) => HISTORIAS[h].nivel !== 'facil')); // o misto continua com as histórias estranhas de sempre
});

test('níveis no três rodadas: o monte tem cartas de cada um, e quem mostra recebe as suas primeiro', () => {
  const jogadores = turma(3);
  const niveis = ['facil', 'medio', 'dificil'];
  for (let v = 0; v < 50; v++) {
    const e = rodadas.default.iniciar({ jogadores, niveis, times: montarTimes(jogadores), config: { cartas: '30', tempo: '45' }, sortear: criarSorteio(memoria()) });
    assert.deepEqual(contar(e.baralho.map((c) => NIVEIS_DAS_CARTAS[c])), { facil: 10, medio: 10, dificil: 10 });
    while (e.fase !== 'placar') {
      const meu = niveis[rodadas.quemMostra(e)];
      const restam = contar(e.monte.map((c) => NIVEIS_DAS_CARTAS[c]));
      rodadas.arrumarMonte(e);
      const ordem = { facil: ['facil', 'medio', 'dificil'], medio: ['medio', 'facil', 'dificil'], dificil: ['dificil', 'medio', 'facil'] }[meu];
      assert.deepEqual(e.monte.map((c) => NIVEIS_DAS_CARTAS[c]), ordem.flatMap((n) => indices(restam[n] ?? 0).map(() => n)));
      for (let k = 0; k < 4 && e.monte.length; k++) rodadas.acertar(e, (rodadas.quemMostra(e) + 1) % 3);
      rodadas.confirmarVez(e);
    }
  }
  const todosDificeis = rodadas.default.iniciar({ jogadores, niveis: jogadores.map(() => 'dificil'), times: montarTimes(jogadores), config: { cartas: '30', tempo: '45' }, sortear: criarSorteio(memoria()) });
  assert.equal(new Set(todosDificeis.baralho).size, 30);
});

test('times: todo mundo entra uma vez e a diferença é de no máximo 1', () => {
  for (let n = 3; n <= 14; n++) for (const k of [2, 3]) {
    const times = montarTimes(turma(n), k);
    assert.deepEqual(times.flatMap((t) => t.membros).sort((a, b) => a - b), indices(n));
    const tam = times.map((t) => t.membros.length);
    assert.ok(Math.max(...tam) - Math.min(...tam) <= 1);
  }
});

test('infiltrado: poderes, negação de Pedro e roubo da vitória', () => {
  const sortear = criarSorteio(memoria());
  for (let n = 3; n <= 14; n++) for (let v = 0; v < VEZES / 10; v++) {
    const e = infiltrado.default.iniciar({ jogadores: turma(n), config: { modo: 'parecida', poderes: 'sim' }, sortear });
    const donos = Object.values(e.poderes);
    assert.equal(donos.length, infiltrado.poderesPara(n).length);
    assert.equal(new Set(donos).size, donos.length);
    assert.notEqual(e.poderes.profeta, e.infiltrado);
    if (e.poderes.pedro != null) {
      infiltrado.julgar(e, e.poderes.pedro);
      assert.equal(e.fase, 'negou');
    }
    infiltrado.julgar(e, e.infiltrado);
    assert.equal(e.fase, e.poderes.profeta != null ? 'chance' : 'fim');
    assert.ok(e.pego);
  }
  const e = infiltrado.default.iniciar({ jogadores: turma(3), config: { modo: 'parecida', poderes: 'nao' }, sortear });
  infiltrado.julgar(e, (e.infiltrado + 1) % 3);
  assert.equal(e.venceu, 'infiltrado');
  assert.equal(e.pontos[e.infiltrado], 3);
});

test('tá escrito: quem escreve, quem vota e pontuação', () => {
  for (let n = 3; n <= 14; n++) for (let r = 0; r < 10; r++) {
    const { escribas, votantes } = escrito.papeis(n, r, 'inventar');
    assert.equal(new Set(escribas).size, escribas.length);
    assert.equal(escribas.length, n <= 4 ? n : 3);
    assert.ok(votantes.length >= 2);
  }
  const e = { jogadores: turma(3), pontos: [0, 0, 0], opcoes: [{ t: 'v', verdade: true }, { t: 'a', autor: 0 }, { t: 'b', autor: 1 }], votos: { 0: 1, 1: 0, 2: 1 } };
  escrito.apurar(e);
  assert.deepEqual(e.pontos, [1, 2, 0]); // voto em si mesmo não conta
  const davi = HISTORIAS[0];
  assert.ok(escrito.recusar('Fingiu que era DOIDO', davi, []));
  assert.ok(escrito.recusar('Pulou o muro!', davi, ['pulou o muro']));
  assert.equal(escrito.recusar('nunca mais voltou', davi, []), null);
});

test('três rodadas: toda carta é acertada nas três rodadas', () => {
  for (const n of [3, 4, 5, 8]) {
    const jogadores = turma(n);
    const e = rodadas.default.iniciar({ jogadores, niveis: jogadores.map(() => 'misto'), times: montarTimes(jogadores), config: { cartas: '12', tempo: '45' }, sortear: criarSorteio(memoria()) });
    const mostraram = new Set();
    let voltas = 0;
    while (e.fase !== 'fim' && voltas++ < 500) {
      const mostra = rodadas.quemMostra(e);
      mostraram.add(mostra);
      for (let k = 0; k < 2 && e.monte.length; k++) { rodadas.pular(e); rodadas.acertar(e, n === 3 ? (mostra + 1) % 3 : null); }
      if (voltas === 1) e.feitas[0].vale = false;
      rodadas.confirmarVez(e);
      if (e.fase === 'placar') { e.rodada += 1; e.monte = [...e.baralho]; }
    }
    assert.equal(e.pontos.reduce((a, b) => a + b), 36 * (n === 3 ? 2 : 1));
    assert.equal(mostraram.size, n);
  }
});

test('quem da galera: empate no voto secreto dá título para os dois', () => {
  const e = galera.default.iniciar({ jogadores: turma(4), config: { modo: 'secreto', rodadas: '6' }, sortear: criarSorteio(memoria()) });
  [0, 0, 1, 1].forEach((v) => galera.votoSecreto(e, v));
  assert.equal(e.fase, 'resultado');
  assert.deepEqual(e.vencedores, [0, 1]);
  assert.equal(e.titulos[1].length, 1);
});

test('canaã: partidas inteiras terminam, sem sair do mapa e com vezes iguais', () => {
  const vistos = new Set();
  let voltas = 0;
  for (let v = 0; v < VEZES; v++) {
    const n = 3 + (v % 9);
    const jogadores = turma(n);
    const sortear = criarSorteio(memoria());
    const e = canaa.default.iniciar({ jogadores, times: montarTimes(jogadores, v % 2 ? 2 : 3) });
    let jogadas = 0;
    while (e.fase !== 'fim') {
      assert.ok(jogadas++ < 2000);
      e.pragas.forEach((p, dono) => { if (dono !== e.vez && p.length && !e.pragaAtiva) canaa.jogarPraga(e, dono, 0); });
      const ritmo = ['passo', 'corrida', 'salto'].filter((r) => canaa.podeRitmo(e, r))[Math.floor(Math.random() * 2)];
      const trevas = e.pragaAtiva === 'trevas';
      canaa.criarDesafio(e, ritmo, sortear);
      vistos.add(e.desafio.tipo);
      if (trevas) assert.notEqual(e.desafio.tipo, 'mimica');
      if (n === 3) assert.ok(!['mimica', 'palavra'].includes(e.desafio.tipo));
      canaa.resolver(e, Math.random() < 0.6);
      assert.ok(e.pos.every((p) => p >= 0 && p < PARADAS.length));
      canaa.passarVez(e);
    }
    assert.equal(jogadas % e.times.length, 0);
    voltas += jogadas / e.times.length;
  }
  assert.equal(vistos.size, 6);
  const media = voltas / VEZES;
  assert.ok(media > 6 && media < 25, `média de voltas: ${media}`);
  console.log(`  média de voltas por partida: ${media.toFixed(1)}`);
});

test('sem internet: todo arquivo do jogo está na lista do sw.js', async () => {
  const { readdirSync, readFileSync, existsSync } = await import('node:fs');
  const raiz = new URL('../', import.meta.url);
  let lista;
  const falso = { addEventListener() {} };
  new Function('self', 'guardar', `${readFileSync(new URL('sw.js', raiz), 'utf8')}; guardar(ARQUIVOS);`)(falso, (a) => { lista = a; });
  const scripts = ['js', 'js/jogos', 'js/dados'].flatMap((p) => readdirSync(new URL(`${p}/`, raiz)).filter((f) => f.endsWith('.js')).map((f) => `${p}/${f}`));
  assert.deepEqual(scripts.filter((s) => !lista.includes(s)), []);
  lista.filter((a) => a !== './').forEach((a) => assert.ok(existsSync(new URL(a, raiz)), a));
});
