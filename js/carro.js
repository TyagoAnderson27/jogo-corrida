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
  const S = secs.map(perfil), n = S.length, pos = [], idx = [], uv = [];
  // pintura: as faces de cima leem a parte "vista de cima" do desenho; as dos lados, a parte "vista de lado"
  const ponto = (p, cima) => { pos.push(...p); uv.push(...(cima ? uvCima(p[0], p[2]) : uvLado(p[2], p[1]))); };
  for (let s = 0; s < 8; s++) {
    const base = pos.length / 3, cima = s === 0 || s === 1 || s === 7;
    for (let i = 0; i < n; i++) { ponto(S[i][s], cima); ponto(S[i][(s + 1) % 8], cima); }
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  for (const [i, frente] of [[0, true], [n - 1, false]]) {
    const base = pos.length / 3, [z, , , y] = secs[i];
    ponto([cx, y, z], false); for (const p of S[i]) ponto(p, false);
    for (let k = 0; k < 8; k++) { const a = base + 1 + k, b = base + 1 + (k + 1) % 8; frente ? idx.push(base, a, b) : idx.push(base, b, a); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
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

// Junta as peças fixas do carro que usam o mesmo material num só objeto (bem mais leve para o celular).
// Peças que podem se soltar (userData.parte) ficam juntas dentro da malha; partes guarda onde cada uma começa.
function juntarPecas(g) {
  const grupos = new Map();
  for (const m of [...g.children]) {
    if (!m.isMesh || m.userData.fica) continue;
    m.updateMatrix();
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(m.matrix);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!grupos.has(m.material)) grupos.set(m.material, []);
    geo.userData.parte = m.userData.parte || ''; grupos.get(m.material).push(geo); g.remove(m); m.geometry.dispose();
  }
  for (const [mat, geos] of grupos) {
    geos.sort((a, b) => a.userData.parte < b.userData.parte ? -1 : a.userData.parte > b.userData.parte ? 1 : 0);
    const partes = {}; let total = 0; for (const q of geos) total += q.attributes.position.count;
    const comUv = geos.every(q => q.attributes.uv);
    const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = comUv ? new Float32Array(total * 2) : null; let k = 0;
    for (const q of geos) { const np = q.userData.parte; if (np) (partes[np] || (partes[np] = [k, 0]))[1] += q.attributes.position.count; pos.set(q.attributes.position.array, k * 3); nor.set(q.attributes.normal.array, k * 3); if (uv) uv.set(q.attributes.uv.array, k * 2); k += q.attributes.position.count; q.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.userData.partes = partes; g.add(m);
  }
}

/* ================= Desenhos da pintura =================
   Uma imagem de 1024×256 por pintura: a metade esquerda é o carro visto de cima (x, z),
   a direita é o carro visto de lado (z, y). O nariz fica à esquerda nas duas. */
const DESENHOS = [['classico', 'Clássico'], ['flecha', 'Flecha'], ['garras', 'Garras'], ['raio', 'Raio'], ['tigre', 'Tigre'], ['tubarao', 'Tubarão']];
const PW = 1024, PH = 256;
const frac = z => (3.2 - z) / 5.8;
function uvCima(x, z) { return [frac(z) * 0.5, (1 - x) / 2]; }
function uvLado(z, y) { return [0.5 + frac(z) * 0.5, y / 1.2]; }
const pxCima = ([x, z]) => [frac(z) * PW / 2, (x + 1) / 2 * PH];
const pxLado = ([z, y]) => [PW / 2 + frac(z) * PW / 2, (1.2 - y) / 1.2 * PH];
const espelho = pts => pts.map(([x, z]) => [-x, z]);

// Emojis para enfeitar a pintura (o jogador escolhe até MAX_EMOJIS).
const MAX_EMOJIS = 3;
const EMOJIS = [['⭐', 'Estrela'], ['🔥', 'Fogo'], ['⚡', 'Raio'], ['❤️', 'Coração'], ['🌈', 'Arco-íris'], ['🦄', 'Unicórnio'], ['👑', 'Coroa'], ['💎', 'Diamante'],
  ['🐱', 'Gatinho'], ['🐶', 'Cachorrinho'], ['🦊', 'Raposa'], ['🐼', 'Panda'], ['🐯', 'Tigre'], ['🦁', 'Leão'], ['🐸', 'Sapo'], ['🐙', 'Polvo'],
  ['🦋', 'Borboleta'], ['🌸', 'Flor'], ['🍓', 'Morango'], ['🍕', 'Pizza'], ['🍩', 'Rosquinha'], ['🚀', 'Foguete'], ['👻', 'Fantasma'], ['😎', 'Óculos escuros']];
// Emoji com borda branca, como um adesivo.
function adesivo(e) {
  const T = 256, novo = () => { const c = document.createElement('canvas'); c.width = c.height = T; return c; };
  const a = novo(), ga = a.getContext('2d'); ga.font = '176px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; ga.textAlign = 'center'; ga.textBaseline = 'middle'; ga.fillText(e, T / 2, T / 2 + 10);
  const s = novo(), gs = s.getContext('2d'); gs.drawImage(a, 0, 0); gs.globalCompositeOperation = 'source-in'; gs.fillStyle = '#fff'; gs.fillRect(0, 0, T, T);
  const f = novo(), gf = f.getContext('2d'); for (let i = 0; i < 16; i++) gf.drawImage(s, Math.cos(i * Math.PI / 8) * 9, Math.sin(i * Math.PI / 8) * 9); gf.drawImage(a, 0, 0);
  return f;
}
// Adesivos à parte, um pouco à frente da lataria: a fileira da asa (5 emojis) e o primeiro sozinho. Guarda só os últimos.
let emojiUlt = null;
function emojiTex(emojis) {
  const chave = emojis.join('');
  if (emojiUlt && emojiUlt.chave === chave) return emojiUlt;
  if (emojiUlt) { emojiUlt.fila.dispose(); emojiUlt.um.dispose(); }
  const ad = emojis.map(adesivo), ordem = [0, 1, 2, 1, 0];
  return emojiUlt = { chave, fila: canvasTex(640, 128, g => ordem.forEach((k, i) => g.drawImage(ad[k % ad.length], i * 128, 0, 128, 128))), um: canvasTex(256, 256, g => g.drawImage(ad[0], 0, 0)) };
}
function colarEmojis(g, emojis) {
  const ad = emojis.map(adesivo), pega = i => ad[i % ad.length];
  // t = tamanho em metros; de cima, o emoji fica em pé para quem vê o carro por trás
  const cima = (i, x, z, t) => { const [a, b] = pxCima([x, z]); g.save(); g.translate(a, b); g.scale(PW / 2 / 5.8, PH / 2); g.rotate(-Math.PI / 2); g.drawImage(pega(i), -t / 2, -t / 2, t, t); g.restore(); };
  const lado = (i, z, y, t) => { const [a, b] = pxLado([z, y]); g.save(); g.translate(a, b); g.scale(PW / 2 / 5.8, PH / 1.2); g.drawImage(pega(i), -t / 2, -t / 2, t, t); g.restore(); };
  cima(0, 0, 2.05, 0.27);                                                    // bico
  for (const s of [-1, 1]) { cima(0, s * 0.56, 0.2, 0.4); cima(1, s * 0.56, -0.3, 0.36); }  // em cima dos pontões
  cima(2, 0, -0.45, 0.3);                                                    // capô do motor
  lado(0, 0.22, 0.42, 0.34); lado(1, -0.2, 0.41, 0.32); lado(2, -0.6, 0.37, 0.26);  // lados dos pontões
  lado(1, 1.05, 0.43, 0.26);                                                 // lado do cockpit
}

function desenharPintura(g, cor, cor2, desenho, emojis = []) {
  g.fillStyle = cor; g.fillRect(0, 0, PW, PH);
  const forma = (pts, conv, cr = cor2, contorno = true) => {
    g.beginPath(); pts.forEach((p, i) => { const [a, b] = conv(p); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath();
    g.fillStyle = cr; g.fill();
    if (contorno) { g.lineJoin = 'miter'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; g.stroke(); }
  };
  const cima = (pts, cr, ct) => forma(pts, pxCima, cr, ct), lado = (pts, cr, ct) => forma(pts, pxLado, cr, ct);
  const ambos = (pts, cr, ct) => { cima(pts, cr, ct); cima(espelho(pts), cr, ct); };
  const escuro = 'rgba(8,8,12,.9)';

  if (desenho === 'flecha') {
    // setas em V no bico apontando para a frente
    for (const zc of [2.7, 2.3, 1.9]) cima([[0, zc], [0.2, zc - 0.24], [0.2, zc - 0.36], [0, zc - 0.12], [-0.2, zc - 0.36], [-0.2, zc - 0.24]]);
    // ponta de lança no capô do motor
    cima([[0, 0.45], [0.24, -0.25], [0.07, -0.12], [0.05, -1.9], [-0.05, -1.9], [-0.07, -0.12], [-0.24, -0.25]]);
    // lâminas afiadas em cima dos pontões
    ambos([[0.4, 0.66], [0.82, 0.66], [0.52, -1.5]]);
    // de lado: lança comprida da traseira até o bico, com farpa
    lado([[3.0, 0.2], [1.3, 0.42], [0.7, 0.58], [-0.6, 0.52], [-2.0, 0.78], [-1.2, 0.42], [-1.9, 0.18], [0.7, 0.32], [1.3, 0.3]]);
    lado([[0.6, 0.5], [-0.5, 0.46], [0.2, 0.38]], escuro);
  } else if (desenho === 'garras') {
    // três arranhões de garra nos lados, cortando o pontão
    for (const z0 of [0.75, 0.35, -0.05]) lado([[z0, 0.7], [z0 + 0.16, 0.7], [z0 - 0.55, 0.12]]);
    for (const z0 of [2.4, 2.05]) lado([[z0, 0.36], [z0 + 0.1, 0.36], [z0 - 0.3, 0.12]]);
    // em cima: arranhões nos pontões e no capô
    for (const z0 of [0.6, 0.25, -0.1]) ambos([[0.34, z0], [0.34, z0 + 0.16], [0.86, z0 - 0.5]]);
    for (const z0 of [0.2, -0.25, -0.7]) cima([[-0.16, z0], [-0.16, z0 + 0.12], [0.16, z0 - 0.35]], escuro);
    cima([[0, 2.95], [0.09, 2.2], [0, 1.2], [-0.09, 2.2]]);
  } else if (desenho === 'raio') {
    // raio em zigue-zague no lado inteiro
    lado([[3.0, 0.26], [1.6, 0.5], [1.25, 0.4], [0.2, 0.66], [-0.15, 0.52], [-2.1, 0.82], [-0.55, 0.36], [-0.2, 0.48], [0.95, 0.24], [1.3, 0.33]]);
    // e em cima, descendo pelo meio do carro
    const zs = [3.0, 2.4, 1.8, 1.2, 0.6, 0, -0.6, -1.2, -1.9], esq = [], dir = [];
    zs.forEach((z, i) => { const x = i % 2 ? 0.13 : -0.13; esq.push([x - 0.07, z]); dir.unshift([x + 0.07, z]); });
    cima([...esq, ...dir]);
    for (const z of [0.5, -0.4]) ambos([[0.35, z], [0.8, z - 0.15], [0.55, z - 0.2], [0.85, z - 0.55], [0.38, z - 0.2], [0.6, z - 0.15]]);
  } else if (desenho === 'tigre') {
    // listras de tigre: pontas afiadas que entram das bordas
    for (let z = 2.8, i = 0; z > -2.1; z -= 0.42, i++) {
      const alto = i % 2 ? 0.46 : 0.6;
      lado([[z, 0.08], [z - 0.24, 0.08], [z - 0.02, alto]]);
      lado([[z - 0.2, 1.0], [z - 0.42, 1.0], [z - 0.26, alto + 0.02]]);
      ambos([[0.95, z], [0.95, z - 0.22], [i % 2 ? 0.25 : 0.4, z - 0.02]]);
    }
    cima([[0, 3.0], [0.06, 1.2], [0.04, -2.0], [-0.04, -2.0], [-0.06, 1.2]], escuro);
  } else if (desenho === 'tubarao') {
    // metade de baixo na cor dos detalhes, com dentes serrados
    const dentes = [[3.05, 0.05]];
    for (let z = 3.0, i = 0; z > -2.3; z -= 0.22, i++) dentes.push([z, i % 2 ? 0.44 : 0.3]);
    dentes.push([-2.3, 0.05]);
    lado(dentes);
    // guelras
    for (const z of [-0.35, -0.6, -0.85]) lado([[z, 0.58], [z - 0.07, 0.58], [z - 0.16, 0.34], [z - 0.09, 0.34]], escuro, false);
    // em cima: espinha central serrilhada
    const esp = [[0, 3.0]];
    for (let z = 2.7, i = 0; z > -2.0; z -= 0.3, i++) esp.push([i % 2 ? 0.08 : 0.2, z]);
    esp.push([0, -2.1]);
    cima([...esp, ...espelho(esp).slice(1, -1).reverse()]);
  } else if (emojis.length) {
    // no Clássico as faixas são peças à parte; com emojis elas são pintadas, para ficarem por baixo deles
    cima([[0.05, 2.7], [0.07, 1.1], [-0.07, 1.1], [-0.05, 2.7]], cor2, false);
    cima([[0.028, 0.12], [0.025, -0.95], [-0.025, -0.95], [-0.028, 0.12]], cor2, false);
    ambos([[0.55, 0.42], [0.65, 0.42], [0.64, -0.95], [0.56, -0.95]], cor2, false);
  }
  if (emojis.length) colarEmojis(g, emojis);
}
const pinturas = new Map();
let chaveEmoji = null;
function pinturaTex(cor, cor2, desenho, emojis = []) {
  const chave = cor + cor2 + desenho + emojis.join('');
  if (emojis.length && !pinturas.has(chave)) {
    // imagem maior, para o emoji ficar nítido; guarda só a última, porque há combinações demais
    if (chaveEmoji) { pinturas.get(chaveEmoji).dispose(); pinturas.delete(chaveEmoji); }
    chaveEmoji = chave;
    pinturas.set(chave, canvasTex(PW * 3, PH * 3, g => { g.scale(3, 3); desenharPintura(g, cor, cor2, desenho, emojis); }));
  }
  if (!pinturas.has(chave)) pinturas.set(chave, canvasTex(PW, PH, g => desenharPintura(g, cor, cor2, desenho)));
  return pinturas.get(chave);
}

// Reflexo de céu para a pintura brilhar (feito uma vez por renderizador e usado por todos os carros).
const envCarrosMap = new Map();
function reflexoCarros(rend = renderer) {
  if (envCarrosMap.has(rend)) return envCarrosMap.get(rend);
  const tex = canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#9fc4ff'); gr.addColorStop(0.45, '#ffffff'); gr.addColorStop(0.52, '#8a8f99'); gr.addColorStop(1, '#2a2d33');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const cena = new THREE.Scene(); cena.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
  const faixa = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.2), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })); faixa.position.set(0, 6, 0); faixa.rotation.x = Math.PI / 2; cena.add(faixa);
  const pm = new THREE.PMREMGenerator(rend), env = pm.fromScene(cena, 0.02).texture; pm.dispose();
  envCarrosMap.set(rend, env);
  return env;
}

// rend: outro renderizador (a vitrine do menu usa o dela)
function makeCar(cor, num, cor2 = '#f2f2f2', desenho = 'classico', rend, emojis = []) {
  const g = new THREE.Group();
  const env = reflexoCarros(rend), refl = !rend && PISTA && PISTA.ceu === 'noite' ? 0.3 : 0.9;
  const body = new THREE.MeshPhysicalMaterial({ color: cor, metalness: 0.4, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: refl });
  const pintura = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: pinturaTex(cor, cor2, desenho, emojis), metalness: 0.4, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: refl });
  const classico = desenho === 'classico' && !emojis.length;
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(cor).multiplyScalar(0.35), metalness: 0.4, roughness: 0.45, envMap: env, envMapIntensity: refl * 0.5 });
  const acento = new THREE.MeshPhysicalMaterial({ color: cor2, metalness: 0.4, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env, envMapIntensity: refl });
  const carb = carbonMat.clone(); carb.envMap = env; carb.envMapIntensity = refl * 0.6;
  const capacete = new THREE.MeshPhysicalMaterial({ color: cor2, roughness: 0.2, clearcoat: 1, envMap: env, envMapIntensity: refl });
  let parte = ''; // peça que pode se soltar numa batida (ver danos.js)
  const por = (m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { m.userData.parte = parte; m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  const caixa = (w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) => por(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, rx, ry, rz);

  // assoalho com efeito solo (bordas que abrem antes dos pontões e fecham antes das rodas traseiras)
  const meio = [[0.2, 1.05], [0.62, 0.62], [0.78, 0.1], [0.8, -0.85], [0.64, -1.12], [0.56, -1.98]];
  por(perfilCima([...meio, ...meio.slice().reverse().map(([x, z]) => [-x, z])], 0.035, carb), 0, 0.05, 0);
  for (const s of [-1, 1]) caixa(0.03, 0.06, 1.0, carb, s * 0.79, 0.1, -0.35);           // borda do assoalho
  caixa(1.1, 0.04, 0.32, carb, 0, 0.14, -2.1, 0.32);                                         // difusor

  // monocoque + bico fino e longo
  por(casco([[2.98, 0.15, 0.09, 0.2], [2.5, 0.24, 0.16, 0.26], [1.8, 0.36, 0.26, 0.34], [1.05, 0.5, 0.36, 0.43],
    [0.35, 0.62, 0.44, 0.46], [-0.45, 0.56, 0.48, 0.48], [-1.25, 0.4, 0.4, 0.46], [-1.95, 0.2, 0.22, 0.38], [-2.18, 0.13, 0.13, 0.35]], pintura));
  // ponta do bico e faixa de destaque em cima, na cor dos detalhes
  por(casco([[3.0, 0.13, 0.08, 0.2], [2.72, 0.2, 0.13, 0.235]], acento));
  if (classico) por(casco([[2.7, 0.1, 0.012, 0.302], [2.5, 0.11, 0.012, 0.346], [1.8, 0.13, 0.012, 0.476], [1.1, 0.14, 0.012, 0.6]], acento));

  // pontões com entrada fina e a "rampa" que desce para trás (downwash)
  for (const s of [-1, 1]) {
    por(casco([[0.62, 0.3, 0.3, 0.42], [0.45, 0.42, 0.36, 0.42], [-0.25, 0.46, 0.34, 0.4], [-0.95, 0.32, 0.2, 0.3], [-1.45, 0.14, 0.1, 0.22]], pintura, s * 0.56));
    caixa(0.36, 0.06, 0.04, carb, s * 0.56, 0.52, 0.63);   // boca da entrada de ar
    caixa(0.36, 0.03, 0.03, dark, s * 0.56, 0.29, 0.62);
    if (classico) por(casco([[0.42, 0.1, 0.012, 0.606], [-0.25, 0.12, 0.012, 0.576], [-0.95, 0.08, 0.012, 0.406]], acento, s * 0.6));   // faixa nos pontões
    caixa(0.05, 0.015, 0.9, acento, s * 0.79, 0.135, -0.35);   // borda do assoalho colorida
    caixa(0.03, 0.12, 0.42, dark, s * 0.84, 0.13, 0.62);      // aleta na frente do assoalho
  }
  // capô do motor, entrada de ar sobre o piloto e barbatana
  por(casco([[0.3, 0.24, 0.2, 0.8], [-0.25, 0.34, 0.3, 0.74], [-0.95, 0.24, 0.24, 0.63], [-1.75, 0.1, 0.12, 0.5]], pintura));
  if (classico) por(casco([[0.12, 0.05, 0.011, 0.9], [-0.3, 0.06, 0.011, 0.89], [-0.95, 0.05, 0.011, 0.75]], acento));
  caixa(0.2, 0.12, 0.03, carb, 0, 0.8, 0.31);
  caixa(0.16, 0.05, 0.08, carb, 0, 0.93, 0.18);                       // câmera de TV em cima
  por(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#5a5f66', metalness: 0.9, roughness: 0.3 })), 0, 0.53, -2.2, Math.PI / 2); // escapamento
  por(perfilLado([[-0.3, 0.86], [-1.85, 0.62], [-1.85, 0.98], [-1.5, 0.98]], 0.018, dark));

  // cockpit, halo, piloto e retrovisores
  caixa(0.42, 0.04, 0.72, carb, 0, 0.685, 0.45);
  const helmet = por(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), capacete), 0, 0.74, 0.4);
  const viseira = caixa(0.22, 0.055, 0.05, carb, 0, 0.76, 0.55);
  helmet.userData.fica = viseira.userData.fica = true; // somem na câmera onboard
  por(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.032, 8, 26, Math.PI), carb), 0, 0.82, 0.42, Math.PI / 2);
  caixa(0.05, 0.22, 0.06, carb, 0, 0.73, 0.74, -0.35);
  for (const s of [-1, 1]) { caixa(0.16, 0.07, 0.05, body, s * 0.43, 0.66, 0.82); caixa(0.12, 0.02, 0.02, carb, s * 0.34, 0.64, 0.82); }

  // asa dianteira em 3 lâminas que sobem nas pontas + placas laterais
  for (const s of [-1, 1]) {
    caixa(0.3, 0.02, 0.2, carb, s * 0.92, 0.74, 1.6, 0, 0, -s * 0.15);   // defletor em cima da roda dianteira
    parte = s < 0 ? 'asaE' : 'asaD';
    caixa(0.975, 0.03, 0.42, carb, s * 0.4875, 0.08, 2.78);
    caixa(0.62, 0.028, 0.22, body, s * 0.62, 0.135, 2.62, -0.28, 0, s * 0.08);
    caixa(0.55, 0.026, 0.16, acento, s * 0.66, 0.2, 2.52, -0.5, 0, s * 0.12);
    por(perfilLado([[3.0, 0.05], [2.42, 0.05], [2.42, 0.3], [2.62, 0.3], [3.0, 0.14]], 0.03, dark), s * 0.97, 0, 0);
    parte = '';
  }
  // asa traseira: plano principal, aba móvel (DRS), placas curvas e asa baixa (beam wing)
  parte = 'asaT';
  caixa(1.12, 0.045, 0.32, carb, 0, 0.95, -2.2, 0.12);
  caixa(1.12, 0.04, 0.22, acento, 0, 1.07, -2.32, 0.55);
  for (const s of [-1, 1]) por(perfilLado([[-1.98, 0.5], [-2.45, 0.5], [-2.45, 1.14], [-2.12, 1.14], [-2.0, 1.0], [-1.98, 0.78]], 0.03, body), s * 0.575, 0, 0);
  parte = '';
  caixa(0.9, 0.03, 0.15, carb, 0, 0.44, -2.22, 0.25);
  caixa(0.07, 0.5, 0.1, carb, 0, 0.66, -2.12);   // pilar central da asa

  // luzes: de freio nas placas da asa e a central (que pisca na chuva, como nas corridas de verdade)
  const luzMat = new THREE.MeshStandardMaterial({ color: '#2a0303', emissive: '#ff1a10', emissiveIntensity: 0.4 });
  const luzChuva = new THREE.MeshStandardMaterial({ color: '#2a0303', emissive: '#ff1a10', emissiveIntensity: 0.4 });
  parte = 'asaT'; for (const s of [-1, 1]) caixa(0.04, 0.3, 0.025, luzMat, s * 0.575, 0.92, -2.455);
  parte = '';
  caixa(0.16, 0.08, 0.03, luzChuva, 0, 0.36, -2.25);
  const brilhoMat = new THREE.SpriteMaterial({ map: brilhoTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const brilhoChuva = brilhoMat.clone();
  for (const [x, y, z, s, m] of [[0.575, 0.92, -2.5, 0.7, brilhoMat], [-0.575, 0.92, -2.5, 0.7, brilhoMat], [0, 0.36, -2.3, 0.85, brilhoChuva]]) {
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s, s); if (m === brilhoMat) sp.userData.parte = 'asaT'; g.add(sp);
  }

  // suspensão (braços finos)
  for (const s of [-1, 1]) {
    caixa(0.62, 0.025, 0.06, carb, s * 0.5, 0.42, 1.62, 0, 0, s * 0.12);
    caixa(0.62, 0.025, 0.06, carb, s * 0.5, 0.27, 1.55, 0, 0, s * -0.08);
    caixa(0.55, 0.025, 0.06, carb, s * 0.62, 0.45, -1.35, 0, 0, s * 0.1);
    caixa(0.55, 0.025, 0.06, carb, s * 0.62, 0.28, -1.3, 0, 0, s * -0.06);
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
  const n1 = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), dm); n1.position.set(0, 0.54, 1.5); n1.rotation.x = -Math.PI / 2 + 0.18; n1.userData.fica = true; g.add(n1);
  for (const s of [-1, 1]) { const n2 = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), dm); n2.position.set(s * 0.594, 0.82, -2.22); n2.rotation.y = s * Math.PI / 2; n2.userData.fica = true; n2.userData.parte = 'asaT'; g.add(n2); }

  // emojis: fileira atrás da asa (a parte que mais aparece na corrida) e um de cada lado da barbatana
  if (emojis.length) {
    const t = emojiTex(emojis), am = new THREE.MeshBasicMaterial({ map: t.fila, transparent: true, depthWrite: false }), bm = new THREE.MeshBasicMaterial({ map: t.um, transparent: true, depthWrite: false });
    const fila = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.22), am); fila.position.set(0, 1.04, -2.47); fila.rotation.y = Math.PI; fila.userData.fica = true; fila.userData.parte = 'asaT'; g.add(fila);
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), bm); q.position.set(s * 0.016, 0.83, -1.63); q.rotation.y = s * Math.PI / 2; q.userData.fica = true; g.add(q); }
  }

  juntarPecas(g);
  g.userData = { rodas, luzMat, luzChuva, brilhoMat, brilhoChuva, cabeca: [helmet, viseira], cor, cor2 };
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
