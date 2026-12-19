/* Turbo GP 3D — Danos: peças que se soltam, fumaça, conserto no box e abandono.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */

/* ================= Ajustes ================= */
let danosOn = salvo.danos !== false;
const MAX_ABANDONOS = 3;      // rivais: sempre sobra gente para o pódio
const DANO_PECA = 0.25;       // a cada 25% de dano cai uma peça
const DANO_DIF = { facil: 0.55, normal: 0.85, dificil: 1.1 }; // quanto o carro do jogador sofre
let falhas = [], danoEventos = [], pecasSoltas = [], consertoAvisado = false;

function danosLargada() {
  consertoAvisado = false; falhas = [];
  // às vezes o motor de um rival quebra sozinho no meio da corrida
  if (danosOn && Math.random() < 0.45) falhas.push(0.25 + Math.random() * 0.5);
}
function limparDanos() {
  for (const p of pecasSoltas) descartarPeca(p);
  pecasSoltas = []; danoEventos = [];
  for (const s of [fumaca, fagulhas]) { s.vida.fill(0); for (let i = 0; i < s.n; i++) s.pos[i * 3 + 1] = -50; s.pontos.geometry.attributes.position.needsUpdate = true; }
}

/* ================= Peças do carro ================= */
// As peças ficam dentro da malha única do carro (mais leve). Para "arrancar" uma,
// os vértices dela são encolhidos para dentro do carro e uma cópia solta cai na pista.
function mostrarPeca(c, nome, mostra) {
  const m = c.mesh;
  if (nome.startsWith('roda')) { m.userData.rodas[+nome[4]].piv.visible = mostra; return; }
  for (const q of m.children) {
    if (q.userData.parte === nome) { q.visible = mostra; continue; }
    const faixa = q.userData.partes && q.userData.partes[nome]; if (!faixa) continue;
    const [ini, n] = faixa, at = q.geometry.attributes.position, guarda = q.userData.guarda || (q.userData.guarda = {});
    if (!guarda[nome]) guarda[nome] = at.array.slice(ini * 3, (ini + n) * 3);
    if (mostra) at.array.set(guarda[nome], ini * 3);
    else for (let i = ini; i < ini + n; i++) { at.array[i * 3] = 0; at.array[i * 3 + 1] = 0.35; at.array[i * 3 + 2] = 0; }
    at.needsUpdate = true;
  }
}
function copiaDaPeca(c, nome) {
  const m = c.mesh, g = new THREE.Group();
  if (nome.startsWith('roda')) {
    const r = m.userData.rodas[+nome[4]], k = r.spin.clone(); k.rotation.set(0, 0, 0);
    k.traverse(q => { q.userData.emprestada = true; }); g.add(k); g.userData.centro = r.piv.position.clone(); return g;
  }
  const caixa = new THREE.Box3(), tmp = new THREE.Vector3(), partes = [];
  for (const q of m.children) {
    const faixa = q.userData.partes && q.userData.partes[nome]; if (!faixa) continue;
    const [ini, n] = faixa, geo = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'uv']) { const at = q.geometry.attributes[a]; if (at) geo.setAttribute(a, new THREE.BufferAttribute(at.array.slice(ini * at.itemSize, (ini + n) * at.itemSize), at.itemSize)); }
    geo.computeBoundingBox(); caixa.union(geo.boundingBox); partes.push([geo, q.material]);
  }
  const centro = caixa.getCenter(new THREE.Vector3());
  for (const [geo, mat] of partes) { geo.translate(-centro.x, -centro.y, -centro.z); geo.computeBoundingSphere(); const k = new THREE.Mesh(geo, mat); k.castShadow = true; g.add(k); }
  // números e emojis colados na asa vão junto com ela
  for (const q of m.children) if (q.isMesh && q.userData.parte === nome) { const k = q.clone(); k.userData.emprestada = true; k.position.sub(tmp.copy(centro)); g.add(k); }
  g.userData.centro = centro; return g;
}
function descartarPeca(p) { scene.remove(p.grp); p.grp.traverse(o => { if (o.geometry && !o.userData.emprestada) o.geometry.dispose(); }); }

function perderPeca(c, nome) {
  if (c.perdidas.includes(nome)) return;
  const grp = copiaDaPeca(c, nome), fx = Math.sin(c.mesh.rotation.y), fz = Math.cos(c.mesh.rotation.y), v = c.v * (0.45 + Math.random() * 0.2);
  c.mesh.updateMatrixWorld(true);
  grp.position.copy(grp.userData.centro).applyMatrix4(c.mesh.matrixWorld); grp.quaternion.copy(c.mesh.quaternion);
  const lado = (Math.random() - 0.5) * 7;
  scene.add(grp);
  const p = { grp, roda: nome.startsWith('roda'), vel: new THREE.Vector3(fx * v + fz * lado, 2.5 + Math.random() * 3, fz * v - fx * lado), giro: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14), t: 0 };
  pecasSoltas.push(p); c.perdidas.push(nome); mostrarPeca(c, nome, false);
  danoEventos.push({ t: repRelogio, c, nome, p, caiu: true });
}
const PQ = new THREE.Quaternion(), PE = new THREE.Euler(), PEIXO = new THREE.Vector3();
function pecasUpdate(dt) {
  if (dt <= 0 || replay) return;
  for (const p of pecasSoltas) {
    p.t += dt; const g = p.grp, chao = p.roda ? 0.21 : 0.1;
    if (p.t > 30) { g.visible = false; continue; } // os fiscais recolhem
    if (p.t > 8) continue;
    p.vel.y -= 12 * dt; g.position.addScaledVector(p.vel, dt);
    if (g.position.y <= chao) {
      g.position.y = chao; p.vel.y = p.vel.y < -2 ? -p.vel.y * 0.35 : 0;
      const h = Math.hypot(p.vel.x, p.vel.z), k = h > 0 ? Math.max(0, h - 13 * dt) / h : 0; p.vel.x *= k; p.vel.z *= k; p.giro.multiplyScalar(Math.max(0, 1 - dt * 5));
      if (p.vel.y === 0) { // assenta deitada no chão
        PE.setFromQuaternion(g.quaternion, 'YXZ'); PE.set(0, PE.y, p.roda ? Math.PI / 2 : 0, 'YXZ'); g.quaternion.slerp(PQ.setFromEuler(PE), Math.min(1, dt * 6));
      }
    }
    const w = p.giro.length(); if (w > 0.05) g.quaternion.premultiply(PQ.setFromAxisAngle(PEIXO.copy(p.giro).divideScalar(w), w * dt));
  }
}
// No replay as peças voltam para o lugar e caem de novo na hora certa.
function danosReplay(t) {
  for (const e of danoEventos) {
    const caiu = t >= e.t; if (caiu === e.caiu) continue;
    e.caiu = caiu; mostrarPeca(e.c, e.nome, !caiu); e.p.grp.visible = caiu && e.p.t <= 30;
  }
}

/* ================= Fumaça e fagulhas ================= */
function sistemaPontos(n, opcoes) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), cor = new Float32Array(n * 3).fill(1);
  for (let i = 0; i < n; i++) pos[i * 3 + 1] = -50;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  const pontos = new THREE.Points(geo, new THREE.PointsMaterial({ map: gotaTex, transparent: true, depthWrite: false, vertexColors: true, ...opcoes }));
  pontos.frustumCulled = false; scene.add(pontos);
  return { n, i: 0, pos, cor, pontos, vel: new Float32Array(n * 3), vida: new Float32Array(n) };
}
const fumaca = sistemaPontos(170, { size: 2, opacity: 0.4 }), fagulhas = sistemaPontos(80, { size: 0.22, opacity: 1 });
function soltar(s, x, y, z, vx, vy, vz, vida, r, g, b) {
  const j = s.i++ % s.n, k = j * 3;
  s.pos[k] = x; s.pos[k + 1] = y; s.pos[k + 2] = z; s.vel[k] = vx; s.vel[k + 1] = vy; s.vel[k + 2] = vz; s.vida[j] = vida;
  s.cor[k] = r; s.cor[k + 1] = g; s.cor[k + 2] = b; s.pontos.geometry.attributes.color.needsUpdate = true;
}
function faiscar(c) {
  const p = c.mesh.position, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  for (let i = 0; i < 26; i++) soltar(fagulhas, p.x + fx * 1.5, 0.35, p.z + fz * 1.5, fx * c.v * 0.5 + (Math.random() - 0.5) * 12, 1 + Math.random() * 6, fz * c.v * 0.5 + (Math.random() - 0.5) * 12, 0.5 + Math.random() * 0.5, 1, 0.55 + Math.random() * 0.4, 0.15);
}
function moverPontos(s, dt, gravidade) {
  for (let j = 0; j < s.n; j++) {
    if (s.vida[j] <= 0) continue; const k = j * 3; s.vida[j] -= dt;
    if (s.vida[j] <= 0) { s.pos[k + 1] = -50; continue; }
    s.vel[k + 1] -= gravidade * dt; s.pos[k] += s.vel[k] * dt; s.pos[k + 1] = Math.max(0.05, s.pos[k + 1] + s.vel[k + 1] * dt); s.pos[k + 2] += s.vel[k + 2] * dt;
  }
  s.pontos.geometry.attributes.position.needsUpdate = true;
}
function fumacaUpdate(dt) {
  if (dt <= 0) return;
  if (state !== 'menu' && !cerimonia) for (const c of carros) {
    const quebrado = c.abandonou && (!replay || replay.t >= c.abT);
    if (!quebrado && !(c.dano >= 0.5 && !replay)) continue;
    // carro parado há muito tempo só solta um fiozinho de fumaça
    const taxa = quebrado ? (c.ab.t < 9 ? 22 : 5) : 7; if (Math.random() > taxa * dt) continue;
    const m = c.mesh, fx = Math.sin(m.rotation.y), fz = Math.cos(m.rotation.y), t = quebrado && c.ab.motivo === 'batida' ? 0.22 + Math.random() * 0.15 : 0.6 + Math.random() * 0.25;
    soltar(fumaca, m.position.x - fx * 1.4, 0.8, m.position.z - fz * 1.4, (Math.random() - 0.5) * 1.2 + fx * c.v * 0.3, 1.2 + Math.random() * 1.4, (Math.random() - 0.5) * 1.2 + fz * c.v * 0.3, 2.2 + Math.random(), t, t, t * 1.04);
  }
  moverPontos(fumaca, dt, 0); moverPontos(fagulhas, dt, 12);
}

/* ================= Dano ================= */
// quanto: 0 a 1 · tras: levou a pancada por trás · lado: -1 ou 1, o lado que bateu
function danificar(c, quanto, { tras = false, lado = 1 } = {}) {
  if (!danosOn || state !== 'corrida' || c.abandonou || c.pit || raceTime < (c.danoT || 0)) return;
  c.danoT = raceTime + (c === P ? 1 : 2);
  let d = c.dano + quanto * (c === P ? DANO_DIF[cfg.dif] : 0.6);
  if (c !== P && rivaisFora() >= MAX_ABANDONOS) d = Math.min(d, 0.95);
  c.dano = Math.min(1, d); faiscar(c);
  const antes = c.perdidas.length, a = lado < 0 ? 'asaE' : 'asaD', b = lado < 0 ? 'asaD' : 'asaE';
  const ordem = tras ? ['asaT', a, b] : [a, b, 'asaT'], n = Math.min(3, Math.floor(c.dano / DANO_PECA + 1e-6));
  for (const nome of ordem) if (c.perdidas.length < n) perderPeca(c, nome);
  if (c.dano >= 1) { abandonar(c, 'batida', lado); return; }
  if (c === P && c.perdidas.length > antes) {
    aviso(c.dano >= 0.75 ? 'QUASE QUEBRANDO! VÁ AO BOX 🔧' : 'PERDEU UMA PEÇA! VÁ AO BOX 🔧');
    if (!consertoAvisado) { consertoAvisado = true; narrar('peca', {}, 2); }
  }
}
const danoMuro = v => 0.1 + 0.4 * (v / VMAX) ** 2;
// batida entre carros: só conta quando a diferença de velocidade é grande
function danoColisao(fr, tr, dv) {
  if (dv < 5) return;
  const q = 0.06 + dv / VMAX * 0.7, lado = fr.d >= tr.d ? 1 : -1;
  danificar(tr, q, { lado });
  danificar(fr, q * (fr === P ? 0.35 : 0.6), { tras: true, lado: -lado }); // quem leva por trás sofre menos
}
const rivaisFora = () => carros.filter(c => c !== P && c.abandonou).length;

function consertar(c) {
  for (const nome of c.perdidas) mostrarPeca(c, nome, true);
  danoEventos = danoEventos.filter(e => e.c !== c); c.perdidas = []; c.dano = 0;
  if (c === P) consertoAvisado = false;
}
const tempoConserto = c => c.dano > 0 ? 0.8 + c.dano * 2 : 0;

/* ================= Abandono ================= */
function abandonar(c, motivo, lado) {
  if (c.abandonou || c.pit) return;
  c.abandonou = true; c.abT = repRelogio; c.batido = Infinity; c.querBox = false; c.drs = false; c.dano = 1;
  const s = lado || (c.d >= 0 ? 1 : -1);
  c.ab = { t: 0, motivo, lado: Math.abs(c.d) > HW ? Math.sign(c.d) : s, giroV: motivo === 'batida' ? (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 2) : 0 };
  if (motivo === 'batida') {
    perderPeca(c, s > 0 ? 'asaD' : 'asaE'); perderPeca(c, s > 0 ? 'roda0' : 'roda1'); // rodas 0 e 1: dianteiras, lado + e lado −
    c.tomba = s > 0 ? -0.05 : 0.05; faiscar(c);
  }
  if (c === P) { $('boxEsc').hidden = true; aviso('O CARRO QUEBROU! 💥'); narrar('abandonoEu', {}, 3); ruido(); return; }
  aviso(`${c.nome.toUpperCase()} ABANDONOU ${motivo === 'batida' ? '💥' : '💨'}`); narrar('abandonoRival', {}, 3);
  if (Math.abs(c.dist - P.dist) < 120) ruido();
  if (!scUsado && voltasFaltando(lider()) >= 1 && Math.random() < (motivo === 'batida' ? 0.7 : 0.25)) setTimeout(chamarSafetyCar, 1200);
}
// O carro quebrado desliza (ou roda) para fora da pista e para perto do muro.
function abandonoUpdate(c, dt) {
  const a = c.ab, tunel = dentroTunel(c.dist); a.t += dt;
  const fim = WALL - 1.5, chegou = Math.abs(c.d) >= fim - 0.1;
  const alvoV = tunel ? 14 : chegou ? 0 : 9, freio = a.motivo === 'batida' ? 20 : 11; // não para dentro do túnel
  c.v = c.v > alvoV ? Math.max(alvoV, c.v - freio * dt) : Math.min(alvoV, c.v + 6 * dt);
  const lim = tunel ? TUNEL_W - 1.1 : Math.max(fim, Math.abs(c.d)), old = c.d, lat = a.motivo === 'batida' ? 9 : 5.5;
  c.d = clamp(c.d + clamp(a.lado * lim - c.d, -lat * dt, lat * dt), -WALL, WALL);
  c.ddot = dt > 0 ? (c.d - old) / dt : 0; c.steer *= Math.max(0, 1 - dt * 3);
  c.giro += a.giroV * Math.min(1, c.v / 25) * dt;
  c.dist += c.v * dt;
}
// Quem passa raspando num carro quebrado bate nele, mesmo que já tenha dado outra volta.
function colidirQuebrados() {
  for (const c of carros) {
    if (!c.abandonou) continue;
    for (const o of carros) {
      if (o === c || o.pit || o.abandonou || Math.abs(o.d - c.d) >= 1.9) continue;
      const gap = ((c.dist - o.dist + L / 2) % L + L) % L - L / 2; if (Math.abs(gap) >= 4.9) continue;
      const dv = o.v - c.v;
      if (gap > 0 && dv > 0) { danificar(o, 0.06 + dv / VMAX * 0.6, { lado: c.d >= o.d ? 1 : -1 }); if (dv > 5 && o === P) batida(); o.v = Math.max(c.v, o.v * 0.5); }
      // empurra sempre para o lado da pista, para ninguém ficar preso no muro
      const dir = Math.abs(c.d) > HW ? -Math.sign(c.d) : o.d >= c.d ? 1 : -1; o.d += dir * 0.15;
    }
  }
}

/* ================= Por quadro ================= */
function danosUpdate() {
  if (falhas.length && progresso(lider()) > falhas[0] * L * LAPS) {
    falhas.shift();
    const cand = carros.filter(c => c !== P && !c.pit && !c.abandonou && c !== lider());
    if (danosOn && cand.length && rivaisFora() < MAX_ABANDONOS) abandonar(cand[Math.floor(Math.random() * cand.length)], 'motor');
  }
  if (P.abandonou && ((P.ab.t > 2.5 && P.v < 0.5) || P.ab.t > 6)) terminar();
}
function danosHud() {
  const vida = danosOn ? Math.ceil(100 * (1 - P.dano)) : -1;
  if (hudCache.dano === vida) return; hudCache.dano = vida;
  const t = $('tDano'); t.hidden = !danosOn; t.textContent = `🛠️ ${vida}%`; t.setAttribute('aria-label', `Estado do carro: ${vida}%`);
  t.style.color = vida <= 25 ? '#ff6b6b' : vida <= 60 ? '#ffc04d' : ''; t.style.opacity = vida < 100 ? 1 : '';
}
