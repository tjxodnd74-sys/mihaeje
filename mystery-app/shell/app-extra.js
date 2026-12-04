// 미해제 앱 — 다시 들어오게 만드는 것들 (app-shell.js 다음에 읽힘, 앱 www/ 에만 들어감)
// 1) 오늘의 자물쇠: 날짜로 정해지는 3분짜리 번호 추리 (모두 같은 날 같은 문제, 서버 없음) + 연속 도장
// 2) 사건 파일: 끝까지 푼 이야기 카드 모음 + 업적
// 3) 다음 이야기 예고: shell/upcoming.json (제목·한 줄·공개일) — 공개일이 없으면 '곧 공개'
// 글 규칙: 마침표 없음 · 정답을 화면에 흘리지 않음 · 금지 표현 없음
(function () {
  var d = document;
  var DKEY = 'mihaeje-daily-v1';
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var NUM = ['', '하나', '둘', '셋', '넷'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(t) { return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(s, k) { var t = new Date(s + 'T12:00:00'); t.setDate(t.getDate() + k); return ymd(t); }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : def; } catch (e) { return def; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ── 오늘의 자물쇠: 문제 만들기 ──
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, L) { var a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], o = []; for (var i = 0; i < L; i++) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; }
  function score(g, s) { var a = 0, b = 0; for (var i = 0; i < g.length; i++) { if (g[i] === s[i]) a++; else if (s.indexOf(g[i]) >= 0) b++; } return a * 10 + b; }
  function all(L) { var out = []; (function rec(cur) { if (cur.length === L) { out.push(cur.slice()); return; } for (var x = 0; x < 10; x++) if (cur.indexOf(x) < 0) { cur.push(x); rec(cur); cur.pop(); } })([]); return out; }
  var ALL = { 3: null, 4: null };
  function makePuzzle(day) {
    var dow = new Date(day + 'T12:00:00').getDay();
    var L = dow === 0 || dow === 5 || dow === 6 ? 4 : 3; // 금·토·일은 네 자리
    var maxClues = L === 3 ? 5 : 6, best = null;
    ALL[L] = ALL[L] || all(L);
    for (var att = 0; att < 60; att++) {
      var r = rng(hash('mihaeje-lock|' + day + '|' + att)), secret = pick(r, L), cands = ALL[L], clues = [], tries = 0;
      while (cands.length > 1 && tries++ < 500 && clues.length < maxClues + 2) {
        var g = pick(r, L), fb = score(g, secret);
        if (fb === L * 10) continue;          // 정답 자체는 단서로 안 씀
        if (Math.floor(fb / 10) + fb % 10 === L) continue; // 숫자를 다 알려 주는 단서는 너무 쉬움
        var next = cands.filter(function (c) { return score(g, c) === fb; });
        if (next.length < cands.length && next.length > 0) { clues.push({ g: g, fb: fb }); cands = next; }
      }
      if (cands.length === 1 && clues.length >= 4 && clues.length <= maxClues) return { day: day, L: L, secret: secret, clues: clues };
      if (cands.length === 1 && (!best || Math.abs(clues.length - 5) < Math.abs(best.clues.length - 5))) best = { day: day, L: L, secret: secret, clues: clues };
    }
    return best;
  }
  function clueText(fb, L) {
    var a = Math.floor(fb / 10), b = fb % 10, n = a + b;
    if (n === 0) return '맞는 숫자가 하나도 없다';
    if (n === 1) return a ? '숫자 하나가 맞고 자리도 맞다' : '숫자 하나가 맞지만 자리가 틀렸다';
    if (a === n) return '숫자 ' + NUM[n] + '이 맞고 자리도 다 맞다';
    if (a === 0) return '숫자 ' + NUM[n] + '이 맞지만 자리는 다 틀렸다';
    return '숫자 ' + NUM[n] + '이 맞고 그중 ' + NUM[a] + '만 자리가 맞다';
  }
  // 그날의 장소 (열 편의 세계에서 하나씩 돌아가며)
  var PLACES = [
    ['garage', '정비소 공구함'], ['apartment', '404호 우편함'], ['radio', '방송국 테이프 캐비닛'], ['station', '역 물품 보관함'],
    ['letter', '우체국 사서함'], ['pet-home', '현관 신발장 상자'], ['studio', '사진관 필름 금고'], ['laundry', '빨래방 동전함'],
    ['cat-invite', '포장 가게 서랍'], ['ohang', '약차집 서랍장']
  ];
  function placeOf(day) { var n = Math.round(new Date(day + 'T12:00:00').getTime() / 864e5); return PLACES[((n % PLACES.length) + PLACES.length) % PLACES.length]; }

  // ── 연속 도장 ──
  function dailyData() { var v = load(DKEY, {}); v.days = v.days || {}; return v; }
  function streak(v) {
    var t = today(), k = v.days[t] && v.days[t].solved ? t : addDays(t, -1), n = 0;
    while (v.days[k] && v.days[k].solved) { n++; k = addDays(k, -1); }
    return n;
  }
  function solvedCount(v) { var n = 0; for (var k in v.days) if (v.days[k].solved) n++; return n; }

  // ── 진행 상태 원본 읽기 (업적용: 힌트 쓴 정도) ──
  function raw(c) { return load(c.storageKey, null); }
  function finished(c) { var s = raw(c); return !!(s && (s.ended === true || s.solved === true)); }
  function noHint(c) { var s = raw(c); if (!s || !(s.ended === true || s.solved === true)) return false; var h = s.hints || {}; for (var k in h) if (h[k] > 0) return false; return true; }

  d.addEventListener('ah-ready', function () {
    var A = window.__ah, app = A.app, esc = A.esc, el = A.el, buzz = A.buzz;

    // ===== 1. 오늘의 자물쇠 =====
    var slot = app.querySelector('.ah-daily');
    function drawDailyCard() {
      var v = dailyData(), t = today(), done = v.days[t] && v.days[t].solved, st = streak(v);
      var now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      var dots = '';
      for (var i = 0; i < 7; i++) { var dd = new Date(mon); dd.setDate(mon.getDate() + i); var k = ymd(dd); dots += '<i class="' + (v.days[k] && v.days[k].solved ? 'on' : '') + (k === t ? ' now' : '') + '"><b>' + DAYS[dd.getDay()] + '</b></i>'; }
      slot.innerHTML = '<button type="button" class="ad-card' + (done ? ' done' : '') + '"><span class="ad-txt"><span class="ad-top-l"><b>오늘의 자물쇠</b><span class="ad-date">' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + DAYS[now.getDay()] + '</span></span><small>' +
        (done ? '오늘 것은 열었어요 연속 ' + st + '일째' : st ? '연속 ' + st + '일째 오늘도 이어 가세요' : '쪽지를 보고 번호를 맞히는 3분 추리') + '</small></span>' +
        '<span class="ad-week">' + dots + '</span>' + (done ? '<span class="ad-mark">해제</span>' : '') + '</button>';
      slot.firstChild.addEventListener('click', function () { buzz(); openDaily(); });
    }
    window.__ahDaily = drawDailyCard;
    drawDailyCard();

    var wrap = el('div', 'ad-wrap'); wrap.hidden = true; d.body.appendChild(wrap);
    var timer = 0;
    function openDaily() {
      var day = today(), P = makePuzzle(day), v = dailyData(), rec = v.days[day] || { tries: 0, hint: false, start: Date.now() };
      if (!v.days[day]) { v.days[day] = rec; store(DKEY, v); }
      var place = placeOf(day), tt = new Date(day + 'T12:00:00');
      var val = []; for (var i = 0; i < P.L; i++) val.push(0);
      wrap.innerHTML =
        '<div class="ad-top"><button type="button" class="ad-x" aria-label="닫기"></button><p>오늘의 자물쇠</p><span>' + (tt.getMonth() + 1) + '월 ' + tt.getDate() + '일 ' + DAYS[tt.getDay()] + '요일</span></div>' +
        '<div class="ad-body"><div class="ad-scene"><img src="' + A.cover(A.byId[place[0]] || { id: place[0] }, 960) + '" alt=""><div><small>' + (tt.getMonth() + 1) + '월 ' + tt.getDate() + '일 ' + DAYS[tt.getDay()] + '요일</small><b>' + esc(place[1]) + '</b><span>' + P.L + '자리 번호 같은 숫자는 두 번 쓰지 않아요</span></div></div>' +
        '<p class="ad-h">자물쇠 옆에 남은 쪽지</p><ol class="ad-clues">' + P.clues.map(function (c) {
          return '<li><span class="ad-g">' + c.g.map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</span><span class="ad-t">' + clueText(c.fb, P.L) + '</span></li>';
        }).join('') + '</ol>' +
        '<div class="ad-lock"><div class="ad-dials">' + val.map(function (x, i) { return '<div class="ad-dial" data-i="' + i + '"><button type="button" class="dn" aria-label="' + (i + 1) + '번째 숫자 내리기"></button><s class="p">9</s><b>0</b><s class="n">1</s><button type="button" class="up" aria-label="' + (i + 1) + '번째 숫자 올리기"></button></div>'; }).join('') + '</div>' +
        '<p class="ad-msg" role="status"></p><button type="button" class="ad-open">열기</button><button type="button" class="ad-hint">힌트 한 자리 보기</button></div>' +
        '<div class="ad-done" hidden></div></div>';
      wrap.hidden = false; requestAnimationFrame(function () { wrap.classList.add('open'); });
      history.pushState({ adOpen: 1 }, '');
      var msg = wrap.querySelector('.ad-msg'), dials = wrap.querySelectorAll('.ad-dial');
      var topBar = wrap.querySelector('.ad-top');
      wrap.onscroll = function () { topBar.classList.toggle('solid', wrap.scrollTop > 120); };
      function show() { [].forEach.call(dials, function (dl, i) { dl.querySelector('b').textContent = val[i]; dl.querySelector('.p').textContent = (val[i] + 9) % 10; dl.querySelector('.n').textContent = (val[i] + 1) % 10; }); }
      // 원통 다이얼: 아래 숫자를 누르거나 위로 밀면 +1, 위 숫자를 누르거나 아래로 밀면 -1
      function turn(dl, i, k) { val[i] = (val[i] + k + 10) % 10; show(); buzz(); dl.style.setProperty('--from', (k > 0 ? 14 : -14) + 'px'); dl.classList.remove('tick'); void dl.offsetWidth; dl.classList.add('tick'); }
      [].forEach.call(dials, function (dl, i) {
        dl.querySelector('.up').addEventListener('click', function () { turn(dl, i, 1); });
        dl.querySelector('.dn').addEventListener('click', function () { turn(dl, i, -1); });
        var y0 = null, moved = 0;
        dl.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; moved = 0; }, { passive: true });
        dl.addEventListener('touchmove', function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0; if (Math.abs(dy) > 26) { turn(dl, i, dy < 0 ? 1 : -1); y0 = e.touches[0].clientY; moved = 1; } }, { passive: true });
        dl.addEventListener('touchend', function (e) { if (moved) e.preventDefault(); y0 = null; });
      });
      var NO = ['철컥 걸린다 열리지 않는다', '고리가 꿈쩍도 않는다', '다이얼만 헛돌았다', '아니다 쪽지를 다시 본다'];
      wrap.querySelector('.ad-open').addEventListener('click', function () {
        var vv = dailyData(), r = vv.days[day] || rec;
        r.tries = (r.tries || 0) + 1;
        if (val.join('') === P.secret.join('')) {
          r.solved = true; r.time = Math.round((Date.now() - (r.start || Date.now())) / 1000); vv.days[day] = r; store(DKEY, vv);
          try { navigator.vibrate && navigator.vibrate([20, 40, 60]); } catch (e) {}
          finish(r);
        } else {
          vv.days[day] = r; store(DKEY, vv);
          msg.textContent = NO[(r.tries - 1) % NO.length];
          var lk = wrap.querySelector('.ad-lock'); lk.classList.remove('shake'); void lk.offsetWidth; lk.classList.add('shake');
          try { navigator.vibrate && navigator.vibrate(60); } catch (e) {}
        }
      });
      wrap.querySelector('.ad-hint').addEventListener('click', function () {
        var vv = dailyData(), r = vv.days[day] || rec;
        var pos = hash(day + 'hint') % P.L;
        r.hint = true; vv.days[day] = r; store(DKEY, vv);
        msg.textContent = ['첫째', '둘째', '셋째', '넷째'][pos] + ' 자리는 ' + P.secret[pos];
        this.disabled = true; this.textContent = '힌트를 봤어요';
      });
      if (rec.hint) { var hb = wrap.querySelector('.ad-hint'); hb.click(); }
      if (rec.solved) finish(rec, true);
      wrap.querySelector('.ad-x').addEventListener('click', closeDaily);

      function finish(r, already) {
        var vv = dailyData(), st = streak(vv);
        wrap.querySelector('.ad-lock').hidden = true;
        var box = wrap.querySelector('.ad-done'); box.hidden = false;
        var m = Math.floor((r.time || 0) / 60), s = (r.time || 0) % 60;
        box.innerHTML = '<div class="ad-stamp' + (r.hint ? ' silver' : '') + (already ? '' : ' pop') + '"><b>해제</b><small>' + P.secret.join('') + '</small></div>' +
          '<div class="ad-res"><span><b>' + (r.tries || 1) + '번</b>시도</span>' + (r.time ? '<span><b>' + (m ? m + '분 ' : '') + s + '초</b>걸린 시간</span>' : '') + '<span><b>' + st + '일</b>연속</span></div>' +
          '<p class="ad-next">' + (r.hint ? '힌트를 보고 열었어요 ' : '') + '다음 자물쇠까지 <b class="ad-cd"></b></p>' +
          '<button type="button" class="ad-share">결과 자랑하기</button>';
        function cd() { var n = new Date(), z = new Date(n); z.setHours(24, 0, 0, 0); var left = Math.max(0, z - n), hh = Math.floor(left / 36e5), mm = Math.floor(left % 36e5 / 6e4); var e = box.querySelector('.ad-cd'); if (e) e.textContent = hh + '시간 ' + mm + '분'; }
        cd(); clearInterval(timer); timer = setInterval(cd, 30000);
        box.querySelector('.ad-share').addEventListener('click', function () {
          var txt = '미해제 오늘의 자물쇠 ' + (tt.getMonth() + 1) + '/' + tt.getDate() + '\n' + (r.tries || 1) + '번 만에 열었다 🔓 연속 ' + st + '일\nhttps://mihaeje.com';
          if (navigator.share) navigator.share({ text: txt }).catch(function () {});
          else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { box.querySelector('.ad-share').textContent = '복사했어요'; });
        });
        drawDailyCard();
      }
    }
    function closeDaily(fromPop) {
      if (wrap.hidden) return;
      clearInterval(timer);
      wrap.classList.remove('open'); setTimeout(function () { wrap.hidden = true; }, 220);
      if (fromPop !== true && history.state && history.state.adOpen) history.back();
      drawDailyCard();
    }
    addEventListener('popstate', function () { closeDaily(true); });

    // ===== 2. 사건 파일 (내 기록 자리) =====
    function achievements() {
      var cs = A.cases, col = A.col, v = dailyData();
      var fin = cs.filter(finished), nh = cs.filter(noHint), st = streak(v), sc = solvedCount(v);
      var list = [
        ['first', '첫 사건 종결', '이야기 하나를 끝까지', fin.length, 1],
        ['five', '사건 파일 다섯 장', '이야기 다섯 편을 끝까지', fin.length, 5],
        ['all', '모든 사건 종결', '지금 열린 이야기를 전부 끝까지', fin.length, cs.length],
        ['nohint', '도움 없이', '힌트 없이 한 편을 끝까지', nh.length, 1],
        ['detective', '명탐정', '힌트 없이 세 편을 끝까지', nh.length, 3],
        ['hard', '고난도 정복', '★5 이야기를 끝까지', cs.filter(function (c) { return (c.difficultyLevel || 0) >= 5 && finished(c); }).length, Math.max(1, cs.filter(function (c) { return (c.difficultyLevel || 0) >= 5; }).length)]
      ];
      col.categories.forEach(function (k) {
        var inCat = cs.filter(function (c) { return c._cat === k.id; });
        if (inCat.length > 1) list.push(['cat-' + k.id, k.title + ' 완주', k.title + ' 이야기를 전부 끝까지', inCat.filter(finished).length, inCat.length]);
      });
      col.series.forEach(function (sr) {
        var inS = cs.filter(function (c) { return c._series === sr.id; });
        if (inS.length > 1) list.push(['series-' + sr.id, sr.title + ' 시리즈', '시리즈 ' + inS.length + '편을 전부 끝까지', inS.filter(finished).length, inS.length]);
      });
      list.push(['lock1', '첫 자물쇠', '오늘의 자물쇠를 처음 열기', sc, 1]);
      list.push(['lock3', '사흘 연속', '오늘의 자물쇠 3일 연속', st, 3]);
      list.push(['lock7', '일주일 연속', '오늘의 자물쇠 7일 연속', st, 7]);
      list.push(['lock30', '자물쇠 수집가', '오늘의 자물쇠 30번 열기', sc, 30]);
      return { list: list, fin: fin.length, nh: nh.length, st: st };
    }
    window.__appDrawRecord = function () {
      var box = app.querySelector('.ah-record'), ach = achievements(), cs = A.cases;
      var got = ach.list.filter(function (a) { return a[3] >= a[4]; }).length;
      box.innerHTML =
        '<div class="af-stats"><div><b>' + ach.fin + '<small>/' + cs.length + '</small></b><span>사건 종결</span></div><div><b>' + ach.nh + '</b><span>힌트 없이 종결</span></div><div><b>' + ach.st + '<small>일</small></b><span>자물쇠 연속</span></div></div>' +
        '<h3 class="af-h">사건 파일<small>' + ach.fin + '/' + cs.length + '</small></h3><div class="af-grid"></div>' +
        '<h3 class="af-h">업적<small>' + got + '/' + ach.list.length + '</small></h3><ul class="af-ach"></ul>';
      var grid = box.querySelector('.af-grid');
      cs.slice().sort(function (a, b) { return String(a.number).localeCompare(String(b.number)); }).forEach(function (c) {
        var s = raw(c), fin = finished(c), started = s && s.started;
        var b = el('button', 'af-card' + (fin ? ' fin' : started ? ' going' : ' lock'));
        b.type = 'button';
        var rs = A.readState(c), pct = rs ? Math.min(100, Math.round(100 * rs.read / (c.docCount || 7))) : 0;
        b.innerHTML = '<span class="af-img"><img src="' + A.poster(c, 360) + '" alt="" loading="lazy">' +
          (fin ? '<span class="af-stamp">종결</span>' : started ? '<span class="ah-badge">진행 중</span><span class="ah-bar"><span style="width:' + pct + '%"></span></span>' : '<span class="af-veil">미해제</span>') + '</span>' +
          '<span class="af-name">' + esc(c.title) + '</span>' + (fin && noHint(c) ? '<span class="af-nh">힌트 없이</span>' : '');
        b.addEventListener('click', function () { buzz(); A.openSheet(c); });
        grid.appendChild(b);
      });
      var ul = box.querySelector('.af-ach');
      ach.list.forEach(function (a) {
        var ok = a[3] >= a[4], cur = Math.min(a[3], a[4]);
        var ico = /^lock/.test(a[0]) ? 'key' : /^(nohint|detective)$/.test(a[0]) ? 'eye' : a[0] === 'hard' ? 'flame' : /^(cat|series)-/.test(a[0]) ? 'stack' : 'file';
        var C = 2 * Math.PI * 31, ring = ok || !cur ? '' : '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="none" stroke="#d4574a" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="' + (C * cur / a[4]).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>';
        var li = el('li', ok ? 'ok' : '', '<span class="af-badge" style="--ico:var(--app-ico-' + ico + ')">' + ring + '</span><span class="af-at"><b>' + esc(a[1]) + '</b><small>' + esc(a[2]) + '</small></span><span class="af-prog">' + cur + '/' + a[4] + '</span>');
        ul.appendChild(li);
      });
    };

    // ===== 3. 다음 이야기 예고 =====
    var NEXT = null;
    fetch('app-upcoming.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { NEXT = j; placeNext(); }).catch(function () {});
    function placeNext() {
      if (!NEXT || !NEXT.show) return;
      var rows = app.querySelector('.ah-rows'); if (!rows) return;
      var old = rows.querySelector('.an-row'); if (old) old.remove();
      var dd = '';
      if (NEXT.date) { var left = Math.ceil((new Date(NEXT.date + 'T00:00:00') - new Date()) / 864e5); dd = left > 0 ? 'D-' + left : left === 0 ? '오늘 공개' : ''; }
      if (NEXT.date && dd === '') return; // 이미 공개일이 지난 예고는 숨김
      var r = el('section', 'ah-row an-row');
      r.innerHTML = '<h3 class="ah-row-t">다음 이야기</h3><div class="an-card"><div class="an-seal"><span>봉인</span></div><div class="an-copy"><p class="an-k">' + (dd || '곧 공개') + '</p><h4>' + esc(NEXT.title || '다음 사건 파일') + '</h4><p>' + esc(NEXT.logline || '') + '</p></div></div>';
      var all = rows.querySelectorAll('.ah-row');
      if (all.length >= 2) all[1].after(r); else rows.appendChild(r);
    }
    window.__ahAfterRows = function () { placeNext(); drawDailyCard(); };
  });
})();
