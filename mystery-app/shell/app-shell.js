// 미해제 앱 전용 동작 — 앱(www/)에만 들어간다 (scripts/copy-web.mjs 가 모든 html 에 끼워 넣음)
// 웹 사이트는 이 파일을 읽지 않는다 · 게임 규칙·진행 저장은 건드리지 않고 겉모습과 말만 앱답게 바꾼다
(function () {
  var d = document, h = d.documentElement;
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  h.classList.add('is-app');
  h.dataset.appPage = page;

  function ready(fn) { d.readyState !== 'loading' ? fn() : d.addEventListener('DOMContentLoaded', fn); }

  // ── 앱에 맞는 말: 브라우저 → 기기 ──
  var WORDS = [
    [/비회원 기록 · 현재 브라우저에 저장됨/g, '이 기기에 저장됨'],
    [/다른 기기에서는 보이지 않으며 브라우저 데이터를 삭제하면 기록도 지워집니다/g, '앱을 지우면 기록도 함께 지워집니다'],
    [/브라우저 데이터를 삭제하면/g, '앱을 지우면'],
    [/현재 브라우저에/g, '이 기기에'],
    [/이 브라우저에/g, '이 기기에'],
    [/같은 브라우저로/g, '이 앱으로'],
    [/로그인 없이 플레이를 시작하세요/g, '로그인 없이 바로 시작하세요']
  ];
  function reword(root) {
    if (!root) return;
    var w = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, t, v;
    while ((n = w.nextNode())) {
      t = n.nodeValue; if (!t || t.indexOf('브라우저') < 0 && t.indexOf('로그인 없이') < 0) continue;
      v = t; for (var i = 0; i < WORDS.length; i++) v = v.replace(WORDS[i][0], WORDS[i][1]);
      if (v !== t) n.nodeValue = v;
    }
  }
  var pending = 0;
  function rewordSoon() { if (pending) return; pending = requestAnimationFrame(function () { pending = 0; reword(d.body); }); }

  // ── 로비: 아래 탭 줄 · 카드 전체 누르기 · 안내 탭 링크 ──
  function lobby() {
    var nav = d.querySelector('body>header nav');
    if (!nav) return;
    var TABS = [['cases', '이야기', '--app-ico-home'], ['vault', '내 기록', '--app-ico-record'], ['guide', '안내', '--app-ico-guide']];
    var bar = d.createElement('nav');
    bar.className = 'app-tabbar'; bar.setAttribute('aria-label', '앱 메뉴');
    TABS.forEach(function (t) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = 'app-tab'; b.dataset.page = t[0];
      b.innerHTML = '<i aria-hidden="true" style="--ico:var(' + t[2] + ')"></i><span>' + t[1] + '</span>';
      b.addEventListener('click', function () {
        var src = nav.querySelector('[data-page="' + t[0] + '"]');
        if (src) src.click();
        window.scrollTo(0, 0);
        sync();
      });
      bar.appendChild(b);
    });
    d.body.appendChild(bar);
    function sync() {
      var cur = nav.querySelector('[aria-current="page"]');
      var id = cur ? cur.dataset.page : 'cases';
      [].forEach.call(bar.children, function (b) {
        if (b.dataset.page === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      });
    }
    sync();
    new MutationObserver(sync).observe(nav, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    // 웹 안에서 '내 기록 보기' 같은 버튼으로 탭이 바뀌어도 맞춘다
    d.addEventListener('click', function (e) { if (e.target.closest('[data-open],[data-page]')) setTimeout(sync, 0); });

    // 카드 아무 데나 눌러도 들어가기
    d.addEventListener('click', function (e) {
      var card = e.target.closest('.case-card');
      if (!card || e.target.closest('a,button')) return;
      var a = card.querySelector('a.case-action, a.case-art');
      if (a) location.href = a.href;
    });

    // 안내 탭 아래: 개인정보처리방침 · 음원 출처 · 버전 (웹에선 꼬리에 있던 것)
    var guide = d.getElementById('guide');
    if (guide && !guide.querySelector('.app-guide-links')) {
      var box = d.createElement('div');
      box.className = 'app-guide-links';
      box.innerHTML = '<a href="privacy.html">개인정보처리방침</a>';
      guide.appendChild(box);
      var ver = (navigator.userAgent.match(/MihaejeApp\/([\d.]+)/) || [])[1];
      if (ver) { var p = d.createElement('p'); p.className = 'app-version'; p.textContent = '미해제 ' + ver; guide.appendChild(p); }
    }
  }

  ready(function () {
    reword(d.body);
    new MutationObserver(rewordSoon).observe(d.body, { childList: true, subtree: true, characterData: true });
    if (page === 'index') lobby();
  });
})();
