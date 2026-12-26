// 로드로그 고정 출연진 + 디테일 차 (태웅 12/24 결정: 겁 많은 초보 / 3D 애니 느낌 / 모든 편 출연)
// 장면 html에서:
//   import { setupLook, makePerson, makeCar, seat, CAST, FACES } from './kr_cast.js';
//   setupLook(renderer, scene);                       // 톤매핑·환경 반사·부드러운 그림자
//   const HERO = makePerson(CAST.hero), CARA = makeCar({ color: 0xe2483a, sticker: true }); scene.add(CARA.g); seat(CARA, HERO);
//   매 프레임: HERO.act({ face: 'scared', prev: 'calm', u: 0~1, gx: 좌우 시선, gy: 위아래, t });  HERO.hands([x,y,z],[x,y,z]);
// 앞은 모두 +z. 사람 발바닥 y=0. 얼굴·머리·옷·차 색은 편마다 바꾸지 않는다(CAST 그대로 쓰기).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, u) => a + (b - a) * u;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const mesh = (g, m, p, par) => { const q = new THREE.Mesh(g, m); if (p) q.position.set(...p); q.castShadow = true; q.receiveShadow = true; if (par) par.add(q); return q; };

export function setupLook(renderer, scene, { env = 0.45, exposure = 1.05 } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = env;
}

// ───────── 출연진: 여기만 고치면 모든 편에 반영
export const CAST = {
  hero:   { skin: 0xffc99f, hair: 0x4a2f22, style: 'hero', top: 0xf2b632, wear: 'hoodie', pants: 0x3f5878, shoes: 0xf4f1ea, iris: 0x6b4326, brow: 0x3d261b },                       // 나: 겁 많은 초보, 겨자색 후드, 삐죽 솟은 머리 한 가닥
  uncle:  { skin: 0xf0b98f, hair: 0x2a2a2e, style: 'uncle', top: 0x44505f, wear: 'vest', shirt: 0xd8dde4, pants: 0x2f333b, shoes: 0x2a2320, iris: 0x33251c, brow: 0x1c1c20, browW: 1.6, stache: true },  // 뒤차 빵빵 아저씨
  rider:  { skin: 0xf6c49c, hair: 0x2b2320, style: 'helmet', helmet: 0xf4f4f2, top: 0xd64545, wear: 'jacket', pants: 0x2c3038, shoes: 0x23262c, iris: 0x3d2b20, brow: 0x2a201c },   // 배달 기사
  taxi:   { skin: 0xeebc94, hair: 0x8d8f94, style: 'cap', cap: 0x2d3a55, top: 0x5f86b8, wear: 'jacket', pants: 0x30343d, shoes: 0x25211f, iris: 0x3a2a20, brow: 0x77787c, browW: 1.3, glasses: true }, // 택시 기사
  padding:{ skin: 0xf6bd94, hair: 0x1f1b1c, style: 'short', top: 0x23262e, wear: 'long', pants: 0x3a3f49, shoes: 0xe9e6df, iris: 0x2f231c, brow: 0x1e1819, browW: 1.2 },             // 롱패딩 남자
};

// ───────── 동물 출연진 (태웅 12/24 저녁 "좀 귀여운 동물 캐릭터로 해볼까"): 옷·차·성격은 사람 버전과 같고 얼굴만 동물
// fur 털, light 주둥이·배 색, inner 귀 안쪽, sp 종류
export const PEOPLE = { ...CAST };
const pet = (k, o) => ({ ...PEOPLE[k], style: PEOPLE[k].style, ...o, skin: o.fur });
export const ANIMALS = {
  hero:    pet('hero',    { sp: 'hamster', fur: 0xe9a45c, light: 0xfff4e2, inner: 0xf7a8a0, nose: 0xe8786f, iris: 0x3a2115, brow: 0x8a5426, hair: 0xb8703a }),
  uncle:   pet('uncle',   { sp: 'bear',    fur: 0x8a5a3c, light: 0xe6c39c, inner: 0xc58d6a, nose: 0x2a1c18, iris: 0x2b1a12, brow: 0x35201a }),
  rider:   pet('rider',   { sp: 'cat',     fur: 0x9aa3ae, light: 0xf7f7f5, inner: 0xf3aaa6, nose: 0xe58a86, iris: 0x5d7f3a, brow: 0x565e69 }),
  taxi:    pet('taxi',    { sp: 'jindo',   fur: 0xf3e3c6, light: 0xffffff, inner: 0xeeb7a2, nose: 0x2b2220, iris: 0x3b2418, brow: 0xb9996b }),
  padding: pet('padding', { sp: 'raccoon', fur: 0x9b8a78, light: 0xf1e8da, inner: 0x5a4a42, nose: 0x241b1a, iris: 0x3a2618, brow: 0xf1e8da, mask: 0x40342f }),
};
Object.assign(CAST, ANIMALS); // 모든 편 기본 = 동물. 사람 버전은 PEOPLE

// lid: 윗눈꺼풀(-1 활짝 ~ 1 감음) low: 아랫눈꺼풀, by: 눈썹 높이, bt: 눈썹 기울기(+ 화남, - 울상), e: 눈 크기, i: 눈동자 크기
export const FACES = {
  calm:   { lid: -0.55, low: 0, by: 0, bt: 0, e: 1, i: 1, m: 'smile', blush: 0.35, sweat: 0, up: 0 },
  happy:  { lid: -0.75, low: 0.25, by: 0.25, bt: -0.05, e: 1.06, i: 1.12, m: 'grin', blush: 0.6, sweat: 0, up: 0.2 },
  puzzled:{ lid: -0.8, low: 0, by: 0.22, bt: -0.12, e: 1.04, i: 0.9, m: 'small', blush: 0.3, sweat: 1, up: 0.1 },
  tense:  { lid: -0.6, low: 0.1, by: 0.1, bt: -0.3, e: 1, i: 0.88, m: 'wavy', blush: 0.3, sweat: 1, up: 0.1 },
  scared: { lid: -1, low: 0, by: 0.4, bt: -0.42, e: 1.1, i: 0.76, m: 'wavy', blush: 0.15, sweat: 3, up: 0.6 },
  panic:  { lid: -1.1, low: 0, by: 0.55, bt: -0.35, e: 1.22, i: 0.5, m: 'scream', blush: 0.1, sweat: 3, up: 1 },
  sad:    { lid: -0.15, low: 0.12, by: 0.05, bt: -0.5, e: 1, i: 1.12, m: 'frown', blush: 0.35, sweat: 1, up: -0.5 },
  relief: { lid: 0.95, low: 0.1, by: 0.2, bt: -0.22, e: 1, i: 1, m: 'sigh', blush: 0.5, sweat: 1, up: -0.2 },
  angry:  { lid: -0.32, low: 0.3, by: -0.42, bt: 0.55, e: 1, i: 0.78, m: 'shout', blush: 0.75, sweat: 0, up: 0 },
  firm:   { lid: -0.4, low: 0.15, by: -0.15, bt: 0.22, e: 0.98, i: 0.95, m: 'talk', blush: 0.25, sweat: 0, up: 0 },
};

const R = 0.3;
function deformH(v) { // 단위 구 → 볼살 있는 얼굴형
  const y = v.y, k = y < 0 ? 1 - 0.17 * Math.pow(-y, 1.7) : 1 + 0.02 * y; let x = v.x * k, z = v.z * (y < 0 ? 1 - 0.1 * Math.pow(-y, 1.6) : 1);
  const c = Math.exp(-((y + 0.36) ** 2 / 0.09 + (Math.abs(v.x) - 0.58) ** 2 / 0.1)) * Math.max(v.z, 0); x *= 1 + 0.09 * c; z *= 1 + 0.07 * c;
  return v.set(x * 1.03, y * 0.99, z * 0.95);
}
const drop = (len, w, bend = 0) => { // 머리카락 다발(끝이 뾰족하고 살짝 휜 모양, 뿌리 y=0 → 끝 y=len)
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(new THREE.Vector2(w * Math.sin(Math.PI * Math.pow(u * 0.94 + 0.06, 0.62)) * (1 - u * 0.25) + 0.0005, u * len)); }
  const g = new THREE.LatheGeometry(pts, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) / len; p.setZ(i, p.getZ(i) * 0.62 + bend * u * u); } g.computeVertexNormals(); return g; };

// 주둥이: 얼굴 아래 앞쪽을 볼록하게(머리·입 그림이 같은 곡면을 써서 입이 떠 보이지 않음)
const SNOUT = { hamster: [0.13, 0.34, 0.2, -0.3], bear: [0.3, 0.3, 0.2, -0.32], cat: [0.13, 0.26, 0.15, -0.3], jindo: [0.34, 0.24, 0.17, -0.3], raccoon: [0.3, 0.22, 0.16, -0.3] };
export function makePerson(o) {
  const sn = SNOUT[o.sp], deform = v => { const ux = v.x, uy = v.y, uz = v.z; deformH(v); if (sn && uz > 0) { const b = sn[0] * Math.exp(-((ux / sn[1]) ** 2 + ((uy - sn[3]) / sn[2]) ** 2) * 0.9) * Math.min(1, uz * 2); v.z += b; } if (o.sp === 'hamster') { const c = Math.exp(-((uy + 0.34) ** 2 / 0.1 + (Math.abs(ux) - 0.72) ** 2 / 0.12)); v.x *= 1 + 0.17 * c; } return v; };
  const warp = (g, s) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); deform(v).multiplyScalar(s); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
  const surf = (ax, ay, s = 1) => deform(V(Math.sin(ax) * Math.cos(ay), Math.sin(ay), Math.cos(ax) * Math.cos(ay))).multiplyScalar(R * s);
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = std(o.skin, { roughness: 0.58 }), hairM = std(o.hair, { roughness: 0.55 }), topM = std(o.top, { roughness: 0.9 }), pantM = std(o.pants, { roughness: 0.9 }), shoeM = std(o.shoes), dark = std(0x24201f, { roughness: 0.6 });
  // ── 머리
  const neckP = 1.0, head = new THREE.Group(); head.position.set(0, 1.3, 0); body.add(head);
  if (!o.sp) mesh(warp(new THREE.SphereGeometry(1, 56, 44), R), skin, null, head); else {
    const hg = new THREE.SphereGeometry(1, 180, 130), P = hg.attributes.position, col = new Float32Array(P.count * 3), F = new THREE.Color(o.fur), Lt = new THREE.Color(o.light), Dk = new THREE.Color(o.mask || o.hair), c = new THREE.Color(), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, el = (x, y, cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ax = Math.abs(x), f = z > 0; c.copy(F); let L = 0, D = 0;
      const lo = f ? 1 - ss(0.94, 1.04, el(x, y, 0, -0.36, { hamster: 0.62, bear: 0.47, cat: 0.42, jindo: 0.5, raccoon: 0.36 }[o.sp], { hamster: 0.42, bear: 0.34, cat: 0.3, jindo: 0.36, raccoon: 0.27 }[o.sp])) : 0; L = lo;
      if (o.sp === 'hamster' && f) { L = Math.max(L, 1 - ss(0.94, 1.05, el(ax, y, 0.62, -0.3, 0.42, 0.38))); D = 1 - ss(0.9, 1.05, el(x, y, 0, 0.95, 0.13, 0.62)); }
      if (o.sp === 'cat' && f) { L = Math.max(L, 1 - ss(0.92, 1.05, ax / Math.max(0.001, 0.02 + (0.5 - y) * 0.2)) * 1); if (y > 0.5 || y < -0.25) L = lo; D = y > 0.52 ? Math.max(...[0, 0.2].map(q => 1 - ss(0.75, 1, Math.abs(ax - q) / 0.045))) : 0; }
      if (o.sp === 'jindo' && f) L = Math.max(L, 1 - ss(0.9, 1.1, el(ax, y, 0.6, -0.42, 0.3, 0.3)));
      if (o.sp === 'raccoon' && f) { D = 1 - ss(0.93, 1.05, Math.hypot((ax - 0.42 - (y + 0.02) * -0.35) / 0.34, (y + 0.02) / 0.27)); L = Math.max(L, (1 - ss(0.93, 1.05, el(ax, y, 0.45, 0.42, 0.3, 0.13)))); D *= 1 - lo; }
      c.lerp(Lt, Math.max(0, L)); c.lerp(Dk, Math.max(0, D) * (o.sp === 'hamster' ? 0.75 : o.sp === 'cat' ? 0.55 : 1)); col.set([c.r, c.g, c.b], i * 3); }
    hg.setAttribute('color', new THREE.BufferAttribute(col, 3)); mesh(warp(hg, R), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), null, head); }
  mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.16, 16), skin, [0, neckP + 0.0, -0.01], body);
  if (!o.sp) for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.062, 18, 14), skin, [s * 0.3, -0.02, -0.015], head); e.scale.set(0.6, 1.1, 0.85); const ei = mesh(new THREE.SphereGeometry(0.036, 12, 10), std(new THREE.Color(o.skin).multiplyScalar(0.86).getHex()), [s * 0.316, -0.02, 0.01], head); ei.scale.set(0.5, 1.1, 0.8); }
  const nose = mesh(new THREE.SphereGeometry(0.03, 24, 18), std(o.sp ? o.nose : new THREE.Color(o.skin).lerp(new THREE.Color(0xff8f78), 0.25).getHex(), { roughness: o.sp ? 0.25 : 0.55 }), surf(0, o.sp ? -0.2 : -0.16, 1.0).toArray(), head); nose.scale.set(1.1, 0.85, 0.8);
  if (o.sp) { const k = { hamster: 0.85, bear: 1.55, cat: 0.85, jindo: 1.3, raccoon: 1.15 }[o.sp]; nose.scale.set(1.25 * k, 0.85 * k, 0.8 * k); const g = nose.geometry.attributes.position; for (let i = 0; i < g.count; i++) if (g.getY(i) < 0) g.setX(i, g.getX(i) * (1 + g.getY(i) * 16)); nose.geometry.computeVertexNormals(); }
  // 동물 귀 (기분 따라 서고 처짐), 수염, 꼬리
  const ears = []; if (o.sp) { const fm = std(o.fur, { roughness: 0.85 }), im = std(o.inner, { roughness: 0.8 }), dm = std(o.mask || o.hair, { roughness: 0.85 }), pointy = o.sp === 'cat' || o.sp === 'jindo', hat = o.style === 'cap' || o.style === 'helmet';
    for (const s of [-1, 1]) { const E = new THREE.Group(); head.add(E); const a = { hamster: [0.225, 0.2, 0.075], bear: [0.225, 0.215, 0.092], raccoon: [0.21, 0.225, 0.082], cat: [0.17, 0.24, 0], jindo: [0.18, 0.235, 0] }[o.sp]; const hx = o.style === 'helmet' ? 1.12 : hat ? 1.2 : 1, hy = o.style === 'helmet' ? 1.36 : hat ? 1.12 : 1; E.position.set(s * a[0] * hx, a[1] * hy, -0.02);
      if (pointy) { const sh = (w, h, d) => { const q = new THREE.Shape(); q.moveTo(-w, 0); q.quadraticCurveTo(-w * 0.75, h * 0.62, -w * 0.12, h * 0.95); q.quadraticCurveTo(0, h * 1.04, w * 0.12, h * 0.95); q.quadraticCurveTo(w * 0.75, h * 0.62, w, 0); q.quadraticCurveTo(0, -h * 0.25, -w, 0); return new THREE.ExtrudeGeometry(q, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 5, curveSegments: 14 }); }; mesh(sh(0.075, 0.16, 0.012), fm, [0, 0, -0.01], E); mesh(sh(0.044, 0.105, 0.002), im, [0, 0.012, 0.012], E).castShadow = false; }
      else { const b = mesh(new THREE.SphereGeometry(a[2], 28, 22), o.sp === 'raccoon' ? dm : fm, [0, 0.03, 0], E); b.scale.set(1, 1.02, 0.45); const n = mesh(new THREE.SphereGeometry(a[2] * 0.68, 24, 18), o.sp === 'raccoon' ? std(o.light) : im, [0, 0.026, 0.024], E); n.scale.set(1, 1.02, 0.35); n.castShadow = false; }
      ears.push({ E, s, z: -s * (pointy ? 0.3 : 0.5) }); }
    if (o.sp === 'cat' || o.sp === 'hamster') { const wm = new THREE.MeshBasicMaterial({ color: o.sp === 'cat' ? 0xffffff : 0xb98a5c }); for (const s of [-1, 1]) for (const d of [-1, 0, 1]) { const A = surf(s * 0.5, -0.33 - d * 0.07, 1.0), w = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0028, 0.15, 6), wm); const dir = V(s, -d * 0.2, 0.16).normalize(); w.position.copy(A).addScaledVector(dir, 0.07); w.quaternion.setFromUnitVectors(V(0, 1, 0), dir); head.add(w); } }
    const tail = { hamster: [[0, 0.52, -0.17], [0, 0.55, -0.24], 0.035], bear: [[0, 0.54, -0.17], [0, 0.57, -0.23], 0.05], cat: [[0, 0.5, -0.15], [0.05, 0.35, -0.42], 0.026, [0.2, 0.75, -0.5]], jindo: [[0, 0.52, -0.15], [0, 0.85, -0.42], 0.05, [0, 0.8, -0.16]], raccoon: [[0, 0.42, -0.18], [0.12, 0.2, -0.45], 0.062, [0.3, 0.42, -0.55]] }[o.sp];
    if (tail[3]) { const cv = new THREE.QuadraticBezierCurve3(V(...tail[0]), V(...tail[1]), V(...tail[3])), n = 12; for (let i = 0; i <= n; i++) { const b = mesh(new THREE.SphereGeometry(tail[2] * (o.sp === 'raccoon' ? 0.75 + 0.45 * Math.sin(i / n * Math.PI) : 1), 16, 12), o.sp === 'raccoon' && (i >> 1) % 2 ? dm : fm, cv.getPoint(i / n).toArray(), body); b.userData.tail = 1; } } else { const b = mesh(new THREE.SphereGeometry(tail[2] * 1.2, 16, 12), fm, tail[1], body); b.userData.tail = 1; } }
  // 눈
  const eyes = []; const er = 0.088, lidM = o.sp === 'raccoon' ? std(o.mask, { roughness: 0.8 }) : o.sp ? std(o.fur, { roughness: 0.82 }) : skin;
  for (const s of [-1, 1]) {
    const E = new THREE.Group(); E.position.copy(surf(s * 0.39, 0.04, 0.945)); E.rotation.y = s * 0.36; E.scale.set(0.92, 1.2, 0.36); head.add(E);
    const ball = mesh(new THREE.SphereGeometry(er, 30, 24), std(0xffffff, { roughness: 0.25 }), null, E); ball.castShadow = false;
    const G = new THREE.Group(); E.add(G);
    const cap = (r, th, m) => { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 16, 0, Math.PI * 2, 0, th), m); c.rotation.x = Math.PI / 2; const p = c.geometry.attributes.position, base = p.array.slice(); let last = 1; c.userData.wide = q => { if (Math.abs(q - last) < 0.004) return; last = q; for (let i = 0; i < p.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], l = Math.hypot(x, z) || 1, a = Math.atan2(Math.hypot(x, z), y) * q; p.setXYZ(i, x / l * Math.sin(a) * r, Math.cos(a) * r, z / l * Math.sin(a) * r); } p.needsUpdate = true; }; return c; };
    const I = new THREE.Group(); G.add(I); I.add(cap(er * 1.008, o.sp ? 0.98 : 0.72, std(new THREE.Color(o.iris).multiplyScalar(0.45).getHex(), { roughness: 0.3 })), cap(er * 1.014, o.sp ? 0.9 : 0.64, std(o.iris, { roughness: 0.25 })), cap(er * 1.024, o.sp ? 0.6 : 0.37, new THREE.MeshBasicMaterial({ color: 0x0c0908 })));
    const hl = cap(er * 1.05, o.sp ? 0.24 : 0.17, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); const h1 = new THREE.Group(); h1.add(hl); h1.rotation.set(-0.36, 0.3, 0); G.add(h1); const h2 = new THREE.Group(); h2.add(cap(er * 1.05, o.sp ? 0.12 : 0.085, hl.material)); h2.rotation.set(0.32, -0.28, 0); G.add(h2);
    const lid = new THREE.Group(); E.add(lid); const lm = mesh(new THREE.SphereGeometry(er * 1.07, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, null, lid); lm.castShadow = false; lm.material.side = THREE.DoubleSide;
    const lash = new THREE.Mesh(new THREE.TorusGeometry(er * 1.07, 0.0068, 8, 36, Math.PI * 0.8), new THREE.MeshBasicMaterial({ color: 0x1d1412 })); lash.rotation.set(Math.PI / 2, 0, Math.PI * 0.1); lid.add(lash);
    const low = new THREE.Group(); E.add(low); const lw = mesh(new THREE.SphereGeometry(er * 1.03, 30, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM, null, low); lw.castShadow = false;
    eyes.push({ E, G, I, lid, low, s });
  }
  // 눈썹
  const brows = [-1, 1].map(s => { const B = new THREE.Group(); head.add(B); const c = new THREE.QuadraticBezierCurve3(V(-0.062, -0.008, -0.012), V(0, 0.024, 0.012), V(0.062, -0.01, -0.012)); const m = mesh(new THREE.TubeGeometry(c, 14, 0.0125 * (o.browW || 1), 10), std(o.brow, { roughness: 0.7 }), null, B); m.castShadow = false; for (const e of [c.v0, c.v2]) mesh(new THREE.SphereGeometry(0.0125 * (o.browW || 1), 10, 8), m.material, e.toArray(), B).castShadow = false; return { B, s }; });
  // 입 + 볼터치 (얼굴 곡면에 붙는 얇은 판)
  const mcv = document.createElement('canvas'); mcv.width = 640; mcv.height = 420; const mc = mcv.getContext('2d'); const mt = new THREE.CanvasTexture(mcv); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 4;
  const patch = new THREE.Mesh(warp(new THREE.SphereGeometry(1, 40, 28, Math.PI / 2 - 1.0, 2.0, 1.36, 1.2), R * 1.006), new THREE.MeshStandardMaterial({ map: mt, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })); patch.receiveShadow = true; head.add(patch);
  let mk = ''; const paint = (m, blush, talk) => { const key = m + blush.toFixed(2) + talk.toFixed(1); if (key === mk) return; mk = key; const c = mc; c.clearRect(0, 0, 640, 420); c.lineCap = c.lineJoin = 'round';
    for (const x of [112, 528]) { const gr = c.createRadialGradient(x, 128, 4, x, 128, 74); gr.addColorStop(0, `rgba(255,96,84,${0.55 * blush})`); gr.addColorStop(1, 'rgba(255,96,84,0)'); c.fillStyle = gr; c.fillRect(x - 80, 48, 160, 160); }
    const X = 320, Y = 214, INK = '#5b2420'; c.strokeStyle = INK; c.lineWidth = 11;
    const open = (w, h, y, top = 0.15, teeth = true) => { c.beginPath(); c.moveTo(X - w, y); c.quadraticCurveTo(X, y - h * top, X + w, y); c.bezierCurveTo(X + w * 0.95, y + h, X - w * 0.95, y + h, X - w, y); c.closePath(); c.save(); c.fillStyle = '#6d1f22'; c.fill(); c.clip(); c.fillStyle = '#f07f7c'; c.beginPath(); c.ellipse(X, y + h * 0.78, w * 0.62, h * 0.36, 0, 0, 7); c.fill(); if (teeth) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(X - w * 0.74, y - h * 0.3, w * 1.48, h * 0.42, 12); c.fill(); } c.restore(); c.stroke(); };
    if (m === 'smile') { c.beginPath(); c.moveTo(X - 52, Y - 8); c.quadraticCurveTo(X, Y + 38, X + 52, Y - 8); c.stroke(); }
    if (m === 'grin') open(74, 84, Y - 22, 0.0);
    if (m === 'small') { c.fillStyle = '#6d1f22'; c.beginPath(); c.ellipse(X, Y + 4, 18, 22, 0, 0, 7); c.fill(); c.stroke(); }
    if (m === 'wavy') { c.lineWidth = 12; c.beginPath(); c.moveTo(X - 66, Y + 6); for (let i = 0; i < 4; i++) { const x = X - 66 + i * 33; c.quadraticCurveTo(x + 16, Y + (i % 2 ? 30 : -18), x + 33, Y + 6); } c.stroke(); }
    if (m === 'scream') { c.beginPath(); c.moveTo(X - 46, Y - 30); c.bezierCurveTo(X - 30, Y - 62, X + 30, Y - 62, X + 46, Y - 30); c.bezierCurveTo(X + 68, Y + 72, X + 40, Y + 96, X, Y + 96); c.bezierCurveTo(X - 40, Y + 96, X - 68, Y + 72, X - 46, Y - 30); c.closePath(); c.save(); c.fillStyle = '#6d1f22'; c.fill(); c.clip(); c.fillStyle = '#f07f7c'; c.beginPath(); c.ellipse(X, Y + 84, 40, 34, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(X - 36, Y - 66, 72, 34, 10); c.fill(); c.restore(); c.stroke(); }
    if (m === 'frown') { c.beginPath(); c.moveTo(X - 46, Y + 26); c.quadraticCurveTo(X, Y - 22, X + 46, Y + 26); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(X - 14, Y + 46); c.quadraticCurveTo(X, Y + 40, X + 14, Y + 46); c.stroke(); }
    if (m === 'sigh') { c.fillStyle = '#6d1f22'; c.beginPath(); c.ellipse(X, Y + 8, 26, 17, 0, 0, 7); c.fill(); c.stroke(); }
    if (m === 'shout') { const h = 58 + talk * 44; c.beginPath(); c.moveTo(X - 62, Y + h * 0.62); c.quadraticCurveTo(X - 52, Y - h * 0.62, X, Y - h * 0.6); c.quadraticCurveTo(X + 52, Y - h * 0.62, X + 62, Y + h * 0.62); c.quadraticCurveTo(X, Y + h * 0.42, X - 62, Y + h * 0.62); c.closePath(); c.save(); c.fillStyle = '#6d1f22'; c.fill(); c.clip(); c.fillStyle = '#fff'; c.fillRect(X - 50, Y - h, 100, h * 0.62); c.fillStyle = '#f07f7c'; c.beginPath(); c.ellipse(X, Y + h * 0.62, 44, h * 0.3, 0, 0, 7); c.fill(); c.restore(); c.stroke(); }
    if (m === 'talk') { if (talk < 0.25) { c.beginPath(); c.moveTo(X - 46, Y + 6); c.quadraticCurveTo(X, Y - 2, X + 46, Y + 6); c.stroke(); } else open(48 + talk * 8, 26 + talk * 52, Y - 14, 0.3); }
    mt.needsUpdate = true; };
  if (o.stache) for (const s of [-1, 1]) { const st = mesh(new THREE.CapsuleGeometry(0.0155, 0.05, 6, 10), std(o.brow), surf(s * 0.13, -0.275, 1.012).toArray(), head); st.rotation.z = s * 1.2; st.castShadow = false; }
  if (o.glasses) { const gm = std(0x2b2b30, { roughness: 0.3 }); for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(0.1, 0.0085, 10, 32), gm, surf(s * 0.375, 0.04, 1.09).toArray(), head); t.rotation.y = s * 0.3; if (o.sp) continue; const a = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.26, 8), gm, [s * 0.262, 0.04, 0.12], head); a.rotation.x = Math.PI / 2; a.rotation.z = -s * 0.25; } const br = mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.06, 8), gm, surf(0, 0.05, 1.1).toArray(), head); br.rotation.z = Math.PI / 2; }
  // ── 머리카락·모자
  const tuft = (ax, ay, len, w, lean = 0, out = 0.25, bend = 0.03) => { // 두피 위 점에서 아래로 늘어지는 다발
    const p = surf(ax, ay, 1.02), n = p.clone().normalize(), down = V(0, -1, 0).addScaledVector(n, n.y).normalize(); const dir = down.multiplyScalar(1).addScaledVector(n, out).normalize(); const m = mesh(drop(len, w, bend), hairM, p.toArray(), head);
    const X = new THREE.Vector3().crossVectors(dir, n).normalize(), Z = new THREE.Vector3().crossVectors(X, dir).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, dir, Z)); m.rotateZ(lean); return m; };
  const capHair = (s, th, tilt, y = 0) => { const h = mesh(warp(new THREE.SphereGeometry(1, 48, 28, 0, Math.PI * 2, 0, th), R * s), hairM, [0, y, -0.012], head); h.rotation.x = tilt; hairM.side = THREE.DoubleSide; return h; };
  let sprig = null;
  if (o.style === 'hero' && !o.sp) { capHair(1.085, 1.62, -0.52, 0.012); const n = 9; for (let i = 0; i < n; i++) { const a = -0.98 + i * 1.96 / (n - 1); tuft(a, 0.86 - Math.abs(a) * 0.16, 0.15 + (i % 2) * 0.03, 0.06, (i % 3 - 1) * 0.2, 0.1 - Math.abs(a) * 0.25, 0.015); } for (const s of [-1, 1]) for (const [a, l] of [[1.22, 0.19], [1.5, 0.21], [1.8, 0.2]]) tuft(s * a, 0.42, l, 0.055, 0, -0.32, -0.02); }
  if (o.style === 'hero') { sprig = new THREE.Group(); sprig.position.set(0.015, 0.315, -0.02); head.add(sprig); const a = mesh(drop(0.17, 0.03, 0.07), hairM, null, sprig); a.rotation.z = -0.32; const b = mesh(drop(0.12, 0.024, -0.04), hairM, null, sprig); b.rotation.z = 0.42; }
  if (!o.sp && (o.style === 'short' || o.style === 'cap' || o.style === 'helmet')) { capHair(1.06, 1.55, -0.5, 0.008); if (o.style === 'short') { for (let i = 0; i < 8; i++) { const a = -0.9 + i * 0.257; tuft(a, 0.95 - Math.abs(a) * 0.12, 0.15, 0.06, -0.5, 0.35, 0.03); } } for (const s of [-1, 1]) tuft(s * 1.36, 0.3, 0.12, 0.04, 0, -0.3, -0.02); }
  if (o.style === 'uncle' && !o.sp) { capHair(1.05, 1.4, -0.86, 0.0); for (let i = 0; i < 6; i++) { const m = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-0.2, 0.2 - i * 0.004, 0.09 - i * 0.034), V(0, 0.395, 0.12 - i * 0.04), V(0.21, 0.19, 0.08 - i * 0.034)), 20, 0.0125, 8), hairM, null, head); m.castShadow = false; } for (const s of [-1, 1]) tuft(s * 1.38, 0.28, 0.14, 0.042, 0, -0.3, -0.02); }
  if (o.style === 'cap') { const cm = std(o.cap, { roughness: 0.8 }); const c = mesh(warp(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, o.sp ? 1.16 : 1.28), R * (o.sp ? 1.05 : 1.14)), cm, [0, o.sp ? 0.022 : 0.035, -0.012], head); c.rotation.x = o.sp ? -0.14 : -0.2; const v = mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.022, 32, 1, false, -1.15, 2.3), cm, [0, o.sp ? 0.172 : 0.15, o.sp ? 0.11 : 0.14], head); v.rotation.x = o.sp ? 0.06 : 0.2; if (o.sp) v.scale.set(0.95, 1, 1); }
  if (o.style === 'helmet') { const hm = std(o.helmet, { roughness: 0.25 }); hm.side = THREE.DoubleSide; const c = mesh(warp(new THREE.SphereGeometry(1, 48, 28, 0, Math.PI * 2, 0, 1.75), R * 1.22), hm, [0, 0.02, -0.02], head); c.rotation.x = -0.55; const v = mesh(new THREE.SphereGeometry(R * 1.27, 40, 12, Math.PI / 2 - 1.15, 2.3, 0.62, 0.42), std(0x20262e, { roughness: 0.1, transparent: true, opacity: 0.75 }), [0, 0.03, 0], head); v.castShadow = false; }
  // 땀방울
  const swM = new THREE.MeshStandardMaterial({ color: 0x8fd6ff, roughness: 0.08, transparent: true, opacity: 0.88 }); const drops = [[0.83, 0.42], [-0.86, 0.3], [1.02, 0.02]].map(([ax, ay]) => { const d = mesh(new THREE.LatheGeometry([[0, 0], [0.017, 0.008], [0.022, 0.024], [0.015, 0.044], [0.0005, 0.07]].map(p => new THREE.Vector2(...p)), 14), swM, null, head); d.castShadow = false; d.visible = false; return { d, ax, ay }; });
  // ── 몸통
  const lathe = (pts, m, sz = 0.78) => { const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))); const q = mesh(new THREE.LatheGeometry(c.getPoints(26), 36), m, null, body); q.scale.z = sz; return q; };
  const long = o.wear === 'long';
  if (long) { lathe([[0.235, 0.24], [0.262, 0.3], [0.25, 0.5], [0.238, 0.72], [0.215, 0.88], [0.15, 0.98], [0.08, 1.03]], topM); const rib = std(new THREE.Color(o.top).multiplyScalar(0.6).getHex(), { roughness: 0.95 }); for (let i = 0; i < 6; i++) { const y = 0.36 + i * 0.1, r = [0.259, 0.254, 0.249, 0.244, 0.238, 0.224][i]; const t = mesh(new THREE.TorusGeometry(r, 0.007, 8, 48), rib, [0, y, 0], body); t.rotation.x = Math.PI / 2; t.scale.y = 0.78; t.castShadow = false; } mesh(new THREE.CapsuleGeometry(0.0075, 0.56, 4, 8), std(0xb9bdc4, { roughness: 0.3, metalness: 0.6 }), [0, 0.62, 0.196], body).rotation.x = -0.05; const col = mesh(new THREE.TorusGeometry(0.115, 0.05, 14, 32), topM, [0, 1.02, -0.005], body); col.rotation.x = Math.PI / 2 - 0.1; }
  else { lathe([[0.165, 0.47], [0.215, 0.5], [0.222, 0.62], [0.218, 0.78], [0.196, 0.9], [0.14, 0.98], [0.075, 1.02]], topM);
    if (o.wear === 'hoodie') { const hd = mesh(new THREE.TorusGeometry(0.125, 0.052, 16, 36), topM, [0, 1.005, -0.03], body); hd.rotation.x = Math.PI / 2 - 0.34; const back = mesh(new THREE.SphereGeometry(0.15, 24, 18), topM, [0, 0.97, -0.12], body); back.scale.set(1.05, 0.85, 0.7); const cord = std(0xfff3d8); for (const s of [-1, 1]) { const c = mesh(new THREE.CapsuleGeometry(0.0075, 0.1, 4, 8), cord, [s * 0.045, 0.9, 0.158], body); c.rotation.x = -0.24; c.castShadow = false; } const pk = mesh(new RoundedBoxGeometry(0.2, 0.1, 0.03, 4, 0.014), std(new THREE.Color(o.top).multiplyScalar(0.88).getHex(), { roughness: 0.95 }), [0, 0.63, 0.162], body); pk.castShadow = false; }
    if (o.wear === 'vest') { const sh = std(o.shirt, { roughness: 0.85 }); const col = mesh(new THREE.TorusGeometry(0.098, 0.032, 12, 32), sh, [0, 1.0, 0.0], body); col.rotation.x = Math.PI / 2 - 0.16; const rib = std(new THREE.Color(o.top).multiplyScalar(0.62).getHex()); for (const y of [0.6, 0.7, 0.8]) { const t = mesh(new THREE.TorusGeometry(0.221, 0.006, 8, 44), rib, [0, y, 0], body); t.rotation.x = Math.PI / 2; t.scale.y = 0.78; t.castShadow = false; } }
    if (o.wear === 'jacket') { const col = mesh(new THREE.TorusGeometry(0.108, 0.034, 12, 32), topM, [0, 1.0, 0], body); col.rotation.x = Math.PI / 2 - 0.14; mesh(new THREE.CapsuleGeometry(0.0065, 0.36, 4, 8), std(0xe8e8e8, { roughness: 0.3, metalness: 0.5 }), [0, 0.72, 0.174], body); } }
  // ── 팔다리 (손 위치만 주면 팔꿈치가 따라감)
  const bone = (r0, r1, m) => { const q = mesh(new THREE.CylinderGeometry(r1, r0, 1, 16), m, null, body); return (a, b) => { const d = new THREE.Vector3().subVectors(b, a); q.position.copy(a).addScaledVector(d, 0.5); q.scale.y = d.length(); q.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }; };
  const sleeve = o.wear === 'vest' ? std(o.shirt, { roughness: 0.85 }) : topM, fat = long ? 1.18 : 1;
  const arms = [-1, 1].map(s => { const S0 = V(s * 0.185, 0.905, 0), up = bone(0.058 * fat, 0.05 * fat, sleeve), lo = bone(0.05 * fat, 0.042 * fat, sleeve); mesh(new THREE.SphereGeometry(0.06 * fat, 18, 14), sleeve, S0.toArray(), body); const el = mesh(new THREE.SphereGeometry(0.05 * fat, 16, 12), sleeve, null, body), cu = mesh(new THREE.SphereGeometry(0.044 * fat, 16, 12), sleeve, null, body);
    const H = new THREE.Group(); body.add(H); const pm = mesh(new THREE.SphereGeometry(0.052, 20, 16), skin, null, H); pm.scale.set(0.95, 1.05, 0.62); for (let i = 0; i < 4; i++) { const f = mesh(new THREE.CapsuleGeometry(0.0135, 0.04, 4, 8), skin, [(i - 1.5) * 0.025, 0.066 - Math.abs(i - 1.5) * 0.006, 0], H); f.rotation.z = -(i - 1.5) * 0.12; } const th = mesh(new THREE.CapsuleGeometry(0.015, 0.032, 4, 8), skin, [-s * 0.052, 0.012, 0.008], H); th.rotation.z = s * 0.8;
    const set = (T, spin = 0, roll = 0) => { const a = 0.2, b = 0.2, d = T.clone().sub(S0); let L = Math.min(d.length(), a + b - 0.004); d.normalize(); const W = S0.clone().addScaledVector(d, L); const pole = V(s * 0.7, -1, -0.35); pole.addScaledVector(d, -pole.dot(d)).normalize(); const c = (a * a + L * L - b * b) / (2 * a * L), E = S0.clone().addScaledVector(d, a * c).addScaledVector(pole, a * Math.sqrt(Math.max(0, 1 - c * c))); up(S0, E); lo(E, W); el.position.copy(E); cu.position.copy(W); const f = W.clone().sub(E).normalize(); H.position.copy(W).addScaledVector(f, 0.045); H.quaternion.setFromUnitVectors(V(0, 1, 0), f); H.rotateY(spin); H.rotateX(roll); };
    return { set, H, s }; });
  const legs = [-1, 1].map(s => { const L = new THREE.Group(); L.position.set(s * 0.095, 0.5, 0); body.add(L); mesh(new THREE.CylinderGeometry(0.092, 0.07, 0.42, 18), pantM, [0, -0.19, 0], L); const sh = mesh(new RoundedBoxGeometry(0.135, 0.095, 0.235, 5, 0.045), shoeM, [0, -0.45, 0.035], L); mesh(new RoundedBoxGeometry(0.142, 0.028, 0.245, 3, 0.012), std(0xffffff), [0, -0.487, 0.035], L); return L; });
  const api = { g, body, head, legs, arms, eyes, ears, opt: o };
  api.hands = (l, r, spin = [0, 0], roll = [0, 0]) => { arms[0].set(Array.isArray(l) ? V(...l) : l, spin[0], roll[0]); arms[1].set(Array.isArray(r) ? V(...r) : r, spin[1], roll[1]); };
  api.rest = () => api.hands([-0.29, 0.56, 0.06], [0.29, 0.56, 0.06]);
  api.walk = (ph, amp = 0.5) => { legs[0].rotation.x = Math.sin(ph) * amp; legs[1].rotation.x = -Math.sin(ph) * amp; body.position.y = Math.abs(Math.cos(ph)) * 0.02 * (amp / 0.5); };
  api.act = ({ face = 'calm', prev, u = 1, gx = 0, gy = 0, t = 0, talk = 0, blink = true, tilt = 0, yaw = 0, nod = 0 }) => {
    const A = FACES[prev || face], B = FACES[face], k = u * u * (3 - 2 * u), q = n => lerp(A[n], B[n], k);
    let bl = 0; if (blink) { const c = (t + (o.iris % 7) * 0.3) % 2.7; if (c < 0.16) bl = Math.sin(c / 0.16 * Math.PI); }
    const pop = face !== prev && prev ? 1 + 0.06 * Math.sin(Math.min(1, u) * Math.PI) : 1; // 표정 바뀔 때 살짝 늘었다 줄기
    const hs = o.sp && !api.inCar ? 1.18 : 1; head.scale.set((2 - pop) * hs, pop * hs, (2 - pop) * hs); if (hs > 1) head.position.y = 1.345; head.rotation.set(nod, yaw, tilt);
    for (const e of eyes) { const s = q('e'); e.E.scale.set(0.92 * s, 1.2 * s, 0.36); e.G.rotation.set(-gy * 0.5, gx * 0.55, 0); e.I.scale.setScalar(1); e.I.children.forEach((c, i) => { const r = q('i'); c.userData.wide(o.sp ? Math.min(r, 1.08) : r); }); const L = lerp(Math.max(Math.min(q('lid') * 0.95, 0.42), -0.82), 0.42, bl); e.lid.rotation.x = L; e.lid.rotation.z = e.s * q('bt') * 0.5; e.low.rotation.x = Math.max(lerp(1.25 - q('low') * 1.3, 0.44, Math.max(0, Math.min(1, (L - 0.05) / 0.35))), L > 0.35 ? 0.44 : -1); }
    for (const b of brows) { const p = surf(b.s * 0.38, 0.5 + q('by') * 0.1, 1.035); b.B.position.copy(p); b.B.rotation.set(-0.28, b.s * 0.33, b.s * q('bt') * 0.95); }
    paint(B.m, Math.round(q('blush') * 10) / 10, B.m === 'talk' || B.m === 'shout' ? Math.round(talk * 5) / 5 : 0);
    drops.forEach((d, i) => { const on = i < Math.round(q('sweat')); d.d.visible = on; if (on) { const f = (t * 0.55 + i * 0.37) % 1; const p = surf(d.ax, d.ay - f * 0.34, 1.015); d.d.position.copy(p); d.d.scale.setScalar(0.75 + 0.6 * Math.sin(Math.min(1, f * 1.6) * Math.PI / 2)); d.d.rotation.y = d.ax; } });
    for (const e of ears) { const s = q('up'), tw = Math.sin(t * 1.9 + e.s) > 0.96 ? 0.12 : 0; e.E.rotation.set(s < 0 ? -0.35 * -s : -0.1 * s, 0, e.z - e.s * (B.m === 'wavy' || B.m === 'frown' ? 0.45 : 0) * k - e.s * tw); }
    if (sprig) { const s = q('up'); const cz = api.inCar ? 0.62 : 1; sprig.scale.set(cz, cz * (1 + 0.45 * s), cz); sprig.rotation.z = (1 - Math.abs(s)) * Math.sin(t * 5) * 0.08 + (s < 0 ? 0.5 * -s : 0); }
  };
  api.rest(); api.act({});
  return api;
}

// ───────── 차: 옆모습 곡선을 밀어낸 차체 + 유리 + 실내 + 휠 + 등화 + 번호판
const zy = pts => { const s = new THREE.Shape(); let first = true; for (const p of pts) { if (first) { s.moveTo(p[0], p[1]); first = false; } else if (p.length === 2) s.lineTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(...p); else s.absarc(p[0], p[1], p[2], p[3], p[4], true); } return s; };
const push = (shape, w, bev, seg = 14) => { const g = new THREE.ExtrudeGeometry(shape, { depth: w - bev * 2, bevelEnabled: bev > 0, bevelSize: bev * 0.8, bevelThickness: bev, bevelSegments: 5, curveSegments: seg }); g.translate(0, 0, -(w - bev * 2) / 2); g.rotateY(-Math.PI / 2); return toCreasedNormals(g, 0.7); }; // shape x→z, y→y
const DIM = { sedan: { roof: 1.84, back: -1.5, len: 1 }, suv: { roof: 1.92, back: -1.86, len: 1.02 }, mini: { roof: 1.88, back: -1.72, len: 0.9 } };
const geoCache = {};
function bodyGeo(kind) { if (geoCache[kind]) return geoCache[kind]; const D = DIM[kind], ru = D.back < -1.6; const arch = 0.42;
  const low = push(zy([[-1.86, 0.29], [-1.28 - arch, 0.29], [-1.28, 0.36, arch, Math.PI + 0.17, -0.17], [1.3 - arch, 0.29], [1.3, 0.36, arch, Math.PI + 0.17, -0.17], [1.86, 0.29], [2.0, 0.3, 2.02, 0.48], [2.04, 0.76, 1.84, 0.84], [1.4, 0.98, 0.9, 1.03], [-1.6, 1.07], [ru ? -1.98 : -1.88, ru ? 1.07 : 1.05, ru ? -2.0 : -1.98, 0.9], [-2.04, 0.6, -1.98, 0.42], [-1.95, 0.3, -1.86, 0.29]]), 1.84, 0.13);
  const roof = push(zy([[0.38, D.roof - 0.1], [0.2, D.roof, -0.2, D.roof], [-0.9, D.roof + 0.01, D.back + 0.42, D.roof - 0.11], [D.back + 0.45, D.roof - 0.17], [-0.9, D.roof - 0.06, -0.2, D.roof - 0.07], [0.18, D.roof - 0.07, 0.34, D.roof - 0.16]]), 1.54, 0.05);
  const cab = push(zy([[1.0, 1.0], [0.36, D.roof - 0.12], [0.2, D.roof - 0.05, -0.2, D.roof - 0.05], [-0.9, D.roof - 0.05, D.back + 0.43, D.roof - 0.14], [D.back, 1.0]]), 1.56, 0.06);
  return geoCache[kind] = { low, roof, cab }; }
const plateTex = {}; const plate = txt => plateTex[txt] || (plateTex[txt] = (() => { const c = document.createElement('canvas'); c.width = 520; c.height = 110; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 520, 110); x.strokeStyle = '#222'; x.lineWidth = 6; x.strokeRect(5, 5, 510, 100); x.fillStyle = '#111'; x.font = '900 84px P'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 260, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })());
const stick = (a, b) => { const c = document.createElement('canvas'); c.width = 512; c.height = 230; const x = c.getContext('2d'); x.fillStyle = '#ffd92e'; x.beginPath(); x.roundRect(4, 4, 504, 222, 34); x.fill(); x.fillStyle = '#161616'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 112px P'; x.fillText(a, 256, 82); x.font = '900 54px P'; x.fillText(b, 256, 178); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export function makeCar({ color = 0xe2483a, kind = 'sedan', detail = true, sticker = false, num = '12가 3456', taxi = false } = {}) {
  const g = new THREE.Group(), D = DIM[kind], B = bodyGeo(kind); const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.12, envMapIntensity: 1.6 }), blk = std(0x17191d, { roughness: 0.55 }), chrome = std(0xd5d9df, { roughness: 0.2, metalness: 0.9 });
  mesh(B.low, paint, null, g); mesh(B.roof, paint, null, g);
  const glass = detail ? new THREE.MeshStandardMaterial({ color: 0xcfe8f5, roughness: 0.04, transparent: true, opacity: 0.13, depthWrite: false, envMapIntensity: 1.2 }) : new THREE.MeshStandardMaterial({ color: 0x1b242c, roughness: 0.08, envMapIntensity: 2 });
  const cab = mesh(B.cab, glass, null, g); cab.castShadow = !detail; cab.receiveShadow = false;
  const tube = (pts, r, m = paint) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 14, r, 10), m, null, g);
  for (const s of [-1, 1]) { tube([[s * 0.78, 1.02, 0.98], [s * 0.755, D.roof * 0.79, 0.62], [s * 0.72, D.roof - 0.1, 0.32]], 0.036); tube([[s * 0.78, 1.02, -0.42], [s * 0.735, D.roof - 0.09, -0.42]], 0.03, blk); tube([[s * 0.78, 1.04, D.back + 0.02], [s * 0.755, D.roof * 0.8, D.back + 0.2], [s * 0.72, D.roof - 0.12, D.back + 0.45]], 0.048);
    tube([[s * 0.8, 1.055, 0.98], [s * 0.8, 1.075, -0.4], [s * 0.8, 1.08, D.back + 0.05]], 0.014, blk);
    for (const z of [0.72, -0.44]) mesh(new RoundedBoxGeometry(0.03, 0.035, 0.18, 3, 0.012), chrome, [s * 0.925, 0.9, z - 0.95 + (z > 0 ? 0.28 : 0.2)], g); // 손잡이
    for (const z of [0.92, -0.42]) mesh(new THREE.BoxGeometry(0.006, 0.56, 0.01), blk, [s * 0.922, 0.7, z], g).castShadow = false; // 문 틈
    const mr = mesh(new RoundedBoxGeometry(0.22, 0.15, 0.12, 5, 0.05), paint, [s * 1.02, 1.12, 0.72], g); mr.rotation.y = -s * 0.12; mesh(new THREE.BoxGeometry(0.17, 0.1, 0.01), std(0xa9c4d6, { roughness: 0.05, metalness: 0.7 }), [s * 1.025, 1.12, 0.655], g); mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), blk, [s * 0.9, 1.075, 0.73], g);
    mesh(new RoundedBoxGeometry(0.03, 0.09, 2.0, 3, 0.012), blk, [s * 0.9, 0.31, 0.01], g); }
  for (const s of [-1, 1]) { const m = tube([[s * 0.5, 1.032, 1.02], [s * 0.53, 0.985, 1.5], [s * 0.5, 0.88, 1.96]], 0.007, std(new THREE.Color(color).multiplyScalar(0.55).getHex())); m.castShadow = false; }
  mesh(new RoundedBoxGeometry(1.5, 0.07, 0.1, 4, 0.03), blk, [0, 0.27, 2.0], g);
  // 휠
  const wheels = []; const tg = new THREE.TorusGeometry(0.25, 0.1, 14, 32), rg = new THREE.CylinderGeometry(0.225, 0.225, 0.17, 28); for (const [x, z] of [[0.82, 1.3], [-0.82, 1.3], [0.82, -1.28], [-0.82, -1.28]]) { const s = Math.sign(x), P = new THREE.Group(); P.position.set(x, 0.345, z); g.add(P); const w = new THREE.Group(); P.add(w); const t = mesh(tg, std(0x1b1c1f, { roughness: 0.92 }), null, w); t.rotation.y = Math.PI / 2; t.scale.z = 1.05; const c = mesh(rg, std(0x3a3e45, { roughness: 0.5 }), null, w); c.rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const sp = mesh(new RoundedBoxGeometry(0.03, 0.2, 0.06, 2, 0.012), chrome, null, w); const a = i / 5 * Math.PI * 2; sp.position.set(s * 0.09, Math.cos(a) * 0.115, Math.sin(a) * 0.115); sp.rotation.x = a; sp.castShadow = false; } mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 16), chrome, [s * 0.095, 0, 0], w).rotation.z = Math.PI / 2; wheels.push({ P, w, front: z > 0 }); }
  // 등화
  const lampM = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.2 }); const HL = [], TL = [], BL = [], RV = [];
  for (const s of [-1, 1]) { const f = mesh(new RoundedBoxGeometry(0.42, 0.13, 0.12, 4, 0.045), lampM(0xfff4d8), [s * 0.62, 0.76, 2.055], g); f.rotation.y = s * 0.22; f.rotation.x = -0.25; HL.push(f); mesh(new RoundedBoxGeometry(0.46, 0.17, 0.1, 4, 0.05), blk, [s * 0.62, 0.755, 2.035], g).rotation.set(-0.25, s * 0.22, 0);
    const r = mesh(new RoundedBoxGeometry(0.44, 0.13, 0.1, 4, 0.045), lampM(0xe0201c), [s * 0.62, 0.86, -2.09], g); r.rotation.y = -s * 0.2; TL.push(r); const rv = mesh(new RoundedBoxGeometry(0.13, 0.06, 0.05, 3, 0.02), lampM(0xe8e8e8), [s * 0.46, 0.72, -2.125], g); rv.material.emissiveIntensity = 0; RV.push(rv);
    for (const z of [1.97, -1.99]) { const b = mesh(new RoundedBoxGeometry(0.17, 0.055, 0.05, 3, 0.02), lampM(0xff9a1a), [s * 0.74, z > 0 ? 0.6 : 0.735, z > 0 ? 2.09 : -2.11], g); b.material.emissiveIntensity = 0; BL.push({ m: b, s }); } }
  mesh(new RoundedBoxGeometry(1.0, 0.17, 0.08, 4, 0.05), blk, [0, 0.46, 2.11], g); for (const y of [0.455, 0.52]) mesh(new RoundedBoxGeometry(0.9, 0.014, 0.03, 2, 0.006), chrome, [0, y - 0.03, 2.152], g); mesh(new RoundedBoxGeometry(1.1, 0.1, 0.08, 4, 0.04), blk, [0, 0.4, -2.08], g);
  for (const [z, ry, y] of [[2.165, 0, 0.6], [-2.15, Math.PI, 0.6]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.106), new THREE.MeshStandardMaterial({ map: plate(num), roughness: 0.5 })); p.position.set(0, y, z); p.rotation.y = ry; g.add(p); }
  // 실내
  let SW = null; if (detail) { const seatM = std(0x3c3f48, { roughness: 0.9 }), dash = std(0x23262c, { roughness: 0.85 }); const d = mesh(new RoundedBoxGeometry(1.56, 0.1, 0.5, 5, 0.045), dash, [0, 1.12, 0.74], g); d.castShadow = false; const fl = mesh(new THREE.BoxGeometry(1.52, 0.02, 0.5 - D.back), std(0x2c2f37, { roughness: 1 }), [0, 1.135 + (D.back < -1.6 ? 0.03 : 0.02), (0.5 + D.back) / 2 + 0.03], g); fl.castShadow = false; for (const [x, z] of [[0.38, -0.42], [-0.38, -0.42], [0.38, -1.05], [-0.38, -1.05]]) { mesh(new RoundedBoxGeometry(0.5, 0.42, 0.14, 5, 0.06), seatM, [x, 1.2, z], g); mesh(new RoundedBoxGeometry(0.27, 0.17, 0.1, 5, 0.045), seatM, [x, 1.5, z], g); }
    SW = new THREE.Group(); SW.position.set(0.38, 1.13, 0.36); SW.rotation.x = -0.62; g.add(SW); mesh(new THREE.TorusGeometry(0.165, 0.021, 12, 40), blk, null, SW); mesh(new THREE.SphereGeometry(0.052, 18, 12), blk, null, SW).scale.z = 0.5; for (const a of [0, Math.PI, -Math.PI / 2]) { const sp = mesh(new THREE.BoxGeometry(0.13, 0.026, 0.014), blk, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], SW); sp.rotation.z = a; }
    mesh(new RoundedBoxGeometry(0.24, 0.07, 0.03, 4, 0.02), blk, [0, D.roof - 0.17, 0.36], g); }
  if (sticker) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.25), new THREE.MeshStandardMaterial({ map: stick('초보운전', '저도 무서워요'), roughness: 0.6, transparent: true })); p.position.set(-0.36, 1.27, D.back + 0.12 - 0.07); p.rotation.y = Math.PI; p.rotation.x = 0.5; g.add(p); }
  if (taxi) mesh(new RoundedBoxGeometry(0.42, 0.14, 0.18, 4, 0.05), lampM(0xffe27a), [0, D.roof + 0.09, -0.1], g);
  const api = { g, wheels, SW, D, HL, TL, BL, RV, paint };
  api.roll = d => wheels.forEach(w => w.w.rotation.x = d / 0.345); api.steer = a => { wheels.forEach(w => { if (w.front) w.P.rotation.y = a; }); if (SW) SW.rotation.z = -a * 3; };
  api.lights = ({ head = 0.35, brake = 0, blinkL = 0, blinkR = 0, rev = 0 } = {}) => { HL.forEach(m => m.material.emissiveIntensity = head); TL.forEach(m => m.material.emissiveIntensity = 0.35 + brake * 2.4); BL.forEach(b => b.m.material.emissiveIntensity = (b.s > 0 ? blinkL : blinkR) * 2.6); RV.forEach(m => m.material.emissiveIntensity = rev * 1.6); };
  return api;
}
// 운전석(차 왼쪽 = +x)에 앉히기. 손은 핸들에.
export function seat(car, P) { P.g.position.set(0.38, 0.1, -0.12); P.inCar = true; P.body.traverse(m => { if (m.userData.tail) m.visible = false; }); P.head.position.y = 1.3; if (P.opt.sp && P.opt.style !== 'cap' && P.opt.style !== 'helmet') for (const e of P.ears) { e.E.position.set(e.s * 0.275, 0.125, -0.03); e.z = -e.s * 0.95; } P.legs.forEach(l => l.visible = false); car.g.add(P.g); P.wheelHands = (a = 0, lift = 0) => { const c = V(0, 1.02, 0.46); const h = s => { const q = a + s * 1.05 + Math.PI / 2; return V(c.x + Math.cos(q) * 0.165, c.y + Math.sin(q) * 0.135 + lift, c.z - Math.sin(q) * 0.09 - 0.045); }; P.hands(h(1), h(-1)); }; P.wheelHands(); return P; }
