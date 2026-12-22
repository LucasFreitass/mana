// Recortes de feltro: cada peça é a mesma forma duas vezes, a de baixo faz a sombra.
const peca = (cor, forma) =>
  `<g transform="translate(1.2 3)" fill="#000" stroke="none" opacity=".24">${forma}</g><g fill="${cor}">${forma}</g>`;
const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const r = (x, y, l, a, raio = 4) => `<rect x="${x}" y="${y}" width="${l}" height="${a}" rx="${raio}"/>`;
const d = (caminho) => `<path d="${caminho}"/>`;
const ponto = (caminho, cor = '#fff', largura = 2.4) =>
  `<path d="${caminho}" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round" stroke-dasharray="6 6"/>`;
const svg = (caixa, dentro) => `<svg viewBox="${caixa}" aria-hidden="true" focusable="false">${dentro}</svg>`;

const LA = '#FBF8F1';
const TINTA = '#2A2233';

const luva = (cor, punho, giro) => `<g transform="${giro}">
  ${peca(cor, r(0, -15, 34, 30, 13) + r(24, -14, 34, 12, 6) + r(12, -25, 12, 24, 6))}
  ${peca(punho, r(-13, -17, 17, 34, 4))}
  ${ponto('M-4.5 -11V12', '#fff', 2)}</g>`;

export const ARTE = {
  infiltrado: svg('0 0 160 130',
    peca(TINTA, r(56, 96, 10, 28, 5) + r(94, 96, 10, 28, 5))
    + peca(LA, c(44, 74, 22) + c(116, 74, 22) + c(58, 94, 21) + c(102, 94, 21) + c(80, 98, 22) + c(80, 70, 34) + c(56, 56, 19) + c(104, 56, 19))
    + peca('#77728A', d('M57 47 52 14 75 34ZM103 47 108 14 85 34Z') + d('M55 48Q80 30 105 48L99 72Q93 88 80 95 67 88 61 72Z'))
    + `<g fill="#4F4A63">${d('M60 40 57.5 24 69 34ZM100 40 102.5 24 91 34Z')}</g>`
    + `<g fill="#D9D5E2">${d('M80 62Q92 70 90 80 86 89 80 92 74 89 70 80 68 70 80 62Z')}</g>`
    + peca(LA, c(67, 35, 9) + c(80, 30, 11) + c(93, 35, 9))
    + `<g fill="#F6C443">${d('M64 55 77 60Q72 66 66 62ZM96 55 83 60Q88 66 94 62Z')}</g><g fill="${TINTA}">${c(71.5, 60, 2)}${c(88.5, 60, 2)}${d('M74 73H86Q85 80 80 81 75 80 74 73Z')}</g>`),

  escrito: svg('0 0 160 130',
    peca(LA, d('M34 24H126V106H34Z'))
    + peca('#8A4B2A', r(22, 14, 116, 16, 8) + r(22, 100, 116, 16, 8))
    + peca('#5E2F1A', r(14, 16, 12, 12, 5) + r(134, 16, 12, 12, 5) + r(14, 102, 12, 12, 5) + r(134, 102, 12, 12, 5))
    + ponto('M46 44H114M46 57H70M46 86H98', TINTA, 3)
    + peca('#C23B27', r(76, 50, 40, 25, 7))
    + `<path d="M91 59Q91 54.5 96 54.5T101 59Q101 62 96 64V65.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><g fill="#fff">${c(96, 70.5, 1.9)}</g>`),

  rodadas: svg('0 0 160 130',
    peca('#F6C443', d('M20 20H84Q92 20 92 28V60Q92 68 84 68H48L30 84V68H20Q12 68 12 60V28Q12 20 20 20Z'))
    + ponto('M26 36H78M26 50H62', TINTA, 3.5)
    + peca('#8CCBE0', d('M100 14H138Q146 14 146 22V50Q146 58 138 58H128L116 70V58H100Q92 58 92 50V22Q92 14 100 14Z'))
    + `<path d="M112 29 120 24V47" fill="none" stroke="${TINTA}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`
    + peca(LA, r(72, 88, 44, 34, 15) + r(72, 66, 10, 38, 5) + r(83.5, 60, 10, 44, 5) + r(95, 62, 10, 42, 5) + r(106, 69, 10, 36, 5) + `<rect x="55" y="88" width="30" height="11" rx="5.5" transform="rotate(32 70 94)"/>`)),

  galera: svg('0 0 160 130',
    peca('#F6C443', d('M54 58 47 20 65 34 80 10 95 34 113 20 106 58Z'))
    + peca('#D9582F', c(47, 19, 5) + c(80, 9, 5) + c(113, 19, 5))
    + ponto('M60 49H101', TINTA)
    + luva('#1F6B7A', LA, 'translate(18 112) rotate(-42)')
    + luva('#7A3E8C', LA, 'translate(142 112) rotate(42) scale(-1 1)')),

  canaa: svg('0 0 160 130',
    peca('#8A4B2A', `<rect x="4" y="18" width="152" height="11" rx="5.5" transform="rotate(-2 80 24)"/>`)
    + peca('#8FC25B', d('M80 40Q60 22 42 34 46 40 40 48 52 48 56 58 66 54 80 40Z') + d('M80 40Q98 20 118 32 114 38 121 46 108 46 104 56 92 52 80 40Z'))
    + peca('#7A3E8C', c(56, 60, 11) + c(72, 57, 11) + c(88, 57, 11) + c(104, 60, 11) + c(64, 75, 11) + c(80, 74, 11) + c(96, 75, 11) + c(72, 91, 11) + c(88, 91, 11) + c(80, 107, 11))
    + `<g fill="#A768BC">${c(69, 54, 3)}${c(85, 54, 3)}${c(61, 72, 3)}${c(77, 71, 3)}${c(69, 88, 3)}${c(77, 104, 3)}${c(101, 57, 3)}${c(93, 72, 3)}${c(85, 88, 3)}</g>`
    + ponto('M80 24V46', '#4B2613', 4)),

  ovelha: svg('0 0 120 100',
    peca(TINTA, r(38, 70, 8, 24, 4) + r(74, 70, 8, 24, 4))
    + peca(LA, c(34, 52, 17) + c(48, 38, 17) + c(68, 36, 18) + c(86, 50, 17) + c(76, 66, 17) + c(48, 68, 17) + c(60, 52, 24))
    + peca(TINTA, `<ellipse cx="96" cy="44" rx="13" ry="16" transform="rotate(-14 96 44)"/>` + `<ellipse cx="82" cy="36" rx="9" ry="5" transform="rotate(24 82 36)"/>`)
    + peca(LA, c(90, 28, 7) + c(99, 27, 6))
    + `<g fill="#fff">${c(100, 42, 2.6)}</g>`),
};

const CORES_DAS_LETRAS = ['#F6C443', '#F0A0B4', '#8CCBE0', '#8FC25B'];
const GIROS = [-5, 4, -3, 6];
/** O nome do app em letras de feltro. */
export const letreiro = (nome) => [...nome].map((letra, i) =>
  `<span style="--cor:${CORES_DAS_LETRAS[i % 4]};--giro:${GIROS[i % 4]}deg">${letra}</span>`).join('');
