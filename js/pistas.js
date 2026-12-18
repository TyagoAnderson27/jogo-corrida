/* Turbo GP 3D — As 22 pistas: traçados, cenários, arquibancadas e placas.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
/* ================= As 22 pistas ================= */
// h = curvas do traçado, ax = esticar, cuts = retas, rmin = curva mais fechada, min = tamanho mínimo
const PISTAS = [
  { id: 'melbourne', nome: 'Melbourne', pais: 'Austrália', desc: 'Parque em volta de um lago', seed: 11, h: [.22, .10, .05], ax: 1.3, cuts: [[90, .8]], ceu: 'dia', chao: 'grama', cen: 'parque', lago: 1 },
  { id: 'xangai', nome: 'Xangai', pais: 'China', desc: 'Prédios gigantes no horizonte', seed: 23, h: [.15, .18, .08], ax: 1.2, cuts: [[270, .75]], ceu: 'nublado', chao: 'grama', cen: 'parque', skyline: 1 },
  { id: 'suzuka', nome: 'Suzuka', pais: 'Japão', desc: 'Curvas rápidas entre montanhas', seed: 37, h: [.12, .20, .10, .05], ax: 1.4, ceu: 'dia', chao: 'grama', cen: 'floresta', montanha: 1 },
  { id: 'sakhir', nome: 'Sakhir', pais: 'Bahrein', desc: 'Corrida noturna no deserto', seed: 41, h: [.20, .12, .10], ax: 1.1, cuts: [[0, .8], [180, .85]], ceu: 'noite', chao: 'areia', cen: 'deserto', palmas: 60 },
  { id: 'jeddah', nome: 'Jeddah', pais: 'Arábia Saudita', desc: 'Rua veloz à noite, na beira do mar', seed: 53, h: [.08, .06, .12, .06], ax: 2.2, rmin: 34, min: 3000, ceu: 'noite', chao: 'areia', cen: 'cidade', mar: 0, palmas: 80, alto: 40 },
  { id: 'miami', nome: 'Miami', pais: 'Estados Unidos', desc: 'Palmeiras, mar e fim de tarde', seed: 67, h: [.18, .15, .06], ax: 1.4, cuts: [[90, .75]], ceu: 'tarde', chao: 'grama', cen: 'parque', mar: 180, palmas: 160, skyline: 1, arvores: 120 },
  { id: 'montreal', nome: 'Montreal', pais: 'Canadá', desc: 'Ilha com retas longas', seed: 71, h: [.10, .10, .04], ax: 2.0, cuts: [[90, .85], [270, .85]], ceu: 'dia', chao: 'grama', cen: 'parque', mar: 90 },
  { id: 'monaco', nome: 'Mônaco', pais: 'Mônaco', desc: 'Rua estreita, túnel, curvas lentas e iates', seed: 83, h: [.16, .12, .09, .05], ax: 1.2, rmin: 22, min: 1800, ceu: 'dia', chao: 'grama', cen: 'cidade', mar: 270, alto: 60, tunel: 1 },
  { id: 'barcelona', nome: 'Barcelona', pais: 'Espanha', desc: 'Sol forte e morros ao fundo', seed: 97, h: [.20, .10, .08], ax: 1.3, cuts: [[270, .8]], ceu: 'dia', chao: 'seca', cen: 'parque', montanha: 1 },
  { id: 'spielberg', nome: 'Spielberg', pais: 'Áustria', desc: 'Pista curtinha no meio dos Alpes', seed: 101, h: [.30, .06], ax: 1.2, cuts: [[0, .8]], min: 1600, ceu: 'dia', chao: 'grama', cen: 'parque', montanha: 1 },
  { id: 'silverstone', nome: 'Silverstone', pais: 'Inglaterra', desc: 'Curvas de alta, céu nublado', seed: 113, h: [.14, .16, .10], ax: 1.25, min: 3000, rmin: 34, ceu: 'nublado', chao: 'grama', cen: 'parque' },
  { id: 'spa', nome: 'Spa', pais: 'Bélgica', desc: 'A maior pista, na floresta', seed: 127, h: [.22, .14, .10, .06], ax: 1.5, min: 3600, ceu: 'nublado', chao: 'grama', cen: 'floresta', montanha: 1 },
  { id: 'budapeste', nome: 'Budapeste', pais: 'Hungria', desc: 'Travada, uma curva atrás da outra', seed: 131, h: [.18, .16, .12], ax: 1.15, rmin: 26, ceu: 'dia', chao: 'seca', cen: 'parque' },
  { id: 'zandvoort', nome: 'Zandvoort', pais: 'Holanda', desc: 'Entre as dunas, perto da praia', seed: 149, h: [.16, .20, .06], ax: 1.2, rmin: 28, ceu: 'dia', chao: 'areia', cen: 'parque', mar: 180, arvores: 160 },
  { id: 'monza', nome: 'Monza', pais: 'Itália', desc: 'Templo da velocidade', seed: 157, h: [.08, .05, .03], ax: 1.6, cuts: [[90, .85], [270, .85]], min: 3400, rmin: 40, ceu: 'dia', chao: 'grama', cen: 'floresta' },
  { id: 'baku', nome: 'Baku', pais: 'Azerbaijão', desc: 'Cidade antiga e reta enorme', seed: 163, h: [.10, .08, .14, .08], ax: 2.0, rmin: 24, min: 3200, ceu: 'tarde', chao: 'seca', cen: 'cidade', mar: 90, alto: 50 },
  { id: 'singapura', nome: 'Singapura', pais: 'Singapura', desc: 'Rua iluminada à noite', seed: 179, h: [.20, .15, .12, .06], ax: 1.3, rmin: 24, ceu: 'noite', chao: 'grama', cen: 'cidade', mar: 0, alto: 90, palmas: 50 },
  { id: 'austin', nome: 'Austin', pais: 'Estados Unidos', desc: 'Subidas, descidas e sol do Texas', seed: 191, h: [.24, .14, .08], ax: 1.4, cuts: [[180, .8]], ceu: 'dia', chao: 'seca', cen: 'parque' },
  { id: 'mexico', nome: 'Cidade do México', pais: 'México', desc: 'Estádio cheio e cidade ao fundo', seed: 199, h: [.12, .08, .06], ax: 1.6, cuts: [[90, .8]], ceu: 'dia', chao: 'grama', cen: 'parque', skyline: 1 },
  { id: 'saopaulo', nome: 'São Paulo', pais: 'Brasil', desc: 'Pista com lagos e a cidade em volta', seed: 211, h: [.22, .10, .06], ax: 1.15, ceu: 'tarde', chao: 'grama', cen: 'parque', skyline: 1, lago: 1 },
  { id: 'lasvegas', nome: 'Las Vegas', pais: 'Estados Unidos', desc: 'Retas longas entre cassinos, à noite', seed: 223, h: [.06, .04, .10], ax: 2.2, cuts: [[0, .85], [180, .85]], min: 3400, ceu: 'noite', chao: 'seca', cen: 'cidade', alto: 120 },
  { id: 'abudhabi', nome: 'Abu Dhabi', pais: 'Emirados Árabes', desc: 'Pôr do sol na marina', seed: 227, h: [.16, .12, .10, .06], ax: 1.4, ceu: 'por', chao: 'areia', cen: 'deserto', mar: 270, palmas: 140 },
];
const TEMAS = {
  dia: { top: '#1f63d6', mid: '#7fb8f2', hor: '#bcdcf7', fog: [250, 1500], hemi: ['#dceeff', '#4c7a3d', 1.1], sun: ['#fff4dc', 2.4], sunOff: [40, 80, 25], exp: 1.05, sol: '#fff8d6', solPos: [.55, .35, -.7], nuvens: 16, nuvemCor: '#ffffff' },
  nublado: { top: '#77879a', mid: '#a9b4c0', hor: '#c9d0d8', fog: [180, 1200], hemi: ['#e8edf2', '#55684f', 1.5], sun: ['#ffffff', 0.9], sunOff: [30, 90, 20], exp: 1.0, nuvens: 42, nuvemCor: '#dde2e8' },
  tarde: { top: '#3b6fd0', mid: '#9cc0ea', hor: '#f3d9b4', fog: [250, 1500], hemi: ['#ffe9cc', '#4c6a3d', 1.0], sun: ['#ffd59a', 2.3], sunOff: [70, 55, 30], exp: 1.05, sol: '#ffe6b0', solPos: [.7, .18, -.7], nuvens: 14, nuvemCor: '#fff1dd' },
  por: { top: '#262a66', mid: '#b04e6e', hor: '#ffaa5e', fogCor: '#e8a273', fog: [220, 1300], hemi: ['#ffc79a', '#3a3550', 0.85], sun: ['#ff9a50', 2.2], sunOff: [110, 35, 10], exp: 1.1, sol: '#ffcf7a', solPos: [.72, .05, -.7], nuvens: 10, nuvemCor: '#ffb08a' },
  noite: { top: '#01030a', mid: '#0b1230', hor: '#1d2747', fog: [200, 1100], hemi: ['#6878a8', '#1a2030', 0.9], sun: ['#d8e6ff', 1.7], sunOff: [20, 90, 15], exp: 1.25, lua: 1, nuvens: 0 },
};
const CHAO = { grama: ['#4f9a45', '#58a64d'], seca: ['#8c9a4a', '#98a656'], areia: ['#d6b47a', '#dcbd86'] };
const TEMPO_TXT = { dia: 'dia', nublado: 'nublado', tarde: 'fim de tarde', por: 'pôr do sol', noite: 'noite' };
let PI_ATUAL = clamp(salvo.pista | 0, 0, PISTAS.length - 1);

/* ================= Traçado ================= */
function raio3(a, b, c) {
  const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
  const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
  return area < 1e-12 ? 1e9 : ab * bc * ca / (4 * area);
}
// Traçados maiores: cada pista fica ~50% mais longa e ganha uma série extra de curvinhas.
const TRACADO = 1.5, CURVINHAS = 0.05;
function gerarTracado(p) {
  const M = 480, H = [...p.h, CURVINHAS];
  for (let tent = 0; tent < 12; tent++) {
    const amp = Math.pow(0.85, tent), r = rng(p.seed * 7919 + 17), ph = H.map(() => r() * Math.PI * 2);
    let pts = [];
    for (let i = 0; i < M; i++) {
      const t = i / M * Math.PI * 2; let rr = 1;
      H.forEach((a, k) => rr += a * amp * Math.cos((k + 2) * t + ph[k]));
      pts.push([Math.cos(t) * rr * (p.ax || 1), Math.sin(t) * rr]);
    }
    for (const [ang, frac] of (p.cuts || [])) {
      const a = ang * Math.PI / 180, nx = Math.cos(a), nz = Math.sin(a); let mx = -1e9;
      for (const q of pts) mx = Math.max(mx, q[0] * nx + q[1] * nz);
      const lim = mx * frac;
      for (const q of pts) { const d = q[0] * nx + q[1] * nz; if (d > lim) { const f = lim / d; q[0] *= f; q[1] *= f; } }
    }
    for (let it = 0; it < 25; it++) pts = pts.map((q, i) => { const a = pts[(i - 1 + M) % M], b = pts[(i + 1) % M]; return [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25]; });
    let rmin = 1e9, len = 0;
    for (let i = 0; i < M; i++) { rmin = Math.min(rmin, raio3(pts[(i - 4 + M) % M], pts[i], pts[(i + 4) % M])); const b = pts[(i + 1) % M]; len += Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]); }
    let esc = Math.max((p.rmin || 30) / rmin, (p.min || 2000) * TRACADO / len);
    for (let tentEsc = 0; tentEsc < 5 && len * esc <= 8000; tentEsc++, esc *= 1.15) {
      const q = pts.map(v => [v[0] * esc, v[1] * esc]), step = len * esc / M, sep = Math.ceil(170 / step);
      let ok = true;
      fora: for (let i = 0; i < M; i += 2) for (let j = i + sep; j < M; j += 2) {
        if (M - (j - i) < sep) continue;
        const dx = q[i][0] - q[j][0], dz = q[i][1] - q[j][1];
        if (dx * dx + dz * dz < 64 * 64) { ok = false; break fora; }
      }
      if (ok) return q.filter((_, i) => i % 6 === 0);
    }
  }
  const o = []; for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; o.push([Math.cos(t) * 450, Math.sin(t) * 260]); } return o;
}

const N = 1600;
const PX = new Float32Array(N), PZ = new Float32Array(N), TX = new Float32Array(N), TZ = new Float32Array(N), K = new Float32Array(N);
const curvaPerto = new Uint8Array(N);
let L = 1, DS = 1, pg = null, TEMA = null, PISTA = null, EXT = 500;
// túnel (só em pistas com tunel: 1): trecho [s0, s1] coberto, com paredes em ±TUNEL_W
let TUNEL = null; const TUNEL_W = HW + 3, TUNEL_H = 7.5;
function dentroTunel(s) { if (!TUNEL) return false; s = ((s % L) + L) % L; return s > TUNEL.s0 && s < TUNEL.s1; }
const gantryLuzes = [];
const tmpS = {};
function sample(s, o = tmpS) {
  s = ((s % L) + L) % L; const f = s / DS, i = Math.floor(f) % N, j = (i + 1) % N, u = f - Math.floor(f);
  o.x = PX[i] + (PX[j] - PX[i]) * u; o.z = PZ[i] + (PZ[j] - PZ[i]) * u;
  let tx = TX[i] + (TX[j] - TX[i]) * u, tz = TZ[i] + (TZ[j] - TZ[i]) * u; const m = Math.hypot(tx, tz);
  o.tx = tx / m; o.tz = tz / m; o.k = K[i] + (K[j] - K[i]) * u; return o;
}
function kAt(s) { s = ((s % L) + L) % L; return K[Math.floor(s / DS) % N]; }
function place(obj, s, d, extra = 0, y = 0) {
  const o = sample(s, {}); obj.position.set(o.x + o.tz * d, y, o.z - o.tx * d); obj.rotation.y = Math.atan2(o.tx, o.tz) + extra; return o;
}
function longeDaPista(x, z, m) { const m2 = m * m; for (let i = 0; i < N; i += 5) { const dx = PX[i] - x, dz = PZ[i] - z; if (dx * dx + dz * dz < m2) return false; } return true; }
function calcularTracado(ctrl) {
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const sp = curve.getSpacedPoints(N); L = curve.getLength(); DS = L / N;
  const ax = new Float32Array(N), az = new Float32Array(N);
  for (let i = 0; i < N; i++) { ax[i] = sp[i].x; az[i] = sp[i].z; }
  const tang = (X, Z) => { for (let i = 0; i < N; i++) { const a = (i - 1 + N) % N, b = (i + 1) % N, tx = X[b] - X[a], tz = Z[b] - Z[a], m = Math.hypot(tx, tz); TX[i] = tx / m; TZ[i] = tz / m; } };
  const curv = () => {
    const raw = new Float32Array(N);
    for (let i = 0; i < N; i++) { const j = (i + 1) % N; raw[i] = (TZ[i] * TX[j] - TX[i] * TZ[j]) / DS; }
    for (let i = 0; i < N; i++) { let s = 0; for (let w = -6; w <= 6; w++) s += raw[(i + w + N) % N]; K[i] = s / 13; }
  };
  tang(ax, az); curv();
  // começa a volta na reta mais longa
  const W = Math.round(250 / DS); let melhor = 0, melhorK = 1e9;
  for (let b = 0; b < N; b += 4) { let m = 0; for (let w = 0; w < W; w += 2) m = Math.max(m, Math.abs(K[(b + w) % N])); if (m < melhorK) { melhorK = m; melhor = b; } }
  const off = (melhor - Math.round(40 / DS) + N) % N;
  for (let i = 0; i < N; i++) { PX[i] = ax[(i + off) % N]; PZ[i] = az[(i + off) % N]; }
  tang(PX, PZ); curv();
  for (let i = 0; i < N; i++) { let m = 0; for (let w = -14; w <= 14; w++) m = Math.max(m, Math.abs(K[(i + w + N) % N])); curvaPerto[i] = m > 1 / 220 ? 1 : 0; }
  EXT = 0; for (let i = 0; i < N; i++) EXT = Math.max(EXT, Math.hypot(PX[i], PZ[i]));
}

// faixa ao longo da pista (d positivo = esquerda)
function ribbon(d0, d1, y, vScale, mat, include) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N, sx = TZ[k], sz = -TX[k];
    pos.push(PX[k] + sx * d0, y, PZ[k] + sz * d0, PX[k] + sx * d1, y, PZ[k] + sz * d1);
    const v = i * DS / vScale; uv.push(0, v, 1, v);
  }
  for (let i = 0; i < N; i++) { if (include && !include(i)) continue; const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; pg.add(m); return m;
}
function wall(d, h, vScale, mat, include) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const k = i % N, x = PX[k] + TZ[k] * d, z = PZ[k] - TX[k] * d, v = i * DS / vScale;
    pos.push(x, 0, z, x, h, z); uv.push(v, 0, v, 1);
  }
  for (let i = 0; i < N; i++) { if (include && !include(i)) continue; const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); pg.add(m); return m;
}
const off = f => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });
function instancias(geo, mat, lista, sombra) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, lista.length));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  lista.forEach((it, i) => {
    q.setFromEuler(e.set(0, it.ry || 0, 0)); m.compose(p3.set(it.x, it.y || 0, it.z), q, sc.set(it.sx, it.sy, it.sz)); im.setMatrixAt(i, m);
    if (it.cor) im.setColorAt(i, c.set(it.cor));
  });
  im.count = lista.length; im.castShadow = !!sombra; pg.add(im); return im;
}
function janelasTex(acesa, seed) {
  const r = rng(seed);
  return canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = acesa ? '#000' : '#ffffff'; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h - 4; y += 10) for (let x = 5; x < w - 4; x += 10) {
      if (acesa) { if (r() < 0.55) { g.fillStyle = r() < 0.8 ? '#ffd98a' : '#bfe3ff'; g.fillRect(x, y, 6, 6); } }
      else { g.fillStyle = r() < 0.15 ? '#9fb7cc' : '#4d6a86'; g.fillRect(x, y, 6, 6); }
    }
  });
}

function limparPista() {
  if (!pg) return;
  scene.remove(pg);
  pg.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) [].concat(o.material).forEach(m => { for (const k of ['map', 'emissiveMap']) if (m[k]) m[k].dispose(); m.dispose(); });
  });
  pg = null;
}

let asfaltoMat = null;
function construirPista(idx) {
  limparPista();
  PISTA = PISTAS[idx]; TEMA = TEMAS[PISTA.ceu]; const p = PISTA, T = TEMA, noite = p.ceu === 'noite';
  pg = new THREE.Group(); scene.add(pg); gantryLuzes.length = 0; TUNEL = null;
  calcularTracado(gerarTracado(p));

  // luz e neblina
  const fogCor = new THREE.Color(T.fogCor || T.hor);
  scene.fog.color.copy(fogCor); scene.fog.near = T.fog[0]; scene.fog.far = T.fog[1];
  hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2];
  sun.color.set(T.sun[0]); sun.intensity = T.sun[1]; renderer.toneMappingExposure = T.exp;

  // céu
  {
    const tex = canvasTex(4, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, T.top); gr.addColorStop(0.42, T.mid); gr.addColorStop(0.5, T.hor); gr.addColorStop(1, T.hor);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    pg.add(new THREE.Mesh(new THREE.SphereGeometry(4500, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })));
    if (T.sol) {
      const v = new THREE.Vector3(...T.solPos).normalize().multiplyScalar(4000);
      const sol = new THREE.Mesh(new THREE.SphereGeometry(p.ceu === 'por' ? 180 : 95, 24, 12), new THREE.MeshBasicMaterial({ color: T.sol, fog: false }));
      sol.position.copy(v); pg.add(sol);
    }
    if (T.lua) {
      const lua = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 12), new THREE.MeshBasicMaterial({ color: '#f4f1e2', fog: false }));
      lua.position.set(-1800, 1700, -2600); pg.add(lua);
      const r = rng(5), pos = [];
      for (let i = 0; i < 1400; i++) { const a = r() * Math.PI * 2, y = 0.08 + r() * 0.92, rr = Math.sqrt(1 - y * y); pos.push(Math.cos(a) * rr * 4300, y * 4300, Math.sin(a) * rr * 4300); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      pg.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, fog: false })));
    }
    const nuv = new THREE.MeshLambertMaterial({ color: T.nuvemCor || '#fff', fog: false, transparent: true, opacity: 0.92, emissive: T.nuvemCor || '#fff', emissiveIntensity: 0.25 });
    const r = rng(11 + p.seed), geo = new THREE.SphereGeometry(1, 10, 8);
    for (let i = 0; i < T.nuvens; i++) {
      const grp = new THREE.Group(), a = r() * Math.PI * 2, dist = EXT + 900 + r() * 1200;
      grp.position.set(Math.cos(a) * dist, 280 + r() * 320, Math.sin(a) * dist);
      for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(geo, nuv); const s = 40 + r() * 45; m.scale.set(s, s * 0.55, s); m.position.set((k - 2) * 55 + r() * 20, r() * 20, r() * 30); grp.add(m); }
      grp.lookAt(0, grp.position.y, 0); pg.add(grp);
    }
  }

  // chão
  {
    const [c1, c2] = CHAO[p.chao];
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = c1; g.fillRect(0, 0, w, h); g.fillStyle = c2; g.fillRect(0, 0, w, h / 2);
      const r = rng(5); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() * 60},${r() * 60},${r() * 30},.18)`; g.fillRect(r() * w, r() * h, 2, 2); }
    }, true);
    tex.repeat.set(300, 300);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(10000, 10000), new THREE.MeshLambertMaterial({ map: tex }));
    chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; pg.add(chao);
  }
  // água: mar de um lado ou lago no meio
  const aguaMat = new THREE.MeshStandardMaterial({ color: noite ? '#0d2440' : '#2a6fa8', roughness: 0.15, metalness: 0.2, ...off(-1) });
  if (p.mar !== undefined) {
    const a = p.mar * Math.PI / 180, nx = Math.cos(a), nz = Math.sin(a); let mx = -1e9;
    for (let i = 0; i < N; i++) mx = Math.max(mx, PX[i] * nx + PZ[i] * nz);
    const d = mx + 70 + 2500, mar = new THREE.Mesh(new THREE.PlaneGeometry(5000, 10000), aguaMat);
    mar.rotation.x = -Math.PI / 2; mar.rotation.z = a; mar.position.set(nx * d, 0.05, nz * d); pg.add(mar);
    const areia = new THREE.Mesh(new THREE.PlaneGeometry(30, 10000), new THREE.MeshLambertMaterial({ color: '#e3cd98', ...off(-1) }));
    areia.rotation.x = -Math.PI / 2; areia.rotation.z = a; areia.position.set(nx * (mx + 58), 0.04, nz * (mx + 58)); pg.add(areia);
  }
  if (p.lago) {
    let rmin = 1e9; for (let i = 0; i < N; i++) rmin = Math.min(rmin, Math.hypot(PX[i], PZ[i]));
    const R = rmin - 45;
    if (R > 30) { const lago = new THREE.Mesh(new THREE.CircleGeometry(R, 48), aguaMat); lago.rotation.x = -Math.PI / 2; lago.position.y = 0.05; lago.scale.set(1, 0.8, 1); pg.add(lago); }
  }

  // asfalto, linhas, zebras, brita, muros
  const asfalto = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#55565c'; g.fillRect(0, 0, w, h);
    const r = rng(9); for (let i = 0; i < 9000; i++) { const c = 60 + r() * 50; g.fillStyle = `rgba(${c},${c},${c + 4},.5)`; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.3, 'rgba(0,0,0,.12)'); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(.7, 'rgba(0,0,0,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, true);
  asfaltoMat = new THREE.MeshStandardMaterial({ map: asfalto, roughness: 0.92, ...off(-2) });
  ribbon(-HW, HW, 0.06, 14, asfaltoMat);
  const branco = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.8, ...off(-4) });
  ribbon(HW - 0.4, HW - 0.12, 0.08, 10, branco); ribbon(-HW + 0.12, -HW + 0.4, 0.08, 10, branco);
  const zebraTex = canvasTex(8, 64, (g, w, h) => { g.fillStyle = '#e03131'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#f5f5f5'; g.fillRect(0, h / 2, w, h / 2); }, true);
  const zebraMat = new THREE.MeshStandardMaterial({ map: zebraTex, roughness: 0.6, ...off(-3) });
  ribbon(HW, HW + 1.4, 0.07, 4, zebraMat, i => curvaPerto[i]); ribbon(-HW - 1.4, -HW, 0.07, 4, zebraMat, i => curvaPerto[i]);
  const escapeMat = new THREE.MeshStandardMaterial({ color: '#c9b38a', roughness: 1, ...off(-1) });
  ribbon(-HW - 9, -HW - 1.4, 0.06, 10, escapeMat, i => curvaPerto[i] && K[i] > 1 / 400);
  ribbon(HW + 1.4, HW + 9, 0.06, 10, escapeMat, i => curvaPerto[i] && K[i] < -1 / 400);
  {
    const cidade = p.cen === 'cidade';
    const t = canvasTex(64, 32, (g, w, h) => {
      if (cidade) { g.fillStyle = '#d9d9d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#e03131'; g.fillRect(0, h - 8, w / 2, 8); g.fillStyle = '#fff'; g.fillRect(w / 2, h - 8, w / 2, 8); }
      else { g.fillStyle = '#f1f3f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5bff'; g.fillRect(0, 0, w / 2, h); }
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 4, w, 4);
    }, true);
    const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide });
    const h = cidade ? 1.6 : 1.1;
    wall(WALL + 1.2, h, 6, mat, i => !(K[i] > 1 / (WALL + 10)));
    wall(-WALL - 1.2, h, 6, mat, i => !(K[i] < -1 / (WALL + 10)));
  }
  if (p.tunel) construirTunel(noite);
  construirBoxes();
  // largada quadriculada e grid
  {
    const t = canvasTex(64, 256, (g, w, h) => { const c = 16; for (let y = 0; y < h; y += c) for (let x = 0; x < w; x += c) { g.fillStyle = ((x + y) / c) % 2 ? '#111' : '#f5f5f5'; g.fillRect(x, y, c, c); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, HW * 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, ...off(-5) }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; const grp = new THREE.Group(); grp.add(m); place(grp, LINE_S, 0, 0, 0.09); pg.add(grp);
    const gm = new THREE.MeshBasicMaterial({ color: '#ffffff', ...off(-5) });
    for (let g = 0; g < 8; g++) {
      const mk = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.25), gm); mk.rotation.x = -Math.PI / 2;
      const grp2 = new THREE.Group(); grp2.add(mk); place(grp2, LINE_S - 12 - g * 9 + 2.8, g % 2 ? -3.2 : 3.2, 0, 0.09); pg.add(grp2);
    }
  }

  // pórtico da largada
  {
    const grp = new THREE.Group();
    const cinza = new THREE.MeshStandardMaterial({ color: '#4a5058', metalness: .5, roughness: .5 });
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.7, 8, 0.7), cinza); q.position.set(s * (HW + 2.5), 4, 0); q.castShadow = true; grp.add(q); }
    const tex = canvasTex(1024, 128, (g, w, h) => {
      g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h);
      for (let x = 0, i = 0; x < w; x += 16, i++) { g.fillStyle = i % 2 ? '#111' : '#fff'; g.fillRect(x, 0, 16, 12); g.fillStyle = i % 2 ? '#fff' : '#111'; g.fillRect(x, 12, 16, 12); }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = 66; const txt = 'GP ' + p.nome.toUpperCase();
      do { g.font = `900 italic ${s}px system-ui,sans-serif`; s -= 2; } while (g.measureText('TURBO ' + txt).width > w - 60);
      const wT = g.measureText('TURBO ').width, wAll = g.measureText('TURBO ' + txt).width, x0 = w / 2 - wAll / 2;
      g.textAlign = 'left'; g.fillStyle = '#ff2a2a'; g.fillText('TURBO ', x0, 80); g.fillStyle = '#fff'; g.fillText(txt, x0 + wT, 80);
    });
    const tm = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: noite ? 0.8 : 0 });
    const viga = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 6, 1.8, 0.8), [cinza, cinza, cinza, cinza, tm, tm]);
    viga.position.set(0, 7.4, 0); viga.castShadow = true; grp.add(viga);
    for (let i = 0; i < 5; i++) {
      const caixa = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.3), new THREE.MeshStandardMaterial({ color: '#111' }));
      caixa.position.set((i - 2) * 1.2, 5.9, -0.45); grp.add(caixa);
      const luz = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshStandardMaterial({ color: '#3a0c0c', emissive: '#ff1a1a', emissiveIntensity: 0 }));
      luz.position.set((i - 2) * 1.2, 5.9, -0.61); luz.rotation.y = Math.PI; grp.add(luz); gantryLuzes.push(luz.material);
    }
    place(grp, LINE_S + 3, 0); pg.add(grp);
  }
  // arquibancadas
  for (const [s, lado] of [[70, 1], [150, 1], [230, 1], [90, -1], [190, -1]]) {
    const a = arquibancada(70, p.seed + s, noite); place(a, s, lado * (WALL + 6), lado > 0 ? Math.PI : 0); pg.add(a);
  }

  const r = rng(p.seed * 31 + 7);
  const naBeira = (dmin, dmax, folga) => { const s = r() * L, o = sample(s, {}), lado = r() < 0.5 ? -1 : 1, d = lado * (dmin + r() * (dmax - dmin)); const x = o.x + o.tz * d, z = o.z - o.tx * d; return (s > 20 && s < 300) || !longeDaPista(x, z, folga) ? null : { x, z, ry: Math.atan2(o.tx, o.tz) }; };

  // prédios
  if (p.cen === 'cidade') {
    const lista = [], cores = ['#d9d4c7', '#b9c2cc', '#e8dcc6', '#9fb0c0', '#c7b39a', '#f0efe9', '#a7b7a0', '#d6c2c2'];
    for (let s = 0; s < L; s += 20) for (const lado of [-1, 1]) {
      if ((s > 20 && s < 300) || r() < 0.2) continue;
      const o = sample(s, {}), w = 10 + r() * 16, dp = 10 + r() * 14, h = 10 + r() * (p.alto || 45);
      const d = lado * (WALL + 8 + dp / 2 + r() * 10), x = o.x + o.tz * d, z = o.z - o.tx * d;
      if (!longeDaPista(x, z, WALL + 5 + Math.max(w, dp) * 0.6)) continue;
      lista.push({ x, z, sx: w, sy: h, sz: dp, ry: Math.atan2(o.tx, o.tz), cor: cores[Math.floor(r() * cores.length)] });
    }
    const mat = new THREE.MeshStandardMaterial({ map: janelasTex(false, p.seed), roughness: 0.8, emissive: noite ? '#ffffff' : '#000000', emissiveMap: noite ? janelasTex(true, p.seed) : null, emissiveIntensity: noite ? 1.2 : 0 });
    instancias(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, lista, true);
  }
  // cidade no horizonte
  if (p.skyline || p.cen === 'cidade') {
    const lista = [], cores = ['#aab6c4', '#c3cbd4', '#8e9bab', '#d4d8dc'];
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, d = EXT + 350 + r() * 500, w = 25 + r() * 40;
      lista.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, sx: w, sy: 40 + r() * (p.alto ? p.alto * 2 : 160), sz: w, ry: r() * 3, cor: cores[Math.floor(r() * 4)] });
    }
    const mat = new THREE.MeshStandardMaterial({ map: janelasTex(false, p.seed + 1), roughness: 0.9, emissive: noite ? '#ffffff' : '#000000', emissiveMap: noite ? janelasTex(true, p.seed + 1) : null, emissiveIntensity: noite ? 1 : 0 });
    instancias(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, lista, false);
  }
  // árvores
  {
    const qtd = p.arvores ?? { parque: 520, floresta: 1100, cidade: 60, deserto: 0 }[p.cen];
    const pos = [];
    for (let tries = 0; tries < qtd * 5 && pos.length < qtd; tries++) {
      const it = p.cen === 'floresta' && r() < 0.6 ? naBeira(WALL + 8, WALL + 90, WALL + 6) : (() => { const a = r() * Math.PI * 2, d = r() * (EXT + 250); const x = Math.cos(a) * d, z = Math.sin(a) * d; return longeDaPista(x, z, 38) ? { x, z } : null; })();
      if (it) pos.push([it.x, it.z, 0.7 + r() * 0.8, r()]);
    }
    if (pos.length) {
      const pinho = pos.filter(q => q[3] < (p.cen === 'floresta' ? 0.75 : 0.5)), redonda = pos.filter(q => q[3] >= (p.cen === 'floresta' ? 0.75 : 0.5));
      instancias(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), new THREE.MeshLambertMaterial({ color: '#6b4423' }), pos.map(([x, z, s]) => ({ x, z, y: 1.5 * s, sx: s, sy: s, sz: s })));
      instancias(new THREE.ConeGeometry(2.6, 7, 7), new THREE.MeshLambertMaterial({ color: p.chao === 'seca' ? '#4f6b2a' : '#2a6b34', flatShading: true }), pinho.map(([x, z, s]) => ({ x, z, y: 6.5 * s, sx: s, sy: s, sz: s })));
      instancias(new THREE.IcosahedronGeometry(3, 0), new THREE.MeshLambertMaterial({ color: p.chao === 'seca' ? '#6f8a35' : '#3d8c3f', flatShading: true }), redonda.map(([x, z, s]) => ({ x, z, y: 5.2 * s, sx: s, sy: s * 0.9, sz: s })));
    }
  }
  // palmeiras
  if (p.palmas) {
    const lista = [];
    for (let t = 0; t < p.palmas * 4 && lista.length < p.palmas; t++) { const it = naBeira(WALL + 5, WALL + 45, WALL + 4); if (it) { it.s = 0.8 + r() * 0.5; lista.push(it); } }
    instancias(new THREE.CylinderGeometry(0.22, 0.35, 9, 6), new THREE.MeshLambertMaterial({ color: '#8a6a45' }), lista.map(q => ({ x: q.x, z: q.z, y: 4.5 * q.s, sx: q.s, sy: q.s, sz: q.s })), true);
    instancias(new THREE.ConeGeometry(3.8, 1.8, 7), new THREE.MeshLambertMaterial({ color: '#3f8f3a', flatShading: true }), lista.map(q => ({ x: q.x, z: q.z, y: 9 * q.s + 0.4, ry: q.ry, sx: q.s, sy: q.s, sz: q.s })), true);
  }
  // dunas
  if (p.cen === 'deserto') {
    const lista = [];
    for (let t = 0; t < 300 && lista.length < 90; t++) { const a = r() * Math.PI * 2, d = 80 + r() * (EXT + 600); const x = Math.cos(a) * d, z = Math.sin(a) * d; if (longeDaPista(x, z, 70)) { const s = 20 + r() * 40; lista.push({ x, z, sx: s * 1.6, sy: 4 + r() * 10, sz: s, ry: r() * 3 }); } }
    instancias(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d9b77c' }), lista);
  }
  // postes de luz (noite)
  if (noite) {
    const postes = [], lamp = [];
    let i = 0;
    for (let s = 0; s < L; s += 45, i++) {
      const lado = i % 2 ? 1 : -1, o = sample(s, {}), d = lado * (WALL + 2.5), x = o.x + o.tz * d, z = o.z - o.tx * d;
      postes.push({ x, z, y: 5, sx: 1, sy: 1, sz: 1 });
      const d2 = lado * (WALL + 0.8); lamp.push({ x: o.x + o.tz * d2, z: o.z - o.tx * d2, y: 10, sx: 1, sy: 1, sz: 1, ry: Math.atan2(o.tx, o.tz) });
    }
    instancias(new THREE.CylinderGeometry(0.15, 0.22, 10, 6), new THREE.MeshStandardMaterial({ color: '#555b63' }), postes);
    instancias(new THREE.BoxGeometry(3.6, 0.3, 0.9), new THREE.MeshStandardMaterial({ color: '#fff7dc', emissive: '#fff1c8', emissiveIntensity: 3 }), lamp);
  }
  // montanhas
  {
    const cor = p.montanha ? '#5f8a5a' : p.chao === 'areia' ? '#caa56e' : '#93add0';
    const mont = new THREE.MeshLambertMaterial({ color: cor, flatShading: true });
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * Math.PI * 2 + r() * 0.1;
      const d = p.montanha ? EXT + 500 + r() * 500 : EXT + 1300 + r() * 500, h = p.montanha ? 220 + r() * 280 : 110 + r() * 150;
      const mm = new THREE.Mesh(new THREE.ConeGeometry(260 + r() * 200, h, 9), mont); mm.position.set(Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d); mm.rotation.y = r() * 3; pg.add(mm);
    }
  }
}

// Túnel: procura o trecho mais reto longe da largada e cobre com paredes, teto e luzes.
function construirTunel(noite) {
  const W = Math.round(Math.min(260, L * 0.12) / DS);
  let melhor = -1, melhorK = 1e9;
  for (let b = Math.round(0.3 * N); b < Math.round(0.75 * N) - W; b += 4) {
    let m = 0; for (let w = 0; w < W; w += 2) m = Math.max(m, Math.abs(K[b + w]));
    if (m < melhorK) { melhorK = m; melhor = b; }
  }
  if (melhor < 0) return;
  const i0 = melhor, i1 = melhor + W, dentro = i => i >= i0 && i < i1;
  TUNEL = { i0, i1, s0: i0 * DS, s1: i1 * DS };
  const TW = TUNEL_W, TH = TUNEL_H, FORA = TW + 1.6;
  // azulejos claros com faixa escura embaixo, como nos túneis de rua
  const azulejo = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#d9dcd6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
    for (let y = 0; y <= h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = '#3a3f46'; g.fillRect(0, h - 18, w, 18); g.fillStyle = '#f5c400'; g.fillRect(0, h - 22, w, 4);
  }, true);
  const paredeMat = new THREE.MeshStandardMaterial({ map: azulejo, roughness: 0.6, side: THREE.DoubleSide });
  wall(TW, TH, 4, paredeMat, dentro); wall(-TW, TH, 4, paredeMat, dentro);
  const conc = new THREE.MeshStandardMaterial({ color: '#8c8a84', roughness: 0.95, side: THREE.DoubleSide });
  wall(FORA, TH + 1.2, 6, conc, dentro); wall(-FORA, TH + 1.2, 6, conc, dentro);
  const tetoMat = new THREE.MeshStandardMaterial({ color: '#2c2f35', roughness: 0.9, side: THREE.DoubleSide });
  ribbon(-TW, TW, TH, 10, tetoMat, dentro).castShadow = true;
  const topo = ribbon(-FORA, FORA, TH + 1.2, 10, new THREE.MeshLambertMaterial({ color: '#6f9a5a', side: THREE.DoubleSide }), dentro); topo.castShadow = true;
  // calçada nas laterais
  const calc = new THREE.MeshStandardMaterial({ color: '#9a9ca0', roughness: 0.9, ...off(-3) });
  ribbon(HW + 0.4, TW, 0.1, 10, calc, dentro); ribbon(-TW, -HW - 0.4, 0.1, 10, calc, dentro);
  // luzes no teto (duas fileiras) e na parede
  const luzes = [], faixas = [];
  for (let s = TUNEL.s0 + 3; s < TUNEL.s1 - 2; s += 7) {
    const o = sample(s, {}), ry = Math.atan2(o.tx, o.tz);
    for (const d of [-4.5, 4.5]) luzes.push({ x: o.x + o.tz * d, z: o.z - o.tx * d, y: TH - 0.12, ry, sx: 1, sy: 1, sz: 1 });
    for (const d of [-TW + 0.05, TW - 0.05]) faixas.push({ x: o.x + o.tz * d, z: o.z - o.tx * d, y: 1.6, ry, sx: 1, sy: 1, sz: 1 });
  }
  instancias(new THREE.BoxGeometry(0.5, 0.15, 3.2), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd89a', emissiveIntensity: 2.6 }), luzes);
  instancias(new THREE.BoxGeometry(0.12, 0.18, 1.4), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#bfe3ff', emissiveIntensity: 1.6 }), faixas);
  // fachadas na entrada e na saída
  const facMat = new THREE.MeshStandardMaterial({ color: '#b9b2a4', roughness: 0.85 });
  for (const [s, rot] of [[TUNEL.s0, Math.PI], [TUNEL.s1, 0]]) {
    const grp = new THREE.Group();
    const fac = new THREE.Mesh(new THREE.BoxGeometry(FORA * 2 + 2, 2.2, 1.2), facMat); fac.position.y = TH + 0.6; fac.castShadow = true; grp.add(fac);
    for (const x of [-1, 1]) { const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, TH + 1.7, 1.2), facMat); col.position.set(x * (FORA + 0.2), (TH + 1.7) / 2, 0); grp.add(col); }
    if (rot) {
      const t = placaTex('TÚNEL', '#16181d', '#ffd400');
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.7), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: noite ? 0.8 : 0.15 }));
      pl.position.set(0, TH + 0.6, 0.62); grp.add(pl);
    }
    place(grp, s, 0, rot); pg.add(grp);
  }
}

function arquibancada(comp, seed, noite) {
  const grp = new THREE.Group();
  const r = rng(seed);
  const tex = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#8d939b'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) { g.fillStyle = row % 2 ? '#7c828a' : '#959ba3'; g.fillRect(0, row * 16, w, 16);
      for (let x = 2; x < w; x += 7) if (r() < 0.85) { g.fillStyle = `hsl(${Math.floor(r() * 360)},70%,${45 + r() * 25}%)`; g.fillRect(x, row * 16 + 7, 5, 8); g.fillStyle = '#f1c8a0'; g.fillRect(x + 1, row * 16 + 3, 3, 4); } }
  }, true);
  tex.repeat.set(comp / 30, 1);
  const inc = Math.atan2(7, 10), lado = Math.hypot(7, 10);
  const torcida = new THREE.Mesh(new THREE.PlaneGeometry(comp, lado), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: noite ? 0.45 : 0 }));
  torcida.rotation.order = 'YXZ'; torcida.rotation.y = Math.PI / 2; torcida.rotation.x = -(Math.PI / 2 - inc);
  torcida.position.set(-5, 4.5, 0); grp.add(torcida);
  const cinza = new THREE.MeshStandardMaterial({ color: '#6c737c' });
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(1, 8.5, comp), cinza); fundo.position.set(-10.5, 4.25, 0); grp.add(fundo);
  const frente = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1, comp), cinza); frente.position.set(0.2, 0.5, 0); grp.add(frente);
  const teto = new THREE.Mesh(new THREE.BoxGeometry(13, 0.4, comp + 2), new THREE.MeshStandardMaterial({ color: '#eef1f4' })); teto.position.set(-5, 11, 0); teto.castShadow = true; grp.add(teto);
  const faixa = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, comp + 2), new THREE.MeshStandardMaterial({ color: '#e03131', emissive: '#e03131', emissiveIntensity: noite ? 0.6 : 0 })); faixa.position.set(1.5, 10.6, 0); grp.add(faixa);
  for (let z = -comp / 2; z <= comp / 2; z += 15) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.4, 11, 0.4), cinza); q.position.set(-10, 5.5, z); grp.add(q); }
  return grp;
}

// placas
let placas = [];
function placaTex(texto, bg, fg) {
  return canvasTex(512, 148, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, h - 10, w, 10);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = 92; do { g.font = `900 italic ${s}px system-ui,sans-serif`; s -= 2; } while (g.measureText(texto).width > w - 40 && s > 20);
    g.fillText(texto, w / 2, h / 2);
  });
}
// Logo TF (Tiago Ferreira) nos outdoors: o emblema à esquerda e o nome à direita, sobre azul-escuro.
const logoImg = new Image(); logoImg.src = 'img/logo-tf.jpg';
function logoTex() {
  const desenhar = (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#040c22'); gr.addColorStop(0.5, '#0a1d46'); gr.addColorStop(1, '#030a1c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1e7bff'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
    if (!logoImg.complete || !logoImg.naturalWidth) return;
    const k = logoImg.naturalWidth / 1080; // recortes medidos na imagem original de 1080 px
    g.drawImage(logoImg, 200 * k, 215 * k, 700 * k, 440 * k, 14, 22, 400, 252);
    g.drawImage(logoImg, 80 * k, 720 * k, 920 * k, 160 * k, 412, 78, 598, 104);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 26px system-ui,sans-serif'; g.textAlign = 'center';
    g.fillText('SITES · SISTEMAS · APPS', 711, 228);
  };
  const t = canvasTex(1024, 296, desenhar);
  if (!logoImg.complete) logoImg.addEventListener('load', () => { desenhar(t.image.getContext('2d'), 1024, 296); t.needsUpdate = true; }, { once: true });
  return t;
}
function placaMesh(mp, w, h, noite) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: mp, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: mp, emissiveIntensity: noite ? 0.7 : 0.12 }));
}
function montarPlacas(nome, num, cor) {
  for (const p of placas) { scene.remove(p); p.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
  placas = [];
  const N2 = (nome || 'Piloto').toUpperCase(), cidade = PISTA.nome.toUpperCase(), noite = PISTA.ceu === 'noite';
  // 'LOGO' marca os outdoors da TF, intercalados com as placas de texto
  const textos = ['LOGO', [`VAI, ${N2}!`, '#ffd400', '#111'], ['GP ' + cidade, '#111', '#fff'], 'LOGO', [`#${num} ${N2}`, cor, '#fff'], ['FREIA NA CURVA!', '#e03131', '#fff'],
    'LOGO', ['PNEU MACIO', '#f1f3f5', '#e03131'], [PISTA.pais.toUpperCase(), '#1f5bff', '#fff'], 'LOGO', ['ACELERA!', '#00a65a', '#fff'], ['RECORDE?', '#7a2cf0', '#fff']];
  const poste = new THREE.MeshStandardMaterial({ color: '#555' });
  let t = 0;
  for (let s = 330; s < L - 60; s += 170) {
    const item = textos[t % textos.length];
    const grp = new THREE.Group(), mp = item === 'LOGO' ? logoTex() : placaTex(...item);
    const board = placaMesh(mp, 9, 2.6, noite);
    board.position.y = 3.3; grp.add(board);
    for (const x of [-3.5, 3.5]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.25), poste); q.position.set(x, 1.1, -0.1); grp.add(q); }
    const lado = t % 2 ? 1 : -1;
    place(grp, s, lado * (WALL + 4), Math.PI + lado * 0.45); scene.add(grp); placas.push(grp); t++;
  }
  // dois outdoors grandes da TF na reta de largada, um de cada lado, virados para o grid
  for (const lado of [-1, 1]) {
    const grp = new THREE.Group(), board = placaMesh(logoTex(), 17, 4.9, noite);
    board.position.y = 6.2; grp.add(board);
    for (const x of [-7, 0, 7]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.8, 0.4), poste); q.position.set(x, 1.9, -0.15); grp.add(q); }
    place(grp, LINE_S + 95, lado * (WALL + 7), Math.PI + lado * 0.3); scene.add(grp); placas.push(grp);
  }
}

