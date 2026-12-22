// Junta todas as referências usadas no jogo e grava o texto delas em js/dados/versiculos.js.
// npm run versiculos            baixa as duas Bíblias do eBible.org para uma pasta temporária
// npm run versiculos -- PASTA   usa os arquivos poronbv_vpl.txt e porbr2018_vpl.txt que já estão na pasta
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DITADOS, EVENTOS, PRAGAS, QUEM_SOU, QUIZ } from '../js/dados/canaa.js';
import { HISTORIAS } from '../js/dados/escrito.js';
import { VOTACOES } from '../js/dados/galera.js';
import { ONDE } from '../js/dados/onde.js';
import { abrirBiblia } from './biblia.js';

export function referencias() {
  return [...new Set([
    ...Object.values(QUIZ).flat().map((q) => q[5]),
    ...DITADOS.map((d) => d[2]),
    ...QUEM_SOU.flatMap(([, ...pistas]) => pistas.map((p) => p[1])),
    ...HISTORIAS.map((x) => x.ref),
    ...VOTACOES.map((v) => v[2]),
    ...Object.values(ONDE),
    ...[...Object.values(EVENTOS), ...Object.values(PRAGAS)].map((x) => x.ref),
    'Mateus 26:72', // a negação de Pedro, no Infiltrado
  ])].filter(Boolean);
}

/** Tira as marcas da edição e fecha o que ficou aberto por causa do corte. */
export function limpar(trecho) {
  let t = trecho.replace(/\[([^\]]*?)\s*\]/g, '$1').replace(/’ ”/g, '’”').replace(/\s+([,.;:!?”])/g, '$1').replace(/\s+/g, ' ').trim();
  t = t.replace(/^[—–-]\s*/, '');
  if (/^\p{Ll}/u.test(t)) t = `…${t}`;
  if (!/[.!?…”’)]$/.test(t)) t = `${t.replace(/[\s,;:—–-]+$/, '')}…`;
  const abre = (t.match(/“/g) ?? []).length;
  const fecha = (t.match(/”/g) ?? []).length;
  if (abre > fecha) t += '”';
  if (fecha > abre) t = `“${t}`;
  return t;
}

async function baixar(edicao, pasta) {
  const resposta = await fetch(`https://ebible.org/Scriptures/${edicao}_vpl.zip`);
  if (!resposta.ok) throw new Error(`Não consegui baixar ${edicao}: ${resposta.status}`);
  writeFileSync(join(pasta, `${edicao}.zip`), Buffer.from(await resposta.arrayBuffer()));
  execFileSync('unzip', ['-qo', join(pasta, `${edicao}.zip`), `${edicao}_vpl.txt`, '-d', pasta]);
}

if (import.meta.main) {
  let pasta = process.argv[2];
  if (!pasta) {
    pasta = mkdtempSync(join(tmpdir(), 'mana-biblia-'));
    await Promise.all(['poronbv', 'porbr2018'].map((e) => baixar(e, pasta)));
  }
  const abrir = (edicao) => abrirBiblia(join(pasta, readdirSync(pasta).includes(edicao) ? edicao : '', `${edicao}_vpl.txt`));
  const viva = abrir('poronbv');
  const livre = abrir('porbr2018');
  const linhas = [];
  for (const ref of referencias().sort((a, b) => a.localeCompare(b, 'pt'))) {
    const achado = ref.endsWith(' BL') ? livre(ref.slice(0, -3)) : viva(ref);
    if (achado) linhas.push(`  ${JSON.stringify(ref)}: ${JSON.stringify(achado.split(' (...) ').map(limpar).join(' (…) '))},`);
  }
  writeFileSync(new URL('../js/dados/versiculos.js', import.meta.url), `// Gerado por "npm run versiculos". Não edite à mão.
// Texto: Biblica® Open Nova Bíblia Viva™, Copyright © 2007, 2010 Biblica, Inc. CC BY-SA 4.0. Original grátis em www.biblica.com e open.bible.
// Referências com "BL": Bíblia Livre, Copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles. CC BY 3.0 BR.
// Ajustes: reticências e aspas nos trechos cortados; colchetes da Bíblia Livre retirados.
export const VERSICULOS = {
${linhas.join('\n')}
};
`);
  console.log(`${linhas.length} versículos gravados.`);
}
