// 미해제 앱 — 퍼즐 만들기 (오늘의 자물쇠 + 문제집) · 서버 없이 씨앗 글자로 정해진다
// 장치 8가지: 필름 겹치기 · 손전등 · 깜빡이는 불빛 · 모양 세기 · 문질러 찾기 · 조각 시계 · 금고 다이얼 · 숫자 추리
// 난이도 0 초급 · 1 중급 · 2 고급 — 장치마다 자리 수·함정·속도가 달라진다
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
    var L = [4, 4, 5][lv], lo = [4, 5, 5][lv], hi = [6, 6, 7][lv], best = null, ALL = cached('lock' + L, function () { return perms([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], L); });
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
      var p = { type: 'lock', L: L, secret: secret, clues: clues };
      if (cands.length === 1 && clues.length >= lo && clues.length <= hi) return p;
      if (cands.length === 1 && (!best || clues.length < best.clues.length)) best = p;
    }
    return best;
  }

  // ── 필름 겹치기: 일곱 칸 숫자를 두 장에 나눠 그린다 ──
  var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function makeFilm(seed, lv) {
    var L = [4, 5, 5][lv], r = rng(hash('film|' + seed)), ds = digits(r, L), A = [], B = [];
    ds.forEach(function (dg) {
      var segs = SEG[dg].split(''), a = [], b = [];
      segs.forEach(function (sg) { (r() < 0.5 ? a : b).push(sg); });
      if (!a.length) a.push(b.pop()); if (!b.length) b.push(a.pop());
      A.push(a); B.push(b);
    });
    // 고급: 위 필름 맨 앞에 가짜 칸 하나 — 한 칸 밀어서 겹쳐야 맞는다
    var shift = lv === 2 ? 1 : 0;
    if (shift) B.unshift(shuffle(r, 'abcdefg'.split('')).slice(0, 2 + ri(r, 3)));
    // 초급: 좌우로 뒤집기 · 중급·고급: 좌우와 위아래를 다 뒤집기
    return { type: 'film', L: L, secret: ds, A: A, B: B, flip: ['x', 'xy', 'xy'][lv], shift: shift };
  }

  // ── 손전등: 어두운 판에 숨은 숫자, 기호 순서대로 ──
  var MARKS = ['☾', '★', '☀', '♣', '♥', '◆'];
  function makeUV(seed, lv) {
    var L = [4, 5, 5][lv], nDec = [2, 4, 3][lv], nFake = lv === 2 ? 1 : 0, r = rng(hash('uv|' + seed)), ds = digits(r, L), allSym = shuffle(r, MARKS), sym = allSym.slice(0, L);
    var spots = [], tries = 0;
    while (spots.length < L + nDec + nFake && tries++ < 1200) {
      var x = 0.12 + r() * 0.76, y = 0.12 + r() * 0.76;
      if (spots.some(function (q) { return Math.hypot(q.x - x, (q.y - y) * 1.15) < (L + nDec + nFake > 7 ? 0.18 : 0.22); })) continue;
      spots.push({ x: x, y: y, rot: -22 + r() * 44 });
    }
    var hidden = ds.map(function (dg, k) { var sp = spots[k]; return { x: sp.x, y: sp.y, rot: sp.rot, d: dg, s: sym[k] }; });
    // 고급: 순서에 없는 기호가 붙은 가짜 숫자
    for (var f = 0; f < nFake; f++) { var sp2 = spots[L + nDec + f]; hidden.push({ x: sp2.x, y: sp2.y, rot: sp2.rot, d: ri(r, 10), s: allSym[L + f], fake: true }); }
    var decoys = spots.slice(L, L + nDec).map(function (sp, k) { return { x: sp.x, y: sp.y, rot: sp.rot, kind: ['arrow', 'smudge', 'ring', 'cross'][k % 4] }; });
    var order = shuffle(r, ds.map(function (_, k) { return k; }));
    return { type: 'uv', L: L, secret: order.map(function (k) { return ds[k]; }), hidden: hidden, decoys: decoys, noteOrder: order.map(function (k) { return sym[k]; }), radius: [84, 68, 58][lv] };
  }

  // ── 깜빡이는 불빛: 모스 부호 숫자, 표는 일부만 ──
  var MORSE = { 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', 0: '-----' };
  function makeMorse(seed, lv) {
    var L = [4, 5, 5][lv], r = rng(hash('morse|' + seed)), ds = digits(r, L), miss = {};
    ds.forEach(function (x, i) { if (lv >= 1 || i < 2) miss[x] = 1; });
    var shown = shuffle(r, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).filter(function (x) { return !miss[x]; }).slice(0, [4, 3, 2][lv]);
    shown.sort(function (a, b) { return (a || 10) - (b || 10); });
    return { type: 'morse', L: L, secret: ds, code: ds.map(function (x) { return MORSE[x]; }), chart: shown.map(function (x) { return [x, MORSE[x]]; }), unit: [270, 230, 190][lv] };
  }

  // ── 모양 세기: 흩어진 모양 중 칸마다 정해진 것만 센다 ──
  var SHAPES = ['circle', 'tri', 'square', 'star'], SHAPE_KO = { circle: '동그라미', tri: '세모', square: '네모', star: '별' };
  var COLORS = [['red', '빨간', '#d93a2b'], ['blue', '파란', '#2f6fd0'], ['yellow', '노란', '#e7b622'], ['green', '초록', '#2e9a5e']];
  function makeCount(seed, lv) {
    var nCol = [3, 4, 4][lv], total = [20, 28, 30][lv];
    for (var att = 0; att < 120; att++) {
      var r = rng(hash('count|' + seed + '|' + att)), cols = COLORS.slice(0, nCol), pairs = [];
      SHAPES.forEach(function (s2) { cols.forEach(function (c) { pairs.push([s2, c]); }); });
      var items = []; for (var i = 0; i < total; i++) items.push(pairs[ri(r, pairs.length)]);
      // 묻는 칸: 초급 '빨간 세모' 셋 · 중급 넷 · 고급 '빨간 세모' 둘 + '세모 전부' + '빨간 것 전부'
      var asks = [];
      var pq = shuffle(r, pairs).slice(0, lv === 0 ? 3 : lv === 1 ? 4 : 2);
      pq.forEach(function (pr) { asks.push({ kind: 'pair', shape: pr[0], col: pr[1][0], hex: pr[1][2], label: pr[1][1] + ' ' + SHAPE_KO[pr[0]] }); });
      if (lv === 2) {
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
        if (t >= 300) ok = false; else pos.push({ x: x, y: y, sz: sz, rot: ri(r, 360), shape: items[j][0], col: items[j][1][0], hex: items[j][1][2] });
      }
      if (!ok) continue;
      return { type: 'count', L: asks.length, secret: ans, items: pos, asks: asks };
    }
    return null;
  }

  // ── 문질러 찾기: 회색 판을 문지르면 화살표가 드러나고, 키패드 위에서 따라간다 ──
  var PAD = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [null, 0, null]];
  function padPos(dg) { for (var y = 0; y < 4; y++) for (var x = 0; x < 3; x++) if (PAD[y][x] === dg) return [x, y]; }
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
      if (out.length === n && (lv < 2 || dbl >= 2)) return { type: 'rub', L: n, secret: out, start: start, arrows: arrows };
    }
    return null;
  }

  // ── 조각 시계: 조각을 돌려 맞추면 시계, 중급부터는 거울에 비친 시계 ──
  function clockOf(t) { var h = Math.floor(t / 12), m = (t % 12) * 5; return { h: h === 0 ? 12 : h, m: m }; }
  function makeMirror(seed, lv) {
    var g = [3, 4, 4][lv];
    for (var att = 0; att < 80; att++) {
      var r = rng(hash('mirror|' + seed + '|' + att)), T = ri(r, 144), fast = lv === 2 ? 5 * (1 + ri(r, 5)) : 0;
      var c = clockOf(T), dsp = clockOf((T + fast / 5) % 144); // 고급: 시계가 fast분 빠르다 — 보이는 시계는 실제보다 앞서 있다
      var mm = (60 - dsp.m) % 60, mh = (12 - (dsp.h % 12) - (dsp.m ? 1 : 0) + 12) % 12; mh = mh === 0 ? 12 : mh;
      if (mh === dsp.h && mm === dsp.m) continue;
      var rot = []; for (var k = 0; k < g * g; k++) rot.push(ri(r, 4));
      if (rot.filter(function (x) { return x; }).length < Math.ceil(g * g * 0.6)) continue;
      return { type: 'mirror', g: g, mirrored: true, fast: fast, h: c.h, m: c.m, dh: dsp.h, dm: dsp.m, answer: c.h + ':' + c.m, shownH: mh, shownM: mm, rot: rot };
    }
    return null;
  }

  // ── 금고 다이얼: 맞는 눈금에서만 딸깍이 크다, 오른쪽·왼쪽을 번갈아 ──
  function makeSafe(seed, lv) {
    var n = [3, 4, 4][lv], r = rng(hash('safe|' + seed)), combo = [];
    while (combo.length < n) { var x = 2 + ri(r, 36); if (!combo.length || Math.abs(x - combo[combo.length - 1]) >= 6) combo.push(x); }
    return { type: 'safe', combo: combo, answer: combo.join('-'), noisy: lv === 2 };
  }

  var KINDS = {
    film: { name: '필름 겹치기', short: '두 장을 겹쳐 숫자 찾기' },
    uv: { name: '손전등', short: '어둠 속 숨은 숫자 찾기' },
    morse: { name: '깜빡이는 불빛', short: '불빛 신호를 숫자로' },
    count: { name: '모양 세기', short: '정해진 모양만 세기' },
    rub: { name: '문질러 찾기', short: '드러난 길을 키패드에서' },
    mirror: { name: '조각 시계', short: '조각 맞추고 시각 읽기' },
    safe: { name: '금고 다이얼', short: '딸깍 소리로 숫자 찾기' },
    lock: { name: '숫자 추리', short: '맞힌 개수만 적힌 쪽지' }
  };
  var TYPES = ['film', 'uv', 'morse', 'count', 'rub', 'mirror', 'safe', 'lock'];
  var GEN = { film: makeFilm, uv: makeUV, morse: makeMorse, count: makeCount, rub: makeRub, mirror: makeMirror, safe: makeSafe, lock: makeLock };
  var LEVELS = ['초급', '중급', '고급'];
  function how(p) {
    return {
      film: '아래 필름을 끌어다 위 필름에 겹쳐요 그대로는 안 맞을 수도 있어요',
      uv: '판을 손가락으로 훑으면 불빛이 비쳐요 위에 적힌 기호 순서대로 숫자를 눌러요',
      morse: '불빛이 같은 신호를 되풀이해요 긴 어둠 다음이 처음이에요',
      count: '칸마다 그려진 모양과 색이 같은 것만 세요 테두리만 있는 칸은 색 상관없이 그 모양 전부 별표가 있는 칸은 그 색 전부',
      rub: '회색 판을 문질러요 드러난 화살표를 키패드 위에서 따라가요 겹화살표는 두 칸',
      mirror: '조각을 눌러 돌려서 맞춘 뒤 실제 시각을 맞춰요',
      safe: '다이얼을 돌리다 딸깍이 크게 울리면 반대로 돌려요 처음은 오른쪽',
      lock: '쪽지는 맞힌 숫자와 자리 개수만 알려 줘요 같은 숫자는 두 번 쓰지 않아요'
    }[p.type];
  }
  function finish(p, seed, lv) {
    p.lv = lv; p.level = LEVELS[lv]; p.kind = KINDS[p.type]; p.how = how(p);
    if (p.secret && !p.answer) p.answer = p.secret.join('');
    var x = hash(seed + 'hint');
    p.hint = function () {
      if (p.type === 'film') return (p.flip === 'x' ? '좌우로 뒤집어요' : '좌우로도 위아래로도 뒤집어요') + (p.shift ? ' 그리고 한 칸 밀어서 겹쳐요' : '');
      if (p.type === 'uv') return '기호 ' + p.noteOrder[0] + ' 옆 숫자가 첫째 자리';
      if (p.type === 'morse') return '점과 선은 늘 다섯 개 1은 점 하나로 시작하고 6은 선 하나로 시작해요 첫 숫자는 ' + p.secret[0];
      if (p.type === 'count') return p.asks[0].label + '는 ' + p.secret[0] + '개';
      if (p.type === 'rub') return '출발은 ' + p.start + ' 첫 숫자는 ' + p.secret[0];
      if (p.type === 'mirror') return '거울에 비친 시계라 좌우가 반대예요 거울 속 모양대로면 ' + p.shownH + '시 ' + p.shownM + '분' + (p.fast ? ' 그리고 시계가 ' + p.fast + '분 빨라요' : '');
      if (p.type === 'safe') return '첫 번째 숫자는 ' + p.combo[0];
      var q = x % p.L; return ORD[q] + ' 자리는 ' + p.secret[q];
    };
    p.stamp = p.type === 'mirror' ? p.h + '시 ' + (p.m < 10 ? '0' : '') + p.m + '분' : p.type === 'safe' ? p.combo.join(' ') : p.answer;
    return p;
  }
  function build(type, seed, lv) {
    var p = GEN[type](seed, lv) || makeLock(seed, lv);
    return finish(p, seed, lv);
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
  // 문제집
  var BOOK_N = 30;
  function book(lv, idx) {
    var order = shuffle(rng(hash('book-order|' + lv)), TYPES), type = order[idx % TYPES.length];
    var p = build(type, 'book|' + lv + '|' + idx, lv);
    p.mode = 'book'; p.idx = idx; p.no = idx + 1;
    return p;
  }

  root.__daily = { make: make, book: book, BOOK_N: BOOK_N, LEVELS: LEVELS, hash: hash, KINDS: KINDS, TYPES: TYPES, SEG: SEG, MORSE: MORSE, PAD: PAD, clockOf: clockOf,
    _gen: { build: build, score: score, perms: perms } };
})(typeof window !== 'undefined' ? window : globalThis);
