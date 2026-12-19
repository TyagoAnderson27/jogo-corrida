/* Turbo GP 3D — As pessoas do jogo: pilotos do pódio e mecânicos do box, homens e mulheres.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais.
   Frente da pessoa = +z, x = lados, y = para cima (pés em y = 0). Medidas em metros. */

/* ================= Formas ================= */
// Tubo orgânico: liga elipses [y, raioX, raioZ, centroZ, centroX] de baixo para cima, com curva suave entre elas.
// molda(frente, y) multiplica o raio em cada ponto (frente: 1 = rosto, -1 = nuca). A emenda fica nas costas.
function tubo(secs, mat, { linhas = secs.length * 3, lados = 18, molda = null } = {}) {
  const pos = [], uv = [], idx = [], y0 = secs[0][0], y1 = secs[secs.length - 1][0];
  const val = (i, k) => secs[clamp(i, 0, secs.length - 1)][k] || 0;
  for (let l = 0; l <= linhas; l++) {
    const t = l / linhas * (secs.length - 1), i = Math.min(secs.length - 2, Math.floor(t)), f = t - i;
    const c = k => { const a = val(i - 1, k), b = val(i, k), d = val(i + 1, k), e = val(i + 2, k); return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); };
    const y = val(i, 0) + (val(i + 1, 0) - val(i, 0)) * f, rx = Math.max(0.001, c(1)), rz = Math.max(0.001, c(2)), cz = c(3), cx = c(4);
    for (let j = 0; j <= lados; j++) {
      const a = j / lados * Math.PI * 2, frente = -Math.cos(a), m = molda ? molda(frente, y) : 1;
      pos.push(cx - Math.sin(a) * rx * m, y, cz + frente * rz * m); uv.push(j / lados, (y - y0) / (y1 - y0));
    }
  }
  const w = lados + 1;
  for (let l = 0; l < linhas; l++) for (let j = 0; j < lados; j++) { const a = l * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  // a primeira e a última coluna são o mesmo lugar: iguala as normais para não aparecer a emenda
  const n = geo.attributes.normal, v = new THREE.Vector3();
  for (let l = 0; l <= linhas; l++) { const a = l * w, b = a + lados; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return new THREE.Mesh(geo, mat);
}
const bola = (rx, ry, rz, mat) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), mat); m.scale.set(rx, ry, rz); return m; };

/* ================= Texturas ================= */
const contraste = cor => { const c = new THREE.Color(cor); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b > 0.36 ? '#15151a' : '#ffffff'; };
// Macacão: frente no meio da imagem, costas nas pontas.
function macacaoTex(cor, cor2, nome) {
  return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    g.fillStyle = cor2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, 70); g.lineTo(w * 0.62, 70); g.lineTo(w / 2, 120); g.lineTo(w * 0.38, 70); g.lineTo(0, 70); g.fill();  // ombros
    for (const x of [0.25, 0.75]) { g.beginPath(); g.moveTo(w * x - 34, h); g.lineTo(w * x + 34, h); g.lineTo(w * x + 12, 70); g.lineTo(w * x - 12, 70); g.fill(); }  // laterais
    // dobras do tecido
    g.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const x = (i * 197) % w, y = 270 + (i * 83) % 70, d = 26 + (i * 31) % 50;
      g.strokeStyle = i % 2 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.06)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d / 2, y + 12, x + d, y - 4); g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(w / 2 - 2, 60, 4, h);                 // zíper
    g.fillStyle = '#17171b'; g.fillRect(0, 352, w, 30); g.fillStyle = '#d7dade'; g.fillRect(w / 2 - 20, 350, 40, 34);  // cinto e fivela
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = contraste(cor);
    g.font = '900 italic 34px system-ui,sans-serif'; g.fillText('TURBO', w / 2 - 74, 168, 110); g.fillText('GP', w / 2 + 66, 168);
    g.font = '800 20px system-ui,sans-serif'; g.fillText('★ NITRO ★', w / 2 - 74, 204, 110);
    // costas: escreve nas duas pontas para o texto atravessar a emenda
    g.font = '900 italic 46px system-ui,sans-serif';
    for (const x of [0, w]) g.fillText(nome.toUpperCase(), x, 180, 250);
  });
}
function mangaTex(cor, cor2) {
  return canvasTex(256, 64, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = cor2; for (const x of [0.25, 0.75]) g.fillRect(w * x - 13, 0, 26, h); });
}
// Rosto pintado em volta da cabeça (o meio da imagem é o nariz). 1 m ≈ 2133 px de altura.
function rostoTex(a, mulher) {
  return canvasTex(1024, 512, (g, w, h) => {
    const X = w / 2, Y = m => h - m / 0.24 * h;
    const mancha = (x, y, rx, ry, cor) => { g.save(); g.translate(x, y); g.scale(rx, ry); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, cor); r.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)')); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
    g.fillStyle = a.pele; g.fillRect(0, 0, w, h);
    mancha(X, Y(0.0), 330, 70, 'rgba(60,20,5,.35)');
    if (a.barba) { mancha(X, Y(0.028), 250, 95, a.barba); mancha(X, Y(0.066), 80, 20, a.barba); }
    for (const s of [-1, 1]) {
      const ex = X + s * 74, ey = Y(0.124);
      mancha(X + s * 100, Y(0.078), 66, 46, mulher ? 'rgba(225,70,80,.3)' : 'rgba(200,80,60,.18)');  // bochecha
      mancha(ex, ey - 6, 60, 38, 'rgba(70,25,10,.28)');                                                  // fundo do olho
      if (mulher) mancha(ex, ey - 16, 46, 22, 'rgba(130,60,110,.35)');
      g.save(); g.beginPath(); g.ellipse(ex, ey, 34, 17, s * -0.06, 0, 7); g.fillStyle = '#fbf8f4'; g.fill(); g.clip();
      g.fillStyle = a.olho; g.beginPath(); g.arc(ex, ey - 1, 15, 0, 7); g.fill();
      g.fillStyle = '#0b0707'; g.beginPath(); g.arc(ex, ey - 1, 7.5, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 5, ey - 7, 4, 0, 7); g.fill();
      g.restore();
      g.lineCap = 'round'; g.strokeStyle = '#1c100c'; g.lineWidth = mulher ? 8 : 5;                       // pálpebra e cílios
      g.beginPath(); g.ellipse(ex, ey, 35, 18, s * -0.06, Math.PI * 1.04, Math.PI * 1.96); g.stroke();
      if (mulher) { g.lineWidth = 5; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(ex + s * (22 + k * 6), ey - 13 + k * 4); g.lineTo(ex + s * (32 + k * 8), ey - 25 + k * 6); g.stroke(); } }
      g.strokeStyle = a.sobr; g.lineWidth = mulher ? 8 : 13;                                              // sobrancelha
      g.beginPath(); g.moveTo(ex - s * 32, ey - 34); g.quadraticCurveTo(ex + s * 8, ey - (mulher ? 54 : 48), ex + s * 42, ey - 34); g.stroke();
      g.fillStyle = 'rgba(60,15,5,.5)'; g.beginPath(); g.ellipse(X + s * 13, Y(0.072), 7, 4, 0, 0, 7); g.fill(); // narinas
    }
    // boca sorrindo com dentes
    const by = Y(0.05), bw = mulher ? 50 : 54;
    g.fillStyle = mulher ? a.batom : '#a85a4c';
    g.beginPath(); g.moveTo(X - bw, by - 8); g.quadraticCurveTo(X - 18, by - 17, X, by - 11); g.quadraticCurveTo(X + 18, by - 17, X + bw, by - 8); g.quadraticCurveTo(X, by + 44, X - bw, by - 8); g.fill();
    g.fillStyle = '#fffdf8'; g.beginPath(); g.moveTo(X - bw + 12, by - 4); g.quadraticCurveTo(X, by - 5, X + bw - 12, by - 4); g.quadraticCurveTo(X, by + 23, X - bw + 12, by - 4); g.fill();
  });
}

/* ================= Aparências ================= */
// cabelo: rabo, solto, coque, tranca (mulheres); curto (homens)
const ELAS = [
  { pele: '#e0a680', corCab: '#3a2015', cabelo: 'rabo', olho: '#5b3417', sobr: '#3a2015', batom: '#c8324a' },
  { pele: '#8a5535', corCab: '#15100e', cabelo: 'tranca', olho: '#2f1a0e', sobr: '#15100e', batom: '#a82a48' },
  { pele: '#f0c3a2', corCab: '#d9a94e', cabelo: 'solto', olho: '#3f7fae', sobr: '#9a7030', batom: '#d8506a' },
  { pele: '#c68a5e', corCab: '#1d1310', cabelo: 'coque', olho: '#3b2110', sobr: '#1d1310', batom: '#b92f3f' },
  { pele: '#edbb98', corCab: '#a5401c', cabelo: 'solto', olho: '#4a8a5a', sobr: '#7c3216', batom: '#cf4658' },
];
const ELES = [
  { pele: '#d39a70', corCab: '#2a1a12', cabelo: 'curto', olho: '#4a2a14', sobr: '#2a1a12', barba: 'rgba(40,22,14,.62)' },
  { pele: '#75452a', corCab: '#120d0b', cabelo: 'curto', olho: '#2a170c', sobr: '#120d0b' },
  { pele: '#eebd9b', corCab: '#8a5a2b', cabelo: 'curto', olho: '#3f7fae', sobr: '#6b4420' },
  { pele: '#b87c52', corCab: '#1a1210', cabelo: 'curto', olho: '#33200f', sobr: '#1a1210', barba: 'rgba(20,12,8,.8)' },
];
const PILOTAS = ['Bia Turbo', 'Duda Veloz', 'Nina Raio', 'Malu Nitro'];
// quem sobe no pódio: rivais pelo nome; você, pelo que escolheu no menu
function visualPiloto(c) {
  if (c === P) return { mulher: cfg.piloto === 'mulher', visual: 0, nome: cfg.nome || 'Turbo' };
  const i = RIVAIS.indexOf(c.nome);
  return { mulher: PILOTAS.includes(c.nome), visual: 1 + (i >> 1), nome: c.nome.split(' ')[0] };
}

/* ================= A pessoa ================= */
const CABECA = [[0, 0.012, 0.012, 0.05], [0.008, 0.034, 0.032, 0.042], [0.03, 0.053, 0.06, 0.024], [0.06, 0.065, 0.079, 0.011], [0.1, 0.073, 0.089, 0.003], [0.14, 0.077, 0.095, -0.002],
  [0.18, 0.074, 0.092, -0.006], [0.21, 0.06, 0.075, -0.008], [0.23, 0.036, 0.046, -0.008], [0.24, 0.003, 0.004, -0.008]];
// casca em volta da cabeça que só aparece acima de uma linha (cabelo, capacete): na frente fica alta, na nuca desce
function casca(mat, folga, frenteY, ladoY, nucaY) {
  const linha = f => f > 0.4 ? frenteY : f > -0.1 ? ladoY + (frenteY - ladoY) * (f + 0.1) / 0.5 : nucaY + (ladoY - nucaY) * (f + 1) / 0.9;
  return tubo(CABECA, mat, { linhas: 40, lados: 36, molda: (f, y) => { const k = clamp((y - linha(f)) / 0.012, 0, 1); return 0.85 + (folga - 0.85) * k; } });
}
// papel: 'piloto' (boné, mãos livres) ou 'mecanico' (luvas, capacete ou fone, pistola de roda)
function pessoaMesh(cor, cor2, { mulher = false, visual = 0, papel = 'piloto', capacete = false, nome = 'Turbo GP' } = {}) {
  const a = (mulher ? ELAS : ELES)[visual % (mulher ? ELAS : ELES).length], mec = papel === 'mecanico';
  const g = new THREE.Group(), std = (color, roughness, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const tronco = std('#ffffff', 0.72, { map: macacaoTex(cor, cor2, nome) }), tecido = std('#ffffff', 0.72, { map: mangaTex(cor, cor2) });
  const det = std(cor2, 0.5), pele = std(a.pele, 0.6), preto = std('#19191d', 0.55), cab = std(a.corCab, 0.5), rosto = std('#ffffff', 0.58, { map: rostoTex(a, mulher) });
  const mao = mec ? preto : pele;
  const por = (pai, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); pai.add(m); return m; };
  const grupo = (pai, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); pai.add(q); return q; };

  // tronco, gola e pescoço
  por(g, tubo(mulher
    ? [[0.865, 0.1, 0.06], [0.89, 0.145, 0.095], [0.95, 0.164, 0.123], [1.07, 0.126, 0.097], [1.18, 0.145, 0.11, 0.004], [1.27, 0.163, 0.127, 0.011], [1.36, 0.172, 0.106], [1.42, 0.162, 0.09], [1.465, 0.095, 0.07], [1.495, 0.05, 0.052]]
    : [[0.865, 0.1, 0.06], [0.89, 0.148, 0.095], [0.95, 0.163, 0.118], [1.06, 0.15, 0.11], [1.18, 0.167, 0.117], [1.3, 0.192, 0.127], [1.39, 0.2, 0.116], [1.445, 0.185, 0.096], [1.485, 0.105, 0.076], [1.515, 0.055, 0.058]], tronco, { lados: 28 }));
  por(g, tubo([[1.455, 0.08, 0.076], [1.485, 0.064, 0.064], [1.508, 0.059, 0.061], [1.51, 0.03, 0.03]], det));
  por(g, tubo([[1.46, 0.05, 0.052], [1.53, mulher ? 0.043 : 0.052, 0.052], [1.6, mulher ? 0.045 : 0.054, 0.055]], pele));

  // cabeça (gira sozinha)
  const cb = grupo(g, 0, mulher ? 1.508 : 1.522, 0.016); cb.scale.setScalar(1.1);
  por(cb, tubo(CABECA, rosto, { linhas: 30, lados: 32, molda: mulher ? (f, y) => y < 0.06 ? 0.94 : 1 : null }));
  por(cb, tubo([[0, 0.013, 0.004], [0.006, 0.0155, 0.015], [0.016, 0.011, 0.0135], [0.034, 0.0075, 0.007], [0.05, 0.006, 0.002]], pele, { lados: 12 }), 0, 0.07, 0.089);
  for (const s of [-1, 1]) por(cb, bola(0.009, 0.026, 0.017, pele), s * 0.077, 0.112, -0.004, 0, s * 0.35);
  // cabelo
  por(cb, casca(cab, mulher ? 1.1 : 1.07, 0.186, 0.1, 0.02));
  // mechas na frente das orelhas
  if (mulher) for (const s of [-1, 1]) por(cb, tubo(a.cabelo === 'solto'
    ? [[-0.1, 0.006, 0.006, 0.0, s * 0.08], [-0.06, 0.02, 0.026, -0.012, s * 0.084], [0.04, 0.018, 0.032, -0.008, s * 0.084], [0.12, 0.014, 0.034, 0.004, s * 0.08], [0.17, 0.01, 0.03, 0.01, s * 0.074]]
    : [[0.035, 0.003, 0.004, 0.03, s * 0.073], [0.08, 0.007, 0.012, 0.028, s * 0.076], [0.13, 0.009, 0.02, 0.024, s * 0.076], [0.17, 0.008, 0.024, 0.02, s * 0.073]], cab, { lados: 10 }));
  if (a.cabelo === 'solto') por(cb, tubo([[-0.15, 0.03, 0.012, -0.095], [-0.12, 0.075, 0.026, -0.095], [-0.04, 0.094, 0.036, -0.082], [0.05, 0.092, 0.05, -0.062], [0.13, 0.086, 0.06, -0.05], [0.19, 0.05, 0.04, -0.04]], cab));
  if (a.cabelo === 'rabo') por(cb, tubo([[-0.16, 0.004, 0.004, -0.15], [-0.1, 0.024, 0.02, -0.158], [0, 0.036, 0.032, -0.162], [0.08, 0.034, 0.034, -0.148], [0.13, 0.018, 0.026, -0.112], [0.15, 0.006, 0.02, -0.09]], cab));
  if (a.cabelo === 'coque') por(cb, bola(0.045, 0.045, 0.042, cab), 0, 0.1, -0.125);
  if (a.cabelo === 'tranca') {
    for (let i = 0; i < 9; i++) por(cb, bola(0.025 - i * 0.0013, 0.02, 0.021, cab), (i % 2 ? 1 : -1) * 0.007, 0.07 - i * 0.029, -0.105 - Math.min(i, 3) * 0.006);
    por(cb, bola(0.018, 0.01, 0.018, det), 0, -0.19, -0.123);
  }
  // na cabeça: capacete com óculos, ou boné (e fone, no caso dos mecânicos)
  if (capacete) {
    por(cb, casca(det, 1.22, 0.165, 0.05, 0.045));
    por(cb, tubo([[0.176, 0.101, 0.122, -0.004], [0.18, 0.104, 0.126, -0.004], [0.2, 0.094, 0.114, -0.006], [0.204, 0.08, 0.1, -0.006]], preto, { lados: 28 }));
  } else {
    por(cb, tubo([[0.158, 0.085, 0.103, -0.003], [0.165, 0.087, 0.105, -0.003], [0.2, 0.084, 0.101, -0.006], [0.235, 0.064, 0.078, -0.01], [0.255, 0.03, 0.036, -0.01], [0.26, 0.003, 0.003, -0.01]], det, { lados: 28 }));
    const aba = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI; aba.push([Math.cos(t) * 0.076, 0.05 + Math.sin(t) * 0.115]); }
    por(cb, perfilCima(aba, 0.008, det), 0, 0.168, 0, 0.26);
    por(cb, bola(0.008, 0.005, 0.008, preto), 0, 0.261, -0.01);
  }
  if (mec) for (const s of [-1, 1]) por(cb, bola(0.02, 0.036, 0.03, preto), s * (capacete ? 0.094 : 0.088), 0.11, -0.004);
  if (mec && !capacete) {
    por(cb, new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.008, 6, 20, Math.PI), preto), 0, 0.165, -0.004);
    por(cb, new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), preto), -0.07, 0.07, 0.055, 1.1, 0, 0.3);  // microfone
  }

  // braços: giram no ombro; levemente dobrados no cotovelo
  const bracos = [], ombroX = mulher ? 0.182 : 0.212, k = mulher ? 0.86 : 1;
  for (const s of [-1, 1]) {
    const piv = grupo(g, s * ombroX, mulher ? 1.372 : 1.388, 0); bracos.push(piv);
    por(piv, tubo([[-0.585, 0.026, 0.026, 0.03, s * 0.026], [-0.575, 0.036 * k, 0.036 * k, 0.03, s * 0.026], [-0.46, 0.042 * k, 0.042 * k, 0.008, s * 0.034], [-0.31, 0.046 * k, 0.047 * k, -0.016, s * 0.036],
      [-0.16, 0.055 * k, 0.056 * k, -0.008, s * 0.02], [-0.04, 0.062 * k, 0.066 * k, 0, 0], [0.015, 0.05 * k, 0.054 * k, 0, -s * 0.012], [0.042, 0.004, 0.004, 0, -s * 0.03]], tecido));
    por(piv, tubo([[-0.585, 0.034 * k, 0.034 * k, 0.03, s * 0.026], [-0.58, 0.04 * k, 0.04 * k, 0.03, s * 0.026], [-0.555, 0.041 * k, 0.041 * k, 0.027, s * 0.027], [-0.55, 0.034 * k, 0.034 * k, 0.026, s * 0.027]], det));  // punho
    por(piv, bola(0.023 * k, 0.048 * k, 0.04 * k, mao), s * 0.022, -0.625, 0.034);
    por(piv, bola(0.024 * k, 0.032 * k, 0.026 * k, mao), s * 0.01, -0.668, 0.048, 0.5);   // dedos dobrados
    por(piv, bola(0.011, 0.03, 0.012, mao), s * 0.004, -0.635, 0.07, -0.5);              // polegar
  }
  // pernas: giram no quadril e no joelho (para o mecânico poder ajoelhar)
  const pernas = [];
  for (const s of [-1, 1]) {
    const coxa = grupo(g, s * 0.085, 0.93, 0), joelho = grupo(coxa, 0, -0.43, 0); pernas.push([coxa, joelho]);
    por(coxa, tubo([[-0.49, 0.02, 0.02], [-0.47, 0.048, 0.05], [-0.4, 0.06, 0.064], [-0.2, 0.074, 0.082], [0, 0.08, 0.096, -0.004], [0.06, 0.05, 0.06]], tecido));
    por(joelho, tubo([[-0.43, 0.05, 0.054, -0.005], [-0.4, 0.052, 0.056, -0.006], [-0.17, 0.057, 0.064, -0.012], [-0.02, 0.053, 0.056], [0.03, 0.04, 0.042], [0.05, 0.004, 0.004]], tecido));
    por(joelho, casco([[0.18, 0.05, 0.035, 0.025], [0.13, 0.085, 0.065, 0.037], [0.04, 0.088, 0.1, 0.055], [-0.07, 0.08, 0.12, 0.062]], mec ? preto : det), s * 0.006, -0.498, 0);
    por(joelho, perfilCima([[0.03, 0.185], [0.048, 0.11], [0.044, -0.08], [-0.044, -0.08], [-0.048, 0.11], [-0.03, 0.185]], 0.014, preto), s * 0.006, -0.5, 0);
  }
  if (mec) {  // pistola de trocar roda, na mão direita
    const metal = std('#aab2bd', 0.3, { metalness: 0.8 }), m = bracos[1];
    por(m, new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.17, 12), det), 0.02, -0.73, 0.05);
    por(m, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 12), metal), 0.02, -0.85, 0.05);
  }
  for (const q of [g, cb, ...bracos, ...pernas.flat()]) juntarPecas(q);
  if (mulher) g.scale.setScalar(0.96);
  g.userData = { bracos, pernas, cabeca: cb };  // braços: [-x, +x]
  return g;
}
// Ajoelha (k de 0 a 1): um pé na frente, o outro joelho no chão. Devolve quanto o corpo desce.
function ajoelhar(pl, k) {
  const [[c1, j1], [c2, j2]] = pl.userData.pernas;
  c1.rotation.x = -1.5 * k; j1.rotation.x = 1.5 * k; c2.rotation.x = 0.05 * k; j2.rotation.x = 1.45 * k;
  return -0.43 * k * pl.scale.y;
}
function descartarPessoas(o) {
  o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) { if (q.material.map) q.material.map.dispose(); q.material.dispose(); } });
}
