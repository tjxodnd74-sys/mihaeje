// 미해제 앱 — 오늘의 자물쇠 문제 만들기 (날짜만으로 정해짐 · 모두 같은 날 같은 문제 · 서버 없음)
// 요일마다 쪽지 종류가 바뀐다
//   월 자물쇠 쪽지(세 자리) · 화 기호 계산(셋) · 수 서랍장 · 목 증언(넷)
//   금 자물쇠 쪽지(네 자리) · 토 기호 계산(넷) · 일 증언(다섯)
// 답은 언제나 다이얼로 맞추는 숫자 · 단서만으로 답이 하나로 정해지는지 만들 때 직접 따져 본다
// 글 규칙: 마침표 없음 · 정답을 화면에 흘리지 않음
(function (root) {
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ri(r, n) { return Math.floor(r() * n); }
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = ri(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function perms(pool, L) { var out = []; (function rec(cur) { if (cur.length === L) { out.push(cur.slice()); return; } for (var k = 0; k < pool.length; k++) if (cur.indexOf(pool[k]) < 0) { cur.push(pool[k]); rec(cur); cur.pop(); } })([]); return out; }
  var NUM = ['', '하나', '둘', '셋', '넷', '다섯'];
  var ORD = ['첫째', '둘째', '셋째', '넷째'];
  var CACHE = {};
  function cached(k, f) { return CACHE[k] || (CACHE[k] = f()); }

  function dayNum(day) { return Math.round(new Date(day + 'T12:00:00').getTime() / 864e5); }

  // ── 1. 자물쇠 쪽지: 맞힌 숫자·자리 개수만 적힌 쪽지 ──
  function score(g, s) { var a = 0, b = 0; for (var i = 0; i < g.length; i++) { if (g[i] === s[i]) a++; else if (s.indexOf(g[i]) >= 0) b++; } return a * 10 + b; }
  function lockText(fb) {
    var a = Math.floor(fb / 10), b = fb % 10, n = a + b;
    if (n === 0) return '맞는 숫자가 하나도 없다';
    if (n === 1) return a ? '숫자 하나가 맞고 자리도 맞다' : '숫자 하나가 맞지만 자리가 틀렸다';
    if (a === n) return '숫자 ' + NUM[n] + '이 맞고 자리도 다 맞다';
    if (a === 0) return '숫자 ' + NUM[n] + '이 맞지만 자리는 다 틀렸다';
    return '숫자 ' + NUM[n] + '이 맞고 그중 ' + NUM[a] + '만 자리가 맞다';
  }
  function makeLock(day, L) {
    var maxClues = L === 3 ? 5 : 6, best = null, ALL = cached('lock' + L, function () { return perms([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], L); });
    for (var att = 0; att < 60; att++) {
      var r = rng(hash('mihaeje-lock|' + day + '|' + att)), secret = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, L), cands = ALL, clues = [], tries = 0;
      while (cands.length > 1 && tries++ < 500 && clues.length < maxClues + 2) {
        var g = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, L), fb = score(g, secret);
        if (fb === L * 10) continue;
        if (Math.floor(fb / 10) + fb % 10 === L) continue;
        var next = cands.filter(function (c) { return score(g, c) === fb; });
        if (next.length < cands.length && next.length > 0) { clues.push({ g: g, fb: fb, text: lockText(fb) }); cands = next; }
      }
      var p = { type: 'lock', L: L, secret: secret, clues: clues, left: cands.length };
      if (cands.length === 1 && clues.length >= 4 && clues.length <= maxClues) return p;
      if (cands.length === 1 && (!best || Math.abs(clues.length - 5) < Math.abs(best.clues.length - 5))) best = p;
    }
    return best;
  }

  // ── 2. 기호 계산: 기호마다 1~9 중 서로 다른 숫자 하나 ──
  var SYM = ['▲', '●', '■', '◆'];
  function evalEq(e, v) {
    var a = v[e.a], b = v[e.b];
    if (e.op === '+') return a + b;
    if (e.op === '−') return a - b > 0 ? a - b : null;
    if (e.op === '×') return a * b;
    if (e.op === '++') return a + b + v[e.c];
    return null;
  }
  function eqText(e, val) { return e.op === '++' ? SYM[e.a] + ' + ' + SYM[e.b] + ' + ' + SYM[e.c] + ' = ' + val : SYM[e.a] + ' ' + e.op + ' ' + SYM[e.b] + ' = ' + val; }
  function makeSymbol(day, n) {
    var ALL = cached('sym' + n, function () { return perms([1, 2, 3, 4, 5, 6, 7, 8, 9], n); });
    for (var att = 0; att < 300; att++) {
      var r = rng(hash('mihaeje-sym|' + day + '|' + att)), secret = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n), cands = ALL, eqs = [], tries = 0;
      while (cands.length > 1 && tries++ < 300 && eqs.length < n + 2) {
        var ops = ['+', '+', '−', '×', '×', '++'], op = ops[ri(r, ops.length)];
        var ix = shuffle(r, [0, 1, 2, 3].slice(0, n)), e = { op: op, a: ix[0], b: ix[1], c: ix[2] };
        if (op === '++' && n < 3) continue;
        var v = evalEq(e, secret); if (v == null) continue;
        if (eqs.some(function (q) { return q.e.op === e.op && q.e.a === e.a && q.e.b === e.b; })) continue;
        var next = cands.filter(function (c) { return evalEq(e, c) === v; });
        if (next.length < cands.length) { eqs.push({ e: e, v: v, text: eqText(e, v) }); cands = next; }
      }
      var used = {}; eqs.forEach(function (q) { used[q.e.a] = used[q.e.b] = 1; if (q.e.op === '++') used[q.e.c] = 1; });
      if (cands.length === 1 && Object.keys(used).length === n && eqs.length >= n && eqs.length <= n + 1)
        return { type: 'symbol', L: n, secret: secret, clues: eqs, labels: SYM.slice(0, n), left: 1 };
    }
    return null;
  }

  // ── 3. 서랍장: 4줄 × 5칸, 붉은 딱지와 열린 서랍은 비어 있다 ──
  function makeDrawer(day) {
    var R = 4, C = 5, N = R * C;
    for (var att = 0; att < 400; att++) {
      var r = rng(hash('mihaeje-drawer|' + day + '|' + att)), order = shuffle(r, Array.from({ length: N }, function (_, i) { return i + 1; }));
      var red = order.slice(0, 3), open = order.slice(3, 5), pool = order.slice(5), target = pool[ri(r, pool.length)];
      function rc(n) { return [Math.floor((n - 1) / C), (n - 1) % C]; }
      function adj(n, list) { var p = rc(n); return list.some(function (m) { var q = rc(m); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1; }); }
      var K = 6 + ri(r, 9);
      var P = [
        ['번호가 짝수다', '번호가 홀수다', function (n) { return n % 2 === 0; }],
        ['번호가 3의 배수다', '번호가 3의 배수가 아니다', function (n) { return n % 3 === 0; }],
        ['맨 윗줄에 있다', '맨 윗줄에는 없다', function (n) { return rc(n)[0] === 0; }],
        ['맨 아랫줄에 있다', '맨 아랫줄에는 없다', function (n) { return rc(n)[0] === R - 1; }],
        ['왼쪽 두 칸 안에 있다', '왼쪽 두 칸에는 없다', function (n) { return rc(n)[1] < 2; }],
        ['오른쪽 끝 칸에 있다', '오른쪽 끝 칸에는 없다', function (n) { return rc(n)[1] === C - 1; }],
        ['바깥 테두리에 있는 서랍이다', '바깥 테두리 서랍이 아니다', function (n) { var p = rc(n); return p[0] === 0 || p[0] === R - 1 || p[1] === 0 || p[1] === C - 1; }],
        ['붉은 딱지 서랍과 맞닿아 있다', '붉은 딱지 서랍과 맞닿아 있지 않다', function (n) { return adj(n, red); }],
        ['열린 서랍과 맞닿아 있다', '열린 서랍과 맞닿아 있지 않다', function (n) { return adj(n, open); }],
        ['같은 가로줄에 붉은 딱지 서랍이 있다', '같은 가로줄에 붉은 딱지 서랍이 없다', function (n) { return red.some(function (m) { return rc(m)[0] === rc(n)[0]; }); }],
        ['같은 세로줄에 열린 서랍이 있다', '같은 세로줄에 열린 서랍이 없다', function (n) { return open.some(function (m) { return rc(m)[1] === rc(n)[1]; }); }],
        ['번호가 ' + K + '보다 크다', '번호가 ' + K + '보다 작다', function (n) { return n > K; }]
      ];
      var cands = pool.slice(), clues = [], usedP = {}, tries = 0;
      while (cands.length > 1 && tries++ < 80 && clues.length < 6) {
        var k = ri(r, P.length); if (usedP[k]) continue;
        if (k === P.length - 1 && target === K) continue;
        var truth = P[k][2](target), next = cands.filter(function (n) { return P[k][2](n) === truth; });
        if (next.length < cands.length && next.length > 0) { usedP[k] = 1; clues.push({ text: '열쇠 서랍은 ' + (truth ? P[k][0] : P[k][1]) }); cands = next; }
      }
      if (cands.length === 1 && clues.length >= 4 && clues.length <= 5)
        return { type: 'drawer', L: 2, secret: [Math.floor(target / 10), target % 10], target: target, R: R, C: C, red: red, open: open, clues: clues, left: 1 };
    }
    return null;
  }

  // ── 4. 증언: 한 사람만 거짓말을 하고, 한 사람이 했다 ──
  var ROLES = ['할머니', '대학생', '집주인', '야간 근무자', '택배 기사', '중학생', '화가', '새댁', '경비 아저씨', '꽃집 사장'];
  var EVENTS = ['현관 우편함에 꽂혀 있던 편지를 누가 가져갔다', '옥상 화분 하나가 깨져 있었다', '관리실 열쇠가 하루 동안 사라졌다가 돌아왔다', '밤새 계단 불을 누가 꺼 두었다', '택배 상자가 엉뚱한 집 앞에 옮겨져 있었다', '복도 소화기 자리가 바뀌어 있었다'];
  function makeWitness(day, n) {
    for (var att = 0; att < 600; att++) {
      var r = rng(hash('mihaeje-wit|' + day + '|' + att));
      var floors = shuffle(r, [1, 2, 3, 4, 5, 6]).slice(0, n), roles = shuffle(r, ROLES).slice(0, n);
      var P = floors.map(function (f, i) { return { room: f * 100 + 1 + ri(r, 4), floor: f, role: roles[i] }; });
      function nm(j) { return P[j].room + '호'; }
      var st = P.map(function (p, i) {
        var others = [], j; for (j = 0; j < n; j++) if (j !== i) others.push(j);
        var o = others[ri(r, others.length)], kind = ri(r, 9);
        switch (kind) {
          case 0: return { t: '나는 안 했어요', f: function (c) { return c !== i; } };
          case 1: return { t: nm(o) + '는 안 했어요', f: function (c) { return c !== o; } };
          case 2: return { t: nm(o) + '가 했어요', f: function (c) { return c === o; } };
          case 3: return { t: '나보다 위층 사람이 했어요', f: function (c) { return P[c].floor > p.floor; } };
          case 4: return { t: '나보다 아래층 사람이 했어요', f: function (c) { return P[c].floor < p.floor; } };
          case 5: return { t: '짝수 층 사람이 했어요', f: function (c) { return P[c].floor % 2 === 0; } };
          case 6: return { t: '홀수 층 사람이 했어요', f: function (c) { return P[c].floor % 2 === 1; } };
          case 7: return { t: nm(o) + ' 말은 거짓말이에요', f: function (c, l) { return l === o; } };
          default: return { t: nm(o) + ' 말은 사실이에요', f: function (c, l) { return l !== o; } };
        }
      });
      var worlds = [];
      for (var c = 0; c < n; c++) for (var l = 0; l < n; l++) {
        var ok = true; for (var k = 0; k < n && ok; k++) ok = st[k].f(c, l) === (k !== l);
        if (ok) worlds.push([c, l]);
      }
      if (worlds.length !== 1) continue;
      var selfOnly = st.filter(function (s) { return s.t === '나는 안 했어요'; }).length;
      if (selfOnly > 1) continue;
      var cul = worlds[0][0], room = String(P[cul].room).split('').map(Number);
      // 범인이 곧 거짓말쟁이인 날만 계속 나오면 너무 쉬워지니 반은 다르게
      if (worlds[0][0] === worlds[0][1] && ri(r, 2)) continue;
      return { type: 'witness', L: 3, secret: room, culprit: cul, liar: worlds[0][1], people: P.map(function (p, i) { return { room: p.room, floor: p.floor, role: p.role, say: st[i].t }; }), event: EVENTS[ri(r, EVENTS.length)], left: 1 };
    }
    return null;
  }

  // ── 5. 멈춘 시계: 진술서로 시각 하나 (12시간 · 5분 단위) ──
  function clockOf(t) { var h = Math.floor(t / 12), m = (t % 12) * 5; return { h: h === 0 ? 12 : h, m: m, ma: m * 6, ha: (h % 12) * 30 + m * 0.5 }; }
  function makeClock(day) {
    for (var att = 0; att < 400; att++) {
      var r = rng(hash('mihaeje-clock|' + day + '|' + att)), T = ri(r, 144), c0 = clockOf(T);
      var a0 = 1 + ri(r, 9), b0 = a0 + 3;
      var P = [
        [function (c) { return c.m !== 15 && c.m !== 45; }, '분침은 시계 위쪽 반을 가리키고 있었다', '분침은 시계 아래쪽 반을 가리키고 있었다', function (c) { return c.m < 15 || c.m > 45; }],
        [function (c) { return c.m !== 0 && c.m !== 30; }, '분침은 오른쪽 반에 있었다', '분침은 왼쪽 반에 있었다', function (c) { return c.m > 0 && c.m < 30; }],
        [function (c) { return c.ha % 180 !== 0; }, '시침은 오른쪽 반에 있었다', '시침은 왼쪽 반에 있었다', function (c) { return c.ha > 0 && c.ha < 180; }],
        [function (c) { return c.ha % 180 !== 0 && c.m % 30 !== 0; }, '두 바늘은 같은 쪽에 있었다', '두 바늘은 서로 반대쪽에 있었다', function (c) { return (c.ha < 180) === (c.ma < 180); }],
        [function (c) { var dd = Math.abs(c.ha - c.ma) % 360; dd = Math.min(dd, 360 - dd); return dd !== 90; }, '두 바늘 사이가 직각보다 넓게 벌어져 있었다', '두 바늘 사이가 직각보다 좁았다', function (c) { var dd = Math.abs(c.ha - c.ma) % 360; dd = Math.min(dd, 360 - dd); return dd > 90; }],
        [function () { return true; }, '시는 짝수였다', '시는 홀수였다', function (c) { return c.h % 2 === 0; }],
        [function () { return true; }, '분은 15분 단위로 딱 떨어졌다', '분은 15분 단위로 떨어지지 않았다', function (c) { return c.m % 15 === 0; }],
        [function (c) { return c.m !== 30; }, '아직 30분이 안 됐다', '30분이 넘어 있었다', function (c) { return c.m < 30; }],
        [function (c) { return c.h !== a0 && c.h !== b0; }, '시침은 ' + a0 + '시와 ' + b0 + '시 사이에 있었다', '시침은 ' + a0 + '시와 ' + b0 + '시 사이가 아니었다', function (c) { return c.h > a0 && c.h < b0; }]
      ];
      var cands = []; for (var t = 0; t < 144; t++) cands.push(t);
      var clues = [], used = {}, tries = 0;
      while (cands.length > 1 && tries++ < 80 && clues.length < 6) {
        var k = ri(r, P.length); if (used[k] || !P[k][0](c0)) continue;
        var truth = P[k][3](c0), next = cands.filter(function (t) { var c = clockOf(t); return P[k][0](c) && P[k][3](c) === truth; });
        if (next.length < cands.length && next.length > 0) { used[k] = 1; clues.push({ text: truth ? P[k][1] : P[k][2] }); cands = next; }
      }
      if (cands.length === 1 && clues.length >= 4 && clues.length <= 6) return { type: 'clock', h: c0.h, m: c0.m, answer: c0.h + ':' + c0.m, clues: clues, left: 1 };
    }
    return null;
  }

  // ── 6. 영수증 순서: 다섯 곳을 들른 순서 ──
  var SHOPS = ['편의점', '빨래방', '사진관', '우체국', '약국', '빵집', '꽃집', '철물점'];
  function makeOrder(day) {
    var ALL = cached('ord5', function () { return perms([0, 1, 2, 3, 4], 5); });
    for (var att = 0; att < 400; att++) {
      var r = rng(hash('mihaeje-order|' + day + '|' + att)), shops = shuffle(r, SHOPS).slice(0, 5), sec = shuffle(r, [0, 1, 2, 3, 4]); // sec[k] = k번째로 들른 가게
      function pos(o, x) { return o.indexOf(x); }
      var cands = ALL, clues = [], tries = 0, direct = 0;
      while (cands.length > 1 && tries++ < 200 && clues.length < 6) {
        var a = ri(r, 5), b = ri(r, 5), kind = ri(r, 5), cl = null;
        if (a === b && kind !== 2 && kind !== 4) continue;
        var pa = pos(sec, a), pb = pos(sec, b);
        if (kind === 0) cl = pa < pb ? { t: shops[a] + ' 영수증이 ' + shops[b] + ' 영수증보다 먼저 찍혔다', f: function (o) { return pos(o, a) < pos(o, b); } } : null;
        else if (kind === 1) cl = pb === pa + 1 ? { t: shops[a] + '에서 나와 바로 ' + shops[b] + '에 들어갔다', f: function (o) { return pos(o, b) === pos(o, a) + 1; } } : null;
        else if (kind === 2) cl = pa !== 0 && pa !== 4 ? { t: shops[a] + '은 처음도 마지막도 아니었다', f: function (o) { var q = pos(o, a); return q !== 0 && q !== 4; } } : null;
        else if (kind === 3) cl = Math.abs(pa - pb) === 2 ? { t: shops[a] + '과 ' + shops[b] + ' 사이에 딱 한 곳을 들렀다', f: function (o) { return Math.abs(pos(o, a) - pos(o, b)) === 2; } } : null;
        else if (direct < 1) cl = { t: shops[a] + '은 ' + ['첫', '두', '세', '네', '다섯'][pa] + ' 번째였다', f: function (o) { return pos(o, a) === pa; } };
        if (!cl) continue;
        var next = cands.filter(cl.f);
        if (next.length < cands.length && next.length > 0) { if (kind === 4) direct++; clues.push({ text: cl.t }); cands = next; }
      }
      if (cands.length === 1 && clues.length >= 4 && clues.length <= 6) return { type: 'order', shops: shops, order: sec, answer: sec.join(''), clues: clues, left: 1 };
    }
    return null;
  }

  // ── 7. 차단기: 스위치마다 바뀌는 층이 정해져 있다, 전부 켜지게 ──
  function makeSwitch(day) {
    var N = 5;
    for (var att = 0; att < 600; att++) {
      var r = rng(hash('mihaeje-switch|' + day + '|' + att)), M = [];
      for (var s2 = 0; s2 < N; s2++) { var k = 2 + ri(r, 2), fl = shuffle(r, [0, 1, 2, 3, 4]).slice(0, k).sort(); M.push(fl); }
      var start = []; for (var f = 0; f < N; f++) start.push(ri(r, 2));
      if (start.every(function (x) { return x; })) continue;
      var sols = [];
      for (var mask = 0; mask < 32; mask++) {
        var st = start.slice();
        for (var j = 0; j < N; j++) if (mask >> j & 1) M[j].forEach(function (x) { st[x] ^= 1; });
        if (st.every(function (x) { return x; })) sols.push(mask);
      }
      if (sols.length !== 1) continue;
      var bits = 0; for (var j2 = 0; j2 < N; j2++) bits += sols[0] >> j2 & 1;
      if (bits < 2 || bits > 3) continue;
      var ans = ''; for (var j3 = 0; j3 < N; j3++) ans += sols[0] >> j3 & 1;
      return { type: 'switch', wires: M, start: start, answer: ans, left: 1 };
    }
    return null;
  }
  function switchResult(p, ups) { var st = p.start.slice(); for (var j = 0; j < ups.length; j++) if (ups[j]) p.wires[j].forEach(function (x) { st[x] ^= 1; }); return st; }

  // ════ 방탈출 장치 (2026-12 셋째판) — 날마다 숫자·배치가 새로 정해진다 ════
  // 일곱 칸 숫자(세그먼트): a 위 b 오른위 c 오른아래 d 아래 e 왼아래 f 왼위 g 가운데
  var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function digits(r, n, noZeroFirst) { var o = []; for (var i = 0; i < n; i++) o.push(i === 0 && noZeroFirst ? 1 + ri(r, 9) : ri(r, 10)); return o; }

  // 월: 투명 필름 두 장 — 한 장은 뒤집어 겹쳐야 숫자가 된다
  function makeFilm(day) {
    var r = rng(hash('mihaeje-film|' + day)), ds = digits(r, 4);
    var A = [], B = [];
    ds.forEach(function (dg, k) {
      var segs = SEG[dg].split(''), a = [], b = [];
      segs.forEach(function (sg) { (r() < 0.5 ? a : b).push(sg); });
      if (!a.length) a.push(b.pop()); if (!b.length) b.push(a.pop());
      // 각 장만 보면 다른 숫자처럼 보이게 하려고 반대 장에 없는 가짜 획은 넣지 않는다 (겹쳤을 때 정확히 그 숫자)
      A.push(a); B.push(b);
    });
    return { type: 'film', L: 4, secret: ds, A: A, B: B };
  }

  // 화: 자외선 손전등 — 벽에 숨은 숫자 넷, 기호 순서대로
  var MARKS = ['☾', '★', '☀', '♣', '♥', '◆'];
  function makeUV(day) {
    var r = rng(hash('mihaeje-uv|' + day)), ds = digits(r, 4), sym = shuffle(r, MARKS).slice(0, 4);
    var spots = [], tries = 0;
    while (spots.length < 7 && tries++ < 400) {
      var x = 0.1 + r() * 0.8, y = 0.12 + r() * 0.74;
      if (x > 0.58 && y < 0.36) continue; // 쪽지 붙은 자리
      if (spots.some(function (q) { return Math.hypot(q.x - x, (q.y - y) * 1.3) < 0.2; })) continue;
      spots.push({ x: x, y: y, rot: -18 + r() * 36 });
    }
    var hidden = ds.map(function (dg, k) { var sp = spots[k]; return { x: sp.x, y: sp.y, rot: sp.rot, d: dg, s: sym[k] }; });
    var decoys = spots.slice(4).map(function (sp, k) { return { x: sp.x, y: sp.y, rot: sp.rot, kind: ['hand', 'arrow', 'smudge'][k % 3] }; });
    var order = shuffle(r, [0, 1, 2, 3]);
    return { type: 'uv', L: 4, secret: order.map(function (k) { return ds[k]; }), hidden: hidden, decoys: decoys, noteOrder: order.map(function (k) { return sym[k]; }) };
  }

  // 수: 깜빡이는 전등 — 모스 부호 숫자, 벽 표는 반쯤 찢겨 있다
  var MORSE = { 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', 0: '-----' };
  function makeMorse(day) {
    var r = rng(hash('mihaeje-morse|' + day)), ds = digits(r, 4);
    // 표에 남은 숫자: 넷 (답 숫자 중 적어도 둘은 표에서 빠지게 해서 규칙을 추리하게)
    var all = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), missing = {}, shown = [];
    ds.slice(0, 2).forEach(function (x) { missing[x] = 1; });
    all.forEach(function (x) { if (!missing[x] && shown.length < 4) shown.push(x); });
    shown.sort(function (a, b) { return (a || 10) - (b || 10); });
    return { type: 'morse', L: 4, secret: ds, code: ds.map(function (x) { return MORSE[x]; }), chart: shown.map(function (x) { return [x, MORSE[x]]; }) };
  }

  // 목: 선반 물건 세기 — 자물쇠 칸마다 '빨간 컵' 같은 셀 물건
  var OBJ = ['cup', 'book', 'bottle', 'candle'], OBJ_KO = { cup: '컵', book: '책', bottle: '병', candle: '초' };
  var COL = [['red', '빨간', '#b5372c'], ['blue', '파란', '#2f5d8a'], ['yellow', '노란', '#d9a930']];
  function makeShelf(day) {
    for (var att = 0; att < 50; att++) {
      var r = rng(hash('mihaeje-shelf|' + day + '|' + att)), items = [];
      var asks = shuffle(r, OBJ).slice(0, 3).map(function (o, k) { return { obj: o, col: COL[k] }; });
      asks = shuffle(r, asks);
      var ans = asks.map(function () { return 2 + ri(r, 5); });
      asks.forEach(function (a, k) { for (var n = 0; n < ans[k]; n++) items.push({ obj: a.obj, col: a.col[0] }); });
      // 헷갈리게: 같은 물건 다른 색, 같은 색 다른 물건
      var extra = 7 + ri(r, 5);
      for (var e = 0; e < extra; e++) {
        var o = OBJ[ri(r, 4)], c = COL[ri(r, 3)][0];
        if (asks.some(function (a) { return a.obj === o && a.col[0] === c; })) continue;
        items.push({ obj: o, col: c });
      }
      if (items.length > 26) continue;
      // 선반 네 칸에 흩어 놓기
      items = shuffle(r, items);
      var rows = [[], [], [], []]; items.forEach(function (it, k) { rows[k % 4].push(it); });
      if (rows.some(function (rw) { return rw.length > 7; })) continue;
      return { type: 'shelf', L: 3, secret: ans, rows: rows.map(function (rw) { return shuffle(r, rw); }), asks: asks.map(function (a) { return { obj: a.obj, col: a.col[0], hex: a.col[2], label: a.col[1] + ' ' + OBJ_KO[a.obj] }; }) };
    }
    return null;
  }

  // 금: 연필 탁본 — 눌린 화살표를 키패드 위에서 따라간다
  var PAD = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [null, 0, null]];
  function padPos(dg) { for (var y = 0; y < 4; y++) for (var x = 0; x < 3; x++) if (PAD[y][x] === dg) return [x, y]; }
  function makeRub(day) {
    var r = rng(hash('mihaeje-rub|' + day)), DIR = [[0, -1, '↑'], [1, 0, '→'], [0, 1, '↓'], [-1, 0, '←']];
    for (var att = 0; att < 200; att++) {
      var start = 1 + ri(r, 9), p0 = padPos(start), x = p0[0], y = p0[1], arrows = [], out = [], last = -1;
      while (out.length < 4) {
        var opts = DIR.filter(function (dd, k) { var nx = x + dd[0], ny = y + dd[1]; return k !== (last + 2) % 4 && ny >= 0 && ny < 4 && nx >= 0 && nx < 3 && PAD[ny][nx] !== null; });
        if (!opts.length) break;
        var dd2 = opts[ri(r, opts.length)]; last = DIR.indexOf(dd2); x += dd2[0]; y += dd2[1]; arrows.push(dd2[2]); out.push(PAD[y][x]);
      }
      if (out.length === 4) return { type: 'rub', L: 4, secret: out, start: start, arrows: arrows };
    }
    return null;
  }

  // 토: 찢어진 사진 — 맞추면 거울에 비친 시계, 진짜 시각은 좌우 반대
  function makeMirror(day) {
    for (var att = 0; att < 50; att++) {
      var r = rng(hash('mihaeje-mirror|' + day + '|' + att)), T = ri(r, 144), c = clockOf(T);
      var mm = (60 - c.m) % 60, mh = (12 - (c.h % 12) - (c.m ? 1 : 0) + 12) % 12; mh = mh === 0 ? 12 : mh; // 거울 속 바늘이 가리키는 모양
      if (mh === c.h && mm === c.m) continue;
      var rot = []; for (var k = 0; k < 9; k++) rot.push(ri(r, 4));
      if (rot.filter(function (x) { return x; }).length < 6) continue;
      return { type: 'mirror', h: c.h, m: c.m, answer: c.h + ':' + c.m, shownH: mh, shownM: mm, rot: rot };
    }
    return null;
  }

  // 일: 금고에 귀 대기 — 오른쪽·왼쪽·오른쪽, 맞는 눈금에서만 딸깍이 크다
  function makeSafe(day) {
    var r = rng(hash('mihaeje-safe|' + day)), a = 5 + ri(r, 30), b, c;
    do { b = 2 + ri(r, 36); } while (Math.abs(b - a) < 6);
    do { c = 2 + ri(r, 36); } while (Math.abs(c - b) < 6 || Math.abs(c - a) < 4);
    return { type: 'safe', combo: [a, b, c], answer: a + '-' + b + '-' + c };
  }

  var KINDS = {
    film: { name: '투명 필름', short: '필름 두 장을 겹쳐 숫자 찾기' },
    uv: { name: '자외선 손전등', short: '손전등으로 숨은 숫자 찾기' },
    morse: { name: '깜빡이는 전등', short: '전등의 모스 부호 읽기' },
    shelf: { name: '선반 물건 세기', short: '선반에서 셀 물건 찾기' },
    rub: { name: '연필 탁본', short: '눌린 자국을 문질러 길 찾기' },
    mirror: { name: '찢어진 사진', short: '사진 조각 맞추고 시계 읽기' },
    safe: { name: '금고에 귀 대기', short: '딸깍 소리로 금고 열기' },
    lock: { name: '자물쇠 쪽지', short: '맞힌 숫자만 적힌 쪽지로 번호 맞히기' }
  };
  var TITLE = { film: '현상소 서랍의 필름 두 장', uv: '불 꺼진 관리실 벽', morse: '창고에서 깜빡이는 전등', shelf: '골동품 가게 선반', rub: '책상 위 빈 메모장', mirror: '찢어진 사진 한 장', safe: '사무실 구석 금고', lock: '골목 끝 낡은 우편함' };
  var HOW = {
    film: '한 장을 다른 장 위로 끌어다 겹쳐요 그대로는 안 맞을 수도 있어요',
    uv: '손가락으로 벽을 훑어 손전등을 비춰요 쪽지에 적힌 기호 순서대로',
    morse: '전등이 같은 신호를 되풀이해요 긴 어둠이 오면 처음부터',
    shelf: '자물쇠 칸마다 셀 물건이 그려져 있어요 선반에서 찾아 세요',
    rub: '메모장을 손가락으로 문질러요 드러난 길을 키패드에서 따라가요',
    mirror: '조각을 눌러 돌려서 사진을 맞춰요 맞춘 사진 속 시계가 단서예요',
    safe: '다이얼을 돌리다 딸깍이 크게 울리면 거기서 반대로 돌려요 오른쪽 왼쪽 오른쪽',
    lock: '3자리 번호 같은 숫자는 두 번 쓰지 않아요'
  };
  function make(day) {
    var dow = new Date(day + 'T12:00:00').getDay(), p;
    p = [makeSafe, makeFilm, makeUV, makeMorse, makeShelf, makeRub, makeMirror][dow](day);
    if (!p) p = makeLock(day, 3); // 혹시 못 만들면 자물쇠 쪽지로
    p.day = day; p.kind = KINDS[p.type]; p.title = TITLE[p.type]; p.how = HOW[p.type];
    if (p.secret && !p.answer) p.answer = p.secret.join('');
    p.hint = function () {
      var x = hash(day + 'hint');
      if (p.type === 'film') return '오른쪽 필름은 뒤집어야 맞아요';
      if (p.type === 'uv') return '쪽지 기호 ' + p.noteOrder[0] + ' 옆 숫자가 첫째 자리';
      if (p.type === 'morse') return '모스 숫자는 점과 선 다섯 개 점 개수와 선 개수에 규칙이 있어요 첫 숫자는 ' + p.secret[0];
      if (p.type === 'shelf') return p.asks[0].label + '은 ' + p.secret[0] + '개';
      if (p.type === 'rub') return '출발은 ' + p.start + ' 첫 숫자는 ' + p.secret[0];
      if (p.type === 'mirror') return '거울 속 시계는 ' + p.shownH + '시 ' + p.shownM + '분처럼 보여요 좌우를 뒤집어요';
      if (p.type === 'safe') return '첫 번째 숫자는 ' + p.combo[0];
      var q = x % p.L; return ORD[q] + ' 자리는 ' + p.secret[q];
    };
    p.stamp = p.type === 'mirror' ? p.h + '시 ' + (p.m < 10 ? '0' : '') + p.m + '분' : p.type === 'safe' ? p.combo.join(' ') : p.answer;
    return p;
  }

  root.__daily = { make: make, hash: hash, KINDS: KINDS, SEG: SEG, MORSE: MORSE, PAD: PAD, clockOf: clockOf, _gen: { makeLock: makeLock, makeFilm: makeFilm, makeUV: makeUV, makeMorse: makeMorse, makeShelf: makeShelf, makeRub: makeRub, makeMirror: makeMirror, makeSafe: makeSafe, score: score, perms: perms } };
})(typeof window !== 'undefined' ? window : globalThis);
