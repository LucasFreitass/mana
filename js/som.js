let audio;
let mudo = localStorage.getItem('mana:mudo') === '1';

export const estaMudo = () => mudo;
export function alternarSom() {
  mudo = !mudo;
  localStorage.setItem('mana:mudo', mudo ? '1' : '0');
  if (!mudo) som.certo();
  return mudo;
}

// O iPhone só libera áudio depois do primeiro toque na tela.
export function prepararSom() {
  const Contexto = window.AudioContext || window.webkitAudioContext;
  if (!Contexto) return;
  audio ??= new Contexto();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}

function nota(freq, quando, dura, tipo = 'triangle', volume = 0.22) {
  if (mudo || !audio) return;
  const t = audio.currentTime + quando;
  const osc = audio.createOscillator();
  const ganho = audio.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, t);
  ganho.gain.setValueAtTime(0.0001, t);
  ganho.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  osc.connect(ganho).connect(audio.destination);
  osc.start(t);
  osc.stop(t + dura + 0.02);
}

export const som = {
  tique: () => nota(720, 0, 0.07, 'square', 0.06),
  conta: () => nota(392, 0, 0.16),
  ja: () => { nota(784, 0, 0.35); nota(1175, 0.02, 0.35); },
  certo: () => { nota(587, 0, 0.12); nota(880, 0.09, 0.22); },
  errado: () => { nota(233, 0, 0.18, 'sawtooth', 0.1); nota(185, 0.14, 0.3, 'sawtooth', 0.1); },
  acabou: () => { [0, 0.18, 0.36].forEach((t) => nota(330, t, 0.15, 'square', 0.12)); },
  festa: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.11, 0.3)); },
};
