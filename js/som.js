/* Turbo GP 3D — Efeitos sonoros e música.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
/* ================= Som ================= */
let ac = null, mudo = !!salvo.mudo; const A = {};
$('bSom').textContent = mudo ? '🔇' : '🔊';
const GEARS = [0, 19, 30, 40, 50, 60, 69, 78, VMAX + 1];
function marchaDe(v) { for (let g = 1; g < GEARS.length; g++) if (v < GEARS[g] * 0.98) return g; return 8; }
function rpmDe(v, g) { return clamp(v / (GEARS[g] * 0.98), 0.22, 1); }
// V6 turbo de F1: ~4.000 rpm na marcha lenta até ~12.500 rpm no limite.
// Frequência de ignição de um V6 = rpm / 20 (6 cilindros, 4 tempos) → 200 a 625 Hz.
function rpmReal(rpm) { return 4000 + Math.pow(rpm, 1.1) * 8500; }
function freqMotor(rpm) { return rpmReal(rpm) / 20; }
function osc(type) { const o = ac.createOscillator(); o.type = type; o.start(); return o; }
function gain(v) { const g = ac.createGain(); g.gain.value = v; return g; }
function curvaDist(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); } return c; }
function loopNoise(type, f, q) {
  const src = ac.createBufferSource(); src.buffer = A.noise; src.loop = true;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = gain(0); src.connect(fl); fl.connect(g); g.connect(A.master); src.start(0, Math.random() * 1.5); return { g, f: fl };
}
const alvo = (param, v, tc = 0.06) => { if (isFinite(v)) param.setTargetAtTime(v, ac.currentTime, tc); };
function audioInit() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    A.master = gain(mudo ? 0 : 0.9); A.master.connect(comp); comp.connect(ac.destination);
    A.mus = gain(0); A.musF = ac.createBiquadFilter(); A.musF.type = 'lowpass'; A.musF.frequency.value = 4200; A.musF.connect(A.mus); A.mus.connect(A.master);
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; A.noise = buf;
    // motor de F1 (V6 turbo): síntese aditiva na frequência de ignição + meia ordem (aspereza),
    // grão de combustão, ressonância do escapamento e o assobio do turbo
    const re = new Float32Array(33), im = new Float32Array(33);
    for (let h = 1; h <= 32; h++) im[h] = (h === 1 ? 1 : h === 2 ? 0.8 : h === 3 ? 0.62 : 0.55 / Math.pow(h, 0.6)) * (h % 3 === 0 ? 1.3 : 1);
    A.onda = ac.createPeriodicWave(re, im);
    A.o1 = osc('sine'); A.o1.setPeriodicWave(A.onda);
    A.o2 = osc('sine'); A.o2.setPeriodicWave(A.onda); A.o2.detune.value = 11; // segundo banco de cilindros (batimento leve)
    A.o3 = osc('sawtooth'); // meia ordem: dá o "rasgado"
    const mix = gain(1), sh = ac.createWaveShaper(); sh.curve = curvaDist(4); sh.oversample = '4x';
    [[A.o1, 0.45], [A.o2, 0.32], [A.o3, 0.1]].forEach(([o, v]) => { const g = gain(v); o.connect(g); g.connect(mix); });
    const gs = ac.createBufferSource(); gs.buffer = A.noise; gs.loop = true;
    A.graoF = ac.createBiquadFilter(); A.graoF.type = 'bandpass'; A.graoF.Q.value = 2.5; A.graoG = gain(0.1);
    gs.connect(A.graoF); A.graoF.connect(A.graoG); A.graoG.connect(mix); gs.start();
    A.resF = ac.createBiquadFilter(); A.resF.type = 'peaking'; A.resF.frequency.value = 1800; A.resF.Q.value = 1.4; A.resF.gain.value = 7;
    A.engF = ac.createBiquadFilter(); A.engF.type = 'lowpass'; A.engF.frequency.value = 3000; A.engF.Q.value = 0.9;
    A.trem = gain(1); A.eng = gain(0);
    mix.connect(sh); sh.connect(A.resF); A.resF.connect(A.engF); A.engF.connect(A.trem); A.trem.connect(A.eng); A.eng.connect(A.master);
    A.lfo = osc('square'); A.lfoG = gain(0.1); A.lfo.connect(A.lfoG); A.lfoG.connect(A.trem.gain);
    A.turbo = osc('sine'); A.turboG = gain(0); A.turbo.connect(A.turboG); A.turboG.connect(A.master);
    // chuva e água nos pneus
    A.chuva = loopNoise('bandpass', 2600, 0.35);
    A.agua = loopNoise('highpass', 3200, 0.7);
    // pneu, brita, vento, torcida
    A.scr = loopNoise('bandpass', 2500, 7);
    A.rumb = loopNoise('lowpass', 320, 1);
    A.vento = loopNoise('highpass', 900, 0.5);
    A.torc = loopNoise('bandpass', 1100, 0.6);
    // zebra: trepidação grave
    A.zeb = osc('square'); const zf = ac.createBiquadFilter(); zf.type = 'lowpass'; zf.frequency.value = 220; A.zebG = gain(0);
    A.zeb.connect(zf); zf.connect(A.zebG); A.zebG.connect(A.master);
    // rival mais próximo (com efeito de passagem e lado esquerdo/direito)
    A.riv = osc('sine'); A.riv.setPeriodicWave(A.onda); A.riv2 = osc('sawtooth'); const rf = ac.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 1500;
    A.rivG = gain(0); A.riv.connect(rf); A.riv2.connect(rf); rf.connect(A.rivG);
    if (ac.createStereoPanner) { A.rivP = ac.createStereoPanner(); A.rivG.connect(A.rivP); A.rivP.connect(A.master); } else A.rivG.connect(A.master);
  } catch (e) { ac = null; }
  ligarFonte();
}
function nota(f, d, atraso = 0, tipo = 'triangle', vol = 0.16) {
  if (!ac || mudo) return; const t = ac.currentTime + atraso, o = ac.createOscillator(), g = ac.createGain();
  o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(A.master); o.start(t); o.stop(t + d + 0.02);
}
function beep(f, d) { nota(f, d, 0, 'square', 0.12); }
function rajada(dur, tipo, f, vol, atraso = 0) {
  if (!ac || mudo) return; const t = ac.currentTime + atraso, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = A.noise; fl.type = tipo; fl.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(A.master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
let ultimoRuido = 0;
function ruido() {
  if (!ac || mudo || performance.now() - ultimoRuido < 250) return; ultimoRuido = performance.now();
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
  g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(A.master); o.start(t); o.stop(t + 0.32);
  rajada(0.3, 'lowpass', 1400, 0.4); rajada(0.12, 'highpass', 3000, 0.12, 0.02);
}
function fanfarra() { [523, 659, 784].forEach((f, i) => nota(f, 0.2, i * 0.15)); nota(1047, 0.7, 0.45); nota(784, 0.7, 0.45, 'triangle', 0.08); }
// estalo do escapamento quando tira o pé em giro alto (combustível queimando no escape)
function pipoco(atraso) { rajada(0.025 + Math.random() * 0.02, 'lowpass', 600 + Math.random() * 700, 0.16 + Math.random() * 0.12, atraso); }
let marchaAnt = 1, torcidaExtra = 0, giroLargada = 0.22;
function somTick(dt) {
  if (!ac) return;
  alvo(A.master.gain, mudo ? 0 : 0.9 * (narrando ? 0.7 : 1), 0.12);
  const ativo = (state === 'corrida' || state === 'fim' || state === 'largada') && P && !cerimonia && !replay;
  alvo(A.chuva.g.gain, 0.13 * chuvaI, 0.4);
  if (!ativo) {
    for (const g of [A.eng.gain, A.scr.g.gain, A.rumb.g.gain, A.vento.g.gain, A.zebG.gain, A.rivG.gain, A.turboG.gain, A.agua.g.gain]) alvo(g, 0, 0.08);
    alvo(A.torc.g.gain, cerimonia || replay ? 0.1 + torcidaExtra : 0, 0.25); torcidaExtra = Math.max(0, torcidaExtra - dt * 0.03); // torcida no pódio
    return;
  }
  const v = P.v, g = marchaDe(v), corre = state === 'corrida';
  const acel = (corre || state === 'largada') && keys.up && !P.abandonou;
  let rpm;
  if (state === 'largada') { giroLargada += ((keys.up ? 0.85 : 0.24) - giroLargada) * Math.min(1, dt * (keys.up ? 5 : 3)); rpm = giroLargada; }
  else rpm = rpmDe(v, g);
  const f = freqMotor(rpm);
  if (corre && g !== marchaAnt) {
    const t = ac.currentTime;
    if (g > marchaAnt) {
      // troca rápida de F1: corte de ~40 ms, giro cai na hora e um estalo no escapamento
      A.eng.gain.cancelScheduledValues(t); A.eng.gain.setValueAtTime(0.025, t);
      for (const [o, m] of [[A.o1, 1], [A.o2, 1], [A.o3, 0.5]]) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(f * m, t + 0.04); }
      rajada(0.035, 'lowpass', 900, 0.22); rajada(0.03, 'bandpass', 2400, 0.08, 0.01);
    } else {
      // redução: "blip" de acelerador e pipocos
      for (const [o, m] of [[A.o1, 1], [A.o2, 1], [A.o3, 0.5]]) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(f * m * 1.12, t); }
      pipoco(0); pipoco(0.07); if (Math.random() < 0.6) pipoco(0.15);
    }
    marchaAnt = g;
  }
  alvo(A.o1.frequency, f, 0.025); alvo(A.o2.frequency, f, 0.025); alvo(A.o3.frequency, f * 0.5, 0.025); alvo(A.lfo.frequency, f * 0.5, 0.025);
  alvo(A.graoF.frequency, f * 3, 0.03); alvo(A.graoG.gain, acel ? 0.14 : 0.06, 0.05);
  alvo(A.resF.frequency, 1300 + rpm * 1800, 0.05);
  alvo(A.engF.frequency, acel ? 2400 + rpm * 5200 : 900 + rpm * 1700, 0.06);
  alvo(A.eng.gain, (acel ? 0.085 + rpm * 0.06 : 0.04 + rpm * 0.025) * (1 + 0.6 * tunelF), 0.05); // o túnel ecoa o motor
  alvo(A.turbo.frequency, 2800 + rpm * 4600, 0.2); alvo(A.turboG.gain, (acel ? 0.010 : 0.004) * rpm, 0.25);
  alvo(A.agua.g.gain, 0.09 * molhado * Math.min(1, v / 50), 0.15);
  if (!acel && rpm > 0.55 && v > 25 && Math.random() < 0.08) pipoco(0);
  const scr = corre && !P.fora ? clamp((P.grip - 0.85) * 3, 0, 1) * 0.22 + ((keys.down && v > 35) ? 0.12 : 0) : 0;
  alvo(A.scr.g.gain, scr, 0.05); alvo(A.scr.f.frequency, 2200 + Math.random() * 700, 0.02);
  alvo(A.rumb.g.gain, P.fora && v > 3 ? 0.28 * Math.min(1, v / 30) : 0, 0.05);
  const sIdx = Math.floor((((P.dist % L) + L) % L) / DS) % N;
  const zebra = Math.abs(P.d) > HW - 0.2 && Math.abs(P.d) < HW + 1.5 && curvaPerto[sIdx] && v > 5;
  alvo(A.zebG.gain, zebra ? 0.2 : 0, 0.03); alvo(A.zeb.frequency, 18 + v * 0.9, 0.03);
  alvo(A.vento.g.gain, 0.12 * Math.pow(v / VMAX, 2), 0.1);
  const s = ((P.dist % L) + L) % L, perto = s > 20 && s < 320;
  alvo(A.torc.g.gain, (perto ? 0.05 : 0) + torcidaExtra, 0.25); torcidaExtra = Math.max(0, torcidaExtra - dt * 0.06);
  let best = null, bd = 1e9;
  for (const c of carros) { if (c === P || c.abandonou) continue; const dd = Math.abs(c.dist - P.dist); if (dd < bd) { bd = dd; best = c; } }
  if (best && bd < 70) {
    const rr = state === 'largada' ? 0.24 : rpmDe(best.v, marchaDe(best.v));
    const rel = (P.v - best.v) * Math.sign(best.dist - P.dist), dop = 1 + clamp(rel / 80, -0.18, 0.18), fr = freqMotor(rr) * dop;
    alvo(A.riv.frequency, fr, 0.05); alvo(A.riv2.frequency, fr * 0.5, 0.05); alvo(A.rivG.gain, 0.07 * Math.pow(1 - bd / 70, 2), 0.08);
    if (A.rivP) alvo(A.rivP.pan, clamp(-(best.d - P.d) / 7, -1, 1), 0.08);
  } else alvo(A.rivG.gain, 0, 0.1);
}

/* ================= Música ================= */
// Trilhas originais em estilo 16 bits, tocadas nota a nota pelo próprio jogo.
const CH = { Am: [57, 60, 64, 45], F: [53, 57, 60, 41], C: [55, 60, 64, 48], G: [55, 59, 62, 43], E: [56, 59, 64, 40], Em: [55, 59, 64, 40], Dm: [57, 62, 65, 38] };
const MUSICAS = {
  corrida: {
    bpm: 150,
    acordes: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E', 'F', 'G', 'Em', 'Am', 'F', 'G', 'Am', 'E'],
    lead: [
      'A4 . . A4 C5 . E5 . D5 . C5 . B4 . C5 .', 'A4 . . . F4 . A4 . C5 . . . A4 . . .',
      'G4 . . G4 C5 . E5 . G5 . E5 . D5 . C5 .', 'D5 . . . B4 . G4 . B4 . D5 . G5 . . .',
      'E5 . . E5 D5 . C5 . D5 . E5 . A5 . . .', 'F5 . E5 . D5 . C5 . A4 . C5 . F5 . . .',
      'D5 . B4 . G4 . B4 . D5 . G5 . F5 . D5 .', 'E5 . . . G#4 . B4 . E5 . . . . . . .',
      'C5 . A4 . C5 . F5 . E5 . C5 . A4 . C5 .', 'D5 . B4 . D5 . G5 . F5 . D5 . B4 . D5 .',
      'E5 . B4 . E5 . G5 . B5 . . . G5 . E5 .', 'A5 . . . E5 . C5 . A4 . C5 . E5 . . .',
      'F5 . . F5 E5 . D5 . C5 . D5 . E5 . F5 .', 'G5 . . G5 F5 . E5 . D5 . E5 . F5 . G5 .',
      'A5 . . . . . G5 . E5 . . . C5 . D5 .', 'E5 . D5 . C5 . B4 . G#4 . B4 . E5 . . .'],
    baixo: 'x.o.x.o.x.o.x.ox', kick: 'x...x...x...x..x', caixa: '....x.......x...', chimbal: 'x.x.x.x.x.x.x.x.', arp: 1, vLead: 0.075, vArp: 0.028,
  },
  menu: {
    bpm: 112,
    acordes: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G'],
    lead: [
      'E5 . . . G5 . . . C6 . . . G5 . . .', 'A5 . . . E5 . . . C5 . . . E5 . . .',
      'F5 . . . A5 . . . C6 . . . A5 . G5 .', 'D5 . . . G5 . . . B5 . . . . . . .',
      'C5 . E5 . G5 . E5 . C6 . . . B5 . G5 .', 'A5 . . . G5 . E5 . C5 . . . D5 . E5 .',
      'F5 . A5 . D6 . A5 . F5 . . . G5 . A5 .', 'G5 . . . . . . . D5 . . . B4 . . .'],
    baixo: 'x.....x.x.....o.', kick: 'x.......x.......', caixa: '....x.......x...', chimbal: '..x...x...x...x.', arp: 2, vLead: 0.06, vArp: 0.022,
  },
};
const NOTA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiDe(t) { const m = /^([A-G])(#?)(\d)$/.exec(t); return m ? 12 * (+m[3] + 1) + NOTA[m[1]] + (m[2] ? 1 : 0) : 0; }
for (const s of Object.values(MUSICAS)) s.notas = s.lead.map(b => b.split(' ').map(midiDe));
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const seq = { musica: null, passo: 0, prox: 0, ritmo: 1, timer: 0 };
let musModo = salvo.musModo || 'trilha', musUltimo = salvo.musUltimo || 'trilha', musEl = null, musFonte = null, musNome = '';

function voz(t, midi, dur, tipo, vol) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = tipo; o.frequency.value = hz(midi);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setTargetAtTime(0.0001, t + dur * 0.55, dur * 0.22);
  o.connect(g); g.connect(A.musF); o.start(t); o.stop(t + dur + 0.15);
}
function percussao(t, tipo) {
  if (tipo === 'kick') {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(A.mus); o.start(t); o.stop(t + 0.18);
    return;
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), caixa = tipo === 'caixa', d = caixa ? 0.12 : 0.03;
  s.buffer = A.noise; f.type = 'highpass'; f.frequency.value = caixa ? 1400 : 7000;
  g.gain.setValueAtTime(caixa ? 0.16 : 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f); f.connect(g); g.connect(A.mus); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.02);
}
function tocarPasso(n, t) {
  const m = seq.musica, dur16 = 60 / (m.bpm * seq.ritmo) / 4, bar = Math.floor(n / 16) % m.acordes.length, st = n % 16, ac4 = CH[m.acordes[bar]];
  const notas = m.notas[bar % m.notas.length], nota = notas[st];
  if (nota) { let len = 1; while (len < 4 && st + len < 16 && !notas[st + len]) len++; voz(t, nota, dur16 * len * 0.95, 'square', m.vLead); voz(t, nota + 12, dur16 * len * 0.9, 'triangle', m.vLead * 0.5); }
  if (st % m.arp === 0) voz(t, ac4[[0, 1, 2, 1][(st / m.arp) % 4]] + 12, dur16 * 0.9, 'square', m.vArp);
  const b = m.baixo[st]; if (b !== '.') voz(t, ac4[3] + (b === 'o' ? 12 : 0), dur16 * 1.6, 'sawtooth', 0.09);
  if (m.kick[st] === 'x') percussao(t, 'kick');
  if (m.caixa[st] === 'x') percussao(t, 'caixa');
  if (m.chimbal[st] === 'x') percussao(t, 'chimbal');
}
function seqTick() {
  if (!ac || !seq.musica) return;
  if (seq.prox < ac.currentTime) seq.prox = ac.currentTime + 0.05;
  while (seq.prox < ac.currentTime + 0.15) { tocarPasso(seq.passo, seq.prox); seq.prox += 60 / (seq.musica.bpm * seq.ritmo) / 4; seq.passo++; }
}
function tocarTrilha(nome) {
  if (seq.musica === MUSICAS[nome]) return;
  seq.musica = MUSICAS[nome]; seq.passo = 0; seq.prox = ac.currentTime + 0.08;
  if (!seq.timer) seq.timer = setInterval(seqTick, 25);
}
function pararTrilha() { seq.musica = null; if (seq.timer) { clearInterval(seq.timer); seq.timer = 0; } }

function musicaTick() {
  if (!ac || !A.mus) return;
  const ultima = state === 'corrida' && lapIdx === LAPS - 1;
  const cena = state === 'menu' || state === 'fim' ? 'menu' : state === 'pausa' ? (estadoAntes === 'corrida' || estadoAntes === 'largada' ? 'corrida' : 'menu') : 'corrida';
  let vol = { menu: 0.55, corrida: 0.3 }[cena];
  if (state === 'pausa') vol = 0.15;
  if (state === 'fim' && fimT < 3) vol = 0;
  if (state === 'largada') vol = 0.18;
  if (musModo === 'trilha') {
    if (musEl && !musEl.paused) musEl.pause();
    tocarTrilha(cena); seq.ritmo = ultima ? 1.08 : 1;
  } else {
    pararTrilha();
    if (musModo === 'minha' && musEl && musEl.src) { if (musEl.paused) musEl.play().catch(() => {}); vol *= 1.3; }
    else { if (musEl && !musEl.paused) musEl.pause(); vol = 0; }
  }
  if (musModo === 'off') vol = 0;
  if (narrando) vol *= 0.4;
  alvo(A.mus.gain, vol, 0.3);
}

// música escolhida pela jogadora: fica guardada só neste aparelho (IndexedDB)
function bancoMusica(modo, valor) {
  return new Promise(res => {
    try {
      const rq = indexedDB.open('turbogp', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('musica');
      rq.onerror = () => res(null);
      rq.onsuccess = () => {
        const tx = rq.result.transaction('musica', modo === 'put' ? 'readwrite' : 'readonly'), st = tx.objectStore('musica');
        const r2 = modo === 'put' ? st.put(valor, 'arquivo') : st.get('arquivo');
        r2.onsuccess = () => res(r2.result || null); r2.onerror = () => res(null);
      };
    } catch (e) { res(null); }
  });
}
function usarArquivo(blob, nome) {
  if (!musEl) { musEl = new Audio(); musEl.loop = true; }
  if (musEl.src) URL.revokeObjectURL(musEl.src);
  musEl.src = URL.createObjectURL(blob); musNome = nome;
  if (ac && A.mus && !musFonte) { try { musFonte = ac.createMediaElementSource(musEl); musFonte.connect(A.mus); } catch (e) {} }
  atualizarMusicaUI();
}
function ligarFonte() { if (musEl && ac && A.mus && !musFonte) { try { musFonte = ac.createMediaElementSource(musEl); musFonte.connect(A.mus); } catch (e) {} } }
function definirMusica(m) {
  musModo = m; if (m !== 'off') musUltimo = m;
  salvo.musModo = musModo; salvo.musUltimo = musUltimo; salvar(); atualizarMusicaUI();
}
function atualizarMusicaUI() {
  for (const b of $('musChips').children) b.setAttribute('aria-pressed', b.dataset.m === musModo);
  $('musArq').hidden = musModo !== 'minha';
  $('musNome').textContent = musNome ? '🎵 ' + musNome : 'Nenhuma música escolhida ainda';
  $('bMus').setAttribute('aria-pressed', musModo !== 'off'); $('bMus').style.opacity = musModo === 'off' ? 0.45 : 1;
}

