/* Turbo GP 3D — Carro fantasma (sua volta recorde em cada pista) e replay da chegada em câmera lenta.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */

/* ================= Carro fantasma ================= */
let fantasmaOn = salvo.fantasmaOn !== false, fantasma = null, ghostDados = null, ghostGrav = [], ghostT = 0, ghostI = 0;
if (!salvo.fantasma) salvo.fantasma = {};
const baseVolta = () => LINE_S + Math.max(0, lapIdx) * L;

function fantasmaLargada() {
  if (fantasma) { scene.remove(fantasma); fantasma.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  fantasma = makeCar(cfg.cor, String(cfg.num), cfg.cor2, cfg.desenho, undefined, cfg.emojis);
  // tudo transparente, sem sombra
  fantasma.traverse(o => {
    if (!o.isMesh && !o.isSprite) return;
    o.castShadow = false;
    o.material = [].concat(o.material).map(m => { const q = m.clone(); q.transparent = true; q.opacity = Math.min(q.opacity, 0.3); q.depthWrite = false; return q; });
    if (o.material.length === 1) o.material = o.material[0];
  });
  fantasma.visible = false; scene.add(fantasma);
  ghostDados = salvo.fantasma[PISTA.id] || null; ghostGrav = []; ghostT = 0; ghostI = 0;
}
function trocarFantasma() { fantasmaOn = !fantasmaOn; salvo.fantasmaOn = fantasmaOn; salvar(); aviso(fantasmaOn ? 'FANTASMA LIGADO 👻' : 'FANTASMA DESLIGADO'); }
// grava a volta atual: [tempo, distância na volta, lado] a cada 0,1 s
function fantasmaGravar(dt) {
  ghostT += dt; if (ghostT < 0.1) return; ghostT = 0;
  ghostGrav.push(Math.round((raceTime - lapStart) * 100) / 100, Math.round((P.dist - baseVolta()) * 10) / 10, Math.round(P.d * 100) / 100);
}
// fim de uma volta: se foi a melhor de todas nesta pista, vira o novo fantasma
function fantasmaVolta(lt) {
  const pts = ghostGrav; ghostGrav = []; ghostI = 0;
  if (pts.length > 300 && lt < (ghostDados ? ghostDados.t : Infinity) && !P.pitNaVolta) {
    ghostDados = { t: Math.round(lt * 100) / 100, pts };
    salvo.fantasma[PISTA.id] = ghostDados; salvar();
  }
  P.pitNaVolta = false;
}
function fantasmaUpdate() {
  if (!fantasma) return;
  const ver = fantasmaOn && ghostDados && state === 'corrida' && !replay;
  if (!ver) { fantasma.visible = false; return; }
  const lt = raceTime - lapStart, q = ghostDados.pts, n = q.length / 3;
  if (lt > ghostDados.t || n < 2) { fantasma.visible = false; return; }
  while (ghostI < n - 2 && q[(ghostI + 1) * 3] <= lt) ghostI++;
  while (ghostI > 0 && q[ghostI * 3] > lt) ghostI--;
  const a = ghostI * 3, b = a + 3, u = clamp((lt - q[a]) / Math.max(0.001, q[b] - q[a]), 0, 1);
  const s = q[a + 1] + (q[b + 1] - q[a + 1]) * u, d = q[a + 2] + (q[b + 2] - q[a + 2]) * u;
  const o = sample(baseVolta() + s, {}), dd = (q[b + 2] - q[a + 2]) / Math.max(0.1, q[b + 1] - q[a + 1]);
  fantasma.position.set(o.x + o.tz * d, 0, o.z - o.tx * d); fantasma.rotation.set(0, Math.atan2(o.tx, o.tz) + Math.atan(dd), 0);
  // some quando está em cima do seu carro, para não atrapalhar a visão
  fantasma.visible = fantasma.position.distanceToSquared(P.mesh.position) > 9;
}

/* ================= Replay da chegada ================= */
const REP_HZ = 30, REP_ANTES = 3.5, REP_LENTO = 0.55;
let repBuf = [], repRelogio = 0, repAcum = 0, repFim = 0, replay = null;
function replayLargada() { repBuf = []; repRelogio = 0; repAcum = 0; replay = null; $('repTag').hidden = true; }
function replayGravar(dt) {
  repRelogio += dt; repAcum += dt; if (repAcum < 1 / REP_HZ) return; repAcum = 0;
  const p = new Float32Array(carros.length * 4);
  carros.forEach((c, i) => { p[i * 4] = c.mesh.position.x; p[i * 4 + 1] = c.mesh.position.z; p[i * 4 + 2] = c.mesh.rotation.y; p[i * 4 + 3] = c.mesh.rotation.z; });
  repBuf.push({ t: repRelogio, p });
  while (repBuf.length && repBuf[0].t < repRelogio - 8) repBuf.shift();
}
function iniciarReplay() {
  if (repBuf.length < 10) { iniciarCerimonia(); return; }
  const quebrou = resultado.abandono; // abandono: mostra a batida, não a chegada
  const ini = Math.max(repBuf[0].t, quebrou ? P.abT - 1.8 : repFim - REP_ANTES);
  replay = { t: ini, fim: repBuf[repBuf.length - 1].t, i: 0, tv: true, fixa: quebrou }; danosReplay(ini);
  for (const id of ['hud', 'mapa', 'ctl', 'retro', 'boxEsc']) $(id).hidden = true;
  $('repTag').hidden = false; $('bRepPula').focus();
  // câmera de TV na beira da pista, logo depois da linha de chegada
  const o = sample(quebrou ? P.dist + 12 : LINE_S + 22, {}), d = !quebrou ? HW + 6 : -P.ab.lado * (dentroTunel(P.dist + 12) ? TUNEL_W - 1.5 : HW + 4);
  replay.cam = new THREE.Vector3(o.x + o.tz * d, 1.8, o.z - o.tx * d); replay.tx = o.tx; replay.tz = o.tz;
}
function pularReplay() { if (!replay) return; replay = null; danosReplay(Infinity); $('repTag').hidden = true; iniciarCerimonia(); }
const repA = new THREE.Vector3();
function replayUpdate(dt) {
  const R = replay; R.t += dt * REP_LENTO;
  if (R.t >= R.fim) { pularReplay(); return; }
  danosReplay(R.t);
  while (R.i < repBuf.length - 2 && repBuf[R.i + 1].t <= R.t) R.i++;
  const A = repBuf[R.i], B = repBuf[R.i + 1], u = clamp((R.t - A.t) / Math.max(0.001, B.t - A.t), 0, 1);
  carros.forEach((c, i) => {
    const k = i * 4; let dy = B.p[k + 2] - A.p[k + 2]; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    c.mesh.position.set(A.p[k] + (B.p[k] - A.p[k]) * u, 0, A.p[k + 1] + (B.p[k + 1] - A.p[k + 1]) * u);
    c.mesh.rotation.set(0, A.p[k + 2] + dy * u, A.p[k + 3]);
    for (const r of c.mesh.userData.rodas) r.spin.rotation.x += 0.6 * REP_LENTO;
    c.mesh.userData.cabeca.forEach(m => m.visible = true);
  });
}
function cameraReplay() {
  const R = replay, p = P.mesh.position;
  // quando o carro passa pela câmera de TV, troca para a câmera atrás dele
  if (R.tv && !R.fixa && (p.x - R.cam.x) * R.tx + (p.z - R.cam.z) * R.tz > 3) R.tv = false;
  if (R.tv) {
    const dist = Math.max(4, p.distanceTo(R.cam));
    camera.fov = clamp(2 * Math.atan(7 / dist) * 180 / Math.PI, 7, 60);
    camera.position.copy(R.cam); camera.lookAt(repA.set(p.x, 0.7, p.z));
  } else {
    const fx = Math.sin(P.mesh.rotation.y), fz = Math.cos(P.mesh.rotation.y);
    camera.fov = 58; camera.position.set(p.x - fx * 8 + fz * 2.5, 2.2, p.z - fz * 8 - fx * 2.5); camera.lookAt(repA.set(p.x + fx * 6, 0.8, p.z + fz * 6));
  }
  camera.updateProjectionMatrix();
  sun.position.set(p.x + TEMA.sunOff[0], TEMA.sunOff[1], p.z + TEMA.sunOff[2]); sun.target.position.copy(p);
}
