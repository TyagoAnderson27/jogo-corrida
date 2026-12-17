/* Turbo GP 3D — Cerimônia do pódio no fim de cada corrida: os 3 primeiros sobem, recebem os troféus e estouram o champanhe.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
let cerimonia = null;
const PODIO_S = LINE_S + 70; // na reta principal, depois do pórtico

/* ---------- peças ---------- */
function trofeuMesh(cor, esc) {
  const mat = new THREE.MeshStandardMaterial({ color: cor, metalness: 0.95, roughness: 0.22, envMap: reflexoCarros(), envMapIntensity: 1.2 });
  const perfil = [[0, 0], [0.11, 0], [0.11, 0.05], [0.05, 0.07], [0.03, 0.14], [0.03, 0.2], [0.06, 0.23], [0.13, 0.3], [0.15, 0.42], [0.145, 0.44], [0.13, 0.31], [0.055, 0.25], [0, 0.24]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 20), mat));
  for (const s of [-1, 1]) { const asa = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), mat); asa.position.set(s * 0.15, 0.36, 0); asa.rotation.z = -s * Math.PI / 2; g.add(asa); }
  g.scale.setScalar(esc); return g;
}
function garrafaMesh() {
  const g = new THREE.Group(), vidro = new THREE.MeshStandardMaterial({ color: '#1f5a2c', roughness: 0.25, metalness: 0.3 });
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12), vidro); corpo.position.y = 0.11; g.add(corpo);
  const ombro = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.055, 0.07, 12), vidro); ombro.position.y = 0.255; g.add(ombro);
  const gargalo = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 10), new THREE.MeshStandardMaterial({ color: '#d9b24a', metalness: 0.8, roughness: 0.3 })); gargalo.position.y = 0.33; g.add(gargalo);
  const rotulo = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#f4ecd2' })); rotulo.position.y = 0.12; g.add(rotulo);
  const bico = new THREE.Object3D(); bico.position.y = 0.38; g.add(bico);
  g.userData.bico = bico; return g;
}
// Piloto de macacão na cor do carro, boné na cor dos detalhes. Frente = +z.
function pilotoMesh(cor, cor2) {
  const g = new THREE.Group();
  const mac = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.65 });
  const det = new THREE.MeshStandardMaterial({ color: cor2, roughness: 0.5 });
  const pele = new THREE.MeshStandardMaterial({ color: '#e2ad84', roughness: 0.7 });
  const preto = new THREE.MeshStandardMaterial({ color: '#1b1b1f', roughness: 0.6 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  for (const s of [-1, 1]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.85, 0.24), mac), s * 0.12, 0.47, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.1, 0.32), preto), s * 0.12, 0.05, 0.04);
  }
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.72, 14), mac), 0, 1.24, 0);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.08, 14), det), 0, 0.9, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.03), det), 0, 1.38, 0.255);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 10), pele), 0, 1.63, 0);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), pele), 0, 1.79, 0);
  add(new THREE.Mesh(new THREE.SphereGeometry(0.158, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), det), 0, 1.81, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.17), det), 0, 1.83, 0.17);
  for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), preto), s * 0.055, 1.8, 0.135); // olhos
  const bracos = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(s * 0.34, 1.52, 0); g.add(piv);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.13), mac); b.position.y = -0.31; b.castShadow = true; piv.add(b);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), pele); m.position.y = -0.66; piv.add(m);
    bracos.push(piv);
  }
  g.userData.bracos = bracos; // [esquerdo, direito] do ponto de vista do piloto: -x e +x
  return g;
}
function podioTex(n) {
  const cores = ['', ['#ffe066', '#c99700'], ['#f1f3f5', '#9aa3ad'], ['#f0b27a', '#a85a22']][n];
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, cores[0]); gr.addColorStop(1, cores[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.75)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 italic 150px system-ui,sans-serif'; g.fillText(String(n), w / 2, h / 2 + 8);
  });
}
function fundoTex() {
  return canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0e1a3a'); gr.addColorStop(1, '#1b2d63');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.font = '900 italic 30px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let y = 30, i = 0; y < h - 90; y += 56, i++) for (let x = (i % 2) * 90 + 40; x < w; x += 180) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillText('TURBO GP', x, y); }
    let s = 120; const txt = 'GP ' + PISTA.nome.toUpperCase();
    do { g.font = `900 italic ${s}px system-ui,sans-serif`; s -= 4; } while (g.measureText(txt).width > w - 80 || s > 104);
    // texto no alto, acima da cabeça dos pilotos
    g.fillStyle = '#ff2a2a'; g.font = '900 italic 50px system-ui,sans-serif'; g.fillText('TURBO', w / 2, 52);
    g.fillStyle = '#fff'; g.font = `900 italic ${s}px system-ui,sans-serif`; g.fillText(txt, w / 2, 140);
    if (PISTA.pais !== PISTA.nome) { g.fillStyle = '#ffd400'; g.font = '800 30px system-ui,sans-serif'; g.fillText(PISTA.pais.toUpperCase(), w / 2, 212); }
    for (let x = 0, i = 0; x < w; x += 32, i++) { g.fillStyle = i % 2 ? '#111' : '#fff'; g.fillRect(x, h - 64, 32, 32); g.fillStyle = i % 2 ? '#fff' : '#111'; g.fillRect(x, h - 32, 32, 32); }
  });
}

/* ---------- partículas: champanhe e confete ---------- */
const CHAMP = 420, CONF = 520;
function particulas(qtd, mat) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(qtd * 3);
  for (let i = 0; i < qtd; i++) pos[i * 3 + 1] = -50;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; return pts;
}

/* ---------- montar e desmontar ---------- */
function iniciarCerimonia() {
  fecharCerimonia();
  const top = resultado.lista.slice(0, 3).map(l => l.c);
  const grp = new THREE.Group();
  const palco = new THREE.Mesh(new THREE.BoxGeometry(11, 0.3, 6.5), new THREE.MeshStandardMaterial({ color: '#13203f', roughness: 0.8 }));
  palco.position.set(0, 0.15, 0.5); palco.receiveShadow = true; grp.add(palco);
  const tapete = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.5), new THREE.MeshStandardMaterial({ color: '#b3121f', roughness: 1 }));
  tapete.rotation.x = -Math.PI / 2; tapete.position.set(0, 0.31, 2.4); grp.add(tapete);
  const branco = new THREE.MeshStandardMaterial({ color: '#f1f3f5', roughness: 0.6 }), vermelho = new THREE.MeshStandardMaterial({ color: '#c41623', roughness: 0.7 });
  const DEG = [null, [0, 1.5], [-2.3, 1.0], [2.3, 0.65]]; // [x, altura] de cada lugar
  for (let n = 1; n <= 3; n++) {
    const [x, h] = DEG[n], frente = new THREE.MeshStandardMaterial({ map: podioTex(n), roughness: 0.5 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), [branco, branco, vermelho, branco, frente, branco]);
    b.position.set(x, 0.3 + h / 2, 0); b.castShadow = b.receiveShadow = true; grp.add(b);
  }
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), new THREE.MeshStandardMaterial({ map: fundoTex(), roughness: 0.7, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0 }));
  fundo.material.emissiveMap = fundo.material.map; fundo.material.emissiveIntensity = PISTA.ceu === 'noite' ? 0.7 : 0.15;
  fundo.position.set(0, 3.6, -2.4); grp.add(fundo);
  const poste = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: 0.5, roughness: 0.5 });
  for (const x of [-6.6, 6.6]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.35, 7, 0.35), poste); q.position.set(x, 3.5, -2.45); q.castShadow = true; grp.add(q); }

  const pilotos = top.map((c, i) => {
    if (!c) return null;
    const u = c.mesh.userData, pl = pilotoMesh(u.cor, u.cor2 || '#f2f2f2'), [x, h] = DEG[i + 1];
    pl.position.set(x, 0.3 + h, 0); grp.add(pl);
    const tr = trofeuMesh(['#f2c230', '#d6dbe0', '#cd7f45'][i], i === 0 ? 1.35 : 1.05);
    tr.rotation.x = Math.PI; tr.position.y = -0.7; tr.scale.multiplyScalar(0.001); pl.userData.bracos[1].add(tr);
    const gf = garrafaMesh(); gf.rotation.x = Math.PI; gf.position.y = -0.68; pl.userData.bracos[0].add(gf);
    return { pl, tr, gf, esc: i === 0 ? 1.35 : 1.05, fase: i * 0.7, x, base: 0.3 + h };
  });
  place(grp, PODIO_S, 0, Math.PI); scene.add(grp); grp.updateMatrixWorld(true);

  // carros: os 3 primeiros estacionados na frente, o resto some
  const vagas = [[0, 7, Math.PI / 2], [-6.6, 4.2, 0.55], [6.6, 4.2, -0.55]], tmp = new THREE.Vector3();
  for (const c of carros) {
    c.v = 0; const i = top.indexOf(c);
    if (i < 0) { c.mesh.visible = false; continue; }
    const [x, z, ry] = vagas[i];
    c.mesh.position.copy(tmp.set(x, 0, z).applyMatrix4(grp.matrixWorld)); c.mesh.rotation.set(0, grp.rotation.y + ry, 0);
    for (const r of c.mesh.userData.rodas) if (r.frente) r.piv.rotation.y = 0;
    c.mesh.userData.cabeca.forEach(m => m.visible = false); // o piloto está no pódio
  }

  const champ = particulas(CHAMP, new THREE.PointsMaterial({ color: '#fff4cf', map: gotaTex, size: 0.22, transparent: true, opacity: 0.85, depthWrite: false }));
  const confGeo = particulas(CONF, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, depthWrite: false }));
  const cores = new Float32Array(CONF * 3), cc = new THREE.Color(), paleta = ['#ff2a2a', '#ffd400', '#1f5bff', '#00a65a', '#ff3f9a', '#ffffff'];
  const cp = confGeo.geometry.attributes.position.array, cv = new Float32Array(CONF * 3);
  for (let i = 0; i < CONF; i++) {
    cc.set(paleta[i % paleta.length]); cores.set([cc.r, cc.g, cc.b], i * 3);
    cp[i * 3] = (Math.random() - 0.5) * 14; cp[i * 3 + 1] = 2 + Math.random() * 9; cp[i * 3 + 2] = (Math.random() - 0.5) * 10 + 1;
    cv[i * 3] = Math.random() * 6; cv[i * 3 + 1] = 0.6 + Math.random() * 0.9;
  }
  confGeo.geometry.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  grp.add(confGeo); scene.add(champ);

  cerimonia = { t: 0, grp, pilotos, champ, cIdx: 0, cVel: new Float32Array(CHAMP * 3), cVida: new Float32Array(CHAMP), conf: confGeo, cv, resultado: false };
  for (const id of ['hud', 'mapa', 'ctl', 'retro']) $(id).hidden = true;
  const med = ['🥇', '🥈', '🥉'];
  $('cerPista').textContent = 'GP ' + PISTA.nome;
  $('cerLista').innerHTML = resultado.lista.slice(0, 3).map((l, i) => `<li class="${l.eu ? 'eu' : ''}">${med[i]} ${esc(l.nome)}</li>`).join('');
  $('cerim').hidden = false; $('bCerOk').focus();
  torcidaExtra = 0.35; fanfarra(); setTimeout(() => { if (cerimonia) fanfarra(); }, 1400);
}
function verResultado() {
  if (!cerimonia || cerimonia.resultado) return;
  cerimonia.resultado = true; $('cerim').hidden = true; mostrarFim();
}
function fecharCerimonia() {
  $('cerim').hidden = true;
  if (!cerimonia) return;
  for (const o of [cerimonia.grp, cerimonia.champ]) {
    scene.remove(o);
    o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) [].concat(q.material).forEach(m => { if (m.map && m.map !== gotaTex) m.map.dispose(); m.dispose(); }); });
  }
  cerimonia = null;
}

/* ---------- animação ---------- */
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
function podioUpdate(dt) {
  const C = cerimonia; C.t += dt; const t = C.t;
  C.pilotos.forEach((p, i) => {
    if (!p) return;
    const [bE, bD] = p.pl.userData.bracos, tE = 1.2 + p.fase, tG = 3.4 + p.fase * 0.5;
    // pulinhos de alegria
    p.pl.position.y = p.base + Math.max(0, Math.sin((t - p.fase) * 7)) * (t > tE ? 0.12 : 0.05) * (i === 0 ? 1.4 : 1);
    // braço direito levanta o troféu
    const k = clamp((t - tE) / 0.6, 0, 1), e = k * k * (3 - 2 * k);
    bD.rotation.x = -2.9 * e; bD.rotation.z = 0.25 * e + (t < tE ? Math.sin(t * 3 + i) * 0.15 : 0);
    p.tr.scale.setScalar(p.esc * Math.max(0.001, e));
    // braço esquerdo: acena e depois aponta a garrafa para os outros
    const kg = clamp((t - tG) / 0.5, 0, 1);
    bE.rotation.x = -(0.4 + 0.3 * Math.sin(t * 5 + i)) * (1 - kg) - 2.1 * kg;
    bE.rotation.z = -0.2 * (1 - kg) + Math.sin(t * 2.2 + i) * 0.25 * kg;
    p.pl.rotation.y = kg * (i === 0 ? Math.sin(t * 0.9) * 0.6 : i === 1 ? 0.5 : -0.5); // 2º e 3º viram para o vencedor
    // champanhe saindo do bico da garrafa
    if (kg > 0.8 && dt > 0) {
      C.grp.updateMatrixWorld(true);
      const bico = p.gf.userData.bico, a = tmpA, b = tmpB;
      bico.getWorldPosition(a); p.gf.getWorldPosition(b); b.subVectors(a, b).normalize();
      for (let n = 0; n < 5; n++) {
        const j = C.cIdx++ % CHAMP, pa = C.champ.geometry.attributes.position.array, vel = 7 + Math.random() * 4;
        pa[j * 3] = a.x; pa[j * 3 + 1] = a.y; pa[j * 3 + 2] = a.z;
        C.cVel[j * 3] = b.x * vel + (Math.random() - 0.5) * 2.2; C.cVel[j * 3 + 1] = b.y * vel + Math.random() * 1.5; C.cVel[j * 3 + 2] = b.z * vel + (Math.random() - 0.5) * 2.2;
        C.cVida[j] = 1.1;
      }
    }
  });
  const pa = C.champ.geometry.attributes.position.array;
  for (let j = 0; j < CHAMP; j++) {
    if (C.cVida[j] <= 0) continue; C.cVida[j] -= dt;
    if (C.cVida[j] <= 0 || pa[j * 3 + 1] < 0.1) { pa[j * 3 + 1] = -50; C.cVida[j] = 0; continue; }
    C.cVel[j * 3 + 1] -= 9.8 * dt;
    pa[j * 3] += C.cVel[j * 3] * dt; pa[j * 3 + 1] += C.cVel[j * 3 + 1] * dt; pa[j * 3 + 2] += C.cVel[j * 3 + 2] * dt;
  }
  C.champ.geometry.attributes.position.needsUpdate = true;
  // confete caindo devagar, balançando
  const cp = C.conf.geometry.attributes.position.array;
  for (let i = 0; i < CONF; i++) {
    cp[i * 3 + 1] -= C.cv[i * 3 + 1] * dt; cp[i * 3] += Math.sin(t * 2 + C.cv[i * 3]) * 0.4 * dt;
    if (cp[i * 3 + 1] < 0.3) { cp[i * 3 + 1] = 9 + Math.random() * 3; cp[i * 3] = (Math.random() - 0.5) * 14; }
  }
  C.conf.geometry.attributes.position.needsUpdate = true;
  if (t > 9.5) verResultado();
}
function cameraPodio(dt) {
  const C = cerimonia, t = C.t, k = clamp(t / 6, 0, 1), e = k * k * (3 - 2 * k);
  // com o resultado aberto a câmera sobe um pouco para o pódio aparecer acima do quadro
  const dist = 17 - 6.5 * e, alt = 4.2 - 1.5 * e, lado = Math.sin(t * 0.3) * 3.2;
  C.grp.updateMatrixWorld(true);
  camera.fov = 50;
  camera.position.copy(tmpA.set(lado, alt, dist).applyMatrix4(C.grp.matrixWorld));
  camera.lookAt(tmpB.set(0, C.resultado ? 1.4 : 2.2, 0).applyMatrix4(C.grp.matrixWorld)); camera.updateProjectionMatrix();
  const c = C.grp.position;
  sun.position.set(c.x + TEMA.sunOff[0], TEMA.sunOff[1], c.z + TEMA.sunOff[2]); sun.target.position.copy(c);
}
