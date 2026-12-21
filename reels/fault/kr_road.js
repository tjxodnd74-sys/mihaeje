// 한국 도로 현실감 키트 (태웅 12/22: "넌 지금 한국 도로의 현실성을 못 찾고 있어")
// 계기: 12/20 유턴 편 댓글 "차선이 저렇게 텅 비어있는 경우가 없고 제일 끝 차선은 주차되어 있고
//       그 앞에 비상깜빡이 켜고 세워두는 차도 있어서 두 차로 동시에 잡아먹음" / "영상이 다소 현실성이 부족합니다"
// 사용(장면 html의 module script 안):
//   import { krStreet } from './kr_road.js';
//   const KR = await krStreet(scene, { z0: 30, z1: -200, lanes: [-5.25, -1.75, 1.75, 5.25], laneW: 3.5,
//                                      parkLane: 5.25, keep: [[-40, -60]], hazard: 2, bus: -120, seed: 7 });
//   window.seek 안에서 매 프레임: KR.update(t);
// 도로는 z축(앞 = -z), x는 차로 중심. parkLane = 주차·정차 차가 서는 가장자리 차로 중심 x(오른쪽 끝 차로).
// keep = 주인공 차가 움직이는 구간 등 비워 둘 z 범위 목록.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const loader = new GLTFLoader();
const cache = {};
const load = f => cache[f] || (cache[f] = new Promise(r => loader.load('glb/' + f, g => r(g.scene), undefined, () => r(null))));
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });

async function car(file, len, tint) {
  const src = await load(file); if (!src) return null;
  const c = src.clone(true);
  const bb = new THREE.Box3().setFromObject(c); const s = len / (bb.max.z - bb.min.z); c.scale.setScalar(s);
  c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); if (tint) o.material.color.multiply(new THREE.Color(tint)); } });
  c.rotation.y = Math.PI; // 앞이 -z
  const g = new THREE.Group(); g.add(c); g.userData.len = len; return g;
}
// 비상등 4개(앞뒤 좌우)
function hazards(g, len, w = 1.8) {
  const L = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), new THREE.MeshStandardMaterial({ color: 0xff9a1a, emissive: 0xff8a00, emissiveIntensity: 0 }));
    m.position.set(sx * (w / 2 - 0.12), 0.75, sz * (len / 2 + 0.01)); g.add(m); L.push(m);
  }
  const p = new THREE.PointLight(0xffa020, 0, 5); p.position.set(0, 1.0, len / 2 + 0.4); g.add(p); L.push(p);
  return L;
}

export async function krStreet(scene, o = {}) {
  const R = rnd(o.seed || 11);
  const z0 = o.z0 ?? 30, z1 = o.z1 ?? -200, laneW = o.laneW ?? 3.5;
  const lanes = o.lanes || [-1.75, 1.75];
  const park = o.parkLane ?? Math.max(...lanes);
  const edge = park + laneW / 2;           // 오른쪽 연석 x
  const keep = [...(o.keep || [])];
  if (o.bus != null) keep.push([o.bus + 7, o.bus - 7]);          // 버스 정류장 앞은 비움
  for (const c of o.crosswalks || []) keep.push([c + 5, c - 3]);  // 횡단보도·정지선 위엔 주차 안 함
  const free = (z, h = 3) => !keep.some(([a, b]) => z < Math.max(a, b) + h && z > Math.min(a, b) - h);
  const blink = [];
  const add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };
  const box = (w, h, d, c, x, y, z, op) => add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, op)), { castShadow: true, receiveShadow: true }), x, y, z);
  const kinds = [['sedan.glb', 4.6], ['suv.glb', 4.7], ['hatchback-sports.glb', 4.2], ['van.glb', 5.0], ['taxi.glb', 4.6], ['sedan-sports.glb', 4.5], ['suv-luxury.glb', 4.8]];
  const tints = [0xffffff, 0xd9dde3, 0x9aa1ab, 0x3b3f46, 0xe8e2d6, 0x7f93b5, 0xb8463e, 0xfafafa];
  // 1) 가장자리 차로: 주차·정차 줄 (빈틈 조금, 가끔 비상등 + 배달 트럭)
  let hz = o.hazard ?? 2, z = z0 - 4;
  while (z > z1) {
    const big = R() < 0.18;
    const [f, len] = big ? (R() < 0.5 ? ['delivery.glb', 5.6] : ['truck-flat.glb', 6.2]) : kinds[Math.floor(R() * kinds.length)];
    if (free(z) && R() > 0.12) {
      const g = await car(f, len, tints[Math.floor(R() * tints.length)]);
      if (g) {
        add(g, park + (R() - 0.5) * 0.35 + 0.35, 0, z - len / 2);
        g.rotation.y = (R() - 0.5) * 0.06;
        if ((big || R() < 0.15) && hz > 0) { hz--; blink.push(...hazards(g, len)); g.userData.hz = true; }
      }
    }
    z -= len + 0.6 + R() * 2.2;
  }
  // 2) 비상등 켜고 그 옆 차로까지 반쯤 걸친 정차 차(두 차로 잡아먹음) — o.doubleAt
  for (const dz of o.doubleAt || []) {
    const g = await car('delivery.glb', 5.6, 0xffffff);
    if (g) { add(g, park - laneW * 0.55, 0, dz); g.rotation.y = 0.12; blink.push(...hazards(g, 5.6)); }
  }
  // 3) 길가: 보도·가게 앞면(간판 박스, 글자 없음)·가로수·전봇대·전선·신호/표지 기둥
  const side = o.sides || [1, -1];
  for (const s of side) {
    const cx = s > 0 ? edge : Math.min(...lanes) - laneW / 2;
    box(3.2, 0.16, Math.abs(z1 - z0), 0xcfcac2, cx + s * 1.6, 0.08, (z0 + z1) / 2);
    let zz = z0;
    while (zz > z1) {
      const w = 6 + R() * 6, h = 7 + Math.floor(R() * 4) * 3;
      const bx = cx + s * (3.2 + 4);
      box(8, h, w - 0.3, [0xe9e2d6, 0xd6dbe2, 0xc9b9a6, 0xe2d6cf, 0xbfc7c2][Math.floor(R() * 5)], bx, h / 2, zz - w / 2);
      // 1층 가게 유리 + 간판
      box(0.1, 2.4, w - 1.2, 0x6f8fa8, cx + s * 3.25, 1.4, zz - w / 2, { roughness: 0.2, metalness: 0.3 });
      box(0.3, 0.9, w - 1.0, [0xd64545, 0x2f6fd6, 0x2c9c5a, 0xf2b01e, 0x7a4fd1, 0x222222][Math.floor(R() * 6)], cx + s * 3.3, 3.2, zz - w / 2);
      if (R() < 0.6) box(0.5, 1.4, 0.5, 0xffffff, cx + s * 3.5, 4.8 + R() * 3, zz - w / 2 + w * 0.3); // 돌출 간판
      zz -= w;
    }
    for (let k = z0 - 6; k > z1; k -= 14) {
      if (R() < 0.75) { // 가로수
        box(0.25, 2.2, 0.25, 0x6b4a2f, cx + s * 0.6, 1.1, k);
        add(new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), mat([0x5f8f3a, 0x6b9a45, 0x84a14a][Math.floor(R() * 3)])), cx + s * 0.6, 3.3, k).castShadow = true;
      }
      if ((k / 14 | 0) % 2 === 0) box(0.28, 9, 0.28, 0x9c9c98, cx + s * 0.3, 4.5, k - 7); // 전봇대
    }
    // 전선
    for (const dy of [8.2, 8.6]) box(0.03, 0.03, Math.abs(z1 - z0), 0x202020, cx + s * 0.3, dy, (z0 + z1) / 2);
  }
  // 4) 버스 정류장 + 버스(선택)
  if (o.bus != null) {
    box(0.12, 2.6, 4.5, 0x2f3a48, edge + 2.2, 1.3, o.bus); box(1.6, 0.12, 4.8, 0x2f3a48, edge + 1.6, 2.65, o.bus);
    box(0.08, 1.8, 3.6, 0x9fd0ef, edge + 2.15, 1.3, o.bus, { transparent: true, opacity: 0.45 });
    const bus = new THREE.Group(), bc = [0x3f9a4f, 0x2f6fd6][Math.floor(R() * 2)];
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.9, 11), mat(bc)); body.position.y = 1.75; bus.add(body);
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 9.6), mat(0x22313d, { roughness: 0.2, metalness: 0.3 })); w.position.set(sx * 1.26, 2.3, 0.2); bus.add(w); }
    const fw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 0.04), mat(0x22313d, { roughness: 0.2 })); fw.position.set(0, 2.2, -5.51); bus.add(fw);
    for (const wz of [-3.6, 3.4]) for (const sx of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), mat(0x1b1b1b)); wh.rotation.z = Math.PI / 2; wh.position.set(sx * 1.15, 0.5, wz); bus.add(wh); }
    bus.traverse(m => m.castShadow = true); add(bus, park + 0.2, 0, o.bus); blink.push(...hazards(bus, 11, 2.5));
  }
  // 5) 오토바이(배달) 몇 대: 상자 짐칸 달린 단순 모형
  for (const mz of o.bikes || []) {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.6, 1.6), mat(0x2a2d33)); b1.position.y = 0.55; g.add(b1);
    const bx = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.5), mat(0xd64545)); bx.position.set(0, 1.1, 0.55); g.add(bx);
    const rd = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 4, 8), mat(0x2b2b2b)); rd.position.set(0, 1.25, -0.05); g.add(rd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat(0xf2f2f2)); hd.position.set(0, 1.75, -0.1); g.add(hd);
    g.traverse(m => m.castShadow = true); add(g, park - laneW * 0.35, 0, mz);
  }
  // 6) 노면 표시: 정지선·횡단보도·직진/우회전 화살표
  for (const cz of o.crosswalks || []) {
    const xs = [Math.min(...lanes) - laneW / 2, edge];
    for (let x = xs[0] + 0.3; x < xs[1]; x += 1.0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 3.2), mat(0xf4f4f4)); m.rotation.x = -Math.PI / 2; add(m, x, 0.02, cz); }
    const sl = new THREE.Mesh(new THREE.PlaneGeometry(xs[1] - xs[0], 0.4), mat(0xf4f4f4)); sl.rotation.x = -Math.PI / 2; add(sl, (xs[0] + xs[1]) / 2, 0.021, cz + 3.2);
  }
  return {
    blink,
    update(t) { const on = (t % 0.8) < 0.4; for (const m of blink) { if (m.isPointLight) m.intensity = on ? 6 : 0; else m.material.emissiveIntensity = on ? 2.2 : 0; } }
  };
}
