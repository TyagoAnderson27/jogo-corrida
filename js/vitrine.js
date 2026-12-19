/* Turbo GP 3D — Vitrine do menu: o seu carro em 3D girando, e os seletores de desenho e de cor.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */

/* ================= Carro em 3D no menu ================= */
// Tem o próprio renderizador (um canvas pequeno dentro do cartão do menu).
let vit = null;
function vitrineIniciar() {
  const cv = $('vitrine');
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight('#dceeff', '#2a2f40', 1.5));
  const sol = new THREE.DirectionalLight('#ffffff', 2.4); sol.position.set(4, 8, 5); sc.add(sol);
  const contra = new THREE.DirectionalLight('#7fb0ff', 1.2); contra.position.set(-5, 3, -5); sc.add(contra);
  // base giratória com anel de luz
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.8, 0.12, 64), new THREE.MeshStandardMaterial({ color: '#141a2b', metalness: 0.5, roughness: 0.45 }));
  base.position.y = -0.06; sc.add(base);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(3.72, 0.03, 8, 96), new THREE.MeshBasicMaterial({ color: '#1e7bff' }));
  anel.rotation.x = Math.PI / 2; sc.add(anel);
  const cam = new THREE.PerspectiveCamera(28, 2.5, 0.1, 60);
  vit = { r, sc, cv, cam, base, carro: null, ang: 0.7, vel: 0.5, arrasta: null, w: 0, h: 0 };
  // arrastar para girar (o giro sozinho volta depois)
  cv.addEventListener('pointerdown', e => { vit.arrasta = { x: e.clientX, a: vit.ang }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (vit.arrasta) vit.ang = vit.arrasta.a + (e.clientX - vit.arrasta.x) * 0.012; });
  const solta = () => { vit.arrasta = null; };
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
  vitrineCarro();
}
function vitrineCarro() {
  if (!vit) return;
  if (vit.carro) { vit.sc.remove(vit.carro); vit.carro.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  vit.carro = makeCar(cfg.cor, String(cfg.num), cfg.cor2, cfg.desenho, vit.r, cfg.emojis);
  for (const rd of vit.carro.userData.rodas) rd.piv.rotation.y = 0.25 * (rd.frente ? 1 : 0);  // rodas da frente esterçadas, pose de foto
  vit.sc.add(vit.carro);
}
function vitrineTick(dt) {
  if (!vit || $('menu').hidden) return;
  const w = vit.cv.clientWidth, h = vit.cv.clientHeight;
  if (!w || !h) return;
  if (w !== vit.w || h !== vit.h) {
    vit.w = w; vit.h = h; vit.r.setSize(w, h, false); vit.cam.aspect = w / h;
    // longe o bastante para o carro inteiro caber girando, mesmo em tela estreita
    const d = Math.max(5.8, 15.5 / vit.cam.aspect);
    vit.cam.position.set(0, d * 0.32, d); vit.cam.lookAt(0, 0.25, 0); vit.cam.updateProjectionMatrix();
  }
  if (!vit.arrasta) vit.ang += dt * vit.vel;
  vit.carro.rotation.y = vit.ang; vit.base.rotation.y = vit.ang;
  vit.r.render(vit.sc, vit.cam);
}

/* ================= Seletores ================= */
// Carrinho de F1 visto de cima (nariz para a direita), usado nos botões de cor.
const CORPO_F1 = 'M6 11 L19 8 L24 5.5 L35 6.5 L40 11 L56 12.6 L56 15.4 L40 17 L35 21.5 L24 22.5 L19 20 L6 17 Z';
function carrinhoSvg(c1, c2) {
  return `<svg viewBox="0 0 60 28" aria-hidden="true"><g fill="#0d0d10"><rect x="8" y="0.5" width="10" height="6.5" rx="1.6"/><rect x="8" y="21" width="10" height="6.5" rx="1.6"/>` +
    `<rect x="41" y="1.5" width="8" height="5.5" rx="1.6"/><rect x="41" y="21" width="8" height="5.5" rx="1.6"/></g>` +
    `<path d="M2 4 L7 4 L7 24 L2 24 Z" fill="${c2}"/><path d="M53 3 L58 5 L58 23 L53 25 Z" fill="${c2}"/>` +
    `<path d="${CORPO_F1}" fill="${c1}" stroke="rgba(255,255,255,.4)" stroke-width=".6"/>` +
    `<path d="M19 13.1 L55 13.6 L55 14.4 L19 14.9 Z" fill="${c2}"/><ellipse cx="31" cy="14" rx="3.3" ry="2.1" fill="#0d0d10"/></svg>`;
}
// Miniatura de um desenho: a parte "vista de cima" da pintura, recortada no formato do carrinho.
const corpoPath = new Path2D(CORPO_F1);
function miniDesenho(cv, desenho) {
  const g = cv.getContext('2d'), k = cv.width / 60, img = pinturaTex(cfg.cor, cfg.cor2, desenho).image;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(k, 0, 0, k, 0, 0);
  g.fillStyle = '#0d0d10'; for (const [x, y, w, h] of [[8, 0.5, 10, 6.5], [8, 21, 10, 6.5], [41, 1.5, 8, 5.5], [41, 21, 8, 5.5]]) g.fillRect(x, y, w, h);
  g.fillStyle = cfg.cor2; g.fillRect(2, 4, 5, 20); g.fillRect(53, 3, 5, 22);
  g.save(); g.clip(corpoPath);
  // pintura: z (3.2 → -2.6) vira x da miniatura (57,9 → 6), x do carro vira y
  g.transform(-0.10892, 0, 0, 0.0828, 57.92, 3.4);
  g.drawImage(img, 0, 0, PW / 2, PH, 0, 0, PW / 2, PH);
  g.restore();
  g.lineWidth = 0.6; g.strokeStyle = 'rgba(255,255,255,.4)'; g.stroke(corpoPath);
  g.fillStyle = '#0d0d10'; g.beginPath(); g.ellipse(31, 14, 3.3, 2.1, 0, 0, 7); g.fill();
}
function marcar(el, sel) { for (const b of el.children) b.setAttribute('aria-pressed', sel(b)); }
function atualizarSeletores() {
  for (const b of $('cores').children) b.innerHTML = carrinhoSvg(b.dataset.hex, cfg.cor2);
  for (const b of $('cores2').children) b.innerHTML = carrinhoSvg(cfg.cor, b.dataset.hex);
  for (const b of $('desenhos').children) miniDesenho(b.firstChild, b.dataset.d);
  marcar($('cores'), b => b.dataset.hex === cfg.cor); marcar($('cores2'), b => b.dataset.hex === cfg.cor2); marcar($('desenhos'), b => b.dataset.d === cfg.desenho); marcar($('emojis'), b => cfg.emojis.includes(b.dataset.e));
  $('bSemEmoji').hidden = !cfg.emojis.length;
}
function mudouCarro() { salvar(); atualizarSeletores(); vitrineCarro(); montarGrid(); }
function montarSeletores() {
  for (const [id, chave] of [['cores', 'cor'], ['cores2', 'cor2']]) {
    for (const [nome, hex] of CORES) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.hex = hex; b.title = nome; b.setAttribute('aria-label', nome);
      b.onclick = () => { cfg[chave] = hex; mudouCarro(); };
      $(id).appendChild(b);
    }
  }
  for (const [d, nome] of DESENHOS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.d = d;
    const cv = document.createElement('canvas'); cv.width = 120; cv.height = 56; cv.setAttribute('aria-hidden', 'true');
    b.append(cv, nome); b.onclick = () => { cfg.desenho = d; mudouCarro(); };
    $('desenhos').appendChild(b);
  }
  for (const [e, nome] of EMOJIS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.e = e; b.textContent = e; b.title = nome; b.setAttribute('aria-label', nome);
    // toca para pôr, toca de novo para tirar; o quarto entra no lugar do mais antigo
    b.onclick = () => { cfg.emojis = cfg.emojis.includes(e) ? cfg.emojis.filter(x => x !== e) : [...cfg.emojis, e].slice(-MAX_EMOJIS); mudouCarro(); };
    $('emojis').appendChild(b);
  }
  $('bSemEmoji').onclick = () => { cfg.emojis = []; mudouCarro(); };
  atualizarSeletores();
}
