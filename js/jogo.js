/* Turbo GP 3D — Regras, campeonato, telas, controles e laço principal.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
/* ================= Regras da corrida ================= */
const toque = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
function salvar() { localStorage.setItem('turbogp3d', JSON.stringify({ ...salvo, nome: cfg.nome, num: cfg.num, cor: cfg.cor, cor2: cfg.cor2, desenho: cfg.desenho, emojis: cfg.emojis, piloto: cfg.piloto, dif: cfg.dif, voltas: cfg.voltas, clima: cfg.clima, cam: camModo, pista: PI_ATUAL })); }
function batida() { shake = 1; ruido(); if (state === 'corrida' && P.v > 15) narrar('batida', {}, 1); if (toque && navigator.vibrate) navigator.vibrate(50); }
function aviso(t) { const a = $('aviso'); a.textContent = t; a.classList.remove('mostra'); void a.offsetWidth; a.classList.add('mostra'); }
function acenderLuzes(n) { [...$('luzes').children].forEach((el, i) => el.classList.toggle('on', i < n)); gantryLuzes.forEach((m, i) => m.emissiveIntensity = i < n ? 4 : 0); }

function update(dt) {
  shake = Math.max(0, shake - dt * 2.5);
  if (state === 'pausa' || state === 'menu') return;
  if (replay) { fimT += dt; replayUpdate(dt); return; }
  if (cerimonia) { fimT += dt; podioUpdate(dt); return; }
  if (state === 'largada') {
    luzT += dt; const on = Math.min(5, Math.floor(luzT / 0.8));
    if (on > luzOn) { luzOn = on; acenderLuzes(on); beep(440, 0.2); }
    if (luzT >= 4 + luzHold) {
      acenderLuzes(0); state = 'corrida'; raceTime = 0; lapStart = 0; beep(880, 0.5); torcidaExtra = 0.22; aviso('VAI! 🏁'); narrar('largada', {}, 3);
      setTimeout(() => { $('luzes').hidden = true; }, 900);
    }
    return;
  }
  const corre = state === 'corrida';
  if (corre) raceTime += dt;
  playerUpdate(dt, corre);
  for (const c of carros) if (c !== P) aiUpdate(c, dt);
  colisoes();
  if (corre) { estrategiaUpdate(dt); fantasmaGravar(dt); danosUpdate(); }
  if (corre || (state === 'fim' && fimT < 1.3)) replayGravar(dt);
  if (corre && !tunelNarrado && dentroTunel(P.dist)) { tunelNarrado = true; narrar('tunel', {}, 2); }
  if (state === 'corrida') {
    const k = Math.floor(progresso(P) / L);
    if (k > lapIdx) {
      lapIdx = k;
      if (k >= 1) {
        const lt = raceTime - lapStart; lapStart = raceTime; fantasmaVolta(lt);
        const rec = recAtual(), recorde = lt < (rec.volta || Infinity);
        if (recorde) { rec.volta = lt; salvar(); }
        if (lt < bestRace) bestRace = lt;
        if (k >= LAPS) terminar();
        else {
          aviso(recorde && k > 1 ? 'VOLTA RECORDE! ⭐' : k === LAPS - 1 ? 'ÚLTIMA VOLTA!' : `VOLTA ${k + 1}`);
          if (k === LAPS - 1) narrar('ultima', {}, 3); else if (recorde && k > 1) narrar('recorde');
        }
      }
    }
  }
  if (state === 'fim') { fimT += dt; if (fimT > 1.3 && !replay && !cerimonia && $('fim').hidden) iniciarReplay(); }
}
function terminar() {
  state = 'fim'; fimT = 0; repFim = repRelogio; encerrarSafetyCar(); $('boxEsc').hidden = true; P.drs = false;
  // quem abandonou fica no fim da lista
  const lista = carros.map(c => ({ nome: c.nome, p: progresso(c), eu: c === P, c, fora: c.abandonou && progresso(c) < LAPS * L })).sort((a, b) => a.fora - b.fora || b.p - a.p);
  const abandono = lista.some(l => l.eu && l.fora);
  const pos = lista.findIndex(l => l.eu) + 1;
  const rec = recAtual(), recPos = !abandono && pos < (rec.pos || 99); if (recPos) rec.pos = pos; salvar();
  resultado = { lista, pos, tempo: raceTime, recPos, melhor: bestRace, abandono, recVolta: isFinite(bestRace) && bestRace <= (rec.volta || Infinity) };
  if (modoCamp && salvo.camp) resultado.camp = pontuarCamp(lista);
  if (abandono) return;
  aviso(pos === 1 ? 'VITÓRIA! 🏆' : 'BANDEIRADA! 🏁');
  narrar(pos === 1 ? 'vitoria' : pos <= 3 ? 'podio' : 'fim', { pos }, 3);
  torcidaExtra = 0.3; if (pos <= 3) fanfarra(); else { nota(660, 0.15); nota(880, 0.3, 0.16); }
}
function mostrarFim() {
  const r = resultado, top = r.lista.slice(0, 3);
  const deg = (i, cls) => top[i] ? `<div class="degrau ${cls}${top[i].eu ? ' eu' : ''}"><div class="nm">${esc(top[i].nome)}</div><div class="blk">${i + 1}</div></div>` : '';
  $('podio').innerHTML = deg(1, 'p2') + deg(0, 'p1') + deg(2, 'p3');
  const frase = r.abandono ? 'O carro quebrou! Acontece até com os melhores. Bora de novo? 💪' : r.pos === 1 ? 'Você venceu! 🏆' : r.pos <= 3 ? 'Você subiu no pódio! 🎉' : 'Boa corrida! Bora de novo?';
  $('meu').innerHTML = `${frase}<br><b>${r.abandono ? 'Abandonou' : r.pos + 'º lugar'}</b><br>Tempo total ${fmt(r.tempo, 2)} · Melhor volta ${fmt(r.melhor, 2)}` +
    (r.recVolta ? '<br><span class="novo">NOVO RECORDE DE VOLTA</span>' : '') + (r.recPos && !r.recVolta ? '<br><span class="novo">MELHOR RESULTADO</span>' : '');
  $('tabela').innerHTML = r.lista.map((l, i) => `<div class="${l.eu ? 'eu' : ''}">${l.fora ? '🛠️' : i + 1 + 'º'} ${esc(l.nome)}${l.fora ? ' (abandonou)' : ''}</div>`).join('');
  $('tFim').textContent = r.abandono ? 'Fim de prova! 🛠️' : 'Bandeirada! 🏁'; $('subFim').hidden = true; $('tabela').style.columns = '';
  $('bDeNovo').textContent = 'CORRER DE NOVO'; $('bMenu').textContent = 'Trocar carro';
  if (r.camp) telaCamp(r);
  $('fim').hidden = false; $('ctl').hidden = true; $('bDeNovo').focus();
}

let hudCache = {}, posAnt = 8, tunelNarrado = false;
function mostrarPosicao(pos) {
  const el = $('posGrande'); $('posNum').textContent = 'P' + pos;
  el.querySelector('small').textContent = pos === 1 ? '★ LIDERANDO!' : '▲ ULTRAPASSOU';
  el.classList.toggle('p1', pos === 1); el.classList.remove('mostra'); void el.offsetWidth; el.classList.add('mostra');
}
function setTxt(id, t) { if (hudCache[id] !== t) { hudCache[id] = t; $(id).textContent = t; } }
function atualizarHud() {
  if (state === 'menu') return;
  const pp = progresso(P); let pos = 1; for (const c of carros) if (c !== P && progresso(c) > pp) pos++;
  setTxt('hPos', 'P' + pos); setTxt('hVolta', String(clamp(lapIdx + 1, 1, LAPS)));
  setTxt('hTempo', fmt(state === 'corrida' ? raceTime : (resultado ? resultado.tempo : 0)));
  setTxt('hMelhor', 'Melhor volta ' + fmt(bestRace, 2));
  setTxt('hVel', String(Math.round(P.v * 3.6)));
  if (state === 'corrida' && pos < posAnt) { nota(880, 0.08); nota(1320, 0.12, 0.08); torcidaExtra = Math.min(0.2, torcidaExtra + 0.05); mostrarPosicao(pos); narrar(pos === 1 ? 'lider' : 'ultrapassou', { pos }); }
  else if (state === 'corrida' && pos > posAnt && raceTime > 4) narrar('perdeu', { pos }, 1);
  posAnt = pos;
  setTxt('hMarcha', 'Marcha ' + marchaDe(P.v));
  estrategiaHud();
  desenharMapa();
}

/* ================= Campeonato ================= */
const PONTOS = [25, 18, 15, 12, 10, 8, 6, 4];
let modoCamp = false;
const nomeDe = k => k === 'EU' ? (cfg.nome || 'Você') : k;
function classificacao() {
  const pts = salvo.camp ? salvo.camp.pts : {};
  return ['EU', ...RIVAIS].map(k => ({ k, nome: nomeDe(k), pts: pts[k] || 0, vit: (salvo.camp.vit || {})[k] || 0 }))
    .sort((a, b) => b.pts - a.pts || b.vit - a.vit || (a.k === 'EU' ? -1 : 1));
}
function pontuarCamp(lista) {
  const c = salvo.camp; c.vit = c.vit || {};
  let meus = 0;
  lista.forEach((l, i) => { const k = l.eu ? 'EU' : l.nome; const pt = l.fora ? 0 : PONTOS[i]; c.pts[k] = (c.pts[k] || 0) + pt; if (i === 0) c.vit[k] = (c.vit[k] || 0) + 1; if (l.eu) meus = pt; });
  const pos = lista.findIndex(l => l.eu) + 1;
  c.res.push(pos); const etapa = c.etapa + 1; c.etapa = etapa;
  const tab = classificacao(), minhaPos = tab.findIndex(t => t.k === 'EU') + 1;
  const final = etapa >= PISTAS.length;
  if (final) { salvo.titulos = (salvo.titulos || 0) + (minhaPos === 1 ? 1 : 0); salvo.melhorCamp = Math.min(salvo.melhorCamp || 99, minhaPos); salvo.campFinal = { tab, minhaPos }; delete salvo.camp; }
  salvar();
  return { meus, etapa, final, tab, minhaPos };
}
function telaCamp(r) {
  const c = r.camp, lista = c.tab.map((t, i) => `<li class="${t.k === 'EU' ? 'eu' : ''}"><span>${i + 1}º ${esc(t.nome)}</span><span>${t.pts}</span></li>`).join('');
  $('tabela').style.columns = 'auto';
  $('tabela').innerHTML = `<div class="classif"><h3>Classificação do campeonato</h3><ol>${lista}</ol></div>`;
  $('meu').innerHTML += `<br><span class="ganho">+${c.meus} pontos</span> · você está em <b style="font-size:16px">${c.minhaPos}º</b> no campeonato`;
  if (c.final) {
    const campea = c.minhaPos === 1;
    $('tFim').textContent = campea ? 'CAMPEÃ DO MUNDO!' : 'Fim do campeonato!';
    $('podio').innerHTML = campea ? '<div class="trofeu">🏆</div>' : $('podio').innerHTML;
    $('subFim').hidden = false;
    $('subFim').textContent = campea ? `${cfg.nome || 'Você'} é a campeã do Turbo GP depois de 22 etapas!` : `Você terminou em ${c.minhaPos}º lugar. ${c.tab[0].nome} foi campeã(o).`;
    $('bDeNovo').textContent = 'NOVO CAMPEONATO 🏆'; $('bMenu').textContent = 'Voltar ao menu';
    if (campea) { fanfarra(); setTimeout(fanfarra, 900); }
  } else {
    $('subFim').hidden = false; $('subFim').textContent = `Etapa ${c.etapa} de 22 · ${PISTAS[c.etapa - 1].nome}`;
    $('bDeNovo').textContent = `PRÓXIMA: ${PISTAS[c.etapa].nome.toUpperCase()} ▶`; $('bMenu').textContent = 'Parar aqui (fica salvo)';
  }
}
function botaoCamp() {
  const c = salvo.camp;
  if (c) {
    const tab = classificacao(), pos = tab.findIndex(t => t.k === 'EU') + 1;
    $('bCamp').innerHTML = `🏆 CONTINUAR CAMPEONATO<small>Etapa ${c.etapa + 1}/22 · ${esc(PISTAS[c.etapa].nome)} · você está em ${pos}º</small>`;
  } else $('bCamp').innerHTML = '🏆 CAMPEONATO<small>As 22 pistas seguidas, com pontos da F1</small>';
  $('bCampNovo').hidden = !c;
}
function correrCamp() {
  if (!salvo.camp) salvo.camp = { etapa: 0, pts: {}, vit: {}, res: [] };
  modoCamp = true; trocarPista(salvo.camp.etapa); iniciar();
  setTimeout(() => { if (state === 'largada') aviso(`ETAPA ${salvo.camp.etapa + 1} · ${PISTA.nome.toUpperCase()}`); }, 300);
}

/* ================= Telas ================= */
function recAtual() { return salvo.rec[PISTA.id] || (salvo.rec[PISTA.id] = {}); }
function mostrarRecordes() {
  const r = salvo.rec[PISTA.id] || {}, p = [];
  if (r.volta) p.push('Recorde ' + fmt(r.volta, 2)); if (r.pos) p.push('Melhor ' + r.pos + 'º');
  $('pRec').textContent = p.length ? p.join(' · ') : 'Ainda sem recorde aqui';
  const feitas = PISTAS.filter(q => salvo.rec[q.id] && salvo.rec[q.id].pos).length, vit = PISTAS.filter(q => salvo.rec[q.id] && salvo.rec[q.id].pos === 1).length;
  const partes = []; if (feitas) partes.push(`Pistas corridas: ${feitas}/22 · Vitórias: ${vit}`); if (salvo.titulos) partes.push(`Títulos: ${salvo.titulos} 🏆`);
  $('rec').textContent = partes.join(' · '); botaoCamp();
}
function desenharPreview() {
  const c = $('pMapa'), g = c.getContext('2d'), S = c.width; g.clearRect(0, 0, S, S);
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, PX[i]); maxX = Math.max(maxX, PX[i]); minZ = Math.min(minZ, PZ[i]); maxZ = Math.max(maxZ, PZ[i]); }
  const e = (S - 16) / Math.max(maxX - minX, maxZ - minZ), ox = (S - (maxX - minX) * e) / 2, oz = (S - (maxZ - minZ) * e) / 2;
  g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= N; i += 4) { const x = ox + (PX[i % N] - minX) * e, y = oz + (PZ[i % N] - minZ) * e; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ff2a2a'; g.lineWidth = 2; g.stroke();
  const x0 = ox + (PX[Math.round(LINE_S / DS)] - minX) * e, y0 = oz + (PZ[Math.round(LINE_S / DS)] - minZ) * e;
  g.fillStyle = '#ffd400'; g.beginPath(); g.arc(x0, y0, 4, 0, 7); g.fill();
}
function trocarPista(i) {
  fecharCerimonia();
  PI_ATUAL = (i + PISTAS.length) % PISTAS.length; salvar();
  construirPista(PI_ATUAL); prepararMapa(); montarPlacas(cfg.nome, cfg.num, cfg.cor); montarBox(cfg.cor, cfg.cor2); montarGrid();
  const p = PISTA;
  $('pNome').textContent = `${PI_ATUAL + 1}. ${p.nome}`;
  $('pDesc').textContent = `${p.pais} · ${(L / 1000).toFixed(1)} km · ${TEMPO_TXT[p.ceu]}`;
  $('pDesc2').textContent = p.desc;
  desenharPreview(); mostrarRecordes();
}
function iniciar() {
  cfg.nome = $('iNome').value.trim().slice(0, 14); cfg.num = clamp(parseInt($('iNum').value, 10) || 7, 1, 99); salvar();
  fecharCerimonia(); audioInit(); montarPlacas(cfg.nome, cfg.num, cfg.cor); montarGrid(); tunelNarrado = false;
  LAPS = cfg.voltas; $('hVoltas').textContent = '/' + LAPS; climaNovo();
  pneusLargada(); montarBox(cfg.cor, cfg.cor2); safetyCarLargada(); danosLargada(); fantasmaLargada(); replayLargada(); $('boxEsc').hidden = true;
  lapIdx = -1; raceTime = 0; lapStart = 0; bestRace = Infinity; resultado = null; camIniciada = false;
  luzT = 0; luzOn = 0; luzHold = 0.5 + Math.random(); acenderLuzes(0);
  for (const k in keys) keys[k] = false; hudCache = {}; posAnt = 8; marchaAnt = 1; giroLargada = 0.22;
  $('menu').hidden = true; $('fim').hidden = true; $('pausa').hidden = true;
  $('hud').hidden = false; $('mapa').hidden = false; $('luzes').hidden = false; $('ctl').hidden = !toque;
  state = 'largada'; calarNarrador(); narrar('grid', {}, 3);
  if (toque && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
}
function irMenu() {
  fecharCerimonia(); encerrarSafetyCar(); replayLargada(); $('boxEsc').hidden = true; if (fantasma) fantasma.visible = false; state = 'menu'; montarGrid(); chuvaPlano = null; calarNarrador();
  for (const id of ['fim', 'pausa', 'hud', 'mapa', 'luzes', 'ctl']) $(id).hidden = true;
  acenderLuzes(0); $('menu').hidden = false; mostrarRecordes();
}
let estadoAntes = 'corrida';
function pausar() { if (state !== 'corrida' && state !== 'largada') return; estadoAntes = state; state = 'pausa'; calarNarrador(); $('pausa').hidden = false; $('bVoltar').focus(); }
function continuar() { if (state !== 'pausa') return; state = estadoAntes; $('pausa').hidden = true; }
function trocarCamera() { camModo = camModo === 'tv' ? 'onboard' : 'tv'; camIniciada = false; salvar(); aviso(camModo === 'tv' ? 'CÂMERA DE TV' : 'CÂMERA ONBOARD'); }

const MAPA = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'down', KeyV: 'tras' };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && state === 'menu') iniciar(); return; }
  const k = MAPA[e.code]; if (k) { keys[k] = true; e.preventDefault(); }
  if (e.code === 'KeyP' || e.code === 'Escape') { state === 'pausa' ? continuar() : pausar(); }
  if (e.code === 'KeyC' && state !== 'menu') trocarCamera();
  if (e.code === 'KeyR' && state !== 'menu') trocarRetro();
  if (e.code === 'KeyB') pedirBox();
  if (e.code === 'KeyE') abrirDrs();
  if (e.code === 'KeyG' && state !== 'menu') trocarFantasma();
  if (!$('boxEsc').hidden && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) escolherPneu(['macio', 'duro', 'chuva'][+e.code.slice(5) - 1]);
});
addEventListener('keyup', e => { const k = MAPA[e.code]; if (k) { keys[k] = false; e.preventDefault(); } });
for (const b of document.querySelectorAll('.ctl button')) {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); keys[k] = true; b.classList.add('ativo'); try { b.setPointerCapture(e.pointerId); } catch (_) {} };
  const offF = () => { keys[k] = false; b.classList.remove('ativo'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', offF); b.addEventListener('pointercancel', offF); b.addEventListener('lostpointercapture', offF);
  b.addEventListener('contextmenu', e => e.preventDefault());
}
$('bGo').onclick = () => { modoCamp = false; iniciar(); };
$('bDeNovo').onclick = () => { if (modoCamp) correrCamp(); else iniciar(); };
$('bMenu').onclick = irMenu;
$('bCerOk').onclick = verResultado;
$('bRepPula').onclick = pularReplay;
$('bBox').onclick = pedirBox; $('bDrs').onclick = abrirDrs;
for (const b of $('boxEsc').querySelectorAll('button')) b.onclick = () => escolherPneu(b.dataset.p);
$('bCamp').onclick = correrCamp;
$('bCampNovo').onclick = () => { if (confirm('Apagar o campeonato atual e começar do zero?')) { delete salvo.camp; salvar(); mostrarRecordes(); } };
$('bPausa').onclick = pausar; $('bVoltar').onclick = continuar; $('bSair').onclick = irMenu; $('bCam').onclick = trocarCamera; $('bRet').onclick = trocarRetro;
$('bRet').setAttribute('aria-pressed', retroOn); $('bRet').style.opacity = retroOn ? 1 : 0.45;
for (const b of $('musChips').children) b.onclick = () => { audioInit(); definirMusica(b.dataset.m); if (b.dataset.m === 'minha' && !musNome) $('musFile').click(); };
$('bArq').onclick = () => $('musFile').click();
$('musFile').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  audioInit(); usarArquivo(f, f.name); definirMusica('minha'); bancoMusica('put', { blob: f, nome: f.name });
};
$('bMus').onclick = () => { audioInit(); definirMusica(musModo === 'off' ? (musUltimo === 'minha' && !musNome ? 'trilha' : musUltimo) : 'off'); };
const primeiroToque = () => { audioInit(); removeEventListener('pointerdown', primeiroToque); removeEventListener('keydown', primeiroToque); };
addEventListener('pointerdown', primeiroToque); addEventListener('keydown', primeiroToque);
bancoMusica('get').then(v => { if (v && v.blob) usarArquivo(v.blob, v.nome); atualizarMusicaUI(); });
atualizarMusicaUI();
$('bSom').onclick = () => { mudo = !mudo; salvo.mudo = mudo; salvar(); $('bSom').textContent = mudo ? '🔇' : '🔊'; audioInit(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });

$('iNome').value = cfg.nome; $('iNum').value = cfg.num;
montarSeletores();
for (const b of $('difs').children) {
  b.setAttribute('aria-pressed', b.dataset.d === cfg.dif);
  b.onclick = () => { cfg.dif = b.dataset.d; [...$('difs').children].forEach(x => x.setAttribute('aria-pressed', x === b)); };
}
function chipsMenu(id, chave, ler, depois) {
  for (const b of $(id).children) {
    b.setAttribute('aria-pressed', ler(b) === cfg[chave]);
    b.onclick = () => { cfg[chave] = ler(b); [...$(id).children].forEach(x => x.setAttribute('aria-pressed', x === b)); salvar(); if (depois) depois(); };
  }
}
function textoSub() { $('subMenu').textContent = `22 pistas · 8 carros · ${cfg.voltas} voltas`; }
chipsMenu('voltasChips', 'voltas', b => +b.dataset.v, textoSub); textoSub();
chipsMenu('climaChips', 'clima', b => b.dataset.c);
chipsMenu('pilChips', 'piloto', b => b.dataset.p);
for (const b of $('danChips').children) {
  b.setAttribute('aria-pressed', (b.dataset.d === 'on') === danosOn);
  b.onclick = () => { danosOn = b.dataset.d === 'on'; salvo.danos = danosOn; salvar(); [...$('danChips').children].forEach(x => x.setAttribute('aria-pressed', x === b)); };
}
for (const b of $('fanChips').children) {
  b.setAttribute('aria-pressed', (b.dataset.f === 'on') === fantasmaOn);
  b.onclick = () => { fantasmaOn = b.dataset.f === 'on'; salvo.fantasmaOn = fantasmaOn; salvar(); [...$('fanChips').children].forEach(x => x.setAttribute('aria-pressed', x === b)); };
}
function listarVozes() {
  const sel = $('narVoz'); sel.innerHTML = '';
  const n = Object.keys(vozGravada).length;
  const om = document.createElement('option'); om.value = '__minha'; om.textContent = n ? `🎙️ Minha voz (${n} ${n === 1 ? 'fala' : 'falas'})` : '🎙️ Minha voz (gravar)'; om.selected = usarMinhaVoz(); sel.appendChild(om);
  for (const v of vozesPt) { const o = document.createElement('option'); o.value = v.name; o.textContent = nomeVoz(v); o.selected = !usarMinhaVoz() && v === vozPt; sel.appendChild(o); }
  $('vozSel').hidden = !narradorOn; $('bGravar').hidden = !narradorOn;
}
$('narVoz').onchange = () => {
  calarNarrador();
  if ($('narVoz').value === '__minha') { salvo.voz = '__minha'; salvar(); if (!Object.keys(vozGravada).length) abrirGravar(); else $('bVoz').onclick(); return; }
  vozPt = vozesPt.find(v => v.name === $('narVoz').value) || vozPt; salvo.voz = vozPt && vozPt.name; salvar(); narrar('ultrapassou', { pos: 1 }, 3);
};
$('bVoz').onclick = () => {
  calarNarrador();
  const opcoes = usarMinhaVoz() ? Object.keys(vozGravada) : ['ultrapassou', 'vitoria', 'chuva'];
  if (opcoes.length) narrar(opcoes[Math.floor(Math.random() * opcoes.length)], { pos: 2 }, 3); else abrirGravar();
};
$('bGravar').onclick = abrirGravar; $('bGravOk').onclick = fecharGravar;
listarVozes();
for (const b of $('narChips').children) {
  b.setAttribute('aria-pressed', (b.dataset.n === 'on') === narradorOn);
  b.onclick = () => { narradorOn = b.dataset.n === 'on'; salvo.narrador = narradorOn; salvar(); [...$('narChips').children].forEach(x => x.setAttribute('aria-pressed', x === b)); if (narradorOn) narrar('largada', {}, 3); else calarNarrador(); listarVozes(); };
}
$('iNum').addEventListener('change', () => { cfg.num = clamp(parseInt($('iNum').value, 10) || 7, 1, 99); $('iNum').value = cfg.num; montarGrid(); vitrineCarro(); });
if (toque) $('dica').innerHTML = 'Botões na tela: ◀ ▶ vira, ACELERA e FREIO. 🎥 troca a câmera.<br>Deite o celular para ver melhor!';
$('pAnt').onclick = () => trocarPista(PI_ATUAL - 1); $('pProx').onclick = () => trocarPista(PI_ATUAL + 1);

/* ================= Início ================= */
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
trocarPista(PI_ATUAL);
try { vitrineIniciar(); } catch (e) { console.warn('vitrine', e); $('vitrine').parentNode.hidden = true; }
window.__jogoOk = true; $('erro').hidden = true;
$('bGo').disabled = false; $('bGo').textContent = 'LARGAR 🏁';
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  update(dt);
  const pdt = state === 'pausa' ? 0 : dt;
  if (!cerimonia && !replay) for (const c of carros) poseCar(c, pdt);
  fantasmaUpdate();
  // escurece aos poucos ao entrar no túnel (a câmera fica uns metros atrás do carro)
  tunelF += ((!cerimonia && P && state !== 'menu' && dentroTunel(P.dist - (camModo === 'onboard' ? 0 : 6)) ? 1 : 0) - tunelF) * Math.min(1, dt * 4);
  poeiraUpdate(pdt); pecasUpdate(pdt); fumacaUpdate(pdt);
  chuvaUpdate(pdt);
  cameraUpdate(dt);
  renderer.render(scene, camera);
  desenharRetro();
  atualizarHud();
  vitrineTick(dt);
  try { somTick(dt); musicaTick(); } catch (e) { console.warn('som', e); }
});
window.__dbg = { get P() { return P; }, get state() { return state; }, get carros() { return carros; }, keys, get L() { return L; }, get salvo() { return salvo; }, seq, get A() { return A; }, get ac() { return ac; }, LINE_S, get LAPS() { return LAPS; }, get chuva() { return { chuvaI, molhado, chuvaPlano }; }, kAt, K, PISTAS, trocarPista, get EXT() { return EXT; } };
