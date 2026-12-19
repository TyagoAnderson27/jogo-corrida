/* Turbo GP 3D — Narrador: voz em português que comenta a corrida (usa a voz do próprio aparelho).
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
const fala = window.speechSynthesis || null;
let narradorOn = salvo.narrador !== false, narrando = false, falaAtual = null, vozPt = null, ultimaFala = 0, prioAtual = 0;
const ORD = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo'];
const FRASES = {
  grid: ['Pilotos alinhados no grid de {pista}!', 'Tudo pronto em {pista}. Atenção para a largada!', 'Bem-vindos a {pista}! Vai começar!'],
  largada: ['E é dada a largada!', 'Apagaram as luzes! Valendo!', 'Largaram!'],
  ultrapassou: ['Que ultrapassagem! Agora em {ord} lugar!', 'Passou! Subiu para {ord}!', 'Ultrapassagem linda! {ord} lugar!', '{quem} ganha mais uma posição!', 'Por dentro! Agora é {ord}!'],
  lider: ['{quem} assume a liderança!', 'Pulou para a ponta! Liderança para {quem}!', 'É a nova liderança da corrida!'],
  perdeu: ['Perdeu uma posição. Agora em {ord}.', 'Ultrapassagem sofrida! Caiu para {ord}.', 'Cuidado! Perdeu a posição.'],
  ultima: ['Última volta!', 'Abriu a última volta! É agora ou nunca!', 'Sino tocando! Última volta!'],
  recorde: ['Volta mais rápida!', 'Que volta! Novo recorde!', 'Voando baixo! Melhor volta!'],
  chuva: ['Começou a chover! Cuidado nas curvas!', 'Chuva na pista! Atenção, pilotos!', 'Olha a chuva chegando! A pista vai ficar escorregadia!'],
  parou: ['A chuva parou! A pista vai secando aos poucos.', 'Parou de chover! Hora de acelerar de novo!'],
  tunel: ['Entrando no túnel!', 'Lá vai pelo túnel, a toda velocidade!', 'Escuridão no túnel, e o motor ecoa!'],
  box: ['Vai para os boxes!', 'Parada nos boxes! Troca de pneus!', 'Chamado para o box!'],
  pneu: ['Os pneus estão no fim!', 'Pneus gastos! Hora de parar?', 'Está escorregando muito, os pneus acabaram!'],
  drs: ['Asa aberta! DRS ligado!', 'Abriu o DRS, vai tentar passar!'],
  safety: ['Safety car na pista! Ninguém ultrapassa!', 'Bandeira amarela! Entra o safety car!'],
  relargada: ['Relargada! Valendo de novo!', 'Saiu o safety car! Relargada!'],
  batidaRival: ['Batida! Um carro ficou no muro!', 'Acidente na pista! Carro parado no muro!'],
  peca: ['Perdeu uma peça! O box conserta!', 'Voou um pedaço do carro!', 'O carro está machucado! Hora de ir para o box!'],
  abandonoRival: ['Abandono! Um carro está fora da corrida!', 'Quebrou! Um piloto abandona a prova!', 'Fim de prova para um dos rivais!'],
  abandonoEu: ['Que pena! O carro quebrou! Na próxima vai dar certo!', 'O carro não aguentou! Levanta a cabeça, tem mais corrida!'],
  batida: ['Ih, encostou no muro!', 'Toque forte!', 'Opa! Bateu!'],
  vitoria: ['Vitória! Que pilotagem em {pista}!', 'Vitória! {quem} vence em {pista}!', 'Que corrida! Vitória de {quem}!', 'Bandeirada! E a vitória é de {quem}!'],
  podio: ['Bandeirada! {quem} termina em {ord} e sobe no pódio!', 'Pódio garantido! {ord} lugar em {pista}!'],
  fim: ['Bandeirada! {quem} termina em {ord} lugar.', 'Fim de corrida! {ord} lugar. Bora de novo?'],
};
// Nota de qualidade da voz: as "naturais" (neurais) soam como gente; as antigas soam robóticas.
function notaVoz(v) {
  let n = /^pt[-_]BR/i.test(v.lang) ? 10 : 0;
  if (/natural|neural|online|premium|enhanced|aprimorad/i.test(v.name)) n += 6;
  if (/google/i.test(v.name)) n += 4;
  if (/francisca|antonio|thalita|luciana|felipe/i.test(v.name)) n += 2;
  if (!v.localService) n += 1;
  return n;
}
let vozesPt = [];
function escolherVoz() {
  if (!fala) return;
  vozesPt = fala.getVoices().filter(v => /^pt/i.test(v.lang)).sort((a, b) => notaVoz(b) - notaVoz(a));
  vozPt = vozesPt.find(v => v.name === salvo.voz) || vozesPt[0] || null;
  if (typeof listarVozes === 'function') listarVozes();
}
if (fala) { escolherVoz(); fala.addEventListener && fala.addEventListener('voiceschanged', escolherVoz); }
// nome curto para o menu: "Microsoft Francisca Online (Natural) - Portuguese (Brazil)" → "Francisca (natural)"
function nomeVoz(v) {
  let n = v.name.replace(/microsoft|google|apple|- ?portuguese.*|\(brazil\)|português do brasil|online|\(natural\)/gi, '').replace(/\s+/g, ' ').trim() || 'Google';
  if (/google/i.test(v.name)) n = 'Google' + (n !== 'Google' && n ? ' ' + n : '');
  if (notaVoz(v) >= 16) n += ' (natural)';
  if (!/^pt[-_]BR/i.test(v.lang)) n += ' (Portugal)';
  return n;
}
// tom de cada momento: animado nas ultrapassagens e na vitória, mais calmo nos comentários
const TOM = { largada: [1.18, 1.12], ultrapassou: [1.2, 1.12], lider: [1.2, 1.15], vitoria: [1.12, 1.15], ultima: [1.15, 1.1],
  recorde: [1.18, 1.1], chuva: [1.12, 1.05], podio: [1.1, 1.08], perdeu: [1.05, 0.95], parou: [1.02, 1.0], batida: [1.15, 1.05], grid: [1.05, 1.0], fim: [1.02, 1.0], tunel: [1.12, 1.05], safety: [1.15, 1.08], relargada: [1.2, 1.12], batidaRival: [1.18, 1.08], drs: [1.15, 1.08] };

// prioridade: 3 = importante (largada, vitória), 2 = ultrapassagem/chuva, 1 = comentário (batida, perdeu posição)
function narrar(tipo, dados = {}, prio = 2) {
  if (!narradorOn || mudo) return;
  const minha = usarMinhaVoz();
  if (minha ? !vozGravada[tipo] : !fala) return;
  const agora = performance.now();
  if (narrando) { if (prio < prioAtual || (prio === prioAtual && prio < 3)) return; pararFalaAtual(); }
  else if (prio < 3 && agora - ultimaFala < (prio === 1 ? 5000 : 1500)) return;
  if (minha) { tocarGravacao(tipo, prio, agora); return; }
  let lista = FRASES[tipo]; if (!lista) return;
  const quem = cfg.nome;
  if (!quem) lista = lista.filter(f => !f.includes('{quem}')); // sem nome, evita frases como "vitória de você"
  const t = lista[Math.floor(Math.random() * lista.length)]
    .replace('{quem}', quem).replace('{ord}', ORD[dados.pos] || '').replace('{pista}', PISTA ? PISTA.nome : '');
  const u = new SpeechSynthesisUtterance(t.charAt(0).toUpperCase() + t.slice(1));
  u.lang = vozPt ? vozPt.lang : 'pt-BR'; if (vozPt) u.voice = vozPt;
  const [rate, pitch] = TOM[tipo] || [1.1, 1.05], natural = vozPt && notaVoz(vozPt) >= 16;
  // vozes naturais já têm emoção: mexer pouco; as robóticas ganham mais velocidade e tom
  u.rate = natural ? 1 + (rate - 1) * 0.6 : rate; u.pitch = natural ? 1 + (pitch - 1) * 0.5 : pitch; u.volume = 1;
  u.onend = u.onerror = () => { if (falaAtual !== u) return; narrando = false; prioAtual = 0; ultimaFala = performance.now(); };
  falaAtual = u; narrando = true; prioAtual = prio; ultimaFala = agora;
  fala.speak(u);
}
function pararFalaAtual() {
  falaAtual = null; if (fala) fala.cancel();
  if (fonteVoz) { try { fonteVoz.onended = null; fonteVoz.stop(); } catch (e) {} fonteVoz = null; }
}
function calarNarrador() { pararFalaAtual(); narrando = false; prioAtual = 0; }

/* ================= Minha voz: falas gravadas pelo microfone ================= */
// Ficam guardadas só no aparelho (IndexedDB), junto com a música escolhida.
const FALAS_GRAVAR = [
  ['grid', 'Antes da largada', 'Pilotos alinhados! Atenção para a largada!'],
  ['largada', 'Largada', 'E é dada a largada!'],
  ['ultrapassou', 'Ultrapassagem', 'Que ultrapassagem! Ganhou mais uma posição!'],
  ['lider', 'Pegou a liderança', 'Assumiu a liderança! Está na frente!'],
  ['perdeu', 'Perdeu posição', 'Ih, perdeu uma posição! Vai buscar!'],
  ['batida', 'Batida', 'Opa! Bateu!'],
  ['recorde', 'Volta mais rápida', 'Volta mais rápida! Que pilotagem!'],
  ['chuva', 'Começou a chover', 'Começou a chover! Cuidado nas curvas!'],
  ['parou', 'Parou de chover', 'A chuva parou! Pode acelerar!'],
  ['ultima', 'Última volta', 'Última volta! É agora ou nunca!'],
  ['tunel', 'Túnel (Mônaco)', 'Entrando no túnel!'],
  ['box', 'Boxes', 'Parada nos boxes!'],
  ['peca', 'Perdeu uma peça', 'Voou um pedaço do carro! Vai para o box!'],
  ['abandonoRival', 'Rival abandonou', 'Um rival quebrou! Está fora da corrida!'],
  ['abandonoEu', 'O carro quebrou', 'Que pena, quebrou! Bora tentar de novo!'],
  ['safety', 'Safety car', 'Safety car na pista!'],
  ['relargada', 'Relargada', 'Relargada! Valendo!'],
  ['vitoria', 'Vitória', 'Vitória! Que corrida!'],
  ['podio', 'Pódio', 'Subiu no pódio! Muito bem!'],
  ['fim', 'Chegada (fora do pódio)', 'Bandeirada! Bora de novo?'],
];
const vozGravada = {}, vozBuf = {};
let fonteVoz = null;
const usarMinhaVoz = () => salvo.voz === '__minha';
function bancoVoz(modo, tipo, valor) {
  return new Promise(res => {
    try {
      const rq = indexedDB.open('turbogp', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('musica');
      rq.onerror = () => res(null);
      rq.onsuccess = () => {
        const tx = rq.result.transaction('musica', modo === 'get' ? 'readonly' : 'readwrite'), st = tx.objectStore('musica'), k = 'voz:' + tipo;
        const r2 = modo === 'put' ? st.put(valor, k) : modo === 'del' ? st.delete(k) : st.get(k);
        r2.onsuccess = () => res(r2.result || null); r2.onerror = () => res(null);
      };
    } catch (e) { res(null); }
  });
}
Promise.all(FALAS_GRAVAR.map(([t]) => bancoVoz('get', t).then(b => { if (b) vozGravada[t] = b; }))).then(() => { if (typeof listarVozes === 'function') listarVozes(); });

// Decodifica a gravação, corta o silêncio do começo e do fim e acerta o volume.
async function prepararGravacao(tipo) {
  if (vozBuf[tipo]) return vozBuf[tipo];
  audioInit(); if (!ac || !vozGravada[tipo]) return null;
  const buf = await ac.decodeAudioData(await vozGravada[tipo].arrayBuffer());
  const d = buf.getChannelData(0); let pico = 0, a = 0, b = d.length - 1;
  for (let i = 0; i < d.length; i++) pico = Math.max(pico, Math.abs(d[i]));
  const lim = Math.max(0.015, pico * 0.08);
  while (a < b && Math.abs(d[a]) < lim) a++; while (b > a && Math.abs(d[b]) < lim) b--;
  const ini = Math.max(0, a / buf.sampleRate - 0.06), fim = Math.min(buf.duration, b / buf.sampleRate + 0.15);
  return (vozBuf[tipo] = { buf, ini, dur: Math.max(0.2, fim - ini), ganho: Math.min(4, 0.85 / Math.max(pico, 0.05)) });
}
// Toca com um leve efeito de transmissão de TV (corta graves e realça a voz).
async function tocarGravacao(tipo, prio, agora) {
  narrando = true; prioAtual = prio; ultimaFala = agora;
  let v; try { v = await prepararGravacao(tipo); } catch (e) { v = null; }
  if (!v || !narrando) { narrando = false; prioAtual = 0; return; }
  pararFalaAtual();
  const src = ac.createBufferSource(); src.buffer = v.buf;
  const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140;
  const pk = ac.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2600; pk.Q.value = 0.8; pk.gain.value = 4;
  const g = ac.createGain(); g.gain.value = v.ganho * 1.6;
  src.connect(hp); hp.connect(pk); pk.connect(g); g.connect(A.master);
  src.onended = () => { if (fonteVoz !== src) return; fonteVoz = null; narrando = false; prioAtual = 0; ultimaFala = performance.now(); };
  fonteVoz = src; src.start(0, v.ini, v.dur);
}

// ---------- tela de gravação ----------
let gravador = null, gravandoTipo = null, gravTimer = 0;
function montarTelaGravar() {
  const lista = $('gravLista'); lista.innerHTML = '';
  for (const [tipo, titulo, sugestao] of FALAS_GRAVAR) {
    const tem = !!vozGravada[tipo], linha = document.createElement('div'); linha.className = 'fala-linha' + (tem ? ' ok' : '');
    linha.innerHTML = `<div class="fala-txt"><b>${tem ? '✅ ' : ''}${esc(titulo)}</b><small>Ex.: “${esc(sugestao)}”</small></div>
      <button type="button" class="fg" aria-label="Gravar ${esc(titulo)}">${gravandoTipo === tipo ? '■ Parar' : '● Gravar'}</button>
      <button type="button" class="fo" aria-label="Ouvir ${esc(titulo)}" ${tem ? '' : 'disabled'}>▶</button>
      <button type="button" class="fx" aria-label="Apagar ${esc(titulo)}" ${tem ? '' : 'disabled'}>🗑</button>`;
    if (gravandoTipo === tipo) linha.classList.add('gravando');
    linha.querySelector('.fg').onclick = () => gravandoTipo === tipo ? pararGravacao() : comecarGravacao(tipo);
    linha.querySelector('.fo').onclick = () => { calarNarrador(); tocarGravacao(tipo, 3, performance.now()); };
    linha.querySelector('.fx').onclick = () => { delete vozGravada[tipo]; delete vozBuf[tipo]; bancoVoz('del', tipo); montarTelaGravar(); listarVozes(); };
    lista.appendChild(linha);
  }
  const n = Object.keys(vozGravada).length;
  $('gravConta').textContent = `${n} de ${FALAS_GRAVAR.length} falas gravadas` + (n && n < FALAS_GRAVAR.length ? ' · nas que faltam o narrador fica quieto' : '');
}
async function comecarGravacao(tipo) {
  if (gravador) pararGravacao();
  calarNarrador(); $('gravMsg').textContent = '';
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { $('gravMsg').textContent = 'Não consegui usar o microfone. Toque em "Permitir" quando o navegador perguntar (ou libere o microfone nas configurações do site).'; return; }
  const partes = []; gravador = new MediaRecorder(stream); gravandoTipo = tipo;
  gravador.ondataavailable = e => { if (e.data.size) partes.push(e.data); };
  gravador.onstop = () => {
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(partes, { type: gravador.mimeType || 'audio/webm' });
    gravador = null; gravandoTipo = null; clearTimeout(gravTimer);
    if (blob.size > 800) {
      vozGravada[tipo] = blob; delete vozBuf[tipo]; bancoVoz('put', tipo, blob);
      if (!usarMinhaVoz()) { salvo.voz = '__minha'; salvar(); }
      listarVozes(); montarTelaGravar(); tocarGravacao(tipo, 3, performance.now());
    } else montarTelaGravar();
  };
  gravador.start(); montarTelaGravar();
  gravTimer = setTimeout(pararGravacao, 6000); // no máximo 6 segundos por fala
}
function pararGravacao() { clearTimeout(gravTimer); if (gravador && gravador.state !== 'inactive') gravador.stop(); }
function abrirGravar() { audioInit(); $('menu').hidden = true; $('gravar').hidden = false; montarTelaGravar(); }
function fecharGravar() { pararGravacao(); calarNarrador(); $('gravar').hidden = true; $('menu').hidden = false; listarVozes(); }
