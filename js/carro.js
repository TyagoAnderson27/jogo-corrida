/* Turbo GP 3D — Modelo 3D do carro de F1 (estilo carros atuais, com efeito solo).
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais.
   Eixos do carro: +z = frente, x = lados, y = para cima. */
/* ================= Carro de F1 ================= */
function numeroTex(num) {
  return canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; g.font = '900 italic 72px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 64, 68); });
}
const tyreMat = new THREE.MeshStandardMaterial({ color: '#121212', roughness: 0.88 });
const rimMat = new THREE.MeshStandardMaterial({ color: '#1d1d20', metalness: 0.8, roughness: 0.3 });
const capaMat = new THREE.MeshStandardMaterial({ color: '#0c0c0f', metalness: 0.4, roughness: 0.4 });
const carbonMat = new THREE.MeshStandardMaterial({ color: '#131317', roughness: 0.42, metalness: 0.35 });
const helmetMat = new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.3, metalness: 0.1 });
const bandMat = new THREE.MeshStandardMaterial({ color: '#f5c400', roughness: 0.6 });
const brilhoTex = canvasTex(64, 64, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,80,60,1)'); r.addColorStop(0.35, 'rgba(255,20,20,.55)'); r.addColorStop(1, 'rgba(255,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});

// Casco afinado: liga seções octogonais (com cantos chanfrados) ao longo do carro.
// Cada seção é [z, largura, altura, centroY]. Quinas vivas nos lados, suave no comprimento.
function casco(secs, mat, cx = 0) {
  const perfil = ([z, w, h, y]) => {
    const a = w / 2, b = h / 2, c = Math.min(w, h) * 0.32, c2 = c * 0.45;
    return [[a - c, b], [-(a - c), b], [-a, b - c], [-a, -b + c2], [-(a - c2), -b], [a - c2, -b], [a, -b + c2], [a, b - c]].map(([x, yy]) => [cx + x, y + yy, z]);
  };
  const S = secs.map(perfil), n = S.length, pos = [], idx = [];
  for (let s = 0; s < 8; s++) {
    const base = pos.length / 3;
    for (let i = 0; i < n; i++) pos.push(...S[i][s], ...S[i][(s + 1) % 8]);
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  for (const [i, frente] of [[0, true], [n - 1, false]]) {
    const base = pos.length / 3, [z, , , y] = secs[i];
    pos.push(cx, y, z); for (const p of S[i]) pos.push(...p);
    for (let k = 0; k < 8; k++) { const a = base + 1 + k, b = base + 1 + (k + 1) % 8; frente ? idx.push(base, a, b) : idx.push(base, b, a); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}
// Peça fina recortada de um desenho visto de lado (pontos [z, y]), com espessura em x.
function perfilLado(pts, esp, mat) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false }); geo.translate(0, 0, -esp / 2); geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}
// Peça fina recortada de um desenho visto de cima (pontos [x, z]), com espessura em y.
function perfilCima(pts, esp, mat) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

function makeCar(cor, num) {
  const g = new THREE.Group();
  const body = new THREE.MeshPhysicalMaterial({ color: cor, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 });
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(cor).multiplyScalar(0.35), metalness: 0.4, roughness: 0.45 });
  const acento = new THREE.MeshStandardMaterial({ color: new THREE.Color(cor).lerp(new THREE.Color('#ffffff'), 0.75), metalness: 0.3, roughness: 0.35 });
  const por = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const caixa = (w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) => por(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, rx, ry, rz);

  // assoalho com efeito solo (bordas que abrem antes dos pontões e fecham antes das rodas traseiras)
  const meio = [[0.2, 1.05], [0.62, 0.62], [0.78, 0.1], [0.8, -0.85], [0.64, -1.12], [0.56, -1.98]];
  por(perfilCima([...meio, ...meio.slice().reverse().map(([x, z]) => [-x, z])], 0.035, carbonMat), 0, 0.05, 0);
  for (const s of [-1, 1]) caixa(0.03, 0.06, 1.0, carbonMat, s * 0.79, 0.1, -0.35);           // borda do assoalho
  caixa(1.1, 0.04, 0.32, carbonMat, 0, 0.14, -2.1, 0.32);                                         // difusor

  // monocoque + bico fino e longo
  por(casco([[2.98, 0.15, 0.09, 0.2], [2.5, 0.24, 0.16, 0.26], [1.8, 0.36, 0.26, 0.34], [1.05, 0.5, 0.36, 0.43],
    [0.35, 0.62, 0.44, 0.46], [-0.45, 0.56, 0.48, 0.48], [-1.25, 0.4, 0.4, 0.46], [-1.95, 0.2, 0.22, 0.38], [-2.18, 0.13, 0.13, 0.35]], body));
  // faixa de destaque em cima do bico
  por(casco([[2.7, 0.06, 0.012, 0.325], [2.5, 0.07, 0.012, 0.346], [1.8, 0.09, 0.012, 0.476], [1.1, 0.1, 0.012, 0.6]], acento));

  // pontões com entrada fina e a "rampa" que desce para trás (downwash)
  for (const s of [-1, 1]) {
    por(casco([[0.62, 0.3, 0.3, 0.42], [0.45, 0.42, 0.36, 0.42], [-0.25, 0.46, 0.34, 0.4], [-0.95, 0.32, 0.2, 0.3], [-1.45, 0.14, 0.1, 0.22]], body, s * 0.56));
    caixa(0.36, 0.06, 0.04, carbonMat, s * 0.56, 0.52, 0.63);   // boca da entrada de ar
    caixa(0.36, 0.03, 0.03, dark, s * 0.56, 0.29, 0.62);
  }
  // capô do motor, entrada de ar sobre o piloto e barbatana
  por(casco([[0.3, 0.24, 0.2, 0.8], [-0.25, 0.34, 0.3, 0.74], [-0.95, 0.24, 0.24, 0.63], [-1.75, 0.1, 0.12, 0.5]], body));
  por(casco([[0.12, 0.05, 0.011, 0.9], [-0.3, 0.06, 0.011, 0.89], [-0.95, 0.05, 0.011, 0.75]], acento));
  caixa(0.2, 0.12, 0.03, carbonMat, 0, 0.8, 0.31);
  por(perfilLado([[-0.3, 0.86], [-1.85, 0.62], [-1.85, 0.98], [-1.5, 0.98]], 0.018, dark));

  // cockpit, halo, piloto e retrovisores
  caixa(0.42, 0.04, 0.72, carbonMat, 0, 0.685, 0.45);
  const helmet = por(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), helmetMat), 0, 0.74, 0.4);
  const viseira = caixa(0.22, 0.055, 0.05, carbonMat, 0, 0.76, 0.55);
  por(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 26, Math.PI), carbonMat), 0, 0.82, 0.42, Math.PI / 2);
  caixa(0.05, 0.22, 0.06, carbonMat, 0, 0.73, 0.74, -0.35);
  for (const s of [-1, 1]) { caixa(0.16, 0.07, 0.05, body, s * 0.43, 0.66, 0.82); caixa(0.12, 0.02, 0.02, carbonMat, s * 0.34, 0.64, 0.82); }

  // asa dianteira em 3 lâminas que sobem nas pontas + placas laterais
  caixa(1.95, 0.03, 0.42, carbonMat, 0, 0.08, 2.78);
  for (const s of [-1, 1]) {
    caixa(0.62, 0.028, 0.22, body, s * 0.62, 0.135, 2.62, -0.28, 0, s * 0.08);
    caixa(0.55, 0.026, 0.16, acento, s * 0.66, 0.2, 2.52, -0.5, 0, s * 0.12);
    por(perfilLado([[3.0, 0.05], [2.42, 0.05], [2.42, 0.3], [2.62, 0.3], [3.0, 0.14]], 0.03, dark), s * 0.97, 0, 0);
  }
  // asa traseira: plano principal, aba móvel (DRS), placas curvas e asa baixa (beam wing)
  caixa(1.12, 0.045, 0.32, carbonMat, 0, 0.95, -2.2, 0.12);
  caixa(1.12, 0.04, 0.22, body, 0, 1.07, -2.32, 0.55);
  caixa(0.9, 0.03, 0.15, carbonMat, 0, 0.44, -2.22, 0.25);
  for (const s of [-1, 1]) por(perfilLado([[-1.98, 0.5], [-2.45, 0.5], [-2.45, 1.14], [-2.12, 1.14], [-2.0, 1.0], [-1.98, 0.78]], 0.03, body), s * 0.575, 0, 0);
  caixa(0.07, 0.5, 0.1, carbonMat, 0, 0.66, -2.12);   // pilar central da asa

  // luzes: de freio nas placas da asa e a central (que pisca na chuva, como nas corridas de verdade)
  const luzMat = new THREE.MeshStandardMaterial({ color: '#2a0303', emissive: '#ff1a10', emissiveIntensity: 0.4 });
  const luzChuva = new THREE.MeshStandardMaterial({ color: '#2a0303', emissive: '#ff1a10', emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) caixa(0.04, 0.3, 0.025, luzMat, s * 0.575, 0.92, -2.455);
  caixa(0.16, 0.08, 0.03, luzChuva, 0, 0.36, -2.25);
  const brilhoMat = new THREE.SpriteMaterial({ map: brilhoTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const brilhoChuva = brilhoMat.clone();
  for (const [x, y, z, s, m] of [[0.575, 0.92, -2.5, 0.7, brilhoMat], [-0.575, 0.92, -2.5, 0.7, brilhoMat], [0, 0.36, -2.3, 0.85, brilhoChuva]]) {
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s, s); g.add(sp);
  }

  // suspensão (braços finos)
  for (const s of [-1, 1]) {
    caixa(0.62, 0.025, 0.06, carbonMat, s * 0.5, 0.42, 1.62, 0, 0, s * 0.12);
    caixa(0.62, 0.025, 0.06, carbonMat, s * 0.5, 0.27, 1.55, 0, 0, s * -0.08);
    caixa(0.55, 0.025, 0.06, carbonMat, s * 0.62, 0.45, -1.35, 0, 0, s * 0.1);
    caixa(0.55, 0.025, 0.06, carbonMat, s * 0.62, 0.28, -1.3, 0, 0, s * -0.06);
  }

  // rodas de 18" com perfil baixo e calota
  const rodas = [];
  for (const [x, z, r, w, frente] of [[0.9, 1.6, 0.34, 0.36, 1], [-0.9, 1.6, 0.34, 0.36, 1], [0.93, -1.35, 0.37, 0.44, 0], [-0.93, -1.35, 0.37, 0.44, 0]]) {
    const piv = new THREE.Group(); piv.position.set(x, r, z); g.add(piv);
    const spin = new THREE.Group(); piv.add(spin);
    const pneu = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 28), tyreMat); pneu.rotation.z = Math.PI / 2; pneu.castShadow = true; spin.add(pneu);
    const lado = Math.sign(x);
    const aro = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.74, r * 0.74, w + 0.01, 20), rimMat); aro.rotation.z = Math.PI / 2; spin.add(aro);
    const capa = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.66, r * 0.66, 0.02, 20), capaMat); capa.rotation.z = Math.PI / 2; capa.position.x = lado * (w / 2 + 0.008); spin.add(capa);
    const faixa = new THREE.Mesh(new THREE.TorusGeometry(r * 0.86, 0.016, 6, 30), bandMat); faixa.rotation.y = Math.PI / 2; faixa.position.x = lado * (w / 2 + 0.004); spin.add(faixa);
    const raio = new THREE.Mesh(new THREE.BoxGeometry(0.02, r * 1.1, 0.06), acento); raio.position.x = lado * (w / 2 + 0.02); spin.add(raio);
    rodas.push({ piv, spin, r, frente });
  }

  // números no bico e nas placas da asa traseira
  const nt = numeroTex(num), dm = new THREE.MeshBasicMaterial({ map: nt, transparent: true });
  const n1 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), dm); n1.position.set(0, 0.54, 1.5); n1.rotation.x = -Math.PI / 2 + 0.18; g.add(n1);
  for (const s of [-1, 1]) { const n2 = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), dm); n2.position.set(s * 0.594, 0.82, -2.22); n2.rotation.y = s * Math.PI / 2; g.add(n2); }

  g.userData = { rodas, luzMat, luzChuva, brilhoMat, brilhoChuva, cabeca: [helmet, viseira], cor };
  return g;
}

// Luz de freio acende forte quando o carro freia; a central pisca na pista molhada.
function luzesCarro(c, dt) {
  const u = c.mesh.userData;
  if (dt > 0) {
    const desac = c.vAnt === undefined ? 0 : (c.vAnt - c.v) / dt; c.vAnt = c.v;
    c.freioT = Math.max(0, (c.freioT || 0) - dt);
    if (c === P ? (keys.down && state === 'corrida' && c.v > 1) : desac > 5) c.freioT = 0.18;
  }
  const freia = c.freioT > 0;
  const pisca = molhado > 0.3 && state !== 'menu' && (performance.now() % 260) < 130;
  u.luzMat.emissiveIntensity = freia ? 7 : 0.4; u.brilhoMat.opacity = freia ? 0.95 : 0;
  u.luzChuva.emissiveIntensity = freia || pisca ? 7 : 0.4; u.brilhoChuva.opacity = freia || pisca ? 0.95 : 0;
}
