/* Turbo GP 3D — Configuração, utilidades, renderizador, luzes e dados salvos.
   Scripts clássicos carregados em ordem por index.html; compartilham as variáveis globais. */
const $ = id => document.getElementById(id);

/* ================= Configuração ================= */
const HW = 9;              // meia largura da pista (m)
const WALL = 20;           // até onde dá para escapar
const VMAX = 88;           // m/s (~317 km/h)
const ACC = 15, BRK = 40, DRAG = 6;
const STEER = 16, CF = 0.3; // força de virar e de "escapar" na curva
let LAPS = 3; const LINE_S = 160;
const AI_ACC = 12, AI_BRK = 26;
const CORES = [['Vermelho', '#e10600'], ['Vinho', '#8c1230'], ['Rosa', '#ff3f9a'], ['Lilás', '#b48cff'], ['Roxo', '#7a2cf0'], ['Azul-marinho', '#0b2a6b'],
  ['Azul', '#1f5bff'], ['Azul-céu', '#4fb3ff'], ['Ciano', '#00b8cc'], ['Verde-escuro', '#0c5a3a'], ['Verde', '#00a65a'], ['Verde-limão', '#8be000'],
  ['Amarelo', '#f5c400'], ['Dourado', '#c9a227'], ['Laranja', '#ff7a00'], ['Prata', '#aab2bd'], ['Branco', '#f2f2f2'], ['Preto', '#26262b']];
// pinturas dos rivais: [cor principal, cor dos detalhes]
const PINTURAS = [['#1f5bff', '#f5c400'], ['#ff7a00', '#0b2a6b'], ['#00a65a', '#f2f2f2'], ['#ff3f9a', '#26262b'], ['#26262b', '#e10600'],
  ['#00b8cc', '#f2f2f2'], ['#8c1230', '#c9a227'], ['#7a2cf0', '#4fb3ff'], ['#aab2bd', '#00b8cc'], ['#f5c400', '#26262b'], ['#e10600', '#f2f2f2']];
const RIVAIS = ['Bia Turbo', 'Leo Faísca', 'Duda Veloz', 'Rafa Pneu', 'Nina Raio', 'Theo Curva', 'Malu Nitro'];
const NUMS = [3, 11, 16, 22, 31, 44, 55, 63, 81, 88];
const DIFS = { facil: 0.86, normal: 0.95, dificil: 1.03 };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function fmt(t, c = 1) { if (!isFinite(t)) return '—'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(c); }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}

/* ================= Renderizador e cena ================= */
const renderer = new THREE.WebGLRenderer({ canvas: $('cena'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const salvo = JSON.parse(localStorage.getItem('turbogp3d') || '{}');
if (!salvo.rec) salvo.rec = {};
// as pistas ficaram maiores: os tempos de volta antigos não valem mais (posições e vitórias continuam)
if (!salvo.tracado2) { for (const k in salvo.rec) delete salvo.rec[k].volta; delete salvo.fantasma; salvo.tracado2 = true; }
scene.fog = new THREE.Fog('#bcdcf7', 250, 1500);
const camera = new THREE.PerspectiveCamera(65, 1, 0.3, 7000);
const hemi = new THREE.HemisphereLight('#dceeff', '#4c7a3d', 1.1);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4dc', 2.4);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 200 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

