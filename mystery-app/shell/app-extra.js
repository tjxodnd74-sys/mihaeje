// 미해제 앱 — 다시 들어오게 만드는 것들 (app-shell.js · app-daily.js · app-data.js 다음에 읽힘, 앱 www/ 에만 들어감)
// 1) 오늘의 자물쇠: 요일마다 쪽지 종류가 바뀌는 3분 추리 (app-daily.js) + 연속 도장
// 2) 열쇠와 봉인된 문서: 연속 3일째, 그 뒤로 7일마다 열쇠 하나 → 끝까지 푼 이야기의 '그 뒤' 문서 하나를 연다 (app-data.js SECRETS)
// 3) 숨은 증거품: 이야기 장면 속 물건 셋씩, 찾으면 사건 파일에 모인다 (app-data.js EVIDENCE)
// 4) 사건 파일: 끝까지 푼 이야기 카드 · 봉인된 문서 · 증거품 · 업적
// 5) 다음 이야기 예고: shell/upcoming.json (제목·한 줄·공개일) — 공개일이 없으면 '곧 공개'
// 글 규칙: 마침표 없음 · 정답을 화면에 흘리지 않음 · 금지 표현 없음
(function () {
  var d = document, h = d.documentElement;
  var DKEY = 'mihaeje-daily-v1', SKEY = 'mihaeje-secrets-v1', EKEY = 'mihaeje-evidence-v1';
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var DATA = window.__appData || { SECRETS: {}, EVIDENCE: [] };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(t) { return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(s, k) { var t = new Date(s + 'T12:00:00'); t.setDate(t.getDate() + k); return ymd(t); }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : def; } catch (e) { return def; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  // ── 연속 도장 · 열쇠 ──
  function dailyData() { var v = load(DKEY, {}); v.days = v.days || {}; return v; }
  function streak(v) {
    var t = today(), k = v.days[t] && v.days[t].solved ? t : addDays(t, -1), n = 0;
    while (v.days[k] && v.days[k].solved) { n++; k = addDays(k, -1); }
    return n;
  }
  function solvedCount(v) { var n = 0; for (var k in v.days) if (v.days[k].solved) n++; return n; }
  // 열쇠: 연속 3일째에 하나, 그 뒤로 연속 7·14·21…일째마다 하나 (끊겨도 모은 열쇠는 남는다)
  function keyStep(run) { return run === 3 || (run > 3 && run % 7 === 0); }
  function keyInfo() {
    var v = dailyData(), days = Object.keys(v.days).filter(function (k) { return v.days[k].solved; }).sort(), earned = 0, run = 0, prev = null;
    days.forEach(function (k) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; prev = k; if (keyStep(run)) earned++; });
    var st = streak(v), nextAt = st < 3 ? 3 : (Math.floor(st / 7) + 1) * 7;
    var sv = load(SKEY, {}), opened = sv.opened || [];
    return { earned: earned, spare: Math.max(0, earned - opened.length), opened: opened, left: nextAt - st, streak: st };
  }

  // ── 이야기 진행 원본 (업적·봉인 문서용) ──
  function raw(c) { return load(c.storageKey, null); }
  function finished(c) { var s = raw(c); return !!(s && (s.ended === true || s.solved === true)); }
  function noHint(c) { var s = raw(c); if (!s || !(s.ended === true || s.solved === true)) return false; var hh = s.hints || {}; for (var k in hh) if (hh[k] > 0) return false; return true; }

  // ── 증거품 ──
  function evFound() { var v = load(EKEY, {}); v.found = v.found || {}; return v; }
  function evKey(e) { return e[0] + '/' + e[1] + '/' + e[4]; }
  function evOf(id) { return DATA.EVIDENCE.filter(function (e) { return e[0] === id; }); }
  function evCount(id) { var f = evFound().found; return (id ? evOf(id) : DATA.EVIDENCE).filter(function (e) { return f[evKey(e)]; }).length; }

  // ===== 이야기 화면: 숨은 증거품 자리 넣기 =====
  if (h.getAttribute('data-app-page') === 'play') {
    var caseId = new URLSearchParams(location.search).get('case');
    var mine = evOf(caseId);
    if (mine.length) {
      var toastEl = null, toastT = 0;
      var showToast = function (e, n) {
        if (!toastEl) { toastEl = d.createElement('div'); toastEl.className = 'ev-toast'; toastEl.setAttribute('role', 'status'); d.body.appendChild(toastEl); }
        toastEl.innerHTML = '<span class="ev-k">숨은 증거품 ' + n + '/' + mine.length + '</span><b>' + esc(e[4]) + '</b><small>' + esc(e[5]) + '</small>';
        toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
        clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 4200);
      };
      var place = function () {
        [].forEach.call(d.querySelectorAll('.v2-stage'), function (stage) {
          var pan = stage.querySelector('.v2-pan'); if (!pan) return;
          var sc = stage.dataset.scene, f = evFound().found;
          mine.forEach(function (e) {
            if (e[1] !== sc || f[evKey(e)] || pan.querySelector('[data-ev="' + evKey(e) + '"]')) return;
            var b = d.createElement('button'); b.type = 'button'; b.className = 'ev-spot'; b.dataset.ev = evKey(e);
            b.setAttribute('aria-label', '숨은 물건'); b.style.left = e[2] + '%'; b.style.top = e[3] + '%';
            b.addEventListener('click', function (ev) {
              ev.stopPropagation();
              var v = evFound(); v.found[evKey(e)] = Date.now(); store(EKEY, v);
              b.classList.add('got'); setTimeout(function () { b.remove(); }, 700);
              vib([15, 30, 15]); showToast(e, evCount(caseId));
            });
            pan.appendChild(b);
          });
        });
      };
      var mo = new MutationObserver(function () { place(); });
      d.addEventListener('DOMContentLoaded', function () { place(); mo.observe(d.body, { childList: true, subtree: true }); });
    }
  }

  d.addEventListener('ah-ready', function () {
    var A = window.__ah, app = A.app, el = A.el, buzz = A.buzz;
    var DL = window.__daily;

    // ===== 1. 오늘의 자물쇠 =====
    var slot = app.querySelector('.ah-daily');
    function drawDailyCard() {
      if (!slot || !DL) return;
      var v = dailyData(), t = today(), done = v.days[t] && v.days[t].solved, st = streak(v), P = DL.make(t);
      var now = new Date(), mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      var dots = '';
      for (var i = 0; i < 7; i++) { var dd = new Date(mon); dd.setDate(mon.getDate() + i); var k = ymd(dd); dots += '<i class="' + (v.days[k] && v.days[k].solved ? 'on' : '') + (k === t ? ' now' : '') + '"><b>' + DAYS[dd.getDay()] + '</b></i>'; }
      var ki = keyInfo();
      slot.innerHTML = '<button type="button" class="ad-card' + (done ? ' done' : '') + '"><span class="ad-txt"><span class="ad-top-l"><b>오늘의 자물쇠</b><span class="ad-date">' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' + DAYS[now.getDay()] + '</span></span><small>' +
        (done ? '열었어요 연속 ' + st + '일째' : '오늘은 ' + P.kind.short) + '</small>' +
        '<small class="ad-key"><i></i>' + (ki.spare ? '열쇠 ' + ki.spare + '개 사건 파일에서 봉인을 열 수 있어요' : (st && !done ? '연속 ' + st + '일째 ' : '') + '다음 열쇠까지 ' + ki.left + '일') + '</small></span>' +
        '<span class="ad-week">' + dots + '</span>' + (done ? '<span class="ad-mark">해제</span>' : '') + '</button>';
      slot.firstChild.addEventListener('click', function () { buzz(); openDaily(); });
    }
    window.__ahDaily = drawDailyCard;
    drawDailyCard();

    // ── 요일마다 다른 방탈출 장치 · 머리글 + 장치 + 푸는 손동작이 날마다 다르다 ──
    var NS = 'http://www.w3.org/2000/svg';
    function dialsHtml(P, labels) {
      var h = '';
      for (var i = 0; i < P.L; i++) h += '<div class="ad-dial-w">' + (labels ? '<span class="ad-lab">' + labels[i] + '</span>' : '') + '<div class="ad-dial" data-i="' + i + '"><button type="button" class="dn" aria-label="' + (i + 1) + '번째 숫자 내리기"></button><s class="p">9</s><b>0</b><s class="n">1</s><button type="button" class="up" aria-label="' + (i + 1) + '번째 숫자 올리기"></button></div></div>';
      return '<div class="ad-lock"><div class="ad-dials' + (labels ? ' labeled' : '') + '">' + h + '</div></div><button type="button" class="ad-open">열기</button>';
    }
    function bindDials(root, P, submit) {
      var val = [], dials = root.querySelectorAll('.ad-dial'); for (var i = 0; i < P.L; i++) val.push(0);
      function show() { [].forEach.call(dials, function (dl, i) { dl.querySelector('b').textContent = val[i]; dl.querySelector('.p').textContent = (val[i] + 9) % 10; dl.querySelector('.n').textContent = (val[i] + 1) % 10; }); }
      function turn(dl, i, k) { val[i] = (val[i] + k + 10) % 10; show(); buzz(); dl.style.setProperty('--from', (k > 0 ? 14 : -14) + 'px'); dl.classList.remove('tick'); void dl.offsetWidth; dl.classList.add('tick'); }
      [].forEach.call(dials, function (dl, i) {
        dl.querySelector('.up').addEventListener('click', function () { turn(dl, i, 1); });
        dl.querySelector('.dn').addEventListener('click', function () { turn(dl, i, -1); });
        var y0 = null, moved = 0;
        dl.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; moved = 0; }, { passive: true });
        dl.addEventListener('touchmove', function (e) { if (y0 == null) return; var dy = e.touches[0].clientY - y0; if (Math.abs(dy) > 26) { turn(dl, i, dy < 0 ? 1 : -1); y0 = e.touches[0].clientY; moved = 1; } }, { passive: true });
        dl.addEventListener('touchend', function (e) { if (moved) e.preventDefault(); y0 = null; });
      });
      root.querySelector('.ad-open').addEventListener('click', function () { submit(val.join(''), root.querySelector('.ad-lock')); });
    }
    // 디지털 도어락 키패드 (1~9 · 지우기 · 0 · 확인)
    function keypadHtml(P, cls) {
      var boxes = ''; for (var i = 0; i < P.L; i++) boxes += '<i></i>';
      var keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'del', 0, 'ok'].map(function (k) {
        return '<button type="button" class="kp-k' + (k === 'del' ? ' del' : k === 'ok' ? ' ok' : '') + '" data-k="' + k + '" aria-label="' + (k === 'del' ? '지우기' : k === 'ok' ? '확인' : k) + '">' + (k === 'del' ? '' : k === 'ok' ? '' : k) + '</button>';
      }).join('');
      return '<div class="kp ' + (cls || '') + '"><div class="kp-disp">' + boxes + '</div><div class="kp-keys">' + keys + '</div></div>';
    }
    function bindKeypad(root, P, submit) {
      var kp = root.querySelector('.kp'), disp = kp.querySelectorAll('.kp-disp i'), cur = [];
      function show() { [].forEach.call(disp, function (b, i) { b.textContent = cur[i] != null ? cur[i] : ''; b.classList.toggle('on', i < cur.length); }); }
      kp.addEventListener('click', function (e) {
        var b = e.target.closest('.kp-k'); if (!b) return; var k = b.dataset.k; buzz();
        if (k === 'del') cur.pop();
        else if (k === 'ok') { if (cur.length === P.L) { submit(cur.join(''), kp); cur = []; } else setMsg(P.L + '자리를 다 눌러요'); }
        else if (cur.length < P.L) cur.push(k);
        show();
      });
      show();
    }
    function segPath(sg, x, y, w, h) {
      var t = w * 0.16, m = h / 2;
      var R = { a: [x + t, y, w - 2 * t, t], d: [x + t, y + h - t, w - 2 * t, t], g: [x + t, y + m - t / 2, w - 2 * t, t], f: [x, y + t * 0.6, t, m - t * 0.9], b: [x + w - t, y + t * 0.6, t, m - t * 0.9], e: [x, y + m + t * 0.3, t, m - t * 0.9], c: [x + w - t, y + m + t * 0.3, t, m - t * 0.9] }[sg];
      return '<rect x="' + R[0].toFixed(1) + '" y="' + R[1].toFixed(1) + '" width="' + R[2].toFixed(1) + '" height="' + R[3].toFixed(1) + '" rx="' + (t / 2).toFixed(1) + '"/>';
    }
    function filmSvg(segsList, mirrored, notch) {
      var g = '';
      segsList.forEach(function (segs, k) { segs.forEach(function (sg) { g += segPath(sg, 22 + k * 56, 26, 38, 62); }); });
      var holes = ''; for (var i = 0; i < 12; i++) holes += '<rect x="' + (8 + i * 20) + '" y="5" width="9" height="7" rx="1.5"/><rect x="' + (8 + i * 20) + '" y="102" width="9" height="7" rx="1.5"/>';
      return '<svg viewBox="0 0 248 114" aria-hidden="true"><rect class="fm-base" x="0" y="0" width="248" height="114" rx="4"/><g class="fm-holes">' + holes + '</g>' +
        '<path class="fm-notch" d="' + (notch === 'l' ? 'M0 0h14l-14 14z' : 'M248 0h-14l14 14z') + '"/>' +
        '<g class="fm-ink"' + (mirrored ? ' transform="translate(248 0) scale(-1 1)"' : '') + '>' + g + '</g></svg>';
    }
    function clockFace(h, m, mirrored) {
      var ticks = '', nums = '';
      for (var k = 0; k < 60; k++) { var a = k * 6 * Math.PI / 180, r1 = k % 5 ? 88 : 82; ticks += '<line x1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (100 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 92).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 92).toFixed(1) + '" class="' + (k % 5 ? 'mi' : 'ma') + '"/>'; }
      for (var n = 1; n <= 12; n++) { var b = n * 30 * Math.PI / 180; nums += '<text x="' + (100 + Math.sin(b) * 69).toFixed(1) + '" y="' + (100 - Math.cos(b) * 69 + 5).toFixed(1) + '">' + n + '</text>'; }
      var face = '<circle cx="100" cy="100" r="96" class="rim"/><circle cx="100" cy="100" r="92" class="face"/>' + ticks + nums +
        '<line class="hh" x1="100" y1="100" x2="100" y2="54" transform="rotate(' + ((h % 12) * 30 + m * 0.5) + ' 100 100)"/><line class="mh" x1="100" y1="100" x2="100" y2="22" transform="rotate(' + (m * 6) + ' 100 100)"/><circle cx="100" cy="100" r="4.5" class="pin"/>';
      return mirrored ? '<g transform="translate(200 0) scale(-1 1)">' + face + '</g>' : face;
    }
    function clockSetterHtml(btn) {
      return '<div class="ad-clockw"><svg class="ad-clock" viewBox="0 0 200 200" role="img" aria-label="바늘을 끌어서 맞추는 시계">' + clockFace(10, 10) + '</svg><p class="ad-clock-read">지금 맞춘 시각 <b></b></p><p class="ad-clock-tip">긴바늘이나 짧은바늘 끝을 잡고 돌려요</p></div><button type="button" class="ad-open">' + btn + '</button>';
    }
    function bindClockSetter(root, submit) {
      var svg = root.querySelector('.ad-clock'), hh = svg.querySelector('.hh'), mh = svg.querySelector('.mh'), read = root.querySelector('.ad-clock-read b');
      var h = 10, m = 10, drag = null;
      function draw() { mh.setAttribute('transform', 'rotate(' + m * 6 + ' 100 100)'); hh.setAttribute('transform', 'rotate(' + ((h % 12) * 30 + m * 0.5) + ' 100 100)'); read.textContent = h + '시 ' + (m < 10 ? '0' : '') + m + '분'; }
      function ang(e) { var b = svg.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; }
      svg.addEventListener('pointerdown', function (e) {
        var a = ang(e), ma = m * 6, ha = (h % 12) * 30 + m * 0.5, b = svg.getBoundingClientRect();
        var dm = Math.min(Math.abs(a - ma), 360 - Math.abs(a - ma)), dh = Math.min(Math.abs(a - ha), 360 - Math.abs(a - ha));
        var dist = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / (b.width / 2);
        drag = dist > 0.62 ? 'm' : dh <= dm ? 'h' : 'm';
        svg.setPointerCapture(e.pointerId); move(e);
      });
      function move(e) {
        if (!drag) return; var a = ang(e);
        if (drag === 'm') { var nm = Math.round(a / 30) % 12 * 5; if (nm !== m) { m = nm; buzz(); } }
        else { var nh = Math.round(a / 30) % 12; nh = nh === 0 ? 12 : nh; if (nh !== h) { h = nh; buzz(); } }
        draw();
      }
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerup', function () { drag = null; });
      svg.addEventListener('pointercancel', function () { drag = null; });
      draw();
      root.querySelector('.ad-open').addEventListener('click', function () { submit(h + ':' + m, root.querySelector('.ad-clockw')); });
    }
    // 소리 (짧은 딸깍) — 앱 소리 설정과 상관없이 아주 작게, 금고·전등에서만
    var AC = null;
    function click(vol, freq, len) {
      try {
        AC = AC || new (window.AudioContext || window.webkitAudioContext)();
        var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
        o.type = 'square'; o.frequency.value = freq || 1800; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (len || 0.03));
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + (len || 0.03) + 0.01);
      } catch (e) {}
    }

    var GAMES = {
      // 월 · 투명 필름 두 장
      film: {
        html: function (P) {
          return '<div class="fm-stage"><div class="fm-card fa">' + filmSvg(P.A, false, 'l') + '</div><div class="fm-card fb">' + filmSvg(P.B, true, 'l') + '</div><p class="fm-tip">라이트박스</p></div>' +
            '<div class="fm-tools"><button type="button" class="fm-flip"><i></i>오른쪽 필름 뒤집기</button><button type="button" class="fm-reset">제자리로</button></div>' + dialsHtml(P);
        },
        bind: function (root, P, submit) {
          var st = root.querySelector('.fm-stage'), a = st.querySelector('.fa'), b = st.querySelector('.fb'), flipped = false, x = 0, y = 0, drag = null;
          function place() { b.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (flipped ? ' scaleX(-1)' : ''); }
          function home() { var sw = st.clientWidth; x = Math.max(16, sw - b.offsetWidth - 16) - 16; y = 150; st.classList.remove('aligned'); place(); }
          function check() {
            if (flipped && Math.abs(x) < 14 && Math.abs(y) < 14) { x = 0; y = 0; place(); if (!st.classList.contains('aligned')) { st.classList.add('aligned'); vib([10, 30, 10]); } }
            else st.classList.remove('aligned');
          }
          b.addEventListener('pointerdown', function (e) { drag = { sx: e.clientX - x, sy: e.clientY - y }; b.setPointerCapture(e.pointerId); b.classList.add('lift'); });
          b.addEventListener('pointermove', function (e) { if (!drag) return; x = e.clientX - drag.sx; y = Math.max(-10, Math.min(st.clientHeight - b.offsetHeight - 10, e.clientY - drag.sy)); place(); });
          function up() { if (!drag) return; drag = null; b.classList.remove('lift'); check(); }
          b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
          root.querySelector('.fm-flip').addEventListener('click', function () { flipped = !flipped; buzz(); b.classList.add('flipping'); setTimeout(function () { b.classList.remove('flipping'); }, 300); place(); check(); });
          root.querySelector('.fm-reset').addEventListener('click', function () { flipped = false; home(); });
          requestAnimationFrame(home);
          bindDials(root, P, submit);
        }
      },
      // 화 · 자외선 손전등
      uv: {
        html: function (P) {
          var marks = P.hidden.map(function (q) { return '<span class="uv-m" style="left:' + (q.x * 100).toFixed(1) + '%;top:' + (q.y * 100).toFixed(1) + '%;--r:' + q.rot.toFixed(0) + 'deg"><b>' + q.d + '</b><i>' + q.s + '</i></span>'; }).join('');
          var dec = P.decoys.map(function (q) {
            var svg = q.kind === 'hand' ? '<svg viewBox="0 0 40 50"><path d="M12 48c-6-6-10-14-8-22l2-10c1-3 5-3 5 0v10V4c0-3 5-3 5 0v20V2c0-3 5-3 5 0v22V5c0-3 5-3 5 0v24l4-6c2-3 6-1 4 2l-7 14c-3 6-8 9-15 9z"/></svg>'
              : q.kind === 'arrow' ? '<svg viewBox="0 0 60 30"><path d="M2 15h48M38 4l12 11-12 11" fill="none" stroke-width="3.5" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 50 30"><path d="M4 18c8-14 30-14 42-4-8 12-30 14-42 4z"/></svg>';
            return '<span class="uv-d ' + q.kind + '" style="left:' + (q.x * 100).toFixed(1) + '%;top:' + (q.y * 100).toFixed(1) + '%;--r:' + q.rot.toFixed(0) + 'deg">' + svg + '</span>';
          }).join('');
          return '<div class="uv-wall"><div class="uv-paint"></div><div class="uv-poster"><b>소등 시간</b><span>밤 11시 관리실</span></div><div class="uv-note"><small>문 비밀번호</small><b>' + P.noteOrder.join(' ') + '</b></div>' +
            '<div class="uv-hidden">' + marks + dec + '</div><div class="uv-dark"></div><div class="uv-torch"></div><p class="uv-tip">벽을 손가락으로 훑어 보세요</p></div>' + keypadHtml(P, 'kp-door');
        },
        bind: function (root, P, submit) {
          var w = root.querySelector('.uv-wall');
          function at(e) { var b = w.getBoundingClientRect(); w.style.setProperty('--x', (e.clientX - b.left) + 'px'); w.style.setProperty('--y', (e.clientY - b.top) + 'px'); }
          w.addEventListener('pointerdown', function (e) { w.setPointerCapture(e.pointerId); w.classList.add('lit'); at(e); });
          w.addEventListener('pointermove', function (e) { if (w.classList.contains('lit')) at(e); });
          function off() { w.classList.remove('lit'); }
          w.addEventListener('pointerup', off); w.addEventListener('pointercancel', off);
          bindKeypad(root, P, submit);
        }
      },
      // 수 · 깜빡이는 전등 (모스 부호)
      morse: {
        html: function (P) {
          var rows = P.chart.map(function (c) { return '<li><b>' + c[0] + '</b><span>' + c[1].split('').map(function (s) { return '<i class="' + (s === '.' ? 'dot' : 'dash') + '"></i>'; }).join('') + '</span></li>'; }).join('');
          return '<div class="mo-room"><div class="mo-cord"></div><div class="mo-bulb"><i></i></div><div class="mo-glow"></div>' +
            '<div class="mo-chart"><p>모스 부호 숫자</p><ul>' + rows + '</ul><div class="mo-torn"></div></div></div>' +
            '<div class="mo-tools"><button type="button" class="mo-restart">처음부터 다시</button><button type="button" class="mo-sound" aria-pressed="false">소리도 듣기</button></div>' + keypadHtml(P, 'kp-door');
        },
        bind: function (root, P, submit) {
          var room = root.querySelector('.mo-room'), U = 260, seq = [], timer2 = 0, k = 0, sound = false;
          P.code.forEach(function (c, i) { c.split('').forEach(function (s, j) { seq.push([1, s === '.' ? U : U * 3]); seq.push([0, j < c.length - 1 ? U : U * 3]); }); });
          seq[seq.length - 1] = [0, U * 9]; // 긴 어둠 = 처음부터
          function step() {
            var s = seq[k % seq.length]; k++;
            room.classList.toggle('on', !!s[0]);
            if (s[0] && sound) click(0.05, 660, s[1] / 1000);
            timer2 = setTimeout(step, s[1]);
          }
          function restart() { clearTimeout(timer2); k = 0; room.classList.remove('on'); timer2 = setTimeout(step, U * 4); }
          root.querySelector('.mo-restart').addEventListener('click', function () { buzz(); restart(); });
          var sb = root.querySelector('.mo-sound');
          sb.addEventListener('click', function () { sound = !sound; sb.setAttribute('aria-pressed', sound ? 'true' : 'false'); sb.textContent = sound ? '소리 끄기' : '소리도 듣기'; });
          restart();
          var stopper = new MutationObserver(function () { if (!d.body.contains(room) || wrap.hidden) { clearTimeout(timer2); stopper.disconnect(); } });
          stopper.observe(wrap, { attributes: true, childList: true });
          bindKeypad(root, P, submit);
        }
      },
      // 목 · 선반 물건 세기
      shelf: {
        html: function (P) {
          var COLS = { red: '#b5372c', blue: '#2f5d8a', yellow: '#d9a930' };
          function obj(o, c, x, base, s) {
            var f = COLS[c];
            if (o === 'cup') return '<g transform="translate(' + x + ' ' + base + ') scale(' + s + ')"><path d="M-9 0h18l-2-20h-14z" fill="' + f + '"/><path d="M8-16c7 0 7 10 0 10" fill="none" stroke="' + f + '" stroke-width="3"/><path d="M-7-17h14" stroke="rgba(255,255,255,.3)" stroke-width="1.5"/></g>';
            if (o === 'book') return '<g transform="translate(' + x + ' ' + base + ') scale(' + s + ')"><rect x="-6" y="-34" width="12" height="34" rx="1" fill="' + f + '"/><rect x="-6" y="-28" width="12" height="3" fill="rgba(255,255,255,.35)"/><rect x="-6" y="-8" width="12" height="2" fill="rgba(0,0,0,.25)"/></g>';
            if (o === 'bottle') return '<g transform="translate(' + x + ' ' + base + ') scale(' + s + ')"><path d="M-7 0v-18c0-4 4-6 4-10v-6h6v6c0 4 4 6 4 10v18z" fill="' + f + '"/><rect x="-3.5" y="-38" width="7" height="4" fill="#3a2a1a"/><rect x="-5" y="-14" width="10" height="7" fill="rgba(255,255,255,.55)"/></g>';
            return '<g transform="translate(' + x + ' ' + base + ') scale(' + s + ')"><rect x="-8" y="-3" width="16" height="3" fill="#7a6a55"/><rect x="-4" y="-26" width="8" height="23" rx="1" fill="' + f + '"/><path d="M0-27c-3-4 0-9 0-11 2 3 4 7 0 11z" fill="#ffcf6b"/></g>';
          }
          var svg = '<svg viewBox="0 0 320 300" class="sh-svg" aria-label="물건이 놓인 선반"><rect x="0" y="0" width="320" height="300" fill="#2a1f17"/><rect x="8" y="6" width="304" height="288" fill="#3a2a1e" stroke="#5a4231" stroke-width="4"/>';
          P.rows.forEach(function (row, ri2) {
            var base = 66 + ri2 * 70, n = row.length, gap = 280 / (n + 1);
            svg += '<rect x="10" y="' + base + '" width="300" height="7" fill="#7a5a3c"/><rect x="10" y="' + (base + 7) + '" width="300" height="3" fill="#24190f"/>';
            row.forEach(function (it, j) { var jit = ((j * 37 + ri2 * 13) % 9) - 4; svg += obj(it.obj, it.col, 20 + gap * (j + 1) + jit, base, 0.95 + ((j + ri2) % 3) * 0.08); });
          });
          svg += '</svg>';
          var labels = P.asks.map(function (a) { return '<svg viewBox="-14 -40 28 42" class="sh-ico">' + obj(a.obj, a.col, 0, 0, 0.9) + '</svg>'; });
          return '<div class="sh-wrap">' + svg + '</div><p class="sh-tip">자물쇠 칸 위 그림과 같은 물건만 세요 (' + P.asks.map(function (a) { return a.label; }).join(' · ') + ')</p>' + dialsHtml(P, labels);
        },
        bind: bindDials
      },
      // 금 · 연필 탁본 + 키패드
      rub: {
        html: function (P) {
          return '<div class="rb-pad"><div class="rb-ring"></div><canvas class="rb-cv"></canvas><p class="rb-tip">손가락으로 문질러 보세요</p></div>' +
            '<p class="rb-under">책상 옆 문의 키패드</p>' + keypadHtml(P, 'kp-phone');
        },
        bind: function (root, P, submit) {
          var pad = root.querySelector('.rb-pad'), cv = pad.querySelector('canvas'), ctx = cv.getContext('2d');
          var W, H, dpr = Math.min(2, window.devicePixelRatio || 1), mask, ind, gra;
          function setup() {
            W = pad.clientWidth; H = pad.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
            mask = d.createElement('canvas'); mask.width = cv.width; mask.height = cv.height;
            ind = d.createElement('canvas'); ind.width = cv.width; ind.height = cv.height;
            var ic = ind.getContext('2d'); ic.scale(dpr, dpr); ic.strokeStyle = '#000'; ic.fillStyle = '#000'; ic.lineCap = 'round'; ic.lineJoin = 'round';
            ic.font = '600 26px AppHand, sans-serif'; ic.fillText(P.start + '에서', W * 0.12, H * 0.3);
            // 화살표: 왼쪽에서 오른쪽으로 차례대로
            var n = P.arrows.length, cw = (W * 0.76) / n;
            P.arrows.forEach(function (a, i) {
              var cx = W * 0.12 + cw * i + cw / 2, cy = H * 0.62, L = Math.min(cw, 60) * 0.36, dx = { '→': 1, '←': -1 }[a] || 0, dy = { '↓': 1, '↑': -1 }[a] || 0;
              ic.lineWidth = 5; ic.beginPath(); ic.moveTo(cx - dx * L, cy - dy * L); ic.lineTo(cx + dx * L, cy + dy * L); ic.stroke();
              var hx = cx + dx * L, hy = cy + dy * L, px = -dy, py = dx; ic.beginPath(); ic.moveTo(hx - dx * 12 + px * 10, hy - dy * 12 + py * 10); ic.lineTo(hx, hy); ic.lineTo(hx - dx * 12 - px * 10, hy - dy * 12 - py * 10); ic.stroke();
            });
            ic.font = '600 15px AppHand, sans-serif'; ic.fillText('한 칸씩', W * 0.12, H * 0.86);
            gra = d.createElement('canvas'); gra.width = cv.width; gra.height = cv.height;
            // 연필심 결: 바탕은 고른 흑연색, 위에 비스듬한 연필 선을 겹친다
            var gc = gra.getContext('2d');
            gc.fillStyle = 'rgba(62,62,70,.78)'; gc.fillRect(0, 0, gra.width, gra.height);
            gc.lineCap = 'round';
            for (var i = 0; i < 900; i++) {
              var x0 = Math.random() * gra.width, y0 = Math.random() * gra.height, len = (20 + Math.random() * 50) * dpr;
              gc.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '35,35,42' : '95,95,104') + ',' + (0.12 + Math.random() * 0.2) + ')'; gc.lineWidth = (0.6 + Math.random() * 1.2) * dpr;
              gc.beginPath(); gc.moveTo(x0, y0); gc.lineTo(x0 + len * 0.86, y0 - len * 0.5); gc.stroke();
            }
            draw();
          }
          function draw() {
            ctx.clearRect(0, 0, cv.width, cv.height);
            ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(gra, 0, 0);
            ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(mask, 0, 0);
            ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(ind, 0, 0);
            ctx.globalCompositeOperation = 'source-over';
          }
          var last = null, rubbed = 0;
          function rub(e) {
            var b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * dpr, y = (e.clientY - b.top) * dpr, mc = mask.getContext('2d');
            mc.globalAlpha = 0.35; mc.fillStyle = '#000';
            var steps = last ? Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) / (6 * dpr))) : 1;
            for (var i = 1; i <= steps; i++) { var px = last ? last[0] + (x - last[0]) * i / steps : x, py = last ? last[1] + (y - last[1]) * i / steps : y; mc.beginPath(); mc.ellipse(px, py, 22 * dpr, 13 * dpr, -0.5, 0, Math.PI * 2); mc.fill(); }
            last = [x, y]; if (++rubbed === 6) pad.classList.add('rubbed'); draw();
          }
          cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); last = null; rub(e); });
          cv.addEventListener('pointermove', function (e) { if (e.buttons || e.pointerType === 'touch') rub(e); });
          cv.addEventListener('pointerup', function () { last = null; });
          (d.fonts && d.fonts.load ? d.fonts.load('600 20px AppHand') : Promise.resolve()).then(function () { requestAnimationFrame(setup); }, function () { requestAnimationFrame(setup); });
          bindKeypad(root, P, submit);
        }
      },
      // 토 · 찢어진 사진 (이발소 거울) → 시계 맞추기
      mirror: {
        html: function (P) {
          var scene = '<rect width="300" height="300" fill="#3b4a47"/><g opacity=".22">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<rect x="' + (i * 40 - 10) + '" y="0" width="14" height="300" fill="#cfe0d8"/>'; }).join('') + '</g>' +
            '<rect x="18" y="226" width="264" height="74" fill="#2a201a"/><rect x="18" y="222" width="264" height="8" fill="#6b5240"/>' +
            '<ellipse cx="150" cy="128" rx="112" ry="112" fill="#c9b48a"/><ellipse cx="150" cy="128" rx="102" ry="102" fill="#9fb2b0"/>' +
            '<g clip-path="url(#mrclip)"><rect x="40" y="20" width="220" height="220" fill="#b9c8c4"/><rect x="40" y="170" width="220" height="70" fill="#7d6b5c"/>' +
            '<g transform="translate(300 0) scale(-1 1)"><rect x="168" y="36" width="76" height="22" rx="3" fill="#b5372c"/><text x="206" y="52" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#fff">미루 이발소</text>' +
            '<g transform="translate(70 66) scale(.42)">' + clockFace(P.h, P.m, false) + '</g>' +
            '<rect x="186" y="120" width="10" height="70" fill="#d8cfc0"/><circle cx="191" cy="114" r="14" fill="#efe9dc"/><rect x="200" y="150" width="34" height="40" rx="4" fill="#4b3a2e"/></g>' +
            '<rect x="40" y="20" width="220" height="220" fill="url(#mrshine)"/></g>' +
            '<defs><clipPath id="mrclip"><ellipse cx="150" cy="128" rx="102" ry="102"/></clipPath><linearGradient id="mrshine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
            '<rect x="230" y="240" width="40" height="40" rx="4" fill="#8a3a2e"/><circle cx="56" cy="260" r="14" fill="#2f5d8a"/>';
          var tiles = '';
          for (var k = 0; k < 9; k++) { var tx = (k % 3) * 100, ty = Math.floor(k / 3) * 100; tiles += '<button type="button" class="mr-t" data-k="' + k + '" style="--r:' + P.rot[k] * 90 + 'deg" aria-label="사진 조각 ' + (k + 1) + '"><svg viewBox="' + tx + ' ' + ty + ' 100 100">' + scene + '</svg></button>'; }
          return '<div class="mr-frame"><div class="mr-grid">' + tiles + '</div><p class="mr-tip">조각을 누르면 돌아가요</p></div><div class="mr-after" hidden><p class="ad-h">사진 속은 거울이에요 이 이발소 시계의 진짜 시각은?</p>' + clockSetterHtml('이 시각이 맞다') + '</div>';
        },
        bind: function (root, P, submit) {
          var rot = P.rot.slice(), grid = root.querySelector('.mr-grid'), after = root.querySelector('.mr-after');
          grid.addEventListener('click', function (e) {
            var t = e.target.closest('.mr-t'); if (!t || grid.classList.contains('done')) return; var k = +t.dataset.k;
            rot[k] = rot[k] + 1; t.style.setProperty('--r', rot[k] * 90 + 'deg'); buzz();
            if (rot.every(function (x) { return x % 4 === 0; })) { setTimeout(function () { grid.classList.add('done'); vib([20, 40, 20]); after.hidden = false; setTimeout(function () { after.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 500); }, 350); }
          });
          bindClockSetter(after, submit);
        }
      },
      // 일 · 금고에 귀 대기 (오른쪽 → 왼쪽 → 오른쪽)
      safe: {
        html: function () {
          var ticks = '';
          for (var n = 0; n < 40; n++) { var a = n * 9, big = n % 5 === 0; ticks += '<line x1="100" y1="' + (big ? 14 : 18) + '" x2="100" y2="26" transform="rotate(' + a + ' 100 100)" class="' + (big ? 'tb' : 'ts') + '"/>' + (big ? '<text x="100" y="40" transform="rotate(' + a + ' 100 100)">' + n + '</text>' : ''); }
          return '<div class="sf-door"><div class="sf-leds"><i></i><i></i><i></i></div><div class="sf-dialw"><div class="sf-mark"></div><svg class="sf-dial" viewBox="0 0 200 200" role="img" aria-label="금고 다이얼"><circle cx="100" cy="100" r="96" class="sf-rim"/><circle cx="100" cy="100" r="88" class="sf-face"/><g class="sf-rot">' + ticks + '<circle cx="100" cy="100" r="44" class="sf-knob"/><circle cx="100" cy="100" r="36" class="sf-knob2"/></g></svg></div>' +
            '<div class="sf-ear"><span class="sf-wave"></span><span class="sf-wave"></span><span class="sf-wave"></span><b>청진기</b></div><p class="sf-now">지금 <b>0</b></p></div>' +
            '<p class="sf-tip">오른쪽(시계 방향)으로 돌리다 딸깍이 크게 들리면 멈추고 왼쪽으로, 다시 크게 들리면 오른쪽으로</p><button type="button" class="ad-open sf-handle">손잡이 돌리기</button>';
        },
        bind: function (root, P, submit) {
          var dial = root.querySelector('.sf-dial'), rotG = dial.querySelector('.sf-rot'), now = root.querySelector('.sf-now b'), ear = root.querySelector('.sf-ear'), leds = root.querySelectorAll('.sf-leds i');
          var theta = 0, lastA = null, num = 0, dir = 0, stage = 0, moved = 0;
          var need = [1, -1, 1];
          function numOf(t) { return ((Math.round(-t / 9) % 40) + 40) % 40; }
          function ang(e) { var b = dial.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI; }
          function pulse(big) { ear.classList.remove('hit', 'tick'); void ear.offsetWidth; ear.classList.add(big ? 'hit' : 'tick'); }
          function onNum(n2, dd) {
            var big = stage < 3 && dd === need[stage] && n2 === P.combo[stage];
            click(big ? 0.12 : 0.025, big ? 420 : 2200, big ? 0.06 : 0.015); pulse(big);
            if (big) vib(25);
          }
          function turnTo(t) {
            var dd = t > theta ? 1 : -1, before = num;
            if (dir && dd !== dir && moved > 4) {
              // 방향을 바꾼 순간: 지금 눈금이 이번 숫자면 한 칸 진행, 아니면 처음부터
              if (stage < 3 && dir === need[stage] && num === P.combo[stage]) { stage++; leds[stage - 1].classList.add('on'); click(0.14, 300, 0.08); vib([15, 30, 15]); }
              else if (stage > 0) { stage = 0; [].forEach.call(leds, function (l) { l.classList.remove('on'); }); setMsg('다이얼이 헛돈다 처음부터 오른쪽으로'); }
              moved = 0;
            }
            if (dd !== dir) moved = 0;
            dir = dd; theta = t; rotG.setAttribute('transform', 'rotate(' + theta + ' 100 100)');
            num = numOf(theta); now.textContent = num;
            if (num !== before) { moved++; onNum(num, dd); }
          }
          dial.addEventListener('pointerdown', function (e) { dial.setPointerCapture(e.pointerId); lastA = ang(e); });
          dial.addEventListener('pointermove', function (e) { if (lastA == null) return; var a = ang(e), da = a - lastA; if (da > 180) da -= 360; if (da < -180) da += 360; lastA = a; if (Math.abs(da) > 0.01) turnTo(theta + da); });
          function up() { lastA = null; }
          dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
          root.querySelector('.sf-handle').addEventListener('click', function () {
            // 세 번째 숫자에서 멈춘 채로 손잡이: 오른쪽으로 돌던 중이고 눈금이 맞으면 열린다
            var ok = stage === 2 && dir === 1 && num === P.combo[2];
            submit(ok ? P.answer : 'x' + stage, root.querySelector('.sf-door'), ok ? null : stage === 0 ? '꿈쩍도 않는다 처음부터 오른쪽으로' : '걸쇠가 덜 풀렸다 마지막 숫자를 찾아요');
          });
          root.__safe = { turnTo: function (t) { turnTo(t); }, state: function () { return { theta: theta, num: num, stage: stage }; } };
        }
      },
      lock: {
        html: function (P) {
          return '<p class="ad-h">자물쇠 옆에 남은 쪽지</p><ol class="ad-clues">' + P.clues.map(function (c) {
            return '<li><span class="ad-g">' + c.g.map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</span><span class="ad-t">' + c.text + '</span></li>';
          }).join('') + '</ol>' + dialsHtml(P);
        },
        bind: bindDials
      }
    };
    var setMsg = function () {};

    var wrap = el('div', 'ad-wrap'); wrap.hidden = true; d.body.appendChild(wrap);
    var timer = 0;
    function openDaily() {
      var day = today(), P = DL.make(day), v = dailyData(), rec = v.days[day] || { tries: 0, hint: false, start: Date.now() };
      if (!v.days[day]) { v.days[day] = rec; store(DKEY, v); }
      var tt = new Date(day + 'T12:00:00'), G = GAMES[P.type] || GAMES.lock;
      var dateLine = (tt.getMonth() + 1) + '월 ' + tt.getDate() + '일 ' + DAYS[tt.getDay()] + '요일 ' + P.kind.name;
      wrap.className = 'ad-wrap ad-k-' + P.type + (P.image ? ' has-photo' : '');
      wrap.innerHTML =
        '<div class="ad-top"><button type="button" class="ad-x" aria-label="닫기"></button><p>오늘의 자물쇠</p><span></span></div>' +
        '<div class="ad-body">' + (P.image ? '<div class="ad-scene"><img src="' + P.image + '" alt=""><div><small>' + dateLine + '</small><b>' + esc(P.title) + '</b><span>' + esc(P.how) + '</span></div></div>'
          : '<div class="ad-head"><small>' + dateLine + '</small><b>' + esc(P.title) + '</b><span>' + esc(P.how) + '</span></div>') +
        '<div class="ad-game">' + G.html(P) + '<p class="ad-msg" role="status"></p><button type="button" class="ad-hint">힌트 보기</button></div>' +
        '<div class="ad-done" hidden></div></div>';
      wrap.scrollTop = 0;
      wrap.hidden = false; requestAnimationFrame(function () { wrap.classList.add('open'); });
      history.pushState({ adOpen: 1 }, '');
      var msg = wrap.querySelector('.ad-msg'), game = wrap.querySelector('.ad-game');
      setMsg = function (t) { msg.textContent = t; };
      var topBar = wrap.querySelector('.ad-top');
      wrap.onscroll = function () { topBar.classList.toggle('solid', wrap.scrollTop > 120); };
      var NO = { film: ['자물쇠가 걸린다', '필름을 다시 겹쳐 본다'], uv: ['삑 틀린 번호입니다', '도어락이 짧게 운다', '기호 순서를 다시 본다'], morse: ['삑 틀린 번호입니다', '불빛을 다시 세어 본다'],
        shelf: ['고리가 꿈쩍도 않는다', '선반을 다시 센다'], rub: ['삑 틀린 번호입니다', '화살표를 다시 따라간다'], mirror: ['시계가 그 시각이 아니다', '거울이라는 걸 잊지 말자'], safe: ['꿈쩍도 않는다'], lock: ['철컥 걸린다 열리지 않는다', '고리가 꿈쩍도 않는다', '다이얼만 헛돌았다', '아니다 쪽지를 다시 본다'] };
      function submit(ans, shakeEl, extra) {
        var vv = dailyData(), r = vv.days[day] || rec;
        r.tries = (r.tries || 0) + 1;
        if (ans === P.answer) {
          var before = keyInfo().earned;
          r.solved = true; r.time = Math.round((Date.now() - (r.start || Date.now())) / 1000); vv.days[day] = r; store(DKEY, vv);
          vib([20, 40, 60]);
          setTimeout(function () { finish(r, false, keyInfo().earned > before); }, P.type === 'safe' ? 700 : 0);
        } else {
          vv.days[day] = r; store(DKEY, vv);
          var L = NO[P.type] || NO.lock;
          msg.textContent = extra || L[(r.tries - 1) % L.length];
          if (shakeEl) { shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); }
          vib(60);
        }
      }
      G.bind(game, P, submit);
      game.querySelector('.ad-hint').addEventListener('click', function () {
        var vv = dailyData(), r = vv.days[day] || rec;
        r.hint = true; vv.days[day] = r; store(DKEY, vv);
        msg.textContent = P.hint();
        this.disabled = true; this.textContent = '힌트를 봤어요';
      });
      if (rec.hint) game.querySelector('.ad-hint').click();
      if (rec.solved) finish(rec, true, false);
      wrap.querySelector('.ad-x').addEventListener('click', closeDaily);

      function finish(r, already, gotKey) {
        var vv = dailyData(), st = streak(vv), ki = keyInfo();
        wrap.querySelector('.ad-game').hidden = true;
        var box = wrap.querySelector('.ad-done'); box.hidden = false;
        var m = Math.floor((r.time || 0) / 60), s = (r.time || 0) % 60;
        box.innerHTML = '<div class="ad-stamp' + (r.hint ? ' silver' : '') + (already ? '' : ' pop') + '"><b>해제</b><small>' + esc(P.stamp) + '</small></div>' +
          '<div class="ad-res"><span><b>' + (r.tries || 1) + '번</b>시도</span>' + (r.time ? '<span><b>' + (m ? m + '분 ' : '') + s + '초</b>걸린 시간</span>' : '') + '<span><b>' + st + '일</b>연속</span></div>' +
          (gotKey ? '<div class="ad-gotkey"><i></i><span><b>열쇠 하나를 얻었어요</b><small>사건 파일의 봉인된 문서를 하나 열 수 있어요</small></span></div>'
            : '<p class="ad-keyline"><i></i>다음 열쇠까지 <b>' + ki.left + '일</b></p>') +
          '<p class="ad-next">' + (r.hint ? '힌트를 보고 열었어요 ' : '') + '다음 자물쇠까지 <b class="ad-cd"></b></p>' +
          (gotKey || ki.spare ? '<button type="button" class="ad-tofile">봉인된 문서 보러 가기</button>' : '') +
          '<button type="button" class="ad-share">결과 자랑하기</button>';
        function cd() { var n = new Date(), z = new Date(n); z.setHours(24, 0, 0, 0); var left = Math.max(0, z - n), hh = Math.floor(left / 36e5), mm = Math.floor(left % 36e5 / 6e4); var e = box.querySelector('.ad-cd'); if (e) e.textContent = hh + '시간 ' + mm + '분'; }
        cd(); clearInterval(timer); timer = setInterval(cd, 30000);
        var tf = box.querySelector('.ad-tofile');
        if (tf) tf.addEventListener('click', function () { closeDaily(); setTimeout(function () { var tb = app.querySelector('.ah-tabs [data-tab="record"]'); if (tb) tb.click(); setTimeout(function () { var s2 = app.querySelector('.sd-sec'); if (s2) s2.scrollIntoView({ behavior: 'smooth' }); }, 300); }, 260); });
        box.querySelector('.ad-share').addEventListener('click', function () {
          var txt = '미해제 오늘의 자물쇠 ' + (tt.getMonth() + 1) + '/' + tt.getDate() + ' ' + P.kind.name + '\n' + (r.tries || 1) + '번 만에 열었다 🔓 연속 ' + st + '일\nhttps://mihaeje.com';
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
    addEventListener('popstate', function () { closeDaily(true); closeDoc(true); });

    // ===== 2. 봉인된 문서 보기 =====
    var docWrap = el('div', 'sd-wrap'); docWrap.hidden = true; d.body.appendChild(docWrap);
    function openDoc(c, fresh) {
      var sdoc = DATA.SECRETS[c.id]; if (!sdoc) return;
      docWrap.innerHTML = '<div class="sd-dim"></div><div class="sd-box">' +
        (fresh ? '<div class="sd-seal break"><span>봉인</span></div>' : '') +
        '<div class="sd-paper' + (fresh ? ' late' : '') + '"><p class="sd-from">' + esc(c.title) + ' 그 뒤</p><h3>' + esc(sdoc.from) + '</h3>' +
        sdoc.lines.map(function (l) { return '<p class="sd-line">' + esc(l) + '</p>'; }).join('') + '</div>' +
        '<button type="button" class="sd-close">닫기</button></div>';
      docWrap.hidden = false; requestAnimationFrame(function () { docWrap.classList.add('open'); });
      history.pushState({ sdOpen: 1 }, '');
      docWrap.querySelector('.sd-close').addEventListener('click', function () { closeDoc(); });
      docWrap.querySelector('.sd-dim').addEventListener('click', function () { closeDoc(); });
      if (fresh) vib([30, 60, 30]);
    }
    function closeDoc(fromPop) {
      if (docWrap.hidden) return;
      docWrap.classList.remove('open'); setTimeout(function () { docWrap.hidden = true; }, 220);
      if (fromPop !== true && history.state && history.state.sdOpen) history.back();
      if (window.__appDrawRecord) window.__appDrawRecord();
    }

    // ===== 3. 사건 파일 (내 기록 자리) =====
    function achievements() {
      var cs = A.cases, col = A.col, v = dailyData(), ki = keyInfo();
      var fin = cs.filter(finished), nh = cs.filter(noHint), st = streak(v), sc = solvedCount(v), ev = evCount();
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
      list.push(['lock7', '일주일 연속', '오늘의 자물쇠 7일 연속', st, 7]);
      list.push(['lock30', '자물쇠 수집가', '오늘의 자물쇠 30번 열기', sc, 30]);
      list.push(['doc1', '첫 봉인 해제', '봉인된 문서 하나 열기', ki.opened.length, 1]);
      list.push(['docall', '그 뒤 이야기', '봉인된 문서 전부 열기', ki.opened.length, Object.keys(DATA.SECRETS).length]);
      list.push(['ev1', '눈썰미', '숨은 증거품 하나 찾기', ev, 1]);
      list.push(['evall', '증거품 수집가', '숨은 증거품 전부 찾기', ev, DATA.EVIDENCE.length]);
      return { list: list, fin: fin.length, nh: nh.length, st: st, ki: ki, ev: ev };
    }
    window.__appDrawRecord = function () {
      var box = app.querySelector('.ah-record'), ach = achievements(), cs = A.cases.slice().sort(function (a, b) { return String(a.number).localeCompare(String(b.number)); }), ki = ach.ki;
      var got = ach.list.filter(function (a) { return a[3] >= a[4]; }).length;
      var nDocs = cs.filter(function (c) { return DATA.SECRETS[c.id]; }).length;
      box.innerHTML =
        '<div class="af-stats"><div><b>' + ach.fin + '<small>/' + cs.length + '</small></b><span>사건 종결</span></div><div><b>' + ki.spare + '<small>개</small></b><span>남은 열쇠</span></div><div><b>' + ach.ev + '<small>/' + DATA.EVIDENCE.length + '</small></b><span>증거품</span></div></div>' +
        '<h3 class="af-h">사건 파일<small>' + ach.fin + '/' + cs.length + '</small></h3><div class="af-grid"></div>' +
        '<section class="sd-sec"><h3 class="af-h">봉인된 문서<small>' + ki.opened.length + '/' + nDocs + '</small></h3>' +
        '<p class="af-note">오늘의 자물쇠를 연속 3일째, 그 뒤로 7일마다 열쇠가 하나 생겨요 끝까지 푼 이야기의 그 뒤를 하나씩 열 수 있어요 다음 열쇠까지 ' + ki.left + '일</p><div class="sd-grid"></div></section>' +
        '<h3 class="af-h">숨은 증거품<small>' + ach.ev + '/' + DATA.EVIDENCE.length + '</small></h3><p class="af-note">이야기 장면 곳곳에 풀이와 상관없는 물건이 셋씩 숨어 있어요 그림을 눌러 찾아보세요</p><div class="ev-list"></div>' +
        '<h3 class="af-h">업적<small>' + got + '/' + ach.list.length + '</small></h3><ul class="af-ach"></ul>';
      var grid = box.querySelector('.af-grid');
      cs.forEach(function (c) {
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
      // 봉인된 문서
      var sg = box.querySelector('.sd-grid');
      cs.forEach(function (c) {
        if (!DATA.SECRETS[c.id]) return;
        var opened = ki.opened.indexOf(c.id) >= 0, fin = finished(c), can = !opened && fin && ki.spare > 0;
        var b = el('button', 'sd-card' + (opened ? ' opened' : can ? ' can' : fin ? ' wait' : ' locked'));
        b.type = 'button';
        b.innerHTML = '<span class="sd-env"><img src="' + A.cover(c, 480) + '" alt="" loading="lazy">' + (opened ? '' : '<span class="sd-wax"><span>봉인</span></span>') + '</span>' +
          '<span class="sd-t"><b>' + esc(c.title) + '</b><small>' + (opened ? esc(DATA.SECRETS[c.id].from) : can ? '열쇠로 열 수 있어요' : fin ? '열쇠가 필요해요' : '이야기를 끝내면 열려요') + '</small></span>';
        b.addEventListener('click', function () {
          buzz();
          if (opened) return openDoc(c, false);
          if (can) { var sv = load(SKEY, {}); sv.opened = (sv.opened || []).concat(c.id); store(SKEY, sv); openDoc(c, true); return; }
          if (!fin) A.openSheet(c);
          else { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
        });
        sg.appendChild(b);
      });
      // 숨은 증거품
      var evl = box.querySelector('.ev-list'), F = evFound().found;
      cs.forEach(function (c) {
        var items = evOf(c.id); if (!items.length) return;
        var n = items.filter(function (e) { return F[evKey(e)]; }).length;
        var row = el('div', 'ev-row');
        row.innerHTML = '<p class="ev-ep"><b>' + esc(c.title) + '</b><small>' + n + '/' + items.length + '</small></p><div class="ev-items">' + items.map(function (e) {
          return F[evKey(e)] ? '<span class="ev-it got"><b>' + esc(e[4]) + '</b><small>' + esc(e[5]) + '</small></span>' : '<span class="ev-it"><b>아직 못 찾음</b><small>' + esc(sceneName(c.id, e[1])) + ' 어딘가</small></span>';
        }).join('') + '</div>';
        evl.appendChild(row);
      });
      var ul = box.querySelector('.af-ach');
      ach.list.forEach(function (a) {
        var ok = a[3] >= a[4], cur = Math.min(a[3], a[4]);
        var ico = /^lock/.test(a[0]) ? 'key' : /^ev/.test(a[0]) ? 'eye' : /^doc/.test(a[0]) ? 'file' : /^(nohint|detective)$/.test(a[0]) ? 'star' : a[0] === 'hard' ? 'flame' : /^(cat|series)-/.test(a[0]) ? 'stack' : 'file';
        var C = 2 * Math.PI * 31, ring = ok || !cur ? '' : '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="none" stroke="#d4574a" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="' + (C * cur / a[4]).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>';
        var li = el('li', ok ? 'ok' : '', '<span class="af-badge" style="--ico:var(--app-ico-' + ico + ')">' + ring + '</span><span class="af-at"><b>' + esc(a[1]) + '</b><small>' + esc(a[2]) + '</small></span><span class="af-prog">' + cur + '/' + a[4] + '</span>');
        ul.appendChild(li);
      });
    };
    // 장면 이름 (증거품 위치 귀띔): 이야기 파일을 열지 않고 아는 이름만
    var SCENE_NAMES = {
      'garage/yard': '앞마당', 'garage/office': '사무실', 'garage/shop': '작업장', 'apartment/entrance': 'A동 현관', 'apartment/office': '관리실', 'apartment/unit': '301호',
      'radio/lobby': '로비', 'radio/studioB': 'B실', 'radio/archive': '보관실', 'station/hall': '중앙역 대합실', 'station/platform': '2번 승강장', 'station/surim': '수림역',
      'letter/sorting': '구분실', 'letter/breakroom': '집배원 휴게실', 'letter/alley': '골목', 'pet-home/home': '유나의 새집', 'pet-home/clinic': '동물병원', 'pet-home/mom': '엄마 집',
      'studio/front': '접수실', 'studio/table': '작업대', 'studio/darkroom': '암실', 'laundry/hall': '빨래방', 'laundry/store': '옆 편의점', 'laundry/alley': '뒷골목',
      'cat-invite/shop': '포장 가게', 'cat-invite/alley': '골목', 'cat-invite/end': '골목 끝', 'ohang/front': '오행당 문 앞', 'ohang/inside': '찻집 안', 'ohang/back': '뒷방'
    };
    function sceneName(id, sc) { return SCENE_NAMES[id + '/' + sc] || '장면'; }

    // ===== 4. 다음 이야기 예고 =====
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
