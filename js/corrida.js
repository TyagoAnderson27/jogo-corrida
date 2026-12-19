/* Turbo GP 3D — Estado da corrida, física, poeira, câmeras e minimapa.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
/* ================= Estado ================= */
const cfg = { nome: salvo.nome || '', num: salvo.num || 7, cor: salvo.cor || '#e10600', cor2: salvo.cor2 || '#f2f2f2', desenho: salvo.desenho || 'classico', emojis: salvo.emojis || [], piloto: salvo.piloto || 'mulher', dif: salvo.dif || 'normal', voltas: salvo.voltas || 3, clima: salvo.clima || 'muda' };
// pista molhada (0 = seca, 1 = encharcada): o carro escorrega mais nas curvas e freia menos
let molhado = 0;
let state = 'menu', camModo = salvo.cam || 'tv';
let carros = [], P = null;
let raceTime = 0, lapStart = 0, lapIdx = -1, bestRace = Infinity, resultado = null;
let luzT = 0, luzOn = 0, luzHold = 0, fimT = 0, shake = 0, orbita = 0, tunelF = 0;
const keys = { left: false, right: false, up: false, down: false, tras: false };

function novoCarro(cor, num, slot, nome, cor2, desenho, emojis) {
  const mesh = makeCar(cor, String(num), cor2, desenho, undefined, emojis); scene.add(mesh);
  return { mesh, nome, slot, dist: LINE_S - 12 - slot * 9, d: slot % 2 ? -3.2 : 3.2, v: 0, ddot: 0, steer: 0, lane: slot % 2 ? -3 : 3, vmax: VMAX, yaw: 0, fora: false, grip: 0, dano: 0, perdidas: [], abandonou: false, giro: 0, tomba: 0 };
}
function montarGrid() {
  limparDanos();
  for (const c of carros) { scene.remove(c.mesh); c.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  carros = [];
  const pint = PINTURAS.filter(p => p[0] !== cfg.cor), nums = NUMS.filter(n => n !== cfg.num);
  for (let g = 0; g < 7; g++) { const c = novoCarro(pint[g][0], nums[g], g, RIVAIS[g], pint[g][1], DESENHOS[(g + 1) % DESENHOS.length][0]); c.vmax = VMAX * (0.95 - g * 0.018) * DIFS[cfg.dif] * (0.975 + Math.random() * 0.05); carros.push(c); }
  P = novoCarro(cfg.cor, cfg.num, 7, cfg.nome || 'Você', cfg.cor2, cfg.desenho, cfg.emojis); carros.push(P);
  for (const c of carros) poseCar(c, 0);
}
const progresso = c => c.dist - LINE_S;

/* ================= Física ================= */
function playerUpdate(dt, corre) {
  if (P.abandonou) { abandonoUpdate(P, dt); P.fora = Math.abs(P.d) > HW + 1.4; P.grip = 0; return; }
  if (P.pit) { pitUpdate(P, dt); P.fora = false; P.grip = 0; return; }
  const o = sample(P.dist); const v = P.v, cf = cfDe(P);
  const inp = corre ? (keys.left ? 1 : 0) - (keys.right ? 1 : 0) : 0;
  P.steer += (inp - P.steer) * Math.min(1, dt * 9);
  let ddot = P.steer * STEER * Math.min(1, v / 25) - o.k * v * v * cf;
  const fora = Math.abs(P.d) > HW + 1.4;
  const vmax = VMAX * (P.drs ? 1.08 : 1) * (1 - 0.1 * P.dano);
  if (corre && keys.up) P.v += ACC * (P.drs ? 1.25 : 1) * (1 - 0.55 * v / vmax) * dt;
  else if (corre && keys.down) P.v -= BRK * freioDe(P) * dt;
  else P.v -= DRAG * (corre ? 1 : 2.5) * dt;
  if (fora) { if (P.v > 20) P.v -= 32 * dt; ddot += (Math.random() - 0.5) * 3; }
  if (!corre) ddot += (clamp(P.d, -6, 6) - P.d) * 1.5;
  P.v = clamp(P.v, 0, Math.min(vmax, limiteSC(P)));
  P.d += ddot * dt; P.ddot = ddot;
  const lim = dentroTunel(P.dist) ? TUNEL_W - 1.1 : WALL;
  if (Math.abs(P.d) > lim) { P.d = Math.sign(P.d) * lim; P.ddot = 0; if (P.v > 12) { const vb = P.v; if (vb > 45) bateuForte(P); P.v *= 0.55; batida(); danificar(P, danoMuro(vb), { lado: Math.sign(P.d) }); } }
  P.dist += P.v * dt; P.fora = fora; P.grip = Math.abs(o.k * v * v * cf) / STEER;
}
function aiUpdate(c, dt) {
  if (c.abandonou) { abandonoUpdate(c, dt); return; }
  if (c.pit) { pitUpdate(c, dt); return; }
  if (c.batido > 0) { c.batido -= dt; c.v = 0; c.ddot = 0; if (c.batido <= 0) c.d = clamp(c.d, -HW + 1.3, HW - 1.3); return; }
  let alvo = Math.min(c.vmax * (c.drs ? 1.05 : 1) * (1 - 0.1 * c.dano), limiteSC(c)); const cf = cfDe(c), brk = AI_BRK * freioDe(c);
  for (let a = 0; a <= 160; a += 10) {
    const k = Math.max(1e-4, Math.abs(kAt(c.dist + a)));
    const vs = Math.sqrt(STEER / (cf * k)) * 0.92;
    alvo = Math.min(alvo, Math.sqrt(vs * vs + 2 * brk * a));
  }
  c.v = c.v < alvo ? Math.min(alvo, c.v + AI_ACC * dt) : Math.max(alvo, c.v - brk * dt);
  const kN = kAt(c.dist + 30);
  let dT = Math.abs(kN) > 1 / 260 ? Math.sign(kN) * HW * 0.45 : c.lane;
  // desvio com "memória": decide uma vez e mantém por um tempo, sem ficar indo e voltando
  c.desvioT = Math.max(0, (c.desvioT || 0) - dt);
  if (c.desvioT <= 0 && c.v > 8) {
    for (const o of carros) {
      if (o === c) continue; const gap = o.dist - c.dist;
      if (gap > 0 && gap < 20 && Math.abs(o.d - c.d) < 2.6 && c.v > o.v + 0.5) { c.desvio = clamp(o.d + (o.d > 0 ? -3.6 : 3.6), -HW + 1.3, HW - 1.3); c.desvioT = 1.5; break; }
    }
  }
  if (c.desvioT > 0) dT = c.desvio;
  dT = clamp(dT, -HW + 1.3, HW - 1.3);
  const lat = 4.5 * Math.min(1, c.v / 15);
  const old = c.d; c.d += clamp(dT - c.d, -lat * dt, lat * dt); c.ddot = dt > 0 ? (c.d - old) / dt : 0;
  c.steer += (clamp(c.ddot / 4 + Math.sign(kN) * Math.min(1, Math.abs(kN) * 60), -1, 1) - c.steer) * Math.min(1, dt * 6);
  c.dist += c.v * dt;
}
function colisoes() {
  colidirQuebrados();
  for (let i = 0; i < carros.length; i++) for (let j = i + 1; j < carros.length; j++) {
    const a = carros[i], b = carros[j];
    if (a.pit || b.pit || a.abandonou || b.abandonou) continue;
    let fr = a, tr = b; if (b.dist > a.dist) { fr = b; tr = a; }
    if (fr.dist - tr.dist < 4.9 && Math.abs(fr.d - tr.d) < 1.9) {
      const dv = tr.v - fr.v; if (dv > 0) tr.v = fr.v * 0.92;
      tr.dist = fr.dist - 4.9;
      const push = (fr.d >= tr.d ? 1 : -1) * Math.min(0.12, (1.9 - Math.abs(fr.d - tr.d)) * 0.5); fr.d += push; tr.d -= push;
      if (fr === P || tr === P) batida();
      danoColisao(fr, tr, dv);
    }
  }
}
const tmpV = new THREE.Vector3();
function poseCar(c, dt) {
  const o = sample(c.dist, {});
  c.mesh.position.set(o.x + o.tz * c.d, 0, o.z - o.tx * c.d);
  c.ddotS = (c.ddotS || 0) + (c.ddot - (c.ddotS || 0)) * Math.min(1, dt * 8);
  const yaw = Math.atan2(o.tx, o.tz) + Math.atan2(c.ddotS, Math.max(c.v, 15));
  c.yaw = yaw; c.mesh.rotation.set(0, yaw + c.giro, -c.steer * 0.025 * (c.v / VMAX) + c.tomba);
  for (const r of c.mesh.userData.rodas) { r.spin.rotation.x += c.v / r.r * dt; if (r.frente) r.piv.rotation.y = c.steer * 0.32; }
  luzesCarro(c, dt);
}

/* ================= Poeira ================= */
const POE = 70, poeGeo = new THREE.BufferGeometry(), poePos = new Float32Array(POE * 3), poeVel = new Float32Array(POE * 3), poeVida = new Float32Array(POE);
poeGeo.setAttribute('position', new THREE.BufferAttribute(poePos, 3));
for (let i = 0; i < POE; i++) poePos[i * 3 + 1] = -50;
const poeira = new THREE.Points(poeGeo, new THREE.PointsMaterial({ color: '#b59a6e', size: 0.9, transparent: true, opacity: 0.55, depthWrite: false }));
poeira.frustumCulled = false; scene.add(poeira);
let poeIdx = 0;
function poeiraUpdate(dt) {
  if (dt > 0 && P && P.fora && P.v > 8) {
    for (let k = 0; k < 2; k++) {
      const i = poeIdx++ % POE, s = Math.random() < 0.5 ? -1 : 1, c = Math.cos(P.yaw), sn = Math.sin(P.yaw);
      const lx = s * 0.9, lz = -1.6;
      poePos[i * 3] = P.mesh.position.x + lx * c + lz * sn; poePos[i * 3 + 1] = 0.3; poePos[i * 3 + 2] = P.mesh.position.z - lx * sn + lz * c;
      poeVel[i * 3] = (Math.random() - 0.5) * 3; poeVel[i * 3 + 1] = 1 + Math.random() * 2; poeVel[i * 3 + 2] = (Math.random() - 0.5) * 3; poeVida[i] = 0.9;
    }
  }
  for (let i = 0; i < POE; i++) {
    if (poeVida[i] <= 0) continue; poeVida[i] -= dt;
    if (poeVida[i] <= 0) { poePos[i * 3 + 1] = -50; continue; }
    poePos[i * 3] += poeVel[i * 3] * dt; poePos[i * 3 + 1] += poeVel[i * 3 + 1] * dt; poePos[i * 3 + 2] += poeVel[i * 3 + 2] * dt;
  }
  poeGeo.attributes.position.needsUpdate = true;
}

/* ================= Câmera ================= */
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), alvoPos = new THREE.Vector3(), alvoLook = new THREE.Vector3();
let camIniciada = false, camYaw = 0, retroOn = salvo.retro !== false;
const camRet = new THREE.PerspectiveCamera(48, 3.2, 0.3, 7000);
function retroRect() {
  if (!retroOn || !(state === 'corrida' || state === 'pausa' || (state === 'fim' && fimT < 1.3)) || keys.tras) return null;
  const w = Math.round(clamp(innerWidth * (innerHeight < 520 ? 0.24 : 0.3), 120, 300)), h = Math.round(w / 3.2), top = Math.round($('hud').getBoundingClientRect().bottom) + 10;
  return { x: Math.round((innerWidth - w) / 2), y: top, w, h };
}
function desenharRetro() {
  const r = retroRect(), el = $('retro');
  if (!r) { if (!el.hidden) el.hidden = true; return; }
  if (el.hidden) el.hidden = false;
  el.style.cssText = `left:${r.x - 4}px;top:${r.y - 4}px;width:${r.w + 8}px;height:${r.h + 8}px`;
  const yGL = innerHeight - r.y - r.h;
  renderer.setScissorTest(true); renderer.setViewport(r.x, yGL, r.w, r.h); renderer.setScissor(r.x, yGL, r.w, r.h);
  renderer.shadowMap.autoUpdate = false; sprayMesh.visible = false; renderer.render(scene, camRet); sprayMesh.visible = true; renderer.shadowMap.autoUpdate = true;
  renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
}
function trocarRetro() { retroOn = !retroOn; salvo.retro = retroOn; salvar(); $('bRet').setAttribute('aria-pressed', retroOn); $('bRet').style.opacity = retroOn ? 1 : 0.45; aviso(retroOn ? 'RETROVISOR LIGADO' : 'RETROVISOR DESLIGADO'); }
function cameraUpdate(dt) {
  const c = P; if (!c) return;
  if (cerimonia) { cameraPodio(dt); return; }
  if (replay) { cameraReplay(); return; }
  const p = c.mesh.position, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  const cab = c.mesh.userData.cabeca;
  if (state === 'menu') {
    orbita += dt * 0.25;
    camera.fov = 50; camPos.set(p.x + Math.sin(orbita) * 9, 2.6, p.z + Math.cos(orbita) * 9); camLook.set(p.x, 0.6, p.z);
    cab.forEach(m => m.visible = true);
  } else if (keys.tras && state !== 'fim') {
    camera.fov = 70;
    camPos.set(p.x + fx * 3.2, 2.2, p.z + fz * 3.2); camLook.set(p.x - fx * 18, 1.0, p.z - fz * 18);
    cab.forEach(m => m.visible = true); camIniciada = false;
  } else if (camModo === 'onboard') {
    camera.fov = 78 + (c.v / VMAX) * 8;
    camPos.set(p.x + fx * 0.55, 1.17, p.z + fz * 0.55); camLook.set(p.x + fx * 30, 0.95, p.z + fz * 30);
    cab.forEach(m => m.visible = false);
  } else {
    camera.fov = 62 + (c.v / VMAX) * 10;
    if (!camIniciada) { camYaw = c.yaw; camIniciada = true; }
    let dy = c.yaw - camYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); camYaw += dy * (1 - Math.exp(-dt * 6));
    const cx = Math.sin(camYaw), cz = Math.cos(camYaw);
    camPos.set(p.x - cx * 7.2, 2.5, p.z - cz * 7.2); camLook.set(p.x + cx * 8, 1.0, p.z + cz * 8);
    cab.forEach(m => m.visible = true);
  }
  camera.position.copy(camPos);
  if (shake > 0) camera.position.add(tmpV.set((Math.random() - 0.5) * shake * 0.5, (Math.random() - 0.5) * shake * 0.3, (Math.random() - 0.5) * shake * 0.5));
  camera.lookAt(camLook); camera.updateProjectionMatrix();
  // câmera do retrovisor: em cima do carro, olhando para trás
  camRet.position.set(p.x - fx * 2.5, 1.25, p.z - fz * 2.5); camRet.lookAt(p.x - fx * 30, 0.8, p.z - fz * 30);
  sun.position.set(p.x + TEMA.sunOff[0], TEMA.sunOff[1], p.z + TEMA.sunOff[2]); sun.target.position.copy(p);
}

/* ================= Mapa ================= */
const mapa = $('mapa'), mctx = mapa.getContext('2d');
let mapaBase = null, mB = null;
function prepararMapa() {
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, PX[i]); maxX = Math.max(maxX, PX[i]); minZ = Math.min(minZ, PZ[i]); maxZ = Math.max(maxZ, PZ[i]); }
  const S = 260, pad = 22, e2 = (S - pad * 2) / Math.max(maxX - minX, maxZ - minZ);
  const ox = (S - (maxX - minX) * e2) / 2, oz = (S - (maxZ - minZ) * e2) / 2;
  mB = { f: (x, z) => [ox + (x - minX) * e2, oz + (z - minZ) * e2] };
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 9; g.beginPath();
  for (let i = 0; i <= N; i += 4) { const [x, y] = mB.f(PX[i % N], PZ[i % N]); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke(); g.strokeStyle = '#555a64'; g.lineWidth = 5; g.stroke();
  const o = sample(LINE_S, {}); const [lx, ly] = mB.f(o.x, o.z); g.fillStyle = '#fff'; g.fillRect(lx - 3, ly - 8, 6, 16);
  mapaBase = c;
}
function desenharMapa() {
  mctx.clearRect(0, 0, 260, 260); mctx.drawImage(mapaBase, 0, 0);
  for (const c of carros) {
    const [x, y] = mB.f(c.mesh.position.x, c.mesh.position.z);
    mctx.fillStyle = c === P ? '#ffd400' : c.abandonou ? '#6b7078' : c.mesh.userData.cor;
    mctx.beginPath(); mctx.arc(x, y, c === P ? 9 : 6, 0, Math.PI * 2); mctx.fill();
    if (c === P) { mctx.strokeStyle = '#111'; mctx.lineWidth = 3; mctx.stroke(); }
  }
}

