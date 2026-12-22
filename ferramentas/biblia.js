// Lê uma Bíblia no formato VPL do eBible.org ("GEN 1:1 No princípio...") e busca referências em português.
import { readFileSync } from 'node:fs';

const LIVROS = {
  Gênesis: 'GEN', Êxodo: 'EXO', Levítico: 'LEV', Números: 'NUM', Deuteronômio: 'DEU', Josué: 'JOS', Juízes: 'JDG', Rute: 'RUT',
  '1 Samuel': '1SA', '2 Samuel': '2SA', '1 Reis': '1KI', '2 Reis': '2KI', '1 Crônicas': '1CH', '2 Crônicas': '2CH', Esdras: 'EZR',
  Neemias: 'NEH', Ester: 'EST', Jó: 'JOB', Salmos: 'PSA', Provérbios: 'PRO', Eclesiastes: 'ECC', Cânticos: 'SOL', Isaías: 'ISA',
  Jeremias: 'JER', Lamentações: 'LAM', Ezequiel: 'EZE', Daniel: 'DAN', Oseias: 'HOS', Joel: 'JOE', Amós: 'AMO', Obadias: 'OBA',
  Jonas: 'JON', Miqueias: 'MIC', Naum: 'NAH', Habacuque: 'HAB', Sofonias: 'ZEP', Ageu: 'HAG', Zacarias: 'ZEC', Malaquias: 'MAL',
  Mateus: 'MAT', Marcos: 'MAR', Lucas: 'LUK', João: 'JOH', Atos: 'ACT', Romanos: 'ROM', '1 Coríntios': '1CO', '2 Coríntios': '2CO',
  Gálatas: 'GAL', Efésios: 'EPH', Filipenses: 'PHI', Colossenses: 'COL', '1 Tessalonicenses': '1TH', '2 Tessalonicenses': '2TH',
  '1 Timóteo': '1TI', '2 Timóteo': '2TI', Tito: 'TIT', Filemom: 'PHM', Hebreus: 'HEB', Tiago: 'JAM', '1 Pedro': '1PE', '2 Pedro': '2PE',
  '1 João': '1JO', '2 João': '2JO', '3 João': '3JO', Judas: 'JUD', Apocalipse: 'REV',
};

export function abrirBiblia(arquivo) {
  const versos = new Map();
  for (const linha of readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = linha.match(/^(\w{3}) (\d+):(\d+) (.+)$/);
    if (m) versos.set(`${m[1]} ${m[2]}:${m[3]}`, m[4].replace(/\s+/g, ' ').trim());
  }
  if (!versos.has('GEN 1:1')) throw new Error(`Não achei versículos em ${arquivo}`);

  /** "1 Samuel 10:1; 16:13" → texto; versículos salteados são ligados por reticências. */
  return function buscar(ref) {
    const m = ref.match(/^((?:\d )?[^\d]+) (\d+:.+)$/);
    if (!m) return null; // capítulos inteiros, como "Êxodo 7 a 12"
    if (!LIVROS[m[1]]) throw new Error(`Livro desconhecido em "${ref}"`);
    const trechos = m[2].split(';').flatMap((parte) => {
      const [capitulo, lista] = parte.trim().split(':');
      return lista.split(',').map((faixa) => {
        const [de, ate = de] = faixa.trim().split('-').map(Number);
        return Array.from({ length: ate - de + 1 }, (_, i) => {
          const verso = versos.get(`${LIVROS[m[1]]} ${capitulo}:${de + i}`);
          if (!verso) throw new Error(`Versículo não encontrado: ${ref}`);
          return verso;
        }).join(' ');
      });
    });
    return trechos.join(' (...) ');
  };
}
