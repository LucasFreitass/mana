export const NOME_DO_APP = 'Maná';

export const CORES_DE_TIME = ['ambar', 'azul', 'rosa'];
export const NOMES_DE_TIME = ['Judá', 'Benjamim', 'Naftali'];

/** Níveis que cada pessoa pode escolher. "misto" é o padrão: a mistura de sempre. */
export const NIVEIS = [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil'], ['misto', 'Misto']];

export const aleatorio = (n) => Math.floor(Math.random() * n);

export function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = aleatorio(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const indices = (n) => Array.from({ length: n }, (_, i) => i);

export const semAcento = (t) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** Diz se o texto entrega a resposta verdadeira, usando os pedaços de palavra da história. */
export function entregaAVerdade(texto, historia) {
  const limpo = semAcento(texto);
  if (limpo === semAcento(historia.r)) return true;
  const palavras = limpo.split(' ');
  const tem = (pedaco) => {
    if (pedaco.startsWith('=')) return palavras.includes(pedaco.slice(1));
    if (pedaco.includes(' ')) return limpo.includes(pedaco);
    return palavras.some((p) => p.startsWith(pedaco));
  };
  return historia.k.some((grupo) => grupo.every(tem));
}

/**
 * Sorteia itens de um baralho sem repetir até acabar tudo. O que já saiu fica
 * guardado no aparelho, então as cartas não se repetem de um encontro para o outro.
 * Com `serve`, só entram no sorteio os itens que passam nesse teste.
 */
export function criarSorteio(memoria) {
  return function sortear(nome, tamanho, quantos = 1, serve = () => true) {
    const vistos = new Set((memoria.ler(nome) ?? []).filter((i) => i < tamanho));
    const cabem = indices(tamanho).filter(serve);
    const pedidos = Math.min(quantos, cabem.length);
    let livres = embaralhar(cabem.filter((i) => !vistos.has(i)));
    const saiu = livres.slice(0, pedidos);
    if (saiu.length < pedidos) {
      cabem.forEach((i) => vistos.delete(i));
      livres = embaralhar(cabem.filter((i) => !saiu.includes(i)));
      saiu.push(...livres.slice(0, pedidos - saiu.length));
    }
    saiu.forEach((i) => vistos.add(i));
    memoria.gravar(nome, [...vistos]);
    return saiu;
  };
}

/**
 * Sorteia um item para cada nível pedido, sem repetir item na mesma leva.
 * `baralho` é a lista com o nível de cada item. `mistura` diz de onde sai o "misto".
 */
export function sortearPorNivel(sortear, nome, baralho, pedidos, mistura) {
  const saiu = [];
  for (const pedido of pedidos) {
    const nivel = pedido === 'misto' ? mistura[aleatorio(mistura.length)] : pedido;
    saiu.push(...sortear(nome, baralho.length, 1, (i) => baralho[i] === nivel && !saiu.includes(i)));
  }
  return saiu;
}

/** Divide a turma em times. Com três pessoas, cada uma joga por si. */
export function montarTimes(jogadores, quantos = 2) {
  if (jogadores.length < 4) {
    return jogadores.map((nome, i) => ({ nome, cor: CORES_DE_TIME[i], membros: [i] }));
  }
  const times = indices(quantos).map((i) => ({ nome: NOMES_DE_TIME[i], cor: CORES_DE_TIME[i], membros: [] }));
  embaralhar(indices(jogadores.length)).forEach((j, i) => times[i % quantos].membros.push(j));
  return times;
}

export function listar(nomes) {
  if (nomes.length < 2) return nomes[0] ?? '';
  return `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;
}

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Quem tem a maior pontuação (pode ser mais de um). */
export function lideres(pontos) {
  const maior = Math.max(...pontos);
  return maior > 0 ? indices(pontos.length).filter((i) => pontos[i] === maior) : [];
}
