// 미해제 앱 — 퍼즐 만들기 (오늘의 자물쇠 + 문제집) · 서버 없이 씨앗 글자로 정해진다
// 장치 8가지: 필름 겹치기 · 손전등 · 깜빡이는 불빛 · 모양 세기 · 문질러 찾기 · 조각 시계 · 금고 다이얼 · 숫자 추리
// 난이도 (방탈출·퍼즐헌트·박스 게임 조사 기준 — 크기가 아니라 '깨달아야 하는 것'으로 가른다)
//   0 초급: 푸는 법을 화면에 보여 주고 장치 하나로 끝
//   1 중급: 설명은 ? 안에, 함정 하나 (뒤집기·가짜 기호·지워진 표)
//   2 고급: 설명 없음 · 깨달음 하나 · 장치 결과가 답이 아니라 다음 단계의 열쇠 · 힌트는 세 단계
//      필름→영어 단어→전화 키패드 글자 / 손전등→제조번호 몇 번째 자리 / 불빛→거꾸로 흐르는 신호, 시험 신호 둘로 규칙 찾기
//      모양→CCTV 두 장면에서 사라진 것만 / 문지르기→지워진 출발 칸, 판 안에 머무는 출발점은 하나 / 시계→같은 길이 바늘
//      금고→방향 표시 없음 / 숫자 추리→꼭 필요한 쪽지만 / 문제집 고급 5문제마다 '마지막 장' (앞 네 답에서 뽑기)
// 오늘의 자물쇠: 주마다 장치 순서를 섞고, 월·화 초급 → 수·목·금 중급 → 토·일 고급 (모두 같은 날 같은 문제)
// 문제집: 난이도마다 30문제, (난이도, 번호)로 정해짐
// 글 규칙: 마침표 없음 · 정답을 화면에 흘리지 않음
(function (root) {
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function ri(r, n) { return Math.floor(r() * n); }
  function shuffle(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = ri(r, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function perms(pool, L) { var out = []; (function rec(cur) { if (cur.length === L) { out.push(cur.slice()); return; } for (var k = 0; k < pool.length; k++) if (cur.indexOf(pool[k]) < 0) { cur.push(pool[k]); rec(cur); cur.pop(); } })([]); return out; }
  var NUM = ['', '하나', '둘', '셋', '넷', '다섯'];
  var ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째'];
  var CACHE = {};
  function cached(k, f) { return CACHE[k] || (CACHE[k] = f()); }
  function dayNum(day) { return Math.round(new Date(day + 'T12:00:00').getTime() / 864e5); }
  function digits(r, n) { var o = []; for (var i = 0; i < n; i++) o.push(ri(r, 10)); return o; }

  // ── 숫자 추리 (맞힌 숫자·자리 개수만 적힌 쪽지) ──
  function score(g, s) { var a = 0, b = 0; for (var i = 0; i < g.length; i++) { if (g[i] === s[i]) a++; else if (s.indexOf(g[i]) >= 0) b++; } return a * 10 + b; }
  function lockText(fb) {
    var a = Math.floor(fb / 10), b = fb % 10, n = a + b;
    if (n === 0) return '맞는 숫자가 하나도 없다';
    if (n === 1) return a ? '숫자 하나가 맞고 자리도 맞다' : '숫자 하나가 맞지만 자리가 틀렸다';
    if (a === n) return '숫자 ' + NUM[n] + '이 맞고 자리도 다 맞다';
    if (a === 0) return '숫자 ' + NUM[n] + '이 맞지만 자리는 다 틀렸다';
    return '숫자 ' + NUM[n] + '이 맞고 그중 ' + NUM[a] + '만 자리가 맞다';
  }
  function makeLock(seed, lv) {
    var L = [4, 4, 5][lv], lo = [4, 5, 4][lv], hi = [6, 6, 7][lv], best = null, ALL = cached('lock' + L, function () { return perms([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], L); });
    for (var att = 0; att < 80; att++) {
      var r = rng(hash('lock|' + seed + '|' + att)), secret = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, L), cands = ALL, clues = [], tries = 0;
      while (cands.length > 1 && tries++ < 500 && clues.length < hi + 2) {
        var g = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, L), fb = score(g, secret);
        if (fb === L * 10) continue;
        if (Math.floor(fb / 10) + fb % 10 === L) continue;
        if (lv >= 1 && fb === 0) continue; // 중급부터: '하나도 없다' 같은 쉬운 단서 없음
        var next = cands.filter(function (c) { return score(g, c) === fb; });
        if (next.length < cands.length && next.length > 0) { clues.push({ g: g, fb: fb, text: lockText(fb) }); cands = next; }
      }
      // 고급: 없어도 답이 하나로 남는 쪽지는 뺀다 — 남은 쪽지는 전부 써야 풀린다
      if (lv === 2 && cands.length === 1) {
        shuffle(r, clues.map(function (_, k) { return k; })).forEach(function (k) {
          var rest = clues.filter(function (c, j) { return j !== k && c; });
          if (clues[k] && ALL.filter(function (c) { return rest.every(function (q) { return score(q.g, c) === q.fb; }); }).length === 1) clues[k] = null;
        });
        clues = clues.filter(Boolean);
      }
      var p = { type: 'lock', L: L, secret: secret, clues: clues };
      if (cands.length === 1 && clues.length >= lo && clues.length <= hi) return p;
      if (cands.length === 1 && (!best || clues.length < best.clues.length)) best = p;
    }
    return best;
  }

  // ── 필름 겹치기: 일곱 칸 숫자를 두 장에 나눠 그린다 ──
  var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  // 고급: 겹치면 숫자가 아니라 영어 단어 — 키패드 글자(2 ABC …)로 바꿔야 번호가 된다
  var SEGL = { A: 'abcefg', B: 'cdefg', C: 'adef', D: 'bcdeg', E: 'adefg', F: 'aefg', G: 'acdef', H: 'bcefg', J: 'bcde', L: 'def', N: 'ceg', O: 'cdeg', P: 'abefg', R: 'eg', S: 'acdfg', T: 'defg', U: 'bcdef', Y: 'bcdfg' };
  var WORDS = ['HOUSE', 'CLOSE', 'BEACH', 'BREAD', 'PLACE', 'SPACE', 'UNCLE', 'LUNCH', 'SALAD', 'SAUCE', 'PEACH', 'SCOPE', 'SLOPE', 'CABLE', 'TABLE', 'OCEAN', 'SOLAR', 'POLAR', 'HOTEL', 'ANGEL', 'PEARL', 'HORSE', 'NURSE', 'PURSE', 'GHOST', 'STONE', 'PHONE', 'SHAPE', 'GRAPE', 'BLADE', 'SUGAR', 'CHEST'];
  var T9 = { A: 2, B: 2, C: 2, D: 3, E: 3, F: 3, G: 4, H: 4, I: 4, J: 5, K: 5, L: 5, M: 6, N: 6, O: 6, P: 7, Q: 7, R: 7, S: 7, T: 8, U: 8, V: 8, W: 9, X: 9, Y: 9, Z: 9 };
  function makeFilm(seed, lv) {
    var L = [4, 5, 5][lv], r = rng(hash('film|' + seed)), ds = digits(r, L), A = [], B = [];
    var word = lv === 2 ? WORDS[ri(r, WORDS.length)] : null;
    (word ? word.split('') : ds).forEach(function (dg) {
      var segs = (word ? SEGL[dg] : SEG[dg]).split(''), a = [], b = [];
      segs.forEach(function (sg) { (r() < 0.5 ? a : b).push(sg); });
      if (!a.length) a.push(b.pop()); if (!b.length) b.push(a.pop());
      A.push(a); B.push(b);
    });
    // 고급: 위 필름 맨 앞에 가짜 칸 하나 — 한 칸 밀어서 겹쳐야 맞는다
    var shift = lv === 2 ? 1 : 0;
    if (shift) B.unshift(shuffle(r, 'abcdefg'.split('')).slice(0, 2 + ri(r, 3)));
    // 초급: 좌우로 뒤집기 · 중급·고급: 좌우와 위아래를 다 뒤집기
    if (word) ds = word.split('').map(function (c) { return T9[c]; });
    return { type: 'film', L: L, secret: ds, A: A, B: B, flip: ['x', 'xy', 'xy'][lv], shift: shift, word: word };
  }

  // ── 손전등: 어두운 판에 숨은 숫자, 기호 순서대로 ──
  var MARKS = ['☾', '★', '☀', '♣', '♥', '◆'];
  function makeUV(seed, lv) {
    var L = [4, 5, 5][lv], nDec = [2, 4, 3][lv], nFake = lv === 2 ? 1 : 0, r = rng(hash('uv|' + seed)), ds = digits(r, L), allSym = shuffle(r, MARKS), sym = allSym.slice(0, L);
    var spots = [], tries = 0;
    while (spots.length < L + nDec + nFake && tries++ < 1200) {
      var x = 0.12 + r() * 0.76, y = 0.12 + r() * 0.76;
      if (lv === 2 && x < 0.62 && y < 0.24) continue; // 제조번호 스티커 자리는 비워 둔다
      if (spots.some(function (q) { return Math.hypot(q.x - x, (q.y - y) * 1.15) < (L + nDec + nFake > 7 ? 0.18 : 0.22); })) continue;
      spots.push({ x: x, y: y, rot: -22 + r() * 44 });
    }
    var hidden = ds.map(function (dg, k) { var sp = spots[k]; return { x: sp.x, y: sp.y, rot: sp.rot, d: dg, s: sym[k] }; });
    // 고급: 순서에 없는 기호가 붙은 가짜 숫자
    for (var f = 0; f < nFake; f++) { var sp2 = spots[L + nDec + f]; hidden.push({ x: sp2.x, y: sp2.y, rot: sp2.rot, d: ri(r, 10), s: allSym[L + f], fake: true }); }
    var decoys = spots.slice(L, L + nDec).map(function (sp, k) { return { x: sp.x, y: sp.y, rot: sp.rot, kind: ['arrow', 'smudge', 'ring', 'cross'][k % 4] }; });
    var order = shuffle(r, ds.map(function (_, k) { return k; }));
    var p = { type: 'uv', L: L, secret: order.map(function (k) { return ds[k]; }), hidden: hidden, decoys: decoys, noteOrder: order.map(function (k) { return sym[k]; }), radius: [84, 68, 58][lv] };
    // 고급: 비친 숫자는 답이 아니라 판 위 제조번호의 몇 번째 자리 — 서로 다른 1~9
    if (lv === 2) {
      var strip = digits(r, 9), pos = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, L);
      hidden.forEach(function (q, k) { if (!q.fake) q.d = pos[k]; else q.d = 1 + ri(r, 9); });
      p.strip = strip;
      p.idx = order.map(function (k) { return pos[k]; });
      p.secret = p.idx.map(function (i) { return strip[i - 1]; });
      if (p.secret.join('') === p.idx.join('')) return null;
    }
    return p;
  }

  // ── 깜빡이는 불빛: 모스 부호 숫자, 표는 일부만 ──
  var MORSE = { 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', 0: '-----' };
  function rev(s) { return s.split('').reverse().join(''); }
  function makeMorse(seed, lv) {
    var L = [4, 5, 5][lv], r = rng(hash('morse|' + seed)), ds = digits(r, L), miss = {};
    // 고급: 표가 없다 — 시험 신호 둘(1~4 하나, 6~9 하나)만 붙어 있고, 신호는 거꾸로 흘러간다 (규칙을 둘에서 알아내기)
    if (lv === 2) {
      var sa = 1 + ri(r, 4), sb = 6 + ri(r, 4);
      return { type: 'morse', L: L, secret: ds, code: ds.map(function (x) { return rev(MORSE[x]); }), chart: [[sa, rev(MORSE[sa])], [sb, rev(MORSE[sb])]], unit: 200, test: true };
    }
    ds.forEach(function (x, i) { if (lv >= 1 || i < 2) miss[x] = 1; });
    // 초급은 표 전부 · 중급은 답에 없는 숫자 셋만 (나머지는 규칙으로)
    var shown = lv === 0 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 0] : shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).filter(function (x) { return !miss[x]; }).slice(0, 3);
    shown.sort(function (a, b) { return (a || 10) - (b || 10); });
    return { type: 'morse', L: L, secret: ds, code: ds.map(function (x) { return MORSE[x]; }), chart: shown.map(function (x) { return [x, MORSE[x]]; }), unit: [270, 230, 190][lv] };
  }

  // ── 모양 세기: 흩어진 모양 중 칸마다 정해진 것만 센다 ──
  var SHAPES = ['circle', 'tri', 'square', 'star'], SHAPE_KO = { circle: '동그라미', tri: '세모', square: '네모', star: '별' };
  var COLORS = [['red', '빨간', '#d93a2b'], ['blue', '파란', '#2f6fd0'], ['yellow', '노란', '#e7b622'], ['green', '초록', '#2e9a5e']];
  // 고급: CCTV 두 장면 — 앞 장면에 있다가 뒤 장면에서 사라진 것만 색마다 센다 (자리만 옮긴 것은 그대로 있는 것)
  function placeItems(r, items, lv, avoid) {
    var pos = [], all = (avoid || []).slice();
    for (var j = 0; j < items.length; j++) {
      var t = 0, x, y, sz = 0.06 + r() * 0.022;
      do { x = 0.07 + r() * 0.86; y = 0.07 + r() * 0.86; t++; } while (t < 300 && all.some(function (q) { return Math.hypot(q.x - x, q.y - y) < (q.sz + sz) * 0.95; }));
      if (t >= 300) return null;
      var it = { x: x, y: y, sz: sz, rot: items[j][0] === 'square' ? ri(r, 30) - 15 : ri(r, 360), shape: items[j][0], col: items[j][1][0], hex: items[j][1][2] };
      pos.push(it); all.push(it);
    }
    return pos;
  }
  function makeCctv(seed) {
    for (var att = 0; att < 200; att++) {
      var r = rng(hash('cctv|' + seed + '|' + att)), cols = COLORS.slice(0, 4), gone = cols.map(function () { return ri(r, 4); });
      var sum = gone.reduce(function (a, b) { return a + b; }, 0), zeros = gone.filter(function (g) { return !g; }).length;
      if (sum < 5 || sum > 8 || zeros > 1) continue;
      var items = [];
      cols.forEach(function (c, ci) { var n = gone[ci] + 4 + ri(r, 3); for (var i = 0; i < n; i++) items.push([SHAPES[ri(r, 4)], c]); });
      items = shuffle(r, items);
      var A = placeItems(r, items, 2); if (!A) continue;
      // 사라질 것 고르기 (색마다 gone 개) · 남은 것 중 셋은 자리만 옮긴다
      var idxByCol = cols.map(function (c) { return A.map(function (it, k) { return it.col === c[0] ? k : -1; }).filter(function (k) { return k >= 0; }); });
      var goneSet = {};
      cols.forEach(function (c, ci) { shuffle(r, idxByCol[ci]).slice(0, gone[ci]).forEach(function (k) { goneSet[k] = 1; }); });
      var stay = A.map(function (it, k) { return goneSet[k] ? null : it; }).filter(Boolean);
      var movers = shuffle(r, stay.map(function (_, k) { return k; })).slice(0, 0), others = stay.filter(function (_, k) { return movers.indexOf(k) < 0; });
      var moved = movers.length ? placeItems(r, movers.map(function (k) { return [stay[k].shape, cols.filter(function (c) { return c[0] === stay[k].col; })[0]]; }), 2, A) : [];
      if (!moved) continue;
      var Bf = others.concat(moved.map(function (m, j) { m.sz = stay[movers[j]].sz; m.rot = stay[movers[j]].rot; return m; }));
      return { type: 'count', cctv: true, L: 4, secret: gone, items: A, items2: shuffle(r, Bf), asks: cols.map(function (c) { return { kind: 'gone', col: c[0], hex: c[2], label: c[1] + ' 것 중 사라진 것' }; }), t1: '22:10', t2: '22:40' };
    }
    return null;
  }
  function makeCount(seed, lv) {
    if (lv === 2) return makeCctv(seed);
    var nCol = [3, 4, 4][lv], total = [20, 28, 30][lv];
    for (var att = 0; att < 120; att++) {
      var r = rng(hash('count|' + seed + '|' + att)), cols = COLORS.slice(0, nCol), pairs = [];
      SHAPES.forEach(function (s2) { cols.forEach(function (c) { pairs.push([s2, c]); }); });
      var items = []; for (var i = 0; i < total; i++) items.push(pairs[ri(r, pairs.length)]);
      // 묻는 칸: 초급 '빨간 세모' 셋 · 중급 넷 · 고급 '빨간 세모' 둘 + '세모 전부' + '빨간 것 전부'
      var asks = [];
      var pq = shuffle(r, pairs).slice(0, lv === 0 ? 3 : 2);
      pq.forEach(function (pr) { asks.push({ kind: 'pair', shape: pr[0], col: pr[1][0], hex: pr[1][2], label: pr[1][1] + ' ' + SHAPE_KO[pr[0]] }); });
      if (lv >= 1) {
        var sh = SHAPES[ri(r, 4)], cc = cols[ri(r, cols.length)];
        asks.push({ kind: 'shape', shape: sh, label: SHAPE_KO[sh] + ' 전부' });
        asks.push({ kind: 'color', col: cc[0], hex: cc[2], label: cc[1] + ' 것 전부' });
        asks = shuffle(r, asks);
      }
      var ans = asks.map(function (a) { return items.filter(function (it) { return a.kind === 'pair' ? it[0] === a.shape && it[1][0] === a.col : a.kind === 'shape' ? it[0] === a.shape : it[1][0] === a.col; }).length; });
      if (ans.some(function (n) { return n < 1 || n > 9; })) continue;
      var pos = [], ok = true;
      for (var j = 0; j < items.length && ok; j++) {
        var t = 0, x, y, sz = (lv >= 1 ? 0.058 : 0.066) + r() * 0.025;
        do { x = 0.07 + r() * 0.86; y = 0.07 + r() * 0.86; t++; } while (t < 300 && pos.some(function (q) { return Math.hypot(q.x - x, q.y - y) < (q.sz + sz) * 0.95; }));
        if (t >= 300) ok = false; else pos.push({ x: x, y: y, sz: sz, rot: items[j][0] === 'square' ? ri(r, 30) - 15 : ri(r, 360), shape: items[j][0], col: items[j][1][0], hex: items[j][1][2] });
      }
      if (!ok) continue;
      return { type: 'count', L: asks.length, secret: ans, items: pos, asks: asks };
    }
    return null;
  }

  // ── 문질러 찾기: 회색 판을 문지르면 화살표가 드러나고, 키패드 위에서 따라간다 ──
  var PAD = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [null, 0, null]];
  function padPos(dg) { for (var y = 0; y < 4; y++) for (var x = 0; x < 3; x++) if (PAD[y][x] === dg) return [x, y]; }
  var STEP = { '↑': [0, -1], '→': [1, 0], '↓': [0, 1], '←': [-1, 0] };
  function walk(s, arrows) {
    var p = padPos(s), x = p[0], y = p[1], out = [];
    for (var i = 0; i < arrows.length; i++) {
      var dd = STEP[arrows[i].charAt(0)], st = arrows[i].length > 1 ? 2 : 1;
      x += dd[0] * st; y += dd[1] * st;
      if (y < 0 || y > 3 || x < 0 || x > 2 || PAD[y][x] === null) return null;
      out.push(PAD[y][x]);
    }
    return out;
  }
  function makeRub(seed, lv) {
    var n = [4, 6, 6][lv], r = rng(hash('rub|' + seed)), DIR = [[0, -1, '↑'], [1, 0, '→'], [0, 1, '↓'], [-1, 0, '←']];
    for (var att = 0; att < 400; att++) {
      var start = 1 + ri(r, 9), p0 = padPos(start), x = p0[0], y = p0[1], arrows = [], out = [], last = -1, dbl = 0;
      while (out.length < n) {
        var opts = [];
        DIR.forEach(function (dd, k) {
          if (k === (last + 2) % 4) return;
          [1, 2].forEach(function (st) { if (st === 2 && lv < 2) return; var nx = x + dd[0] * st, ny = y + dd[1] * st; if (ny >= 0 && ny < 4 && nx >= 0 && nx < 3 && PAD[ny][nx] !== null) opts.push([dd, k, st]); });
        });
        if (!opts.length) break;
        var o = opts[ri(r, opts.length)]; last = o[1]; x += o[0][0] * o[2]; y += o[0][1] * o[2]; if (o[2] === 2) dbl++;
        arrows.push(o[2] === 2 ? o[0][2] + '2' : o[0][2]); out.push(PAD[y][x]);
      }
      if (out.length !== n || (lv === 2 && dbl < 2)) continue;
      // 고급: 출발 칸이 지워져 있다 — 길이 키패드 밖으로 나가지 않는 출발점이 하나뿐이어야 한다
      if (lv === 2) {
        var ok = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(function (s) { return walk(s, arrows) !== null; });
        if (ok.length !== 1 || ok[0] !== start) continue;
      }
      return { type: 'rub', L: n, secret: out, start: start, arrows: arrows, hideStart: lv === 2 };
    }
    return null;
  }

  // ── 조각 시계: 조각을 돌려 맞추면 시계, 중급부터는 거울에 비친 시계 ──
  function clockOf(t) { var h = Math.floor(t / 12), m = (t % 12) * 5; return { h: h === 0 ? 12 : h, m: m }; }
  function makeMirror(seed, lv) {
    var g = [3, 3, 4][lv];
    for (var att = 0; att < 80; att++) {
      var r = rng(hash('mirror|' + seed + '|' + att)), T = ri(r, 144), fast = 0;
      var c = clockOf(T), dsp = c;
      var mm = (60 - dsp.m) % 60, mh = (12 - (dsp.h % 12) - (dsp.m ? 1 : 0) + 12) % 12; mh = mh === 0 ? 12 : mh;
      if (mh === dsp.h && mm === dsp.m) continue;
      // 고급: 두 바늘 길이가 같다 — 숫자 사이에 걸린 쪽이 시침 (분이 15~45분이라 비껴 있는 게 보인다, 두 바늘은 떨어져 있다)
      if (lv === 2) {
        if (c.m < 15 || c.m > 45) continue;
        var ha = (c.h % 12) * 30 + c.m * 0.5, ma = c.m * 6, gap = Math.abs(ha - ma); gap = Math.min(gap, 360 - gap);
        if (gap < 30) continue;
      }
      var rot = []; for (var k = 0; k < g * g; k++) rot.push(ri(r, 4));
      if (rot.filter(function (x) { return x; }).length < Math.ceil(g * g * 0.6)) continue;
      return { type: 'mirror', g: g, mirrored: lv >= 1, fast: fast, equal: lv === 2, bare: lv === 2, h: c.h, m: c.m, dh: dsp.h, dm: dsp.m, answer: c.h + ':' + c.m, shownH: mh, shownM: mm, rot: rot };
    }
    return null;
  }

  // ── 금고 다이얼: 맞는 눈금에서만 딸깍이 크다, 오른쪽·왼쪽을 번갈아 ──
  function makeSafe(seed, lv) {
    var n = [3, 4, 4][lv], r = rng(hash('safe|' + seed)), combo = [];
    // 숫자끼리 다이얼에서 5칸 이상 떨어지게 (같은 숫자 두 번 없음)
    function cd(a2, b2) { var d2 = Math.abs(a2 - b2); return Math.min(d2, 40 - d2); }
    while (combo.length < n) { var x = 2 + ri(r, 36); if (combo.every(function (c) { return cd(c, x) >= 5; })) combo.push(x); }
    // 고급: 방향 표시가 없다 (오른쪽부터 번갈아 — 스스로 알아내기) + 근처 눈금 가짜 딸깍
    var worn = null;
    if (lv === 2) { var extra; do { extra = 2 + ri(r, 36); } while (combo.some(function (c) { return cd(c, extra) < 3; })); worn = shuffle(r, combo.concat([extra])); }
    return { type: 'safe', combo: combo, answer: combo.join('-'), noisy: lv === 2, blind: lv === 2, worn: worn };
  }

  var KINDS = {
    film: { name: '필름 겹치기', short: '두 장을 겹쳐 읽기' },
    uv: { name: '손전등', short: '어둠 속 숨은 숫자 찾기' },
    morse: { name: '깜빡이는 불빛', short: '불빛 신호를 숫자로' },
    count: { name: '모양 세기', short: '정해진 것만 세기' },
    rub: { name: '문질러 찾기', short: '드러난 길을 키패드에서' },
    mirror: { name: '조각 시계', short: '조각 맞추고 시각 읽기' },
    safe: { name: '금고 다이얼', short: '딸깍 소리로 숫자 찾기' },
    lock: { name: '숫자 추리', short: '맞힌 개수만 적힌 쪽지' },
    meta: { name: '마지막 장', short: '앞 네 문제의 조각 모으기' }
  };
  var TYPES = ['film', 'uv', 'morse', 'count', 'rub', 'mirror', 'safe', 'lock'];
  var GEN = { film: makeFilm, uv: makeUV, morse: makeMorse, count: makeCount, rub: makeRub, mirror: makeMirror, safe: makeSafe, lock: makeLock };
  var LEVELS = ['초급', '중급', '고급'];
  // 하는 법: 초급은 화면에 바로 · 중급은 ? 버튼 안에 · 고급은 없음 (힌트를 한 단계씩)
  // 숫자 뒤 '이에요/예요' (2·4·5·9 는 받침 없음)
  function jong(w) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; }
  function ye(v) { var d2 = String(v).slice(-1); return v + ('2459'.indexOf(d2) >= 0 ? '예요' : '이에요'); }
  function how(p) {
    if (p.lv === 2) return '';
    return {
      film: p.flip === 'x' ? '아래 필름을 끌어다 위 필름에 겹쳐요. 좌우로 뒤집어야 맞아요.' : '아래 필름을 끌어다 위 필름에 겹쳐요. 그대로는 안 맞아요.',
      uv: '판을 손가락으로 훑으면 불빛이 비쳐요. 위에 적힌 기호 순서대로 숫자를 눌러요.',
      morse: '불빛이 같은 신호를 되풀이해요. 긴 어둠 다음이 처음이에요.' + (p.lv === 0 ? ' 옆 표와 맞춰 읽어요.' : ''),
      count: p.lv === 0 ? '칸마다 그려진 모양과 색이 같은 것만 세요.' : '칸에 그려진 것만 세요. 테두리만 있는 모양은 색 상관없이 그 모양 전부, 별표 동그라미는 모양 상관없이 그 색 전부예요.',
      rub: '판을 손가락으로 문질러요. 드러난 화살표를 키패드 위에서 따라가요.',
      mirror: p.mirrored ? '조각을 눌러 돌려서 맞춰요. 거울에 비친 시계라 바늘은 숫자를 기준으로 읽어요.' : '조각을 눌러 돌려서 맞춘 뒤 그 시각을 맞춰요.',
      safe: '다이얼을 오른쪽으로 돌리다 딸깍이 크게 울리면 반대로 돌려요. 이렇게 번갈아요.',
      lock: '쪽지는 맞힌 숫자와 자리 개수만 알려 줘요. 같은 숫자는 두 번 쓰지 않아요.'
    }[p.type];
  }
  function hints(p, x) {
    var q = x % p.L, lv = p.lv;
    if (p.type === 'meta') return ['조각 밑 점의 개수를 세어 보세요.', '점 개수는 그 조각 번호의 몇 번째 숫자인지 알려 줘요.', '첫 숫자는 ' + ye(p.secret[0]) + '.'];
    if (p.type === 'film') {
      if (p.word) return ['두 장을 겹쳐야 하나가 돼요. 뒤집어 보세요.', '겹치면 영어 단어가 나와요. 키패드 버튼에 작게 적힌 글자를 보세요.', '단어는 ' + p.word + '예요.'];
      return ['한 장에는 숫자가 반쪽씩만 있어요. 두 장의 선이 이어지는 자리를 찾아보세요.', (p.flip === 'x' ? '좌우로 뒤집어서' : '좌우로도, 위아래로도 뒤집어서') + ' 겹친 다음 왼쪽부터 읽어요.', '첫 숫자는 ' + ye(p.secret[0]) + '.'];
    }
    if (p.type === 'uv') {
      if (p.strip) return ['비친 숫자를 그대로 누르는 게 아니에요.', '비친 숫자는 위 제조번호의 몇 번째 자리인지 알려 줘요.', '기호 ' + p.noteOrder[0] + ' 옆 숫자는 ' + p.idx[0] + '. 제조번호 ' + p.idx[0] + '번째는 ' + ye(p.secret[0]) + '.'];
      return ['기호 ' + p.noteOrder[0] + ' 옆 숫자가 첫째 자리예요.' + (lv ? ' 순서 줄에 없는 기호도 있어요.' : '')];
    }
    if (p.type === 'morse') {
      if (p.test) return ['시험 신호 두 개에서 점과 선을 세어 보세요.', '선으로 시작하면 점의 개수가 숫자예요. 점으로 시작하면 5에 선의 개수를 더해요.', '첫 숫자는 ' + ye(p.secret[0]) + '.'];
      return ['점과 선은 늘 다섯 개예요. 1은 점 하나로, 6은 선 하나로 시작해요. 첫 숫자는 ' + ye(p.secret[0]) + '.'];
    }
    if (p.type === 'count') {
      if (p.cctv) return ['두 시각의 화면을 번갈아 보세요.', '자물쇠 칸의 색은 그 색 중 사라진 개수예요.', p.asks[0].label + (jong(p.asks[0].label) ? '은 ' : '는 ') + p.secret[0] + '개예요.'];
      return [p.asks[0].label + (jong(p.asks[0].label) ? '은 ' : '는 ') + p.secret[0] + '개예요.'];
    }
    if (p.type === 'rub') {
      if (p.hideStart) return ['출발 칸이 지워져 있어요. 아무 데서나 출발하면 길이 키패드 밖으로 나가요.', '화살표를 끝까지 따라가도 키패드 안에 머무는 출발점은 하나뿐이에요.', '출발은 ' + ye(p.start) + '.'];
      return ['출발은 ' + p.start + ', 첫 숫자는 ' + ye(p.secret[0]) + '.' + (lv === 2 ? ' 겹화살표는 두 칸이에요.' : '')];
    }
    if (p.type === 'mirror') {
      if (p.equal) return ['아래 글씨가 뒤집혀 있어요. 거울에 비친 시계예요. 위쪽 굵은 눈금이 12시예요.', '두 바늘 길이가 같아요. 눈금 사이에 비껴 걸린 쪽이 시침이고, 좌우는 거꾸로 읽어요.', '보이는 그대로 읽으면 ' + p.shownH + '시 ' + p.shownM + '분이에요. 이걸 좌우로 뒤집어요.'];
      return [p.mirrored ? '숫자를 기준으로 읽어요. 바늘 방향만 보고 읽은 ' + p.shownH + '시 ' + p.shownM + '분은 거울 속 모양이에요.' : '긴 바늘이 분, 짧은 바늘이 시예요.'];
    }
    if (p.type === 'safe') {
      if (p.blind) return ['손때 묻은 눈금 다섯 곳 중 넷이 비밀번호예요. 딸깍이 크게 울리는 눈금을 찾아요.', '처음엔 오른쪽으로 돌려요. 크게 딸깍하면 왼쪽으로, 또 딸깍하면 다시 오른쪽으로 번갈아요.', '첫 숫자는 ' + ye(p.combo[0]) + '.'];
      return ['첫 번째 숫자는 ' + ye(p.combo[0]) + '.'];
    }
    if (lv === 2) return ['쪽지를 전부 써야 풀려요. 두 쪽지를 나란히 놓고 비교해 보세요.', ORD[q] + ' 자리는 ' + ye(p.secret[q]) + '.'];
    return [ORD[q] + ' 자리는 ' + ye(p.secret[q]) + '.'];
  }
  function finish(p, seed, lv) {
    p.lv = lv; p.level = LEVELS[lv]; p.kind = KINDS[p.type]; p.how = how(p);
    if (p.secret && !p.answer) p.answer = p.secret.join('');
    p.hints = hints(p, hash(seed + 'hint'));
    p.hint = function (k) { return p.hints[Math.min(k || 0, p.hints.length - 1)]; };
    p.stamp = p.type === 'mirror' ? p.h + '시 ' + (p.m < 10 ? '0' : '') + p.m + '분' : p.type === 'safe' ? p.combo.join('-') : p.word ? p.word + ' ' + p.answer : p.answer;
    p.digits = String(p.answer).replace(/\D/g, '');
    return p;
  }
  function build(type, seed, lv) {
    var p = null;
    for (var k = 0; k < 8 && !p; k++) p = GEN[type](seed + (k ? '#' + k : ''), lv);
    return finish(p || makeLock(seed, lv), seed, lv);
  }

  // 오늘의 자물쇠
  var EPOCH = dayNum('2026-12-01'), EPOCH_DOW = (new Date('2026-12-01T12:00:00').getDay() + 6) % 7;
  function make(day) {
    var dn = dayNum(day), dow = (new Date(day + 'T12:00:00').getDay() + 6) % 7; // 월 0 … 일 6
    var week = Math.floor((dn - EPOCH + EPOCH_DOW) / 7);
    var order = shuffle(rng(hash('daily-week|' + week)), TYPES).slice(0, 7);
    var lv = dow < 2 ? 0 : dow < 5 ? 1 : 2;
    var p = build(order[dow], 'daily|' + day, lv);
    p.day = day; p.no = dn - EPOCH + 1; p.mode = 'daily';
    return p;
  }
  // 문제집 — 고급은 다섯 문제마다 '마지막 장': 앞 네 문제의 답(조각)을 모아 푼다
  var BOOK_N = 30, FRAG = ['◆', '★', '☾', '♣'];
  function isMeta(lv, idx) { return lv === 2 && idx % 5 === 4; }
  function makeMeta(idx) {
    var parts = [0, 1, 2, 3].map(function (k) { return book(2, idx - 4 + k); });
    var r = rng(hash('meta|' + idx)), order = shuffle(r, [0, 1, 2, 3]), picks = [];
    order.forEach(function (k) { var ds = parts[k].digits; picks.push({ k: k, sym: FRAG[k], n: 1 + ri(r, Math.min(ds.length, 5)) }); });
    var secret = picks.map(function (pk) { return +parts[pk.k].digits.charAt(pk.n - 1); });
    return { type: 'meta', L: 4, secret: secret, picks: picks, parts: parts.map(function (q, k) { return { sym: FRAG[k], name: q.kind.name, digits: q.digits }; }) };
  }
  function book(lv, idx) {
    var p;
    if (isMeta(lv, idx)) p = finish(makeMeta(idx), 'book|meta|' + idx, lv);
    else {
      var order = shuffle(rng(hash('book-order|' + lv)), TYPES), reg = lv === 2 ? idx - Math.floor((idx + 1) / 5) : idx, type = order[reg % TYPES.length];
      p = build(type, 'book|' + lv + '|' + idx, lv);
      if (lv === 2) p.frag = FRAG[idx % 5];
    }
    p.mode = 'book'; p.idx = idx; p.no = idx + 1;
    return p;
  }

  root.__daily = { make: make, book: book, isMeta: isMeta, FRAG: FRAG, BOOK_N: BOOK_N, T9: T9, LEVELS: LEVELS, hash: hash, KINDS: KINDS, TYPES: TYPES, SEG: SEG, MORSE: MORSE, PAD: PAD, clockOf: clockOf,
    _gen: { build: build, score: score, perms: perms } };
})(typeof window !== 'undefined' ? window : globalThis);
