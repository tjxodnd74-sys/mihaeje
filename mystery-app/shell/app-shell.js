// 미해제 앱 전용 동작 — 앱(www/)에만 들어간다 (scripts/copy-web.mjs 가 모든 html 에 끼워 넣음)
// 웹 사이트는 이 파일을 읽지 않는다 · 게임 규칙·진행 저장은 건드리지 않고 겉모습과 말만 앱답게 바꾼다
// 2026-12 개편(design/2026-12-redesign): 카드 상자 없이 '기록' 문서처럼 — 표지 한 장 크게, 나머지는 선·여백·글자
// 처음 화면(index): 지금 하던 이야기 표지 + 오늘의 자물쇠 + 다른 사건 표지 줄 + 재수사 + 고수 사건, 아래 글자 탭 셋(사건·문제집·기록)
(function () {
  var d = document, h = d.documentElement;
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  h.classList.add('is-app');
  h.dataset.appPage = page;
  // 앱을 켤 때 한 번: 검은 화면에 로고가 떠오르는 시작 화면
  try { if (page === 'index' && !sessionStorage.getItem('ah-splashed')) { h.classList.add('ah-splash'); sessionStorage.setItem('ah-splashed', '1'); } } catch (e) {}
  var VER = (navigator.userAgent.match(/MihaejeApp\/([\d.]+)/) || [])[1] || '';
  var BUILD = '__APP_BUILD__'; if (BUILD.indexOf('__') === 0) BUILD = ''; // CI 빌드 번호(=플레이 콘솔 버전 코드). copy-web 이 채운다

  function ready(fn) { d.readyState !== 'loading' ? fn() : d.addEventListener('DOMContentLoaded', fn); }
  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function md(t) { var x = new Date(t); return pad(x.getMonth() + 1) + '.' + pad(x.getDate()); }
  function hm(t) { var x = new Date(t); return pad(x.getHours()) + ':' + pad(x.getMinutes()); }
  function dayKey(t) { var x = new Date(t); return x.getFullYear() * 400 + x.getMonth() * 32 + x.getDate(); }
  // 받침 있으면 '을', 없으면 '를'
  function eul(w) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '을' : '를'; }

  // ── 앱에 맞는 말: 브라우저 → 기기 ──
  var WORDS = [
    [/비회원 기록 · 현재 브라우저에 저장됨/g, '이 기기에 저장됨'],
    [/다른 기기에서는 보이지 않으며 브라우저 데이터를 삭제하면 기록도 지워집니다/g, '앱을 지우면 기록도 함께 지워집니다'],
    [/브라우저 데이터를 삭제하면/g, '앱을 지우면'],
    [/현재 브라우저에/g, '이 기기에'],
    [/이 브라우저에/g, '이 기기에'],
    [/같은 브라우저로/g, '이 앱으로'],
    [/로그인 없이 플레이를 시작하세요/g, '로그인 없이 바로 시작하세요'],
    [/테마 로비로/g, '홈으로'],
    [/테마 로비/g, '홈']
  ];
  function reword(root) {
    if (!root) return;
    var w = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, t, v;
    while ((n = w.nextNode())) {
      t = n.nodeValue; if (!t || t.indexOf('브라우저') < 0 && t.indexOf('로그인 없이') < 0 && t.indexOf('테마 로비') < 0) continue;
      v = t; for (var i = 0; i < WORDS.length; i++) v = v.replace(WORDS[i][0], WORDS[i][1]);
      if (v !== t) n.nodeValue = v;
    }
  }
  var pending = 0;
  function rewordSoon() { if (pending) return; pending = requestAnimationFrame(function () { pending = 0; reword(d.body); }); }

  // ── 진행 상태 (웹 로비 hub.js 의 readState 와 같은 규칙) ──
  function readState(c) {
    try {
      var s = JSON.parse(localStorage.getItem(c.storageKey));
      if (!s || typeof s !== 'object') return null;
      var names = c.docNames || {};
      var read = Array.isArray(s.read) ? s.read.filter(function (x, i, a) { return Object.prototype.hasOwnProperty.call(names, x) && a.indexOf(x) === i; }) : [];
      return { started: s.started === true, solved: (s.solved === true || s.ended === true) && (!s.escape || s.escape.escaped === true), read: read.length, readIds: read, updatedAt: Number(s.updatedAt) || 0 };
    } catch (e) { return null; }
  }
  function poster(c, size) { return 'app-posters/' + c.id + '-' + (size || 360) + '.webp'; }
  function cover(c, size) { return 'assets/covers/' + c.id + '-' + (size || 480) + '-v2.webp'; }
  function level(c) { return c.difficultyLevel || (c.difficulty || '').replace(/[^★]/g, '').length || 3; }
  function stars(c) { return '<span class="ah-lv">난이도 ' + level(c) + ' / 5</span>'; }
  // 표지 제목이 위에 있는지 아래에 있는지 (잘라 보일 때 제목 쪽을 남긴다)
  var TITLE_AT = { radio: 'b', station: 'b', 'cat-invite': 'b', ohang: 'b' };
  function posAt(c) { return TITLE_AT[c.id] === 'b' ? 'pos-b' : 'pos-t'; }
  // 테마 글꼴: 감동·힐링 제목은 고운돋움, 추리·미스터리 제목은 IBM Plex Sans KR Bold
  function tf(c) { return c && c._cat === 'heartwarming' ? 'tf-heal' : 'tf-mys'; }
  // 이야기 잠금: 지금 게임에는 잠금 규칙이 없다 — 'series' 로 켜면 시리즈 앞 편을 끝내야 다음 편이 열린다 (시작한 편은 늘 열림)
  var LOCK_RULE = window.__ahLockRule || '';
  function plainDesc(c) {
    return String(c.description || '').split('\n').map(function (l) { l = l.trim(); return l && !/[.?!…」』"]$/.test(l) ? l + '.' : l; }).filter(Boolean).join(' ');
  }
  function stopLine(t) {
    if (!t) return '';
    var now = Date.now(), k = dayKey(t);
    if (k === dayKey(now)) return '오늘 ' + hm(t) + '에 멈췄어요';
    if (k === dayKey(now - 864e5)) return '어제 ' + hm(t) + '에 멈췄어요';
    return md(t) + '에 멈췄어요';
  }

  // ── 처음 화면 ──
  function home() {
    var webHeader = d.querySelector('body>header');
    var audio = webHeader && webHeader.querySelector('.game-audio');
    var guideFaq = d.querySelector('#guide .faq');
    var app = el('div', 'ah'); app.id = 'appHome';
    app.innerHTML =
      '<section class="ah-view" data-view="home"><h1 class="sr-only">미해제</h1><div class="ah-hero"></div><div class="ah-daily"></div><div class="ah-rows"></div></section>' +
      '<section class="ah-view" data-view="book" hidden><div class="ph"><div class="ph-rw"><h1 class="ah-h1">문제집</h1><span class="ph-r ab-total"></span></div><p class="ah-sub">이야기 없이 자물쇠만 푸는 문제예요. 한 문제를 풀면 다음 문제가 열려요.</p></div><div class="ab-book"></div></section>' +
      '<section class="ah-view" data-view="record" hidden><div class="ph"><div class="ph-rw"><h1 class="ah-h1">사건 파일</h1><button type="button" class="ph-btn" data-act="settings">설정</button></div></div><div class="ah-record"></div></section>' +
      '<section class="ah-view" data-view="settings" hidden><div class="ph"><button type="button" class="ah-back" data-act="settings-back">기록</button><h1 class="ah-h1">설정</h1></div><div class="ah-set"></div></section>' +
      '<nav class="ah-tabs" aria-label="앱 메뉴">' +
        '<button type="button" data-tab="home" aria-current="page">사건</button>' +
        '<button type="button" data-tab="book">문제집</button>' +
        '<button type="button" data-tab="record">기록</button>' +
      '</nav>' +
      '<div class="ah-detail" role="dialog" aria-modal="true" aria-label="이야기" hidden></div>';
    d.body.appendChild(app);

    // 탭
    var tabs = app.querySelector('.ah-tabs');
    var curView = 'home';
    function showView(name, fromPop) {
      [].forEach.call(app.querySelectorAll('.ah-view'), function (v) { v.hidden = v.dataset.view !== name; });
      h.classList.toggle('ah-plain', name !== 'home');
      scrollTo(0, 0);
      // 안드로이드 뒤로 버튼: 홈이 아닌 화면에서는 앱을 끄지 않고 홈으로
      var st = history.state || {};
      if (name !== 'home' && curView === 'home' && !st.ahTab) history.pushState({ ahTab: 1 }, '');
      curView = name;
      if (name === 'home' && fromPop !== true && st.ahTab) history.back();
    }
    addEventListener('popstate', function () {
      if (curView === 'home' || (history.state && history.state.ahTab)) return;
      [].forEach.call(tabs.children, function (x) { if (x.dataset.tab === 'home') x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      showView('home', true);
    });
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return; buzz();
      [].forEach.call(tabs.children, function (x) { if (x === b) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      showView(b.dataset.tab);
      if (b.dataset.tab === 'record') drawRecord();
      if (b.dataset.tab === 'book' && window.__appDrawBook) window.__appDrawBook();
    });
    app.querySelector('[data-act="settings"]').addEventListener('click', function () { buzz(); showView('settings'); });
    app.querySelector('[data-act="settings-back"]').addEventListener('click', function () { buzz(); showView('record'); });

    // 설정
    var set = app.querySelector('.ah-set');
    set.innerHTML =
      '<div class="ah-group"><h2 class="ah-group-t">소리</h2><div class="ah-list">' +
        '<button type="button" class="ah-item" data-act="sound"><span>배경음과 효과음</span><b class="ah-item-v" data-v="sound"></b></button></div></div>' +
      '<div class="ah-group"><h2 class="ah-group-t">도움말</h2><div class="ah-faq"></div></div>' +
      '<div class="ah-group"><h2 class="ah-group-t">정보</h2><div class="ah-list">' +
        '<a class="ah-item" href="privacy.html"><span>개인정보처리방침</span><i class="ah-go"></i></a>' +
        '<div class="ah-item"><span>버전</span><b class="ah-item-v">' + esc((VER || '웹') + (BUILD ? ' (' + BUILD + ')' : '')) + '</b></div></div></div>';
    if (guideFaq) set.querySelector('.ah-faq').appendChild(guideFaq);
    set.querySelector('[data-act="sound"]').addEventListener('click', function (e) {
      e.stopPropagation();
      var s = audio && audio.querySelector('summary'); if (!s) return;
      var panel = audio.querySelector('.audio-controls');
      if (panel && !panel.querySelector('.ah-audio-x')) {
        var x = el('button', 'ah-audio-x', '닫기'); x.type = 'button';
        x.addEventListener('click', function () { if (audio.open) s.click(); });
        panel.appendChild(x);
      }
      s.click();
    });
    // 소리 창 밖을 누르면 닫힌다
    d.addEventListener('click', function (e) {
      if (!audio || !audio.open || page !== 'index') return;
      if (e.target.closest('.audio-controls') || e.target.closest('summary') || e.target.closest('[data-act="sound"]')) return;
      e.preventDefault(); e.stopPropagation();
      var s = audio.querySelector('summary'); if (s) s.click();
    }, true);
    function soundLabel() {
      var v = set.querySelector('[data-v="sound"]'); if (!v || !audio) return;
      var st = audio.dataset.musicState; v.textContent = st === 'on' || st === 'playing' || st === 'waiting' || st === 'loading' ? '켜짐' : '꺼짐';
    }
    if (audio) new MutationObserver(soundLabel).observe(audio, { attributes: true, attributeFilter: ['data-music-state'] });
    soundLabel();

    Promise.all([fetch('cases.json').then(function (r) { return r.json(); }), fetch('collections.json').then(function (r) { return r.json(); })]).then(function (res) {
      var cases = res[0], col = res[1], byId = {};
      cases.forEach(function (c) { byId[c.id] = c; var a = col.assignments && col.assignments[c.id]; c._cat = a && a.categoryId; c._series = a && a.seriesId; c._ep = a && a.seriesEpisode || 0; });
      window.__appCases = cases;

      function lockOf(c) {
        if (LOCK_RULE !== 'series' || !c._series || c._ep < 2) return null;
        var s = readState(c); if (s && (s.started || s.solved)) return null;
        var prev = cases.filter(function (x) { return x._series === c._series && x._ep === c._ep - 1; })[0];
        if (!prev) return null;
        var ps = readState(prev); return ps && ps.solved ? null : prev;
      }
      function lockText(p) { return esc(p.title) + eul(p.title) + ' 끝내면 열려요.'; }

      // 처음 보는 사람에게 권하는 순서: 쉬운 편부터
      var START = ['studio', 'station', 'pet-home'];
      function startOrder() {
        return cases.slice().sort(function (a, b) {
          var ia = START.indexOf(a.id), ib = START.indexOf(b.id);
          if (ia < 0) ia = 99; if (ib < 0) ib = 99;
          return ia - ib || level(a) - level(b) || a.minutes - b.minutes;
        });
      }
      // 맨 위 표지: 하던 이야기 → 아직 시작 안 한 이야기 → 마지막으로 끝낸 이야기
      function current() {
        var st = cases.map(function (c) { return { c: c, s: readState(c) }; });
        var going = st.filter(function (x) { return x.s && x.s.started && !x.s.solved; }).sort(function (a, b) { return b.s.updatedAt - a.s.updatedAt; })[0];
        if (going) return going.c;
        var fresh = startOrder().filter(function (c) { var s = readState(c); return !(s && (s.started || s.solved)) && !lockOf(c); })[0];
        if (fresh) return fresh;
        var last = st.filter(function (x) { return x.s && x.s.solved; }).sort(function (a, b) { return b.s.updatedAt - a.s.updatedAt; })[0];
        return last ? last.c : cases[0];
      }
      var heroC = null;
      function drawHero() {
        var c = heroC = current(), s = readState(c), hero = app.querySelector('.ah-hero');
        var going = s && s.started && !s.solved, done = s && s.solved;
        var meta = going ? '<b>자료 ' + s.read + ' / ' + (c.docCount || 7) + '</b><span>' + esc(stopLine(s.updatedAt)) + '</span>'
          : done ? '<b>해결 ' + md(s.updatedAt) + '</b><span>다시 들어가 볼 수 있어요</span>'
          : '<b>' + esc(String(c.genre || '').split(' · ')[0]) + '</b><span>난이도 ' + level(c) + ' / 5 · 약 ' + c.minutes + '분</span>';
        hero.innerHTML = '<button type="button" class="hm-poster ' + posAt(c) + '" aria-label="' + esc(c.title) + ' 자세히 보기"><img src="' + poster(c, 720) + '" srcset="' + poster(c, 720) + ' 720w, ' + poster(c, 1080) + ' 1080w" sizes="350px" alt="' + esc(c.title) + ' 표지" decoding="async" fetchpriority="high"></button>' +
          '<div class="hm-cont"><p class="meta">' + meta + '</p><a class="btn" href="' + esc(c.href) + '">' + (going ? '이어서 하기' : done ? '다시 하기' : '시작하기') + '</a></div>';
        hero.querySelector('.hm-poster').addEventListener('click', function () { buzz(); openSheet(c); });
        hero.querySelector('.btn').addEventListener('click', buzz);
      }
      // 다른 사건: 옆으로 넘기는 표지 줄 (하던 것 → 시작 전 → 끝낸 것 → 잠긴 것)
      function drawRows() {
        drawHero();
        var rows = app.querySelector('.ah-rows'); rows.innerHTML = '';
        var rank = function (c) { var s = readState(c), lk = lockOf(c); return lk ? 3 : s && s.started && !s.solved ? 0 : s && s.solved ? 2 : 1; };
        var order = startOrder();
        var list = cases.filter(function (c) { return c !== heroC; }).sort(function (a, b) {
          var sa = readState(a), sb = readState(b);
          return rank(a) - rank(b) || (rank(a) === 0 ? (sb.updatedAt - sa.updatedAt) : rank(a) === 2 ? ((sb.updatedAt || 0) - (sa.updatedAt || 0)) : order.indexOf(a) - order.indexOf(b));
        });
        if (!list.length) return;
        var sec = el('section', 'hm-sec');
        sec.innerHTML = '<div class="sh"><h2>다른 사건</h2></div><div class="hm-row" role="list"></div>';
        var row = sec.querySelector('.hm-row');
        list.forEach(function (c) {
          var s = readState(c), lk = lockOf(c);
          var cap = lk ? lockText(lk) : s && s.solved ? '<b>해결 ' + md(s.updatedAt) + '</b>' : s && s.started ? '진행 중<br>자료 ' + s.read + ' / ' + (c.docCount || 7) : '아직 시작 전';
          var b = el('button', 'hm-fig' + (lk ? ' x' : ''));
          b.type = 'button'; b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', c.title + (lk ? ', 잠김' : ''));
          b.innerHTML = '<img src="' + poster(c, 360) + '" alt="" loading="lazy" decoding="async"><span class="cap">' + cap + '</span>';
          b.addEventListener('click', function () { buzz(); openSheet(c); });
          row.appendChild(b);
        });
        rows.appendChild(sec);
      }
      drawRows();
      // 다른 앱 화면 조각(app-extra.js: 오늘의 자물쇠·사건 파일·재수사)이 쓰도록 꺼내 둔다
      var _draw = drawRows;
      drawRows = function () { _draw(); if (window.__ahAfterRows) window.__ahAfterRows(); };
      window.__ah = { app: app, cases: cases, col: col, byId: byId, readState: readState, openSheet: openSheet, buzz: buzz, esc: esc, el: el, poster: poster, cover: cover, stars: stars, level: level, tf: tf, md: md, lockOf: lockOf, lockText: lockText, plainDesc: plainDesc, redraw: function () { drawRows(); } };
      d.dispatchEvent(new CustomEvent('ah-ready'));

      // 기록 (app-extra.js 가 사건 파일로 바꿔 그린다 — 못 읽었을 때만 이 목록)
      if (!window.__appDrawRecord) window.__appDrawRecord = function () {
        var box = app.querySelector('.ah-record'); box.innerHTML = '<ul class="lg"></ul>';
        cases.forEach(function (c) {
          var s = readState(c), li = el('li');
          li.innerHTML = '<button type="button"><img src="' + poster(c) + '" alt="" loading="lazy"><span><b class="' + tf(c) + '">' + esc(c.title) + '</b><small>' + (s && s.solved ? '해결' : s && s.started ? '진행 중 · 자료 ' + s.read + ' / ' + (c.docCount || 7) : '아직 시작 전') + '</small></span></button>';
          li.firstChild.addEventListener('click', function () { buzz(); openSheet(c); });
          box.firstChild.appendChild(li);
        });
      };

      // 다시 돌아왔을 때(이야기 하다가 뒤로) 진행 표시 새로
      addEventListener('pageshow', function (e) { if (e.persisted) { drawRows(); drawRecord(); if (window.__ahDaily) window.__ahDaily(); } });
      // 자정이 지나면(앱을 켜 둔 채로 또는 다시 돌아왔을 때) 오늘 카드 새로
      var dayKey = new Date().toDateString();
      var dayCheck = function () { var k = new Date().toDateString(); if (k === dayKey) return; dayKey = k; drawRows(); if (window.__ahDaily) window.__ahDaily(); };
      setInterval(dayCheck, 30000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) dayCheck(); });
    }).catch(function () {
      // 목록을 못 읽으면 웹 로비를 그대로 보여 준다
      h.classList.add('ah-fallback');
    });

    function drawRecord() { if (window.__appDrawRecord) window.__appDrawRecord(); }

    // 이야기 상세: 화면 전체 (표지 위 · 제목 글자는 표지에만)
    var det = app.querySelector('.ah-detail');
    function openSheet(c) {
      var s = readState(c), A = window.__ah || {}, lk = A.lockOf ? A.lockOf(c) : null;
      var going = s && s.started && !s.solved, done = s && s.solved, N = c.docCount || 7;
      var names = c.docNames || {}, keys = Object.keys(names), readIds = s ? s.readIds : [];
      var log = '';
      if (s && (s.started || s.solved) && keys.length) {
        log = '<div class="sh dt-sh"><h2>사건 기록</h2><span class="r">읽은 자료</span></div><ul class="dt-log">' + keys.map(function (k) {
          var got = done || readIds.indexOf(k) >= 0, nm = String(names[k]);
          return got ? '<li>' + esc(nm) + '</li>' : '<li class="off"><span class="bl" style="width:' + Math.max(3, Math.min(12, nm.length * 0.8)).toFixed(1) + 'em"></span><span class="sr-only">아직 못 읽은 자료</span></li>';
        }).join('') + '</ul>';
      }
      var facts = '<div><small>난이도</small><b>' + level(c) + ' <i>/ 5</i></b></div><div><small>시간</small><b>약 ' + c.minutes + '분</b></div>' +
        (going ? '<div><small>읽은 자료</small><b>' + s.read + ' <i>/ ' + N + '</i></b></div>' : '<div><small>자료</small><b>' + N + '<i>장</i></b></div>');
      var cta = lk ? '<p class="dt-lock">' + (A.lockText ? A.lockText(lk) : '') + '</p><button type="button" class="btn" data-prev="' + esc(lk.id) + '">먼저 열 이야기 보기</button>'
        : '<a class="btn" href="' + esc(c.href) + '">' + (going ? '이어서 하기' : done ? '다시 하기' : '시작하기') + '</a>';
      det.className = 'ah-detail th-' + (c._cat || 'mystery') + (lk ? ' is-lock' : '');
      det.innerHTML =
        '<div class="dt-top"><button type="button" class="ah-back dt-back">사건</button></div>' +
        '<div class="dt-scroll"><img class="dt-poster ' + posAt(c) + '" src="' + poster(c, 1080) + '" alt="' + esc(c.title) + ' 표지"><h1 class="sr-only">' + esc(c.title) + '</h1>' +
        '<div class="dt-head"><p class="meta"><span>' + esc(c.genre) + '</span><span class="rt' + (done ? ' solved' : '') + '">' + (done ? '해결 ' + md(s.updatedAt) : going ? esc(stopLine(s.updatedAt)) : '') +'</span></p>' +
        '<p class="body">' + esc(plainDesc(c)) + '</p></div>' +
        '<div class="facts">' + facts + '</div>' + log + '</div>' +
        '<div class="dt-cta">' + cta + '</div>';
      var wasHidden = det.hidden;
      det.hidden = false; det.scrollTop = 0;
      requestAnimationFrame(function () { det.classList.add('open'); });
      det.querySelector('.dt-back').addEventListener('click', function () { buzz(); closeSheet(); });
      var go = det.querySelector('.dt-cta .btn');
      go.addEventListener('click', function () { buzz(); if (go.dataset.prev && window.__ah) { var p = window.__ah.byId[go.dataset.prev]; if (p) openSheet(p); } });
      if (wasHidden) history.pushState({ ahSheet: 1 }, '');
    }
    function closeSheet(fromPop) {
      if (det.hidden) return;
      det.classList.remove('open');
      setTimeout(function () { det.hidden = true; }, 180);
      if (fromPop !== true && history.state && history.state.ahSheet) history.back();
    }
    addEventListener('popstate', function () { closeSheet(true); }); // 안드로이드 뒤로 버튼 = 상세 닫기
  }

  if (h.classList.contains('ah-splash')) {
    setTimeout(function () { h.classList.add('ah-splash-out'); }, 1250);
    setTimeout(function () { h.classList.remove('ah-splash', 'ah-splash-out'); }, 1800);
  }

  ready(function () {
    reword(d.body);
    new MutationObserver(rewordSoon).observe(d.body, { childList: true, subtree: true, characterData: true });
    if (page === 'index') home();
    // 이야기 화면: 테마에 맞는 제목 글꼴 (감동·힐링은 고운돋움)
    if (page === 'play') {
      var cid = new URLSearchParams(location.search).get('case');
      if (cid) fetch('collections.json').then(function (r) { return r.json(); }).then(function (col) { var a = col.assignments && col.assignments[cid]; if (a && a.categoryId) h.dataset.appTheme = a.categoryId; }).catch(function () {});
    }
  });
})();
