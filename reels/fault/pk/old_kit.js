// 원래 스타일 차·운전석 캐릭터(12/22 POV scene_rs.html의 makeCar 그대로) — scene_pk.html이 쓰는 이름에 맞춘 버전
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const sm = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o }), V = (x, y, z) => new THREE.Vector3(x, y, z);
const M = (g, m, x, y, z, par) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; par.add(q); return q; };
export function setupLook(renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
export const CAST = { hero: { shirt: 0x4f7dd6, hair: 0x3a2a22 }, uncle: { shirt: 0x2f2f36, hair: 0x1c1c1c }, taxi: { shirt: 0x6a8f5a, hair: 0x555555 }, padding: { shirt: 0x23262e, hair: 0x1f1b1c, stand: true } };
const MAP = { happy: 'calm', puzzled: 'tense', sad: 'relief', firm: 'calm' };
export function makePerson(o) {
  const g = new THREE.Group(), DRV = new THREE.Group(); g.add(DRV); const skin = sm(0xffd3ad, { roughness: 0.6 }), sh = sm(o.shirt);
  const H = new THREE.Group(); DRV.add(H); const head = M(new THREE.SphereGeometry(0.27, 32, 24), skin, 0, 1.3, 0, H);
  for (const x of [-0.17, 0.17]) M(new THREE.SphereGeometry(0.075, 12, 10), skin, x * 1.45, 1.32, -0.02, H);
  M(new THREE.SphereGeometry(0.296, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), sm(o.hair), 0, 1.31, -0.02, H).rotation.x = -0.25;
  const fcv = document.createElement('canvas'); fcv.width = fcv.height = 256; const fctx = fcv.getContext('2d');
  const faceTex = new THREE.CanvasTexture(fcv); faceTex.colorSpace = THREE.SRGBColorSpace;
  const facePl = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true })); facePl.position.set(0, 1.28, 0.279); H.add(facePl);
  const sweatM = new THREE.MeshStandardMaterial({ color: 0x7cc8ff, roughness: 0.2 }), drops = []; for (const [x, y] of [[0.22, 1.5], [-0.25, 1.42], [0.28, 1.25]]) { const d = M(new THREE.SphereGeometry(0.028, 12, 10), sweatM, x * 0.9, y, 0.2, H); d.scale.set(1, 1.5, 1); drops.push(d); }
  let cur = '';
  function face(fe) {
    if (fe === cur) return; cur = fe;
    const c = fctx; c.clearRect(0, 0, 256, 256); c.lineCap = 'round'; c.strokeStyle = '#000'; c.fillStyle = '#000';
    const X = v => 128 + v * 0.62, Y = v => 128 + v * 0.62;
    c.globalAlpha = fe === 'angry' ? 0.85 : 0.55; c.fillStyle = fe === 'angry' ? '#ff6a5a' : '#ff9e9e'; for (const x of [-70, 70]) { c.beginPath(); c.ellipse(X(x), Y(40), 18, 11, 0, 0, Math.PI * 2); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#000';
    const dot = (x, y, r) => { c.beginPath(); c.arc(X(x), Y(y), r, 0, Math.PI * 2); c.fill(); };
    const big = (x, y, r, pr) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(x), Y(y), r, 0, Math.PI * 2); c.fill(); c.lineWidth = 6; c.stroke(); c.fillStyle = '#000'; dot(x, y, pr); };
    const wavy = y => { c.lineWidth = 7; c.beginPath(); c.moveTo(X(-40), Y(y)); for (let i = 0; i < 4; i++) c.quadraticCurveTo(X(-35 + i * 20), Y(y - 12), X(-30 + i * 20), Y(y)); c.stroke(); };
    if (fe === 'calm') { dot(-55, -20, 10); dot(55, -20, 10); c.lineWidth = 7; c.beginPath(); c.moveTo(X(-30), Y(50)); c.quadraticCurveTo(X(0), Y(72), X(30), Y(50)); c.stroke(); }
    if (fe === 'tense') { dot(-55, -20, 11); dot(55, -20, 11); c.lineWidth = 7; c.beginPath(); c.moveTo(X(-88), Y(-46)); c.lineTo(X(-34), Y(-62)); c.moveTo(X(88), Y(-46)); c.lineTo(X(34), Y(-62)); c.stroke(); wavy(60); }
    if (fe === 'scared') { big(-55, -22, 20, 7); big(55, -22, 20, 7); wavy(66); }
    if (fe === 'panic') { big(-55, -28, 23, 5); big(55, -28, 23, 5); c.fillStyle = '#5a1d1d'; c.beginPath(); c.ellipse(X(0), Y(68), 19, 24, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 6; c.stroke(); }
    if (fe === 'relief') { c.lineWidth = 8; c.beginPath(); c.moveTo(X(-80), Y(-18)); c.quadraticCurveTo(X(-55), Y(-40), X(-30), Y(-18)); c.moveTo(X(30), Y(-18)); c.quadraticCurveTo(X(55), Y(-40), X(80), Y(-18)); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(X(-26), Y(58)); c.quadraticCurveTo(X(0), Y(70), X(26), Y(58)); c.stroke(); }
    if (fe === 'angry') { c.lineWidth = 11; c.beginPath(); c.moveTo(X(-90), Y(-62)); c.lineTo(X(-25), Y(-34)); c.moveTo(X(90), Y(-62)); c.lineTo(X(25), Y(-34)); c.stroke(); dot(-52, -14, 12); dot(52, -14, 12); c.fillStyle = '#5a1d1d'; c.beginPath(); c.moveTo(X(-36), Y(70)); c.quadraticCurveTo(X(0), Y(36), X(36), Y(70)); c.closePath(); c.fill(); c.lineWidth = 7; c.stroke(); }
    faceTex.needsUpdate = true;
    const n = { calm: 0, tense: 1, scared: 3, panic: 3, relief: 1, angry: 0 }[fe]; drops.forEach((d, i) => d.visible = i < n);
  }
  const legs = [], arms = []; let SW = null;
  if (o.stand) { M(new THREE.CapsuleGeometry(0.23, 0.42, 8, 24), sh, 0, 0.7, 0, DRV); for (const s of [-1, 1]) { const L = new THREE.Group(); L.position.set(s * 0.1, 0.42, 0); DRV.add(L); M(new THREE.CylinderGeometry(0.075, 0.07, 0.36, 16), sm(0x3a3f49), 0, -0.18, 0, L); M(new RoundedBoxGeometry(0.15, 0.1, 0.25, 3, 0.04), sm(0xe9e6df), 0, -0.37, 0.04, L); legs.push(L);
      const S0 = V(s * 0.2, 0.92, 0), b = M(new THREE.CylinderGeometry(0.055, 0.065, 1, 14), sh, 0, 0, 0, DRV), hd = M(new THREE.SphereGeometry(0.068, 16, 12), skin, 0, 0, 0, DRV); M(new THREE.SphereGeometry(0.068, 14, 12), sh, S0.x, S0.y, 0, DRV); arms.push(T => { const d = T.clone().sub(S0); b.scale.y = d.length(); b.position.copy(S0).addScaledVector(d, 0.5); b.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); hd.position.copy(T); }); } }
  else { M(new THREE.CapsuleGeometry(0.2, 0.25, 6, 12), sh, 0, 0.92, -0.05, DRV); SW = new THREE.Group(); SW.position.set(0, 1.0, 0.42); SW.rotation.x = -0.9; DRV.add(SW); M(new THREE.TorusGeometry(0.17, 0.03, 8, 24), sm(0x22252b), 0, 0, 0, SW); for (const a of [2.4, 0.74]) M(new THREE.SphereGeometry(0.06, 12, 10), skin, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.02, SW); }
  const api = { g, body: DRV, head, drops, face };
  api.hands = (l, r) => { if (arms.length) { arms[0](V(...l)); arms[1](V(...r)); } };
  api.walk = (ph, amp) => { if (!legs.length) return; legs[0].rotation.x = Math.sin(ph) * amp; legs[1].rotation.x = -Math.sin(ph) * amp; };
  api.wheelHands = (a = 0) => { if (SW) SW.rotation.z = a; };
  api.act = ({ face: f = 'calm', t = 0, yaw = 0, tilt = 0 }) => { const k = MAP[f] || f; face(k); H.rotation.set(0, yaw, 0); DRV.rotation.z = k === 'angry' ? Math.sin(t * 7) * 0.05 : tilt * 0.6; H.position.y = k === 'panic' ? Math.sin(t * 60) * 0.015 : k === 'angry' ? Math.abs(Math.sin(t * 9)) * 0.02 : 0; drops.forEach((d, i) => { d.position.y = [1.5, 1.42, 1.25][i] - ((t * 0.6 + i * 0.3) % 1) * 0.12; }); };
  api.act({}); return api; }
export function makeCar({ color = 0xe2483a, detail = true } = {}) {
  const CAR = new THREE.Group(); M(new RoundedBoxGeometry(1.84, 0.72, 4.1, 4, 0.22), sm(color), 0, 0.68, 0, CAR);
  const cab = M(new THREE.BoxGeometry(1.64, 0.62, 2.0), detail ? new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }) : sm(0x2b3440, { roughness: 0.2 }), 0, 1.34, -0.25, CAR); if (detail) cab.castShadow = false;
  M(new RoundedBoxGeometry(1.7, 0.1, 2.1, 3, 0.04), sm(color), 0, 1.68, -0.25, CAR); const dark = new THREE.Color(color).multiplyScalar(0.8).getHex();
  for (const [x, z] of [[0.8, 0.72], [-0.8, 0.72], [0.8, -1.22], [-0.8, -1.22]]) M(new THREE.BoxGeometry(0.08, 0.64, 0.08), sm(dark), x, 1.36, z, CAR);
  const wheels = []; for (const [x, z] of [[0.86, 1.3], [-0.86, 1.3], [0.86, -1.32], [-0.86, -1.32]]) { const g = new THREE.Group(); g.position.set(x, 0.36, z); CAR.add(g); M(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 20), sm(0x22252b), 0, 0, 0, g).rotation.z = Math.PI / 2; M(new THREE.BoxGeometry(0.3, 0.5, 0.08), sm(0xcfd3d8), 0, 0, 0, g); M(new THREE.BoxGeometry(0.3, 0.5, 0.08), sm(0xcfd3d8), 0, 0, 0, g).rotation.x = Math.PI / 2; wheels.push(g); }
  const lit = (w, h, c, x, y, z) => { const q = M(new THREE.BoxGeometry(w, h, 0.05), new THREE.MeshBasicMaterial({ color: c }), x, y, z, CAR); q.castShadow = false; return q; }, HL = [], TL = [], BL = [];
  for (const x of [0.55, -0.55]) { HL.push(lit(0.4, 0.14, 0xfff6d0, x, 0.78, 2.06)); TL.push(lit(0.4, 0.12, 0xff3030, x, 0.82, -2.06)); lit(0.16, 0.1, 0x777777, x * 0.62, 0.66, -2.07); for (const z of [2.07, -2.07]) BL.push({ q: lit(0.2, 0.1, 0x8a5a10, x * 1.55, z > 0 ? 0.62 : 0.66, z), s: Math.sign(x) }); }
  return { g: CAR, wheels, roll: d => wheels.forEach(w => w.rotation.x = d / 0.36), steer: () => {}, lights: ({ head = 0.3, brake = 0, blinkL = 0, blinkR = 0 } = {}) => { HL.forEach(m => m.material.color.setHex(head > 2 ? 0xffffff : head > 0.5 ? 0xfff6d0 : 0xcfd0c8)); TL.forEach(m => m.material.color.setHex(brake ? 0xff3030 : 0xa02020)); BL.forEach(b => b.q.material.color.setHex((b.s > 0 ? blinkL : blinkR) ? 0xffb020 : 0x8a5a10)); } }; }
export function seat(car, P) { P.g.position.set(0.42, 0, -0.1); car.g.add(P.g); return P; }
