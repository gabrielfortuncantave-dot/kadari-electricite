/* Kadari Électricité : la maison en coupe.
   Six circuits partent du tableau (dans le cellier) vers les pièces ; le tableau de la page les commande. */
import * as THREE from 'three';

const canvas = document.getElementById('scene');
const stage = document.getElementById('stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEYS = ['sejour', 'bain', 'ext', 'portail', 'chambre', 'bureau'];
const LAMP = '#ffc56b';

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (err) {
  document.documentElement.classList.add('no-3d');
  window.dispatchEvent(new Event('kd:ready'));
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 220);
const root = new THREE.Group();
scene.add(root);

/* ---------- outils ---------- */
const mats = new Map();
const mat = (c, o) => {
  if (o) return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o });
  if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
  return mats.get(c);
};
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (r1, r2, h, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s);
function add(geo, m, x, y, z, o = {}) {
  const me = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  me.position.set(x, y, z);
  me.castShadow = o.cast ?? true; me.receiveShadow = o.recv ?? true;
  if (o.rx) me.rotation.x = o.rx; if (o.ry) me.rotation.y = o.ry; if (o.rz) me.rotation.z = o.rz;
  (o.parent || root).add(me);
  return me;
}
// Ce qui s'allume, par circuit ('main' = le général seul).
const glow = { main: [] }, lamps = { main: [] };
for (const k of KEYS) { glow[k] = []; lamps[k] = []; }
function emis(key, color = LAMP, e = 2.4, base = '#fff6e2') {
  const m = new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: 0, roughness: 0.6 });
  glow[key].push({ m, e });
  return m;
}
function light(key, x, y, z, i, color = '#ffd296', dist = 7.5) {
  const l = new THREE.PointLight(color, 0, dist, 1.35);
  l.position.set(x, y, z);
  root.add(l);
  lamps[key].push({ l, i: i * 2.5 });
  return l;
}
function pendant(key, x, yTop, z, drop, i, color) {
  add(C(0.012, 0.012, drop, 5), '#20284a', x, yTop - drop / 2, z, { cast: false });
  add(new THREE.ConeGeometry(0.24, 0.2, 16, 1, true), mat('#2b3350', { side: THREE.DoubleSide }), x, yTop - drop - 0.06, z);
  add(new THREE.SphereGeometry(0.1, 12, 8), emis(key), x, yTop - drop - 0.14, z, { cast: false });
  light(key, x, yTop - drop - 0.3, z, i, color);
}

/* ---------- dimensions ---------- */
const W = 9.6, D = 4.6, T = 0.14;
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const G = 0.16;          // sol du rez-de-chaussée
const YU = 2.82;         // sol de l'étage
const TOP = 5.32;        // haut des murs
const RIDGE = 6.9;
const BACK = Z0 + T / 2; // face intérieure du mur du fond

/* ---------- terrain ---------- */
{
  const s = new THREE.Shape();
  const w = 18.6, h = 13.6, r = 1.6, cx = 0.5, cy = -2.3, x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false, curveSegments: 10 });
  const land = new THREE.Mesh(geo, [mat('#4f7c40'), mat('#3a2f3a')]);
  land.rotation.x = -Math.PI / 2; land.position.y = -0.9; land.receiveShadow = true;
  root.add(land);
}

/* ---------- gros œuvre ---------- */
const WALL = '#ebe6dc';
add(B(W, 0.16, D), '#d5d0c6', 0, 0.08, 0);                        // dalle
add(B(W, 0.16, D), '#d5d0c6', 0, YU - 0.08, 0);                   // plancher de l'étage
add(B(W, TOP, T), WALL, 0, TOP / 2, Z0);                          // mur du fond
{ // pignon gauche
  const s = new THREE.Shape();
  s.moveTo(Z0 - T / 2, 0); s.lineTo(Z1, 0); s.lineTo(Z1, TOP); s.lineTo(0, RIDGE); s.lineTo(Z0 - T / 2, TOP); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
  const m = new THREE.Mesh(g, mat(WALL)); m.rotation.y = -Math.PI / 2; m.position.set(X0 + T / 2, 0, 0);
  m.castShadow = m.receiveShadow = true; root.add(m);
}
// cloisons (à mi-profondeur, pour laisser voir les pièces)
for (const [x, y] of [[-2.2, G], [1.0, G], [-1.6, YU], [1.2, YU]]) add(B(T, 2.5, 2.9), WALL, x, y + 1.25, Z0 + 1.45);
// charpente : pan arrière couvert, pan avant en chevrons
{
  const run = Math.hypot(D / 2, RIDGE - TOP), a = Math.atan2(RIDGE - TOP, D / 2);
  add(B(W + 0.7, 0.12, run + 0.5), '#b5583a', 0.05, (RIDGE + TOP) / 2 - 0.02, Z0 / 2 - 0.2, { rx: -a });
  add(B(W + 0.5, 0.13, 0.13), '#7a5a41', 0.05, RIDGE - 0.02, 0);
  for (const x of [-3.2, -0.2, 3.0]) add(B(0.09, 0.1, D), '#7a5a41', x, TOP, 0);
  add(B(0.14, TOP - 0.05, 0.14), WALL, X1 - 0.07, TOP / 2, Z1 - 0.07);
  add(B(0.14, TOP - 0.05, 0.14), WALL, X1 - 0.07, TOP / 2, Z0);
}
// sols et murs peints, pièce par pièce
const room = (x0, x1, y, floor, wall) => {
  add(B(x1 - x0 - T, 0.02, D - 0.12), floor, (x0 + x1) / 2, y + 0.01, 0.04, { cast: false });
  add(B(x1 - x0 - T, 2.5, 0.02), wall, (x0 + x1) / 2, y + 1.25, BACK + 0.01, { cast: false });
};
room(X0, -2.2, G, '#b9bdc3', '#d2cdc3');   // cellier
room(-2.2, 1.0, G, '#d9d1c2', '#ece2cf');  // cuisine
room(1.0, X1, G, '#b88a5a', '#e6dac4');    // séjour
room(X0, -1.6, YU, '#c8a274', '#dde2e6');  // bureau
room(-1.6, 1.2, YU, '#bcd1d8', '#d3e3e7'); // salle de bain
room(1.2, X1, YU, '#c39a6b', '#eadbd2');   // chambre

/* ---------- cellier : le tableau ---------- */
const PANEL = [-3.75, G + 1.45];
add(B(0.92, 1.16, 0.14), '#eef1f4', PANEL[0], PANEL[1], BACK + 0.08);
add(B(0.8, 1.04, 0.02), '#dfe5ec', PANEL[0], PANEL[1], BACK + 0.16, { cast: false });
add(B(0.7, 0.16, 0.03), emis('main', '#7dd35a', 2.4, '#dfe7d8'), PANEL[0], PANEL[1] + 0.3, BACK + 0.17, { cast: false });
for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) add(B(0.075, 0.17, 0.04), i === 0 && r === 0 ? '#c0392b' : '#1e3a80', PANEL[0] - 0.3 + i * 0.1, PANEL[1] + 0.02 - r * 0.28, BACK + 0.175, { cast: false });
add(C(0.32, 0.32, 1.2, 18), '#f1f3f5', -2.75, G + 1.75, -1.85);                    // chauffe-eau
add(B(0.62, 0.85, 0.6), '#f1f3f5', -2.75, G + 0.43, -1.9);                         // lave-linge
add(C(0.2, 0.2, 0.03, 18), '#27304f', -2.75, G + 0.48, -1.59, { rx: Math.PI / 2, cast: false });
add(B(0.36, 0.05, 1.7), '#8a6a4c', -4.5, G + 1.25, -0.5);
add(B(0.3, 0.3, 0.4), '#c08a4a', -4.5, G + 1.43, -0.9); add(B(0.28, 0.22, 0.34), '#3f6fae', -4.5, G + 1.39, -0.25);
add(B(0.9, 0.05, 0.12), emis('main', '#eaf1ff', 2.6, '#ffffff'), -3.5, YU - 0.2, -0.5, { cast: false });
light('main', -3.5, YU - 0.5, -0.5, 4.5, '#dfe9ff', 6);

/* ---------- cuisine ---------- */
add(B(2.6, 0.9, 0.62), '#3d5f96', -0.85, G + 0.45, -1.9);
add(B(2.64, 0.05, 0.66), '#ece5d6', -0.85, G + 0.925, -1.9);
add(B(0.7, 1.9, 0.66), '#dfe4ea', 0.55, G + 0.95, -1.9);
add(B(1.9, 0.6, 0.36), '#3d5f96', -1.2, G + 1.9, BACK + 0.19);
add(B(1.7, 0.03, 0.2), emis('sejour', LAMP, 2), -1.2, G + 1.58, BACK + 0.2, { cast: false });
add(B(1.3, 0.06, 0.8), '#b88a5a', -0.6, G + 0.75, 0.5);
for (const [dx, dz] of [[-0.58, -0.33], [0.58, -0.33], [-0.58, 0.33], [0.58, 0.33]]) add(B(0.06, 0.72, 0.06), '#8a6a4c', -0.6 + dx, G + 0.36, 0.5 + dz);
add(C(0.17, 0.17, 0.46, 12), '#e9e2d2', -1.5, G + 0.23, 0.5); add(C(0.17, 0.17, 0.46, 12), '#e9e2d2', 0.3, G + 0.23, 0.5);
pendant('sejour', -0.6, YU - 0.16, 0.5, 0.75, 6.5);

/* ---------- séjour ---------- */
add(B(2.7, 0.02, 1.7), '#e9dfca', 2.9, G + 0.03, -0.5, { cast: false });
add(B(2.0, 0.4, 0.42), '#2b3350', 2.9, G + 0.2, -2.0);
add(B(1.5, 0.86, 0.05), '#11162b', 2.9, G + 1.2, BACK + 0.06);
add(B(1.4, 0.76, 0.02), emis('sejour', '#8fbaff', 1.5, '#1b2440'), 2.9, G + 1.2, BACK + 0.1, { cast: false });
add(B(2.2, 0.42, 0.9), '#6a9a5b', 2.9, G + 0.3, 0.7); add(B(2.2, 0.55, 0.22), '#5d8c50', 2.9, G + 0.66, 1.12);
add(B(0.2, 0.6, 0.9), '#5d8c50', 1.78, G + 0.42, 0.7); add(B(0.2, 0.6, 0.9), '#5d8c50', 4.02, G + 0.42, 0.7);
add(C(0.02, 0.02, 1.5, 6), '#20284a', 4.35, G + 0.75, -1.7); add(C(0.12, 0.2, 0.3, 14), emis('sejour', LAMP, 2.6), 4.35, G + 1.6, -1.7, { cast: false });
pendant('sejour', 2.9, YU - 0.16, -0.3, 0.6, 8);

/* ---------- bureau ---------- */
add(B(1.7, 0.06, 0.7), '#b88a5a', -3.3, YU + 0.75, -1.85);
add(B(0.06, 0.75, 0.6), '#8a6a4c', -4.1, YU + 0.375, -1.85); add(B(0.06, 0.75, 0.6), '#8a6a4c', -2.5, YU + 0.375, -1.85);
add(B(0.82, 0.5, 0.04), '#11162b', -3.3, YU + 1.2, -2.05);
add(B(0.74, 0.42, 0.02), emis('bureau', '#9cc8ff', 1.8, '#1b2440'), -3.3, YU + 1.2, -2.02, { cast: false });
add(B(0.06, 0.2, 0.06), '#11162b', -3.3, YU + 0.88, -2.05);
add(B(0.5, 0.08, 0.5), '#2b3350', -3.3, YU + 0.5, -1.1); add(B(0.5, 0.55, 0.07), '#2b3350', -3.3, YU + 0.82, -0.86); add(C(0.03, 0.03, 0.46, 6), '#20284a', -3.3, YU + 0.23, -1.1);
add(B(1.1, 0.05, 0.24), '#8a6a4c', -2.45, YU + 1.75, BACK + 0.13);
[['#c2553d', 0.3], ['#3f6fae', 0.26], ['#e2c26a', 0.32], ['#5d8c50', 0.24], ['#ebe6dc', 0.3]].forEach(([c, h], i) => add(B(0.09, h, 0.2), c, -2.85 + i * 0.11, YU + 1.775 + h / 2, BACK + 0.13));
add(B(0.3, 0.07, 0.2), '#f4f6f8', -2.75, YU + 0.815, -1.9);
const led = emis('bureau', '#6dff7a', 3, '#2a4a30');
add(B(0.04, 0.02, 0.01), led, -2.82, YU + 0.82, -1.795, { cast: false });
pendant('bureau', -3.2, TOP - 0.05, -0.4, 0.75, 4.8);

/* ---------- salle de bain ---------- */
add(B(1.7, 0.56, 0.76), '#f6f7f8', -0.6, YU + 0.28, -1.85); add(B(1.5, 0.02, 0.56), '#a9d8e6', -0.6, YU + 0.565, -1.85, { cast: false });
add(B(0.62, 0.6, 0.44), '#b88a5a', 0.7, YU + 0.3, -2.0); add(B(0.66, 0.1, 0.48), '#f6f7f8', 0.7, YU + 0.65, -2.0);
add(B(0.56, 0.72, 0.03), mat('#cfe6f0', { roughness: 0.2, metalness: 0.4 }), 0.7, YU + 1.4, BACK + 0.04, { cast: false });
add(B(0.62, 0.06, 0.07), emis('bain', '#fff2d8', 2.6), 0.7, YU + 1.84, BACK + 0.07, { cast: false });
add(B(0.5, 0.9, 0.04), '#dfe4ea', -1.25, YU + 1.2, BACK + 0.05);
pendant('bain', -0.2, TOP - 0.05, -0.4, 0.75, 4.6, '#ffe6c2');

/* ---------- chambre ---------- */
add(B(2.4, 0.02, 1.9), '#e7dccb', 3.5, YU + 0.03, -0.7, { cast: false });
add(B(1.7, 0.35, 2.1), '#ebe6dc', 3.6, YU + 0.2, -1.15); add(B(1.72, 0.2, 1.45), '#3f6fae', 3.6, YU + 0.46, -0.85);
add(B(0.66, 0.14, 0.4), '#ffffff', 3.2, YU + 0.45, -1.92); add(B(0.66, 0.14, 0.4), '#ffffff', 4.0, YU + 0.45, -1.92);
add(B(1.82, 0.95, 0.1), '#8a6a4c', 3.6, YU + 0.5, BACK + 0.07);
for (const x of [2.5, 4.62]) { add(B(0.32, 0.42, 0.32), '#8a6a4c', x, YU + 0.21, -1.95); add(C(0.07, 0.11, 0.18, 12), emis('chambre', LAMP, 2.6), x, YU + 0.56, -1.95, { cast: false }); }
add(B(1.2, 1.4, 0.05), '#f3f3f0', 1.95, YU + 1.5, BACK + 0.03);
add(B(1.05, 1.25, 0.03), mat('#1b2a5e', { emissive: '#3c5fc0', emissiveIntensity: 0.55 }), 1.95, YU + 1.5, BACK + 0.06, { cast: false });
const shutterGeo = B(1.05, 1.25, 0.04); shutterGeo.translate(0, -0.625, 0);
const shutter = add(shutterGeo, '#8f9bb3', 1.95, YU + 2.125, BACK + 0.09, { cast: false });
pendant('chambre', 3.0, TOP - 0.05, -0.4, 0.75, 4.6);

/* ---------- jardin ---------- */
add(B(W, 0.06, 1.1), '#d6ccb8', 0, 0.03, Z1 + 0.55, { cast: false });
add(B(1.7, 0.04, 4.6), '#cdbfa6', 2.6, 0.02, 5.2, { cast: false });
const GZ = 7.5;
add(B(10.2, 0.55, 0.24), '#b8ab95', -3.8, 0.275, GZ); add(B(5.2, 0.55, 0.24), '#b8ab95', 6.5, 0.275, GZ);
for (const x of [1.45, 3.75]) { add(B(0.34, 1.35, 0.34), '#c4b7a1', x, 0.675, GZ); add(B(0.44, 0.07, 0.44), '#a89b86', x, 1.38, GZ); }
const leafL = new THREE.Group(); leafL.position.set(1.64, 0, GZ); root.add(leafL);
const leafR = new THREE.Group(); leafR.position.set(3.56, 0, GZ); root.add(leafR);
for (const [g, s] of [[leafL, 1], [leafR, -1]]) {
  add(B(0.94, 0.95, 0.05), '#27325c', s * 0.48, 0.62, 0, { parent: g });
  add(B(0.94, 0.04, 0.07), '#4a5a90', s * 0.48, 0.95, 0, { parent: g }); add(B(0.94, 0.04, 0.07), '#4a5a90', s * 0.48, 0.3, 0, { parent: g });
  add(B(0.2, 0.14, 0.14), '#dfe4ea', s * 0.14, 0.2, -0.12, { parent: g });
}
add(B(0.17, 0.26, 0.05), '#dfe4ea', 3.75, 1.02, GZ + 0.19);
add(B(0.11, 0.09, 0.02), emis('portail', '#9cc8ff', 3, '#1b2440'), 3.75, 1.06, GZ + 0.22, { cast: false });
light('portail', 2.6, 1.25, GZ + 0.7, 2.6, '#bcd6ff', 4.5);
for (const [x, z] of [[1.55, 3.4], [1.55, 5.0], [1.55, 6.6], [3.65, 4.2], [3.65, 5.8]]) {
  add(C(0.055, 0.055, 0.42, 8), '#27325c', x, 0.21, z);
  add(C(0.085, 0.085, 0.1, 10), emis('ext', LAMP, 3), x, 0.47, z, { cast: false });
}
light('ext', 1.75, 0.75, 4.9, 3.2, '#ffd296', 5); light('ext', 3.45, 0.75, 5.1, 3.2, '#ffd296', 5);
// olivier, cyprès, buissons
const flat = (c) => mat(c, { flatShading: true });
add(C(0.11, 0.17, 1.1, 7), '#6b5844', -4.6, 0.55, 5.6);
add(new THREE.IcosahedronGeometry(0.95, 0), flat('#7c9a68'), -4.6, 1.8, 5.6); add(new THREE.IcosahedronGeometry(0.66, 0), flat('#89a673'), -3.95, 1.45, 5.2);
add(new THREE.IcosahedronGeometry(0.6, 0), flat('#73905f'), -5.2, 1.5, 5.95);
add(C(0.13, 0.13, 0.05, 10), emis('ext', LAMP, 3), -4.1, 0.03, 6.3, { cast: false });
light('ext', -4.25, 0.6, 6.2, 3.4, '#ffe1a8', 5);
for (const [x, z, r, h] of [[-7.2, 4.2, 0.5, 3.5], [-7.9, 5.9, 0.42, 2.7], [8.2, 1.2, 0.48, 3.2], [-6.9, -3.6, 0.5, 3.8]]) {
  add(C(0.07, 0.09, 0.4, 6), '#6b5844', x, 0.2, z); add(new THREE.ConeGeometry(r, h, 8), flat('#2f5a3c'), x, 0.35 + h / 2, z);
}
for (const [x, z, r] of [[-6.6, 6.8, 0.42], [-1.6, 6.9, 0.36], [5.2, 6.9, 0.4], [-6.3, 1.2, 0.45], [0.2, 6.9, 0.32]]) add(new THREE.IcosahedronGeometry(r, 0), flat('#4f7a45'), x, r * 0.75, z);
// l'utilitaire de l'électricien, garé dans la cour
{
  const v = new THREE.Group(); v.position.set(6.7, 0, 4.4); v.rotation.y = -0.12; root.add(v);
  add(B(4.2, 0.03, 5.2), '#c9bfab', 0, 0.02, 0.2, { parent: v, cast: false });
  add(B(1.5, 1.15, 2.3), '#f4f6f8', 0, 0.95, -0.55, { parent: v });
  add(B(1.5, 0.75, 1.0), '#f4f6f8', 0, 0.75, 1.1, { parent: v });
  add(B(1.36, 0.42, 0.5), mat('#1b2a5e', { roughness: 0.3 }), 0, 1.12, 0.78, { parent: v, rx: -0.5 });
  add(B(1.52, 0.16, 2.2), '#1e3a80', 0, 0.72, -0.55, { parent: v }); add(B(1.53, 0.06, 2.2), '#5baa3f', 0, 0.58, -0.55, { parent: v });
  for (const [x, z] of [[-0.74, 1.0], [0.74, 1.0], [-0.74, -1.1], [0.74, -1.1]]) add(C(0.27, 0.27, 0.16, 14), '#161b2e', x, 0.27, z, { parent: v, rz: Math.PI / 2 });
  add(B(1.2, 0.04, 0.06), '#8f9bb3', 0, 1.6, -1.3, { parent: v }); add(B(1.2, 0.04, 0.06), '#8f9bb3', 0, 1.6, 0.1, { parent: v });
  add(B(0.3, 0.05, 2.0), '#c9a24a', 0.25, 1.65, -0.6, { parent: v });
}

/* ---------- les fils ---------- */
const wires = {};
const UP = new THREE.Vector3(0, 1, 0);
const dotGeo = new THREE.SphereGeometry(0.075, 10, 8);
const dotMat = new THREE.MeshBasicMaterial({ color: '#fff1cf' });
function wire(key, pts) {
  const m = new THREE.MeshStandardMaterial({ color: '#33447c', emissive: LAMP, emissiveIntensity: 0, roughness: 0.6 });
  const v = pts.map((p) => new THREE.Vector3(...p));
  const segs = []; let total = 0;
  for (let i = 0; i < v.length - 1; i++) {
    const a = v[i], b = v[i + 1], len = a.distanceTo(b);
    const me = new THREE.Mesh(C(0.03, 0.03, len, 6), m);
    me.position.copy(a).lerp(b, 0.5); me.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); root.add(me);
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), m); j.position.copy(b); root.add(j);
    segs.push({ a, b, len, at: total }); total += len;
  }
  const dots = [];
  for (let i = 0, n = Math.max(2, Math.round(total / 3)); i < n; i++) { const d = new THREE.Mesh(dotGeo, dotMat); d.visible = false; root.add(d); dots.push({ d, off: i / n }); }
  wires[key] = { m, segs, total, dots };
}
const wz = BACK + 0.06, px = PANEL[0], py = PANEL[1];
wire('sejour', [[px + 0.1, py + 0.58, wz], [px + 0.1, YU - 0.24, wz], [-0.6, YU - 0.24, wz], [2.9, YU - 0.24, wz], [2.9, YU - 0.2, -0.3]]);
wire('bain', [[px - 0.05, py + 0.58, wz], [px - 0.05, TOP - 0.3, wz], [-0.2, TOP - 0.3, wz], [-0.2, TOP - 0.08, -0.4]]);
wire('chambre', [[px - 0.2, py + 0.58, wz], [px - 0.2, TOP - 0.12, wz], [3.0, TOP - 0.12, wz], [3.0, TOP - 0.08, -0.4]]);
wire('bureau', [[px + 0.25, py + 0.58, wz], [px + 0.25, YU + 0.45, wz], [-2.75, YU + 0.45, wz], [-2.75, YU + 0.78, wz + 0.2]]);
wire('ext', [[px - 0.15, py - 0.58, wz], [px - 0.15, G + 0.12, wz], [X0 + 0.2, G + 0.12, wz], [X0 + 0.2, G + 0.12, Z1 + 0.3], [X0 + 0.2, 0.05, Z1 + 0.5], [-4.1, 0.05, 6.3], [1.55, 0.05, 6.6], [1.55, 0.05, 3.4]]);
wire('portail', [[px + 0.15, py - 0.58, wz], [px + 0.15, G + 0.2, wz], [X0 + 0.32, G + 0.2, wz], [X0 + 0.32, G + 0.2, Z1 + 0.3], [X0 + 0.32, 0.05, Z1 + 0.5], [0.9, 0.05, 7.1], [1.45, 0.05, GZ - 0.25], [3.75, 0.05, GZ - 0.25]]);

/* ---------- repère de défaut ---------- */
const FAULT_AT = { sejour: [2.9, 1.5, 0.2], bain: [-0.2, YU + 1.3, -0.4], ext: [1.55, 0.9, 5.0], portail: [2.6, 1.3, GZ], chambre: [3.0, YU + 1.3, -0.4], bureau: [-3.2, YU + 1.3, -0.6] };
const faultMark = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: '#ff4a36' }));
const faultRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.4, 32), new THREE.MeshBasicMaterial({ color: '#ff4a36', transparent: true, side: THREE.DoubleSide, depthTest: false }));
const faultLight = new THREE.PointLight('#ff4a36', 0, 5, 1.6);
faultMark.visible = faultRing.visible = false; root.add(faultMark, faultRing, faultLight);

/* ---------- lumière de nuit ---------- */
scene.add(new THREE.HemisphereLight('#7f97ea', '#161d40', 0.6));
const moon = new THREE.DirectionalLight('#a9c0ff', 0.95);
moon.position.set(-11, 16, 9); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
scene.add(moon);

/* ---------- état ---------- */
const level = { main: 0 }, target = { main: 0 }, startAt = { main: 0 };
for (const k of KEYS) { level[k] = 0; target[k] = 0; startAt[k] = 0; }
let found = null, focus = 'all';
function apply(s, instant) {
  const now = performance.now(), mainWas = target.main > 0.5;
  target.main = s.main ? 1 : 0; startAt.main = now;
  KEYS.forEach((k, i) => {
    const t = s.live[k] ? 1 : 0;
    if (t !== target[k]) { target[k] = t; startAt[k] = t && !mainWas ? now + 220 + i * 170 : now; }
  });
  found = s.found;
  if (instant || reduce) for (const k in target) { level[k] = target[k]; startAt[k] = 0; }
}
if (window.KD) apply(window.KD.get(), true);
window.addEventListener('kd:power', (e) => apply(e.detail));
window.addEventListener('kd:focus', (e) => { focus = e.detail; });

/* ---------- caméra ---------- */
const FOCUS = {
  all: { t: [0.5, 2.1, 2.0], w: 19.6, h: 12.6, yaw: 0.3, pitch: 0.4 },
  tableau: { t: [-2.6, 1.6, -0.2], w: 8.4, h: 6.4, yaw: 0.42, pitch: 0.26 },
  sejour: { t: [1.3, 1.5, 0.2], w: 10.2, h: 6.6, yaw: 0.22, pitch: 0.3 },
  bain: { t: [-0.2, YU + 1.1, 0], w: 8.6, h: 6.4, yaw: 0.3, pitch: 0.3 },
  ext: { t: [0.2, 0.9, 4.6], w: 14, h: 8.6, yaw: 0.2, pitch: 0.52 },
  portail: { t: [2.4, 1.0, 6.2], w: 9.4, h: 6.6, yaw: 0.5, pitch: 0.4 },
  chambre: { t: [2.4, YU + 1.1, 0], w: 8.8, h: 6.4, yaw: 0.2, pitch: 0.3 },
  bureau: { t: [-2.6, YU + 1.1, 0], w: 8.6, h: 6.4, yaw: 0.42, pitch: 0.3 },
};
const cur = { ...FOCUS.all, t: [...FOCUS.all.t] };
let userYaw = 0, dragging = false, lastX = 0;
canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.classList.add('dragging'); });
window.addEventListener('pointermove', (e) => { if (!dragging) return; userYaw = Math.max(-0.6, Math.min(0.6, userYaw - (e.clientX - lastX) * 0.005)); lastX = e.clientX; });
window.addEventListener('pointerup', () => { dragging = false; canvas.classList.remove('dragging'); });
window.addEventListener('pointercancel', () => { dragging = false; canvas.classList.remove('dragging'); });

function fit() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(fit).observe(stage); fit();

function placeCamera(dt, t) {
  const g = FOCUS[focus] || FOCUS.all, k = dt > 1 ? 1 : 1 - Math.exp(-dt * 2.4);
  for (let i = 0; i < 3; i++) cur.t[i] += (g.t[i] - cur.t[i]) * k;
  for (const p of ['w', 'h', 'yaw', 'pitch']) cur[p] += (g[p] - cur[p]) * k;
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
  const dist = Math.max(cur.h / 2 / Math.tan(vf), cur.w / 2 / Math.tan(hf));
  const yaw = cur.yaw + userYaw + (reduce ? 0 : Math.sin(t * 0.25) * 0.03), pitch = cur.pitch;
  camera.position.set(cur.t[0] + dist * Math.sin(yaw) * Math.cos(pitch), cur.t[1] + dist * Math.sin(pitch), cur.t[2] + dist * Math.cos(yaw) * Math.cos(pitch));
  camera.lookAt(cur.t[0], cur.t[1], cur.t[2]);
}

/* ---------- boucle ---------- */
let visible = true, last = performance.now(), first = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.01 }).observe(stage);
const tmp = new THREE.Vector3();
function frame(now) {
  requestAnimationFrame(frame);
  if (!visible && !first) { last = now; return; }
  const dt = first ? 2 : Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
  for (const k in level) {
    if (now < startAt[k]) continue;
    const up = target[k] > level[k];
    level[k] += (target[k] - level[k]) * (1 - Math.exp(-dt * (up ? 7 : 20)));
    if (Math.abs(target[k] - level[k]) < 0.002) level[k] = target[k];
    for (const { m, e } of glow[k]) m.emissiveIntensity = e * level[k];
    for (const { l, i } of lamps[k]) l.intensity = i * level[k];
  }
  led.emissiveIntensity = level.bureau * (reduce ? 2 : 1.4 + 1.6 * (Math.sin(t * 9) > 0 ? 1 : 0.15));
  leafL.rotation.y = level.portail * 1.32; leafR.rotation.y = -level.portail * 1.32;
  shutter.scale.y = 1 - 0.9 * level.chambre;
  for (const k of KEYS) {
    const w = wires[k], hot = focus === k;
    w.m.emissiveIntensity = 0.12 + level[k] * (hot ? 2.6 : 1.0);
    for (const { d, off } of w.dots) {
      d.visible = level[k] > 0.5 && !reduce;
      if (!d.visible) continue;
      const s = ((t * (hot ? 0.34 : 0.2) + off) % 1) * w.total;
      const seg = w.segs.find((q) => s < q.at + q.len) || w.segs[w.segs.length - 1];
      d.position.copy(seg.a).lerp(seg.b, Math.min(1, (s - seg.at) / seg.len));
      d.scale.setScalar(hot ? 1.5 : 1);
    }
  }
  if (found) {
    const p = FAULT_AT[found], pulse = (t * 1.2) % 1;
    faultMark.visible = faultRing.visible = true;
    faultMark.position.set(p[0], p[1], p[2]); faultRing.position.copy(faultMark.position); faultLight.position.copy(faultMark.position);
    faultRing.quaternion.copy(camera.quaternion);
    faultRing.scale.setScalar(reduce ? 1.4 : 1 + pulse * 2.4); faultRing.material.opacity = reduce ? 0.8 : 1 - pulse;
    faultLight.intensity = 5;
  } else { faultMark.visible = faultRing.visible = false; faultLight.intensity = 0; }
  placeCamera(dt, t);
  renderer.render(scene, camera);
  if (first) { first = false; canvas.classList.add('ready'); window.dispatchEvent(new Event('kd:ready')); }
}
requestAnimationFrame(frame);
