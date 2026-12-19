/* Turbo GP 3D — Estratégia: pneus que gastam, pit stop, DRS (asa aberta) e safety car.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */

/* ================= Pneus ================= */
// grip < 1 segura mais nas curvas; vida = quantas voltas até gastar tudo
const PNEUS = {
  macio: { nome: 'MACIO', cor: '#ff3b3b', grip: 0.9, vida: () => Math.max(1.3, 0.75 * LAPS) },
  duro: { nome: 'DURO', cor: '#f2f2f2', grip: 1.05, vida: () => Math.max(2.5, 1.6 * LAPS) },
  chuva: { nome: 'CHUVA', cor: '#2f8bff', grip: 1, vida: () => molhado > 0.35 ? Math.max(2, 1.2 * LAPS) : Math.max(0.8, 0.4 * LAPS) },
};
// o quanto o carro escapa na curva: depende do pneu, da chuva e do desgaste
function cfDe(c) {
  const pn = c.pneu || 'macio', d = c.desg || 0, chuva = pn === 'chuva';
  const base = chuva ? 1 + 0.22 * (1 - molhado) : PNEUS[pn].grip;
  return CF * base * (1 + molhado * (chuva ? 0.08 : 0.55)) * (1 + 0.6 * d * d) * (1 + 0.3 * (c.dano || 0));
}
const freioDe = c => 1 - (c.pneu === 'chuva' ? 0.05 : 0.25) * molhado;
function gastarPneu(c, ds) { c.desg = Math.min(1, (c.desg || 0) + ds / (L * PNEUS[c.pneu].vida())); }
const voltasFaltando = c => LAPS - progresso(c) / L;
function pneuSugerido(c) { return molhado > 0.35 || chuvaI > 0.35 ? 'chuva' : voltasFaltando(c) > 1.6 ? 'duro' : 'macio'; }
function pneusLargada() {
  const chove = chuvaI > 0.3;
  for (const c of carros) { c.pneu = chove ? 'chuva' : c === P || c.slot % 2 ? 'macio' : 'duro'; c.desg = 0; c.querBox = false; c.pit = null; c.drs = false; c.batido = 0; c.decidiuVolta = -1; }
  avisoPneu = false;
}

/* ================= Boxes ================= */
// A entrada fica antes da linha de chegada, do lado direito; cada equipe tem o seu box.
const BOX_ENT = LINE_S - 45, BOX_SAI = LINE_S + 125, BOX_D = -(HW + 6.5), VPIT = 22;
const boxS = c => LINE_S + 35 + c.slot * 8;
const sLap = c => ((c.dist % L) + L) % L;
let avisoPneu = false, boxGrp = null, equipe = [], equipeT = 0;

function construirBoxes() {
  const i0 = Math.floor((BOX_ENT - 8) / DS), i1 = Math.ceil((BOX_SAI + 8) / DS), dentro = i => i >= i0 && i <= i1;
  ribbon(-WALL + 0.4, -HW - 1.5, 0.066, 14, new THREE.MeshStandardMaterial({ color: '#45464b', roughness: 0.9, ...off(-3) }), dentro);
  ribbon(-HW - 1.75, -HW - 1.45, 0.085, 10, new THREE.MeshStandardMaterial({ color: '#f2f2f2', ...off(-5) }), dentro);
  const marca = canvasTex(64, 128, (g, w, h) => { g.strokeStyle = '#ffd400'; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); });
  const mm = new THREE.MeshBasicMaterial({ map: marca, transparent: true, ...off(-6) });
  for (let slot = 0; slot < 8; slot++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 6.2), mm); m.rotation.x = -Math.PI / 2;
    const grp = new THREE.Group(); grp.add(m); place(grp, boxS({ slot }), BOX_D, 0, 0.09); pg.add(grp);
  }
  const t = placaTex('PIT 80', '#f2f2f2', '#e03131');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.95), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide }));
  const grp = new THREE.Group(); pl.position.y = 2.4; grp.add(pl);
  const q = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2, 0.15), new THREE.MeshStandardMaterial({ color: '#555' })); q.position.y = 1; grp.add(q);
  place(grp, BOX_ENT + 4, -WALL + 1, Math.PI); pg.add(grp);
}
// equipe do jogador no box dele, com as cores do carro
function montarBox(cor, cor2) {
  if (boxGrp) { scene.remove(boxGrp); descartarPessoas(boxGrp); }
  boxGrp = new THREE.Group(); equipe = [];
  const s = LINE_S + 35 + 7 * 8;
  // quatro mecânicos, um por roda: [ao longo do box, para o lado, roda (m), quem é]
  for (const [ds, dd, roda, quem] of [[-2.2, -3.4, -1.35, { mulher: true, visual: 1, capacete: true }], [2.2, -3.4, 1.6, { visual: 3 }], [-2.2, 2.6, -1.35, { visual: 1, capacete: true }], [2.2, 2.6, 1.6, { mulher: true, visual: 0 }]]) {
    const pl = pessoaMesh(cor, cor2, { ...quem, papel: 'mecanico' }), o = sample(s + ds, {});
    const d = BOX_D + dd; pl.position.set(o.x + o.tz * d, 0, o.z - o.tx * d); pl.rotation.y = Math.atan2(o.tx, o.tz) + (dd < 0 ? Math.PI / 2 : -Math.PI / 2);
    pl.userData.casa = pl.position.clone(); pl.userData.k = 0;
    // onde ele ajoelha para trabalhar: ao lado da roda dele
    const r = sample(s + roda, {}), dr = BOX_D + Math.sign(dd) * 1.85; pl.userData.posto = new THREE.Vector3(r.x + r.tz * dr, 0, r.z - r.tx * dr);
    boxGrp.add(pl); equipe.push(pl);
  }
  scene.add(boxGrp);
}
function equipeUpdate(t) {
  const trabalhando = P && P.pit && P.pit.fase === 'troca';
  equipe.forEach((pl, i) => {
    const u = pl.userData, dt = clamp(t - equipeT, 0, 0.1);
    u.k = clamp(u.k + (trabalhando ? dt : -dt) * 2.8, 0, 1); const k = u.k * u.k * (3 - 2 * u.k);
    pl.position.lerpVectors(u.casa, u.posto, k); pl.position.y = ajoelhar(pl, clamp(k * 2 - 1, 0, 1));
    const [bE, bD] = u.bracos, treme = k > 0.95 ? Math.sin(t * 38 + i) * 0.05 : 0, calma = Math.sin(t * 1.6 + i * 1.7);
    bE.rotation.x = -0.95 * k + treme + calma * 0.04; bD.rotation.x = -0.85 * k - treme + calma * 0.04;
    bE.rotation.z = 0.3 * k; bD.rotation.z = -0.2 * k;
    u.cabeca.rotation.set(0.35 * k, calma * 0.35 * (1 - k), 0);
  });
  equipeT = t;
}

// Pede para entrar no box na próxima passada pela entrada.
function pedirBox() {
  if (state !== 'corrida' || P.pit || P.abandonou) return;
  P.querBox = !P.querBox;
  aviso(P.querBox ? 'BOX NESTA VOLTA 🔧' : 'BOX CANCELADO');
  if (P.querBox) narrar('box', {}, 2);
}
function checarBox(c) {
  if (c.pit || c.batido > 0) return;
  const s = sLap(c);
  // os rivais decidem uma vez por volta, um pouco antes da entrada
  if (c !== P && s > BOX_ENT - 80 && s < BOX_ENT) {
    const volta = Math.floor(progresso(c) / L);
    if (c.decidiuVolta !== volta) {
      c.decidiuVolta = volta;
      const molhadoErrado = molhado > 0.4 && c.pneu !== 'chuva', secoErrado = molhado < 0.15 && chuvaI < 0.1 && c.pneu === 'chuva';
      c.querBox = voltasFaltando(c) > 0.6 && (c.desg > 0.62 || c.dano >= 0.5 || ((molhadoErrado || secoErrado) && Math.random() < 0.7));
    }
  }
  if (c.querBox && s > BOX_ENT && s < BOX_ENT + 25) {
    const base = c.dist - s;
    c.pit = { fase: 'entra', alvo: base + boxS(c), saida: base + BOX_SAI, t: 0 };
    c.querBox = false; c.drs = false; if (c === P) P.pitNaVolta = true;
    if (c === P) aviso('ENTRANDO NOS BOXES 🔧');
  }
}
// Enquanto está nos boxes o carro anda sozinho: entra, para, troca e sai.
function pitUpdate(c, dt) {
  const p = c.pit; p.t += dt;
  let alvoD = BOX_D, alvoV = VPIT;
  if (p.fase === 'entra') {
    alvoV = Math.min(VPIT, Math.sqrt(2 * 9 * Math.max(0, p.alvo - c.dist)) + 0.6);
    if (c.dist >= p.alvo - 0.4) {
      c.dist = p.alvo; c.v = 0;
      if (c === P) { p.fase = 'escolha'; p.t = 0; mostrarEscolhaPneu(); }
      else { p.fase = 'troca'; p.t = 0; p.dur = 2.4 + Math.random() * 0.9 + tempoConserto(c); p.novo = pneuSugerido(c); }
    }
  } else if (p.fase === 'escolha') {
    alvoV = 0; if (p.t > 6) escolherPneu(pneuSugerido(P));
  } else if (p.fase === 'troca') {
    alvoV = 0;
    if (p.t >= p.dur) {
      const consertou = c.dano > 0; if (consertou) consertar(c);
      c.pneu = p.novo; c.desg = 0; p.fase = 'sai'; p.t = 0;
      if (c === P) { aviso((consertou ? 'CARRO CONSERTADO' : 'PNEUS ' + PNEUS[c.pneu].nome) + ' · VAI! 🟢'); beep(880, 0.25); avisoPneu = false; }
    }
  } else if (p.fase === 'sai') {
    if (c.dist > p.saida - 30) alvoD = c === P ? -HW + 3 : c.lane;
    if (c.dist > p.saida) { c.pit = null; return; }
  }
  if (p.fase === 'escolha' || p.fase === 'troca') c.v = 0;
  else c.v = c.v > alvoV ? Math.max(alvoV, c.v - 28 * dt) : Math.min(alvoV, c.v + 10 * dt);
  const old = c.d; c.d += clamp(alvoD - c.d, -7 * dt, 7 * dt); c.ddot = dt > 0 ? (c.d - old) / dt : 0;
  c.steer += (clamp(c.ddot / 4, -1, 1) - c.steer) * Math.min(1, dt * 6);
  c.dist += c.v * dt;
}
function mostrarEscolhaPneu() {
  const sug = pneuSugerido(P);
  for (const b of $('boxEsc').querySelectorAll('button')) b.classList.toggle('sug', b.dataset.p === sug);
  $('boxEsc').hidden = false; $('boxEsc').querySelector('.sug').focus();
  narrar('box', {}, 1);
}
function escolherPneu(nome) {
  if (!P.pit || P.pit.fase !== 'escolha') return;
  $('boxEsc').hidden = true;
  Object.assign(P.pit, { fase: 'troca', t: 0, dur: 2.3 + tempoConserto(P), novo: nome });
}

/* ================= DRS (asa aberta) ================= */
// Liga nas retas quando o carro da frente está a menos de 1 segundo.
function frenteDe(c) {
  let f = null, gap = 1e9;
  for (const o of carros) { if (o === c || o.pit || o.abandonou) continue; const g = o.dist - c.dist; if (g > 0 && g < gap) { gap = g; f = o; } }
  return [f, gap];
}
function naReta(dist, frente) { for (let a = 0; a <= frente; a += 15) if (curvaPerto[Math.floor(((((dist + a) % L) + L) % L) / DS) % N]) return false; return true; }
function drsDisponivel(c) {
  if (state !== 'corrida' || raceTime < 8 || molhado > 0.4 || sc || c.pit || c.abandonou || c.v < 30) return false;
  const [f, gap] = frenteDe(c);
  return !!f && gap / Math.max(c.v, 10) < 1 && naReta(c.dist, 90);
}
function abrirDrs() {
  if (P.drs || !drsDisponivel(P)) { if (!P.drs && state === 'corrida') aviso('DRS SÓ PERTO DO CARRO DA FRENTE, NA RETA'); return; }
  P.drs = true; aviso('DRS ABERTO 💨'); nota(1200, 0.08); nota(1600, 0.1, 0.08); narrar('drs', {}, 1);
}
function drsUpdate(c) {
  if (c === P) { if (P.drs && (keys.down || !naReta(P.dist, 30) || sc || P.pit)) P.drs = false; }
  else c.drs = drsDisponivel(c);
}

/* ================= Safety car ================= */
let sc = null, scUsado = false, incidente = null;
function safetyCarLargada() {
  if (sc) scene.remove(sc.mesh); sc = null; scUsado = false;
  // de vez em quando um rival bate sozinho no meio da corrida
  incidente = Math.random() < 0.35 ? { f: 0.2 + Math.random() * 0.4 } : null;
}
function lider() { let l = null; for (const c of carros) if (!c.abandonou && (!l || c.dist > l.dist)) l = c; return l || P; }
function bateuForte(c) {
  if (scUsado || state !== 'corrida' || voltasFaltando(lider()) < 1 || Math.random() > 0.6) return;
  chamarSafetyCar();
}
function rivalBate() {
  const cand = carros.filter(c => c !== P && !c.pit && !c.abandonou && c !== lider());
  if (!cand.length) return;
  const c = cand[Math.floor(Math.random() * cand.length)];
  if (danosOn) { if (rivaisFora() < MAX_ABANDONOS) abandonar(c, 'batida'); return; }
  c.batido = 6; c.v = 0; c.d = (c.d >= 0 ? 1 : -1) * (HW + 4);
  aviso(`BATIDA! ${c.nome.toUpperCase()} NO MURO 💥`); narrar('batidaRival', {}, 3); ruido();
  setTimeout(chamarSafetyCar, 1200);
}
function safetyCarMesh() {
  const g = new THREE.Group(), prata = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.6, roughness: 0.3 });
  const vidro = new THREE.MeshStandardMaterial({ color: '#1a2230', metalness: 0.5, roughness: 0.15 });
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 4.6), prata); corpo.position.y = 0.6; g.add(corpo);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.3), vidro); cab.position.set(0, 1.2, -0.3); g.add(cab);
  const tex = placaTex('SAFETY CAR', '#c9ced6', '#e03131');
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.45), new THREE.MeshBasicMaterial({ map: tex })); t.position.set(s * 0.96, 0.6, 0); t.rotation.y = s * Math.PI / 2; g.add(t); }
  for (const [x, z] of [[-0.85, 1.5], [0.85, 1.5], [-0.85, -1.5], [0.85, -1.5]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 14), tyreMat); r.rotation.z = Math.PI / 2; r.position.set(x, 0.36, z); g.add(r); }
  const luzes = [];
  for (const [x, cor] of [[-0.35, '#ff9a1a'], [0.35, '#ff9a1a']]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.25), new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 3 })); m.position.set(x, 1.55, -0.3); g.add(m); luzes.push(m.material); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.luzes = luzes; return g;
}
function chamarSafetyCar() {
  if (sc || scUsado || state !== 'corrida') return;
  scUsado = true;
  const l = lider(), mesh = safetyCarMesh(); scene.add(mesh);
  sc = { fase: 'pista', dist: l.dist + 70, v: 30, t: 0, mesh };
  for (const c of carros) c.drs = false;
  aviso('SAFETY CAR NA PISTA 🟡'); narrar('safety', {}, 3);
}
// velocidade máxima de cada carro atrás do safety car: em fila, sem ultrapassar
function limiteSC(c) {
  if (!sc || sc.fase !== 'pista' || c.pit || c.batido > 0) return Infinity;
  // distância até o safety car contada na volta: quem está à frente dele vê o carro uma volta adiante
  let fv = sc.v, gap = (((sc.dist - c.dist) % L) + L) % L, alvoGap = 14;
  for (const o of carros) { if (o === c || o.pit || o.batido > 0) continue; const g = o.dist - c.dist; if (g > 0 && g < gap) { gap = g; fv = o.v; alvoGap = 9; } }
  return clamp(fv + (gap - alvoGap) * 0.9, 0, VMAX * 0.75);
}
function scUpdate(dt) {
  if (incidente && !sc && !scUsado && state === 'corrida' && progresso(lider()) > incidente.f * L * LAPS) { incidente = null; rivalBate(); }
  if (!sc) return;
  sc.t += dt;
  let alvo = sc.fase === 'pista' ? 36 : VMAX * 0.85;
  const cf = CF * (1 + 0.5 * molhado);
  for (let a = 0; a <= 120; a += 10) { const k = Math.max(1e-4, Math.abs(kAt(sc.dist + a))), vs = Math.sqrt(STEER / (cf * k)) * 0.85; alvo = Math.min(alvo, Math.sqrt(vs * vs + 2 * 20 * a)); }
  sc.v += clamp(alvo - sc.v, -20 * dt, 10 * dt); sc.dist += sc.v * dt;
  const o = sample(sc.dist, {}), d = sc.fase === 'saindo' ? Math.min(HW + 6, sc.t * 2) * -1 : 0;
  sc.mesh.position.set(o.x + o.tz * d, 0, o.z - o.tx * d); sc.mesh.rotation.y = Math.atan2(o.tx, o.tz);
  const pisca = (performance.now() % 500) < 250;
  sc.mesh.userData.luzes.forEach((m, i) => m.emissiveIntensity = (pisca ? i === 0 : i === 1) ? 5 : 0.3);
  if (sc.fase === 'pista') {
    // sai quando todo mundo já está em fila, ou depois de um tempo
    const fila = carros.filter(c => !c.pit && !(c.batido > 0)).sort((a, b) => b.dist - a.dist);
    let junto = true; for (let i = 1; i < fila.length; i++) if (fila[i - 1].dist - fila[i].dist > 28) junto = false;
    if ((sc.t > 16 && junto) || sc.t > 40) { sc.fase = 'saindo'; sc.t = 0; aviso('SAFETY CAR SAINDO · PREPARE-SE!'); }
  } else if (sc.t > 3 && !sc.relargou) {
    sc.relargou = true; aviso('RELARGADA! VAI! 🟢'); narrar('relargada', {}, 3); torcidaExtra = 0.25; beep(880, 0.4);
  } else if (sc.t > 6) { scene.remove(sc.mesh); sc.mesh.traverse(q => { if (q.geometry) q.geometry.dispose(); }); sc = null; }
}
function encerrarSafetyCar() { if (sc) { scene.remove(sc.mesh); sc = null; } incidente = null; }

/* ================= Por quadro ================= */
function estrategiaUpdate(dt) {
  for (const c of carros) {
    checarBox(c); drsUpdate(c);
    if (!c.pit) gastarPneu(c, c.v * dt);
  }
  if (!avisoPneu && !P.abandonou && P.desg > 0.75 && !P.pit && voltasFaltando(P) > 0.4) { avisoPneu = true; aviso('PNEUS GASTOS! APERTE BOX 🔧'); narrar('pneu', {}, 2); }
  scUpdate(dt); equipeUpdate(raceTime);
}
function estrategiaHud() {
  danosHud();
  const pn = PNEUS[P.pneu || 'macio'], vida = Math.round(100 * (1 - (P.desg || 0)));
  setTxt('hPneu', pn.nome); setTxt('hDesg', vida + '%');
  const cor = vida < 25 ? '#ff4d4d' : vida < 50 ? '#ffb020' : '#7dff9a';
  if (hudCache.pneuCor !== pn.cor + cor) { hudCache.pneuCor = pn.cor + cor; $('hPneu').style.color = pn.cor; $('hDesg').style.color = cor; }
  const drs = P.drs ? 'on' : drsDisponivel(P) ? 'pode' : '';
  if (hudCache.drs !== drs) { hudCache.drs = drs; $('bDrs').className = 'tag ' + drs; }
  const box = P.pit ? 'on' : P.querBox ? 'pode' : '';
  if (hudCache.box !== box) { hudCache.box = box; $('bBox').className = 'tag ' + box; }
  const scOn = !!sc && sc.fase === 'pista';
  if (hudCache.sc !== scOn) { hudCache.sc = scOn; $('tSc').hidden = !scOn; }
}
