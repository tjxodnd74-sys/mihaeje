// 미해제 앱 전용 동작 — 앱(www/)에만 들어간다 (scripts/copy-web.mjs 가 모든 html 에 끼워 넣음)
// 웹 사이트는 이 파일을 읽지 않는다 · 게임 규칙·진행 저장은 건드리지 않고 겉모습과 말만 앱답게 바꾼다
// 처음 화면(index)은 OTT 앱처럼 새로 그린다: 추천 포스터 + 시리즈별 옆으로 넘기는 포스터 줄 + 아래에서 올라오는 상세 창 + 아래 탭(홈·내 기록·설정)
(function () {
  var d = document, h = d.documentElement;
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  h.classList.add('is-app');
  h.dataset.appPage = page;
  // 앱을 켤 때 한 번: 검은 화면에 로고가 떠오르는 시작 화면
  try { if (page === 'index' && !sessionStorage.getItem('ah-splashed')) { h.classList.add('ah-splash'); sessionStorage.setItem('ah-splashed', '1'); } } catch (e) {}
  var VER = (navigator.userAgent.match(/MihaejeApp\/([\d.]+)/) || [])[1] || '';

  function ready(fn) { d.readyState !== 'loading' ? fn() : d.addEventListener('DOMContentLoaded', fn); }
  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} }

  // ── 앱에 맞는 말: 브라우저 → 기기 ──
  var WORDS = [
    [/비회원 기록 · 현재 브라우저에 저장됨/g, '이 기기에 저장됨'],
    [/다른 기기에서는 보이지 않으며 브라우저 데이터를 삭제하면 기록도 지워집니다/g, '앱을 지우면 기록도 함께 지워집니다'],
    [/브라우저 데이터를 삭제하면/g, '앱을 지우면'],
    [/현재 브라우저에/g, '이 기기에'],
    [/이 브라우저에/g, '이 기기에'],
    [/같은 브라우저로/g, '이 앱으로'],
    [/로그인 없이 플레이를 시작하세요/g, '로그인 없이 바로 시작하세요'],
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
      return { started: s.started === true, solved: (s.solved === true || s.ended === true) && (!s.escape || s.escape.escaped === true), read: read.length, updatedAt: Number(s.updatedAt) || 0 };
    } catch (e) { return null; }
  }
  function poster(c, size) { return 'app-posters/' + c.id + '-' + (size || 360) + '.webp'; }
  function cover(c, size) { return 'assets/covers/' + c.id + '-' + (size || 480) + '-v2.webp'; }
  function stars(c) { var n = c.difficultyLevel || (c.difficulty || '').replace(/[^★]/g, '').length || 3; return '<span class="ah-stars" aria-label="난이도 5단계 중 ' + n + '">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>'; }

  // ── 처음 화면 (OTT 형) ──
  function home() {
    var webHeader = d.querySelector('body>header');
    var audio = webHeader && webHeader.querySelector('.game-audio');
    var guideFaq = d.querySelector('#guide .faq');
    var app = el('div', 'ah'); app.id = 'appHome';
    app.innerHTML =
      '<section class="ah-view" data-view="home"><div class="ah-chips" role="group" aria-label="분류"></div><div class="ah-hero"></div><div class="ah-daily"></div><div class="ah-rows"></div></section>' +
      '<section class="ah-view" data-view="book" hidden><h1 class="ah-h1">문제집</h1><p class="ah-sub">이야기 없이 머리만 쓰는 장치 문제예요. 한 문제를 풀면 다음 장이 열려요. 빨간 점은 푼 문제, 회색 점은 힌트를 보고 푼 문제예요.</p><div class="ab-book"></div></section>' +
      '<section class="ah-view" data-view="record" hidden><h1 class="ah-h1">사건 파일</h1><p class="ah-sub">끝까지 푼 이야기는 사건 파일로 모여요. 기록은 이 기기에 저장돼요.</p><div class="ah-record"></div></section>' +
      '<section class="ah-view" data-view="settings" hidden><h1 class="ah-h1">설정</h1><div class="ah-set"></div></section>' +
      '<nav class="ah-tabs" aria-label="앱 메뉴">' +
        '<button type="button" data-tab="home" aria-current="page"><i style="--ico:var(--app-ico-home);--ico-on:var(--app-ico-home-on)"></i><span>홈</span></button>' +
        '<button type="button" data-tab="book"><i style="--ico:var(--app-ico-book);--ico-on:var(--app-ico-book-on)"></i><span>문제집</span></button>' +
        '<button type="button" data-tab="record"><i style="--ico:var(--app-ico-record);--ico-on:var(--app-ico-record-on)"></i><span>사건 파일</span></button>' +
        '<button type="button" data-tab="settings"><i style="--ico:var(--app-ico-gear);--ico-on:var(--app-ico-gear-on)"></i><span>설정</span></button>' +
      '</nav>' +
      '<div class="ah-sheet-wrap" hidden><div class="ah-sheet-dim"></div><div class="ah-sheet" role="dialog" aria-modal="true"></div></div>';
    d.body.appendChild(app);
    // 위 줄은 웹 로비의 header 를 그대로 쓴다(소리 설정 동작 유지) — 메뉴 글자만 숨기고 투명하게
    addEventListener('scroll', function () { h.classList.toggle('ah-solid', scrollY > 24); }, { passive: true });

    // 탭
    var tabs = app.querySelector('.ah-tabs');
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return; buzz();
      [].forEach.call(tabs.children, function (x) { if (x === b) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
      [].forEach.call(app.querySelectorAll('.ah-view'), function (v) { v.hidden = v.dataset.view !== b.dataset.tab; });
      h.classList.toggle('ah-plain', b.dataset.tab !== 'home');
      if (b.dataset.tab === 'record') drawRecord();
      if (b.dataset.tab === 'book' && window.__appDrawBook) window.__appDrawBook();
      scrollTo(0, 0);
    });

    // 설정
    var set = app.querySelector('.ah-set');
    set.innerHTML =
      '<div class="ah-group"><p class="ah-group-t">소리</p><div class="ah-list">' +
        '<button type="button" class="ah-item" data-act="sound"><span>배경음과 효과음</span><b class="ah-item-v" data-v="sound"></b></button></div></div>' +
      '<div class="ah-group"><p class="ah-group-t">도움말</p><div class="ah-faq"></div></div>' +
      '<div class="ah-group"><p class="ah-group-t">정보</p><div class="ah-list">' +
        '<a class="ah-item" href="privacy.html"><span>개인정보처리방침</span><i class="ah-go"></i></a>' +
        '<div class="ah-item"><span>버전</span><b class="ah-item-v">' + esc(VER || '웹') + '</b></div></div></div>';
    if (guideFaq) set.querySelector('.ah-faq').appendChild(guideFaq);
    set.querySelector('[data-act="sound"]').addEventListener('click', function () {
      var s = audio && audio.querySelector('summary'); if (s) s.click();
    });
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
      var catSel = 'all';

      // 분류 칩
      var chips = app.querySelector('.ah-chips');
      chips.innerHTML = '<button type="button" data-cat="all" aria-pressed="true">전체</button>' + col.categories.map(function (k) { return '<button type="button" data-cat="' + esc(k.id) + '" aria-pressed="false">' + esc(k.title) + '</button>'; }).join('');
      chips.addEventListener('click', function (e) {
        var b = e.target.closest('[data-cat]'); if (!b) return; buzz(); catSel = b.dataset.cat;
        [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        drawRows();
      });

      // 추천 포스터 (여러 편이 천천히 넘어감 · 옆으로 밀어 넘기기)
      var FEAT = [['studio', '처음이라면 여기부터'], ['station', '실종 미스터리'], ['pet-home', '따뜻한 이야기'], ['radio', '★5 고난도 도전']]
        .filter(function (x) { return byId[x[0]]; }).map(function (x) { return { c: byId[x[0]], tag: x[1] }; });
      var hero = app.querySelector('.ah-hero'), cur = 0, timer = 0;
      hero.innerHTML = '<div class="ah-hero-card">' + FEAT.map(function (f, i) {
        return '<img class="ah-slide' + (i === 0 ? ' on' : '') + '" src="' + poster(f.c, 720) + '" alt="' + esc(f.c.title) + '" decoding="async"' + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + '>';
      }).join('') + '</div>' +
        '<div class="ah-hero-sub"><span class="ah-hero-tag"></span><span class="ah-dots">' + FEAT.map(function (f, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('') + '</span></div>' +
        '<div class="ah-hero-btns"><a class="ah-play" href="#"><i></i></a><button type="button" class="ah-info"><i></i>정보</button></div>';
      var slides = hero.querySelectorAll('.ah-slide'), dots = hero.querySelectorAll('.ah-dots i'), playBtn = hero.querySelector('.ah-play'), tagEl = hero.querySelector('.ah-hero-tag');
      function show(i) {
        cur = (i + FEAT.length) % FEAT.length;
        [].forEach.call(slides, function (x, k) { x.classList.toggle('on', k === cur); });
        [].forEach.call(dots, function (x, k) { x.classList.toggle('on', k === cur); });
        var f = FEAT[cur], st = readState(f.c);
        playBtn.href = f.c.href;
        playBtn.lastChild.nodeValue = st && st.solved ? '다시 하기' : st && st.started ? '이어하기' : '시작';
        tagEl.textContent = st && st.solved ? '종결한 이야기' : f.tag;
      }
      function auto() { clearInterval(timer); timer = setInterval(function () { if (!d.hidden && wrap.hidden && !app.querySelector('[data-view="home"]').hidden) show(cur + 1); }, 6500); }
      playBtn.appendChild(d.createTextNode('시작'));
      show(0); auto();
      hero.querySelector('.ah-info').addEventListener('click', function () { buzz(); openSheet(FEAT[cur].c); });
      var card0 = hero.querySelector('.ah-hero-card'), sx = null, sy = 0;
      card0.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      card0.addEventListener('touchend', function (e) {
        if (sx == null) return; var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { buzz(); show(cur + (dx < 0 ? 1 : -1)); auto(); }
        else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) { buzz(); openSheet(FEAT[cur].c); }
      });
      card0.addEventListener('click', function (e) { if (e.detail && !('ontouchstart' in window)) openSheet(FEAT[cur].c); });

      function card(c, wide) {
        var s = readState(c), badge = '';
        if (s && s.solved) badge = '<span class="ah-badge done">종결</span>';
        else if (s && s.started) badge = '<span class="ah-badge">진행 중</span>';
        var b = el('button', 'ah-card' + (wide ? ' wide' : ''));
        b.type = 'button';
        b.innerHTML = '<span class="ah-card-img"><img src="' + (wide ? cover(c, 480) : poster(c, 360)) + '" alt="' + esc(c.title) + '" loading="lazy" decoding="async">' + badge +
          (wide && s && s.started && !s.solved ? '<span class="ah-bar"><span style="width:' + Math.min(100, Math.round(100 * s.read / (c.docCount || 7))) + '%"></span></span>' : '') + '</span>' +
          (wide ? '<span class="ah-card-name">' + esc(c.title) + '</span><span class="ah-card-sub">' + (s && s.started && !s.solved ? '<span>자료 ' + s.read + '/' + (c.docCount || 7) + ' 읽음</span>' : stars(c) + '<span>' + c.minutes + '분</span>') + '</span>' : '');
        b.addEventListener('click', function () { buzz(); openSheet(c); });
        return b;
      }
      function row(title, list, wide) {
        if (!list.length) return null;
        var r = el('section', 'ah-row');
        r.appendChild(el('h3', 'ah-row-t', esc(title)));
        var strip = el('div', 'ah-strip' + (wide ? ' wide' : ''));
        list.forEach(function (c) { strip.appendChild(card(c, wide)); });
        r.appendChild(strip);
        r.style.animationDelay = (rowsDrawn++ * 60) + 'ms';
        return r;
      }
      var rowsDrawn = 0;
      function drawRows() {
        rowsDrawn = 0;
        var rows = app.querySelector('.ah-rows'); rows.innerHTML = '';
        var pick = cases.filter(function (c) { return catSel === 'all' || c._cat === catSel; });
        var going = pick.map(function (c) { return { c: c, s: readState(c) }; }).filter(function (x) { return x.s && x.s.started && !x.s.solved; })
          .sort(function (a, b) { return b.s.updatedAt - a.s.updatedAt; }).map(function (x) { return x.c; });
        var r0 = row('이어서 하기', going, true); if (r0) rows.appendChild(r0);
        // 줄마다 모양을 다르게: 포스터 줄 · 고난도 사건 대장(세로 목록) · 시리즈 큰 배너 · 가로 카드 줄
        var spotId = 'footsteps', seriesRows = 0;
        var singles = [];
        col.series.forEach(function (sr) {
          var list = pick.filter(function (c) { return c._series === sr.id; }).sort(function (a, b) { return a._ep - b._ep; });
          if (!list.length) return;
          if (list.length === 1) { singles.push(list[0]); return; } // 한 편짜리 시리즈는 한 줄로 모음
          if (sr.id === spotId) { rows.appendChild(spot(sr, list)); }
          else { var r = row(sr.title, list, false); if (r) rows.appendChild(r); }
          seriesRows++;
          if (seriesRows === 1) { var top = rank(pick); if (top) rows.appendChild(top); }
        });
        var r1 = row('한 편으로 끝나는 이야기', singles, false); if (r1) rows.appendChild(r1);
        var easy = pick.slice().sort(function (a, b) { return (a.difficultyLevel || 3) - (b.difficultyLevel || 3) || a.minutes - b.minutes; }).slice(0, 5);
        var r2 = row('가볍게 풀기 좋은 이야기', easy, true); if (r2) rows.appendChild(r2);
      }
      // 고난도 사건 대장: 가로 줄 대신 기록부처럼 세로 목록 (번호 · 그림 · 제목 · 난이도 칸 · 상태)
      function rank(pick) {
        var list = pick.slice().sort(function (a, b) { return (b.difficultyLevel || 3) - (a.difficultyLevel || 3) || b.minutes - a.minutes; }).slice(0, 4);
        if (list.length < 3) return null;
        var r = el('section', 'ah-row ah-ledger');
        r.appendChild(el('h3', 'ah-row-t', '고난도 사건'));
        var ul = el('div', 'ah-ledger-list');
        list.forEach(function (c) {
          var s = readState(c), lv = c.difficultyLevel || 3, bars = '';
          for (var k = 1; k <= 5; k++) bars += '<i' + (k <= lv ? ' class="on"' : '') + '></i>';
          var st = s && s.solved ? '<span class="ah-lg-st fin">종결</span>' : s && s.started ? '<span class="ah-lg-st">진행 중</span>' : '';
          var b = el('button', 'ah-lg');
          b.type = 'button';
          b.innerHTML = '<span class="ah-lg-no">' + esc(c.number || '') + '</span><span class="ah-lg-img"><img src="' + cover(c, 480) + '" alt="" loading="lazy"></span>' +
            '<span class="ah-lg-txt"><b>' + esc(c.title) + '</b><small>' + esc(String(c.genre || '').split(' · ')[0]) + '</small><span class="ah-lg-lv" aria-label="난이도 ' + lv + '">' + bars + '</span></span>' + st;
          b.addEventListener('click', function () { buzz(); openSheet(c); });
          ul.appendChild(b);
        });
        r.appendChild(ul);
        r.style.animationDelay = (rowsDrawn++ * 60) + 'ms';
        return r;
      }
      // 시리즈 큰 배너: 가로 그림 + 시리즈 소개 + 편 버튼
      function spot(sr, list) {
        var r = el('section', 'ah-row ah-spot');
        var c0 = list[0];
        r.innerHTML = '<div class="ah-spot-card"><img src="' + cover(c0, 960) + '" alt="" loading="lazy"><div class="ah-spot-shade"></div>' +
          '<div class="ah-spot-copy"><p class="ah-spot-k">시리즈 ' + list.length + '편</p><h3>' + esc(sr.title) + '</h3><p>' + esc(sr.description || '') + '</p>' +
          '<div class="ah-spot-eps"></div></div></div>';
        var eps = r.querySelector('.ah-spot-eps');
        list.forEach(function (c, i) {
          var b = el('button', 'ah-spot-ep', '<b>' + (i + 1) + '</b><span>' + esc(c.title) + '</span>');
          b.type = 'button'; b.addEventListener('click', function () { buzz(); openSheet(c); });
          eps.appendChild(b);
        });
        r.style.animationDelay = (rowsDrawn++ * 60) + 'ms';
        return r;
      }
      drawRows();
      // 다른 앱 화면 조각(app-extra.js: 오늘의 자물쇠·사건 파일·다음 이야기)이 쓰도록 꺼내 둔다
      var _draw = drawRows;
      drawRows = function () { _draw(); if (window.__ahAfterRows) window.__ahAfterRows(); };
      window.__ah = { app: app, cases: cases, col: col, byId: byId, readState: readState, openSheet: openSheet, buzz: buzz, esc: esc, el: el, poster: poster, cover: cover, stars: stars, redraw: function () { drawRows(); } };
      d.dispatchEvent(new CustomEvent('ah-ready'));

      // 내 기록
      if (!window.__appDrawRecord) window.__appDrawRecord = function () {
        var box = app.querySelector('.ah-record'); box.innerHTML = '';
        var list = cases.map(function (c) { return { c: c, s: readState(c) }; })
          .sort(function (a, b) { return ((b.s && b.s.updatedAt) || 0) - ((a.s && a.s.updatedAt) || 0); });
        list.forEach(function (x) {
          var c = x.c, s = x.s, pct = s ? Math.min(100, Math.round(100 * s.read / (c.docCount || 7))) : 0;
          var st = s && s.solved ? '끝까지 봤어요' : s && s.started ? '자료 ' + s.read + '/' + (c.docCount || 7) : '아직 시작 전';
          var a = el('button', 'ah-rec' + (s && s.solved ? ' done' : ''));
          a.type = 'button';
          a.innerHTML = '<img src="' + cover(c) + '" alt="" loading="lazy"><span class="ah-rec-txt"><b>' + esc(c.title) + '</b><small>' + st + '</small>' +
            '<span class="ah-bar"><span style="width:' + (s && s.solved ? 100 : pct) + '%"></span></span></span><span class="ah-rec-go">›</span>';
          a.addEventListener('click', function () { buzz(); openSheet(c); });
          box.appendChild(a);
        });
      };

      // 다시 돌아왔을 때(이야기 하다가 뒤로) 진행 표시 새로
      addEventListener('pageshow', function (e) { if (e.persisted) { drawRows(); drawRecord(); if (window.__ahDaily) window.__ahDaily(); } });
    }).catch(function () {
      // 목록을 못 읽으면 웹 로비를 그대로 보여 준다
      h.classList.add('ah-fallback');
    });

    function drawRecord() { if (window.__appDrawRecord) window.__appDrawRecord(); }

    // 상세 창 (아래에서 올라옴)
    var wrap = app.querySelector('.ah-sheet-wrap'), sheet = app.querySelector('.ah-sheet');
    function openSheet(c) {
      var s = readState(c);
      var go = s && s.started && !s.solved ? '이어하기' : s && s.solved ? '다시 하기' : '시작하기';
      var pct = s ? Math.min(100, Math.round(100 * s.read / (c.docCount || 7))) : 0;
      sheet.innerHTML =
        '<div class="ah-sheet-img"><img src="' + cover(c, 960) + '" alt="' + esc(c.imageAlt || '') + '"><button type="button" class="ah-x" aria-label="닫기"></button></div>' +
        '<div class="ah-sheet-body"><p class="ah-sheet-genre">' + esc(c.genre) + '</p><h2>' + esc(c.title) + '</h2><p class="ah-sheet-subt">' + esc(c.subtitle || '') + '</p>' +
        '<p class="ah-sheet-meta">' + stars(c) + '<span>' + c.minutes + '분</span><span>자료 ' + (c.docCount || 7) + '장</span><span>1인</span></p>' +
        '<a class="ah-sheet-go" href="' + esc(c.href) + '"><i></i>' + go + '</a>' +
        (s && s.started && !s.solved ? '<div class="ah-sheet-prog"><span class="ah-bar"><span style="width:' + pct + '%"></span></span><small>자료 ' + s.read + '/' + (c.docCount || 7) + '</small></div>' : '') +
        '<p class="ah-sheet-desc">' + esc(c.description || '').replace(/\n/g, '<br>') + '</p></div>';
      wrap.hidden = false;
      requestAnimationFrame(function () { wrap.classList.add('open'); });
      sheet.querySelector('.ah-x').addEventListener('click', closeSheet);
      sheet.querySelector('.ah-sheet-go').addEventListener('click', buzz);
      history.pushState({ ahSheet: 1 }, '');
    }
    function closeSheet(fromPop) {
      if (wrap.hidden) return;
      wrap.classList.remove('open');
      setTimeout(function () { wrap.hidden = true; }, 220);
      if (fromPop !== true && history.state && history.state.ahSheet) history.back();
    }
    wrap.querySelector('.ah-sheet-dim').addEventListener('click', closeSheet);
    addEventListener('popstate', function () { closeSheet(true); }); // 안드로이드 뒤로 버튼 = 창 닫기
    // 아래로 끌어 닫기
    var y0 = null;
    sheet.addEventListener('touchstart', function (e) { if (sheet.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
    sheet.addEventListener('touchmove', function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0; if (dy > 0) sheet.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    sheet.addEventListener('touchend', function (e) { if (y0 == null) return; var dy = e.changedTouches[0].clientY - y0; y0 = null; sheet.style.transform = ''; if (dy > 90) closeSheet(); });
  }

  if (h.classList.contains('ah-splash')) {
    setTimeout(function () { h.classList.add('ah-splash-out'); }, 1250);
    setTimeout(function () { h.classList.remove('ah-splash', 'ah-splash-out'); }, 1800);
  }

  ready(function () {
    reword(d.body);
    new MutationObserver(rewordSoon).observe(d.body, { childList: true, subtree: true, characterData: true });
    if (page === 'index') home();
  });
})();
