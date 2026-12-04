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

  // 종류별 장면: [그림(이야기/장면), 제목, 초점 x%, 초점 y%]
  var SCENES = {
    lock: [['letter/sorting', '우체국 반송 보관함', 14, 46], ['garage/shop', '정비소 직원 보관함', 72, 60], ['letter/breakroom', '집배원 휴게실 사물함', 50, 47]],
    symbol: [['garage/office', '정비소 책상 밑 금고', 37, 72], ['apartment/office', '관리실 열쇠함', 50, 22]],
    drawer: [['studio/front', '사진관 필름 서랍장', 10, 40], ['pet-home/clinic', '동물병원 카드 서랍장', 42, 24], ['ohang/inside', '약차집 서랍장', 52, 52]],
    witness: [['apartment/entrance', '미루동 연립 현관', 22, 45], ['apartment/bank', '미루동 연립', 70, 34]]
  };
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
      return { type: 'witness', L: 3, secret: room, people: P.map(function (p, i) { return { room: p.room, role: p.role, say: st[i].t }; }), event: EVENTS[ri(r, EVENTS.length)], left: 1 };
    }
    return null;
  }

  // 요일별 종류
  var KINDS = {
    lock: { name: '자물쇠 쪽지', short: '맞힌 숫자만 적힌 쪽지' },
    symbol: { name: '기호 계산', short: '기호 계산 쪽지' },
    drawer: { name: '서랍장', short: '열쇠가 든 서랍 찾기' },
    witness: { name: '증언', short: '한 사람만 거짓말하는 증언' }
  };
  function make(day) {
    var dow = new Date(day + 'T12:00:00').getDay(), p;
    if (dow === 1) p = makeLock(day, 3);
    else if (dow === 2) p = makeSymbol(day, 3);
    else if (dow === 3) p = makeDrawer(day);
    else if (dow === 4) p = makeWitness(day, 4);
    else if (dow === 5) p = makeLock(day, 4);
    else if (dow === 6) p = makeSymbol(day, 4);
    else p = makeWitness(day, 5);
    if (!p) p = makeLock(day, 3); // 혹시 못 만들면 자물쇠 쪽지로
    // 그림은 그 물건이 실제로 보이는 이야기 장면에서 (앞쪽 장면만 · 끝 장면은 안 씀) — 요일 종류 안에서 날마다 돌아가며
    var list = SCENES[p.type], sc = list[((dayNum(day) % list.length) + list.length) % list.length];
    p.day = day; p.kind = KINDS[p.type];
    p.image = 'assets/v2/' + sc[0] + '-960.webp'; p.fx = sc[2] / 100; p.fy = sc[3] / 100;
    p.title = sc[1];
    p.how = p.type === 'lock' ? p.L + '자리 번호 같은 숫자는 두 번 쓰지 않아요'
      : p.type === 'symbol' ? '기호마다 1부터 9 중 숫자 하나 서로 다른 숫자예요'
      : p.type === 'drawer' ? '열쇠가 든 서랍 번호를 두 자리로 맞춰요 7번이면 07'
      : '한 사람이 한 일이에요 그 사람의 방 번호를 맞춰요';
    p.sheetTitle = p.type === 'lock' ? '자물쇠 옆에 남은 쪽지' : p.type === 'symbol' ? '문에 적힌 계산' : p.type === 'drawer' ? '서랍장 옆에 남은 쪽지' : p.event;
    p.hint = function (pos) {
      if (p.type === 'symbol') return SYM[pos] + '는 ' + p.secret[pos];
      if (p.type === 'drawer') return '서랍 번호 ' + ORD[pos] + ' 자리는 ' + p.secret[pos];
      if (p.type === 'witness') return '방 번호 ' + ORD[pos] + ' 자리는 ' + p.secret[pos];
      return ORD[pos] + ' 자리는 ' + p.secret[pos];
    };
    return p;
  }

  root.__daily = { make: make, hash: hash, KINDS: KINDS, _gen: { makeLock: makeLock, makeSymbol: makeSymbol, makeDrawer: makeDrawer, makeWitness: makeWitness, evalEq: evalEq, score: score, perms: perms } };
})(typeof window !== 'undefined' ? window : globalThis);
