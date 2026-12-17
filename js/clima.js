/* Turbo GP 3D — Chuva: quando começa e para, gotas, spray dos carros e pista molhada.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
let chuvaI = 0, chuvaPlano = null, choveAntes = false;

// Sorteia quando vai chover nesta corrida (em fração da prova: 0 = largada, 1 = bandeirada).
function climaNovo() {
  const c = cfg.clima;
  if (c === 'chuva') chuvaPlano = { ini: -1, fim: 9, forca: 0.85 + Math.random() * 0.15 };
  else if (c === 'muda') { const ini = 0.12 + Math.random() * 0.33; chuvaPlano = { ini, fim: ini + 0.25 + Math.random() * 0.5, forca: 0.6 + Math.random() * 0.4 }; }
  else chuvaPlano = null;
  chuvaI = c === 'chuva' ? chuvaPlano.forca : 0;
  molhado = c === 'chuva' ? 0.85 : 0;
  choveAntes = c === 'chuva';
}

/* ---------- gotas: riscos que caem numa caixa que acompanha a câmera ---------- */
const GOTAS = 1500, CX = 70, CY = 36, CZ = 70;
const gGeo = new THREE.BufferGeometry(), gPos = new Float32Array(GOTAS * 6), gOff = new Float32Array(GOTAS * 3);
for (let i = 0; i < GOTAS; i++) { gOff[i * 3] = Math.random() * CX; gOff[i * 3 + 1] = Math.random() * CY; gOff[i * 3 + 2] = Math.random() * CZ; }
gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
const gotasMesh = new THREE.LineSegments(gGeo, new THREE.LineBasicMaterial({ color: '#d6dee8', transparent: true, opacity: 0.5, depthWrite: false, fog: false }));
gotasMesh.frustumCulled = false; gotasMesh.visible = false; scene.add(gotasMesh);
let quedaT = 0;
const embrulha = (o, c, B) => c + ((((o - c) % B) + B) % B) - B / 2;
function gotas(dt) {
  const n = Math.round(GOTAS * chuvaI * (1 - tunelF)); gotasMesh.visible = n > 0; if (!n) return;
  gGeo.setDrawRange(0, n * 2); quedaT += dt * 30;
  const cp = camera.position;
  for (let i = 0; i < n; i++) {
    const x = embrulha(gOff[i * 3], cp.x, CX), y = embrulha(gOff[i * 3 + 1] - quedaT, cp.y, CY), z = embrulha(gOff[i * 3 + 2], cp.z, CZ), j = i * 6;
    gPos[j] = x; gPos[j + 1] = y; gPos[j + 2] = z; gPos[j + 3] = x + 0.12; gPos[j + 4] = y + 1.1; gPos[j + 5] = z + 0.05;
  }
  gGeo.attributes.position.needsUpdate = true;
}

/* ---------- spray: água levantada pelos pneus traseiros ---------- */
const SPR = 600, sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(SPR * 3), sVel = new Float32Array(SPR * 3), sVida = new Float32Array(SPR);
for (let i = 0; i < SPR; i++) sPos[i * 3 + 1] = -50;
sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
const gotaTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const sprayMesh = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: '#e8edf3', map: gotaTex, size: 1.1, transparent: true, opacity: 0.22, depthWrite: false }));
sprayMesh.frustumCulled = false; scene.add(sprayMesh);
let sIdx = 0;
function spray(dt) {
  if (dt > 0 && molhado > 0.2 && P) {
    for (const c of carros) {
      if (c.v < 12 || Math.abs(c.dist - P.dist) > 90 || Math.random() > molhado * (c === P ? 0.45 : 1)) continue;
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
      for (let k = 0; k < 2; k++) {
        const i = sIdx++ % SPR, lx = (k ? 1 : -1) * 0.85, lz = -2.1;
        sPos[i * 3] = c.mesh.position.x + lx * cs + lz * sn; sPos[i * 3 + 1] = 0.35; sPos[i * 3 + 2] = c.mesh.position.z - lx * sn + lz * cs;
        const vf = c.v * 0.55;
        sVel[i * 3] = sn * vf + (Math.random() - 0.5) * 4; sVel[i * 3 + 1] = 1 + Math.random() * 2.2; sVel[i * 3 + 2] = cs * vf + (Math.random() - 0.5) * 4; sVida[i] = 0.55;
      }
    }
  }
  for (let i = 0; i < SPR; i++) {
    if (sVida[i] <= 0) continue; sVida[i] -= dt;
    if (sVida[i] <= 0) { sPos[i * 3 + 1] = -50; continue; }
    sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
  }
  sGeo.attributes.position.needsUpdate = true;
}

/* ---------- céu fechado, neblina e asfalto brilhando ---------- */
const corBase = new THREE.Color(), corChuva = new THREE.Color();
let nevoaAnt = -1;
function aplicarClima() {
  const T = TEMA, I = chuvaI, noite = PISTA.ceu === 'noite';
  scene.fog.near = T.fog[0] * (1 - 0.6 * I); scene.fog.far = T.fog[1] * (1 - 0.6 * I);
  corBase.set(T.fogCor || T.hor); corChuva.set(noite ? '#161c28' : '#7d8794');
  scene.fog.color.copy(corBase).lerp(corChuva, 0.7 * I);
  // dentro do túnel o sol some e fica mais escuro
  hemi.intensity = T.hemi[2] * (1 - 0.25 * I) * (1 - 0.55 * tunelF); sun.intensity = T.sun[1] * (1 - 0.75 * I) * (1 - 0.92 * tunelF);
  if (asfaltoMat) { asfaltoMat.roughness = 0.92 - 0.62 * molhado; asfaltoMat.metalness = 0.25 * molhado; asfaltoMat.color.setScalar(1 - 0.4 * molhado); }
  const nv = Math.round(I * 100) / 100;
  if (nv !== nevoaAnt) { nevoaAnt = nv; $('nevoa').style.opacity = String(nv * (noite ? 0.4 : 0.6)); }
}

function chuvaUpdate(dt) {
  let alvoI = 0;
  if (state === 'menu') alvoI = cfg.clima === 'chuva' ? 0.8 : 0;
  else if (chuvaPlano && P) {
    const f = clamp(progresso(P) / (L * LAPS), 0, 1);
    const chove = f >= chuvaPlano.ini && f < chuvaPlano.fim;
    alvoI = chove ? chuvaPlano.forca * (0.85 + 0.15 * Math.sin(raceTime * 0.3)) : 0;
    if (state === 'corrida' && chove !== choveAntes) { choveAntes = chove; aviso(chove ? 'CHUVA! 🌧️ CUIDADO NAS CURVAS' : 'A CHUVA PAROU ☀️'); narrar(chove ? 'chuva' : 'parou', {}, 2.5); }
  }
  if (dt > 0) {
    chuvaI += clamp(alvoI - chuvaI, -dt * 0.12, dt * 0.12);
    if (state === 'menu') molhado = cfg.clima === 'chuva' ? 0.85 : 0;
    else if (chuvaI > 0.15) molhado = Math.min(1, molhado + dt * 0.1 * chuvaI);
    else molhado = Math.max(0, molhado - dt * 0.012);
  }
  aplicarClima(); gotas(dt); spray(dt);
}
