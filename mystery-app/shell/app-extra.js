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
  function hhmm(t) { var x = new Date(t); return pad(x.getHours()) + ':' + pad(x.getMinutes()); }
  function mmdd(t) { var x = new Date(t); return pad(x.getMonth() + 1) + '.' + pad(x.getDate()); }
  function ymd(t) { return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()); }
  function today() { return ymd(new Date()); }
  function addDays(s, k) { var t = new Date(s + 'T12:00:00'); t.setDate(t.getDate() + k); return ymd(t); }
  function load(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : def; } catch (e) { return def; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  // ── 연속 도장 · 열쇠 ──
  function dailyData() { var v = load(DKEY, {}); if (!v || typeof v !== 'object') v = {}; if (!v.days || typeof v.days !== 'object') v.days = {}; return v; }
  function streak(v) {
    var t = today(), k = v.days[t] && v.days[t].solved ? t : addDays(t, -1), n = 0;
    while (v.days[k] && v.days[k].solved) { n++; k = addDays(k, -1); }
    return n;
  }
  function solvedCount(v) { var n = 0; for (var k in v.days) if (v.days[k].solved) n++; return n; }
  // 열쇠: 처음 연속 3일째에 하나(한 번만), 그 뒤로는 연속 7·14·21…일째마다 하나 (끊겨도 모은 열쇠는 남는다)
  function keyStep(run, first) { return (run === 3 && first) || (run > 3 && run % 7 === 0); }
  function keyInfo() {
    var v = dailyData(), days = Object.keys(v.days).filter(function (k) { return v.days[k].solved; }).sort(), earned = 0, run = 0, prev = null;
    var got3 = false;
    days.forEach(function (k) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; prev = k; if (keyStep(run, !got3)) { earned++; if (run === 3) got3 = true; } });
    var st = streak(v), nextAt = st < 3 && !got3 ? 3 : (Math.floor(st / 7) + 1) * 7;
    var sv = load(SKEY, {}), opened = sv.opened || [];
    return { earned: earned, spare: Math.max(0, earned - opened.length), opened: opened, left: nextAt - st, streak: st };
  }

  // ── 이야기 진행 원본 (업적·봉인 문서용) ──
  function raw(c) { return load(c.storageKey, null); }
  function anyFin() { var a = window.__ah; return !!(a && (a.cases || []).some(finished)); }
  function finished(c) { var s = raw(c); return !!(s && (s.ended === true || s.solved === true)); }
  function noHint(c) { var s = raw(c); if (!s || !(s.ended === true || s.solved === true)) return false; var hh = s.hints || {}; for (var k in hh) if (hh[k] > 0) return false; return true; }

  // ── 재수사 기록 (사건 파일용) ──
  function rvRecGet() { var v = load('mihaeje-revisit-v1', {}); v.done = v.done || {}; return v; }
  // 재수사가 열리는 주: 기본은 목록 차례(2026-11-30 주가 0번), opens('YYYY-MM-DD' 월요일)가 있으면 그 주
  function rvWkOf(r, k) { return r.opens ? Math.floor((new Date(r.opens + 'T12:00:00') - new Date('2026-11-30T12:00:00')) / (7 * 864e5)) : k; }
  function rvOpenGet() { var R = DATA.REVISITS || [], w = Math.floor((new Date(today() + 'T12:00:00') - new Date('2026-11-30T12:00:00')) / (7 * 864e5)); return R.filter(function (r, k) { return rvWkOf(r, k) <= w; }); }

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
      var v = dailyData(), t = today(), rec = v.days[t], done = rec && rec.solved, st = streak(v), P = DL.make(t);
      var now = new Date(), ki = keyInfo();
      // 요일마다 단계가 정해져 있다: 월·화 초급, 수·목·금 중급, 토·일 고급 — 오늘 칸만 진하게
      var WHEN = ['월·화', '수·목·금', '토·일'];
      var cells = DL.LEVELS.map(function (nm, lv) {
        var on = lv === P.lv;
        var sub = !on ? WHEN[lv] : done ? (rec.start ? hhmm(rec.start + (rec.time || 0) * 1000) + ' 풀었어요' : '풀었어요') : '풀 수 있어요';
        return '<span class="lv' + (on ? ' on' : '') + (on && done ? ' done' : '') + '"><b>' + nm + '</b><small>' + sub + '</small></span>';
      }).join('');
      slot.innerHTML = '<section class="hm-sec"><div class="sh"><h2>오늘의 자물쇠</h2>' + (st ? '<span class="r">연속 ' + st + '일째</span>' : '') + '</div>' +
        '<button type="button" class="ad-card' + (done ? ' done' : '') + '" aria-label="오늘의 자물쇠 ' + esc(P.level + ' ' + P.kind.name) + (done ? ', 풀었어요' : '') + '">' +
        '<span class="dl-row"><span class="dl-date">' + pad(now.getMonth() + 1) + '.' + pad(now.getDate()) + '</span><span class="dl-what"><b>' + esc(P.kind.name) + '</b>' + esc(P.kind.short || '') + '</span></span>' +
        '<span class="dl-lv">' + cells + '</span>' +
        '<span class="dl-key">' + (ki.spare ? '열쇠 ' + ki.spare + '개 · ' + (anyFin() ? '사건 파일에서 봉인된 문서를 열 수 있어요' : '이야기를 끝내면 봉인된 문서를 열 수 있어요') : '다음 열쇠까지 ' + ki.left + '일') + '.</span></button></section>';
      slot.querySelector('.ad-card').addEventListener('click', function () { buzz(); openDaily(); });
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
    var KP_ABC = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };
    function keypadHtml(P, cls, abc) {
      var boxes = ''; for (var i = 0; i < P.L; i++) boxes += '<i></i>';
      var keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'del', 0, 'ok'].map(function (k) {
        return '<button type="button" class="kp-k' + (k === 'del' ? ' del' : k === 'ok' ? ' ok' : '') + '" data-k="' + k + '" aria-label="' + (k === 'del' ? '지우기' : k === 'ok' ? '확인' : k) + '">' + (k === 'del' ? '' : k === 'ok' ? '' : k + (abc ? '<small>' + (KP_ABC[k] || '&nbsp;') + '</small>' : '')) + '</button>';
      }).join('');
      return '<div class="kp ' + (cls || '') + (abc ? ' kp-abc' : '') + '"><div class="kp-disp">' + boxes + '</div><div class="kp-keys">' + keys + '</div></div>';
    }
    function bindKeypad(root, P, submit) {
      var kp = root.querySelector('.kp'), disp = kp.querySelectorAll('.kp-disp i'), cur = [];
      function show() { [].forEach.call(disp, function (b, i) { b.textContent = cur[i] != null ? cur[i] : ''; b.classList.toggle('on', i < cur.length); }); }
      kp.addEventListener('click', function (e) {
        var b = e.target.closest('.kp-k'); if (!b) return; var k = b.dataset.k; buzz();
        if (k === 'del') cur.pop();
        else if (k === 'ok') { if (cur.length === P.L) { submit(cur.join(''), kp); cur = []; } else setMsg(P.L + '자리를 다 눌러요.'); }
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
      var holes = ''; for (var i = 0; i < 12; i++) holes += '<rect x="' + (9.5 + i * 20) + '" y="5" width="9" height="7" rx="1.5"/><rect x="' + (9.5 + i * 20) + '" y="102" width="9" height="7" rx="1.5"/>'; // 좌우 대칭 (뒤집어도 구멍이 겹친다)
      return '<svg viewBox="0 0 248 114" aria-hidden="true"><rect class="fm-base" x="0" y="0" width="248" height="114" rx="4"/><g class="fm-holes">' + holes + '</g>' +
        '<path class="fm-notch" d="' + (notch === 'l' ? 'M0 0h14l-14 14z' : 'M248 0h-14l14 14z') + '"/>' +
        '<g class="fm-ink"' + (mirrored ? ' transform="translate(248 0) scale(-1 1)"' : '') + '>' + g + '</g></svg>';
    }
    function clockFace(h, m, mirrored, equal, bare) {
      var ticks = '', nums = '';
      for (var k = 0; k < 60; k++) { var a = k * 6 * Math.PI / 180, r1 = k % 5 ? 88 : 82; ticks += '<line x1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (100 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 92).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 92).toFixed(1) + '" class="' + (k % 5 ? 'mi' : 'ma') + '"/>'; }
      if (bare) nums = '<rect x="96" y="7" width="8" height="15" rx="1.5" class="top12"/>';
      else for (var n = 1; n <= 12; n++) { var b = n * 30 * Math.PI / 180; nums += '<text x="' + (100 + Math.sin(b) * 69).toFixed(1) + '" y="' + (100 - Math.cos(b) * 69 + 5).toFixed(1) + '">' + n + '</text>'; }
      var face = '<circle cx="100" cy="100" r="96" class="rim"/><circle cx="100" cy="100" r="92" class="face"/>' + ticks + nums +
        '<line class="hh' + (equal ? ' eq' : '') + '" x1="100" y1="100" x2="100" y2="' + (equal ? 36 : 54) + '" transform="rotate(' + ((h % 12) * 30 + m * 0.5) + ' 100 100)"/><line class="mh' + (equal ? ' eq' : '') + '" x1="100" y1="100" x2="100" y2="' + (equal ? 36 : 22) + '" transform="rotate(' + (m * 6) + ' 100 100)"/><circle cx="100" cy="100" r="4.5" class="pin"/>';
      return mirrored ? '<g transform="translate(200 0) scale(-1 1)">' + face + '</g>' : face;
    }
    function clockSetterHtml(btn) {
      return '<div class="ad-clockw"><svg class="ad-clock" viewBox="0 0 200 200" role="img" aria-label="바늘을 끌어서 맞추는 시계">' + clockFace(10, 10) + '</svg><p class="ad-clock-read">지금 맞춘 시각 <b></b></p></div><button type="button" class="ad-open">' + btn + '</button>';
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
        else { var nh = Math.round(((a - m * 0.5) + 360) % 360 / 30) % 12; nh = nh === 0 ? 12 : nh; if (nh !== h) { h = nh; buzz(); } }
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
      // 필름 겹치기 — 위 필름을 끌어 아래 필름에 겹친다 (중급부터 뒤집기)
      film: {
        html: function (P) {
          function svg(segsList, xf) {
            var w = 22 + segsList.length * 56 + 8;
            var g = ''; segsList.forEach(function (segs, k) { segs.forEach(function (sg) { g += segPath(sg, 22 + k * 56, 26, 38, 62); }); });
            var nh = Math.floor((w - 9 - 8) / 20) + 1, ox = (w - (nh - 1) * 20 - 9) / 2, holes = ''; // 가운데 맞춤: 뒤집어도 구멍이 같은 자리
            for (var i = 0; i < nh; i++) holes += '<rect x="' + (ox + i * 20) + '" y="5" width="9" height="7" rx="1.5"/><rect x="' + (ox + i * 20) + '" y="102" width="9" height="7" rx="1.5"/>';
            var t = xf === 'x' ? ' transform="translate(' + w + ' 0) scale(-1 1)"' : xf === 'xy' ? ' transform="translate(' + w + ' 114) scale(-1 -1)"' : '';
            return '<svg viewBox="0 0 ' + w + ' 114" aria-hidden="true"><rect class="fm-base" x="0" y="0" width="' + w + '" height="114" rx="4"/><g class="fm-holes">' + holes + '</g><g class="fm-ink"' + t + '>' + g + '</g></svg>';
          }
          return '<div class="fm-stage"><div class="fm-card fa" data-w="' + (30 + P.A.length * 56) + '">' + svg(P.A, '') + '</div><div class="fm-card fb" data-w="' + (30 + P.B.length * 56) + '">' + svg(P.B, P.flip) + '</div></div>' +
            '<div class="fm-tools"><button type="button" class="fm-fx">좌우 뒤집기</button><button type="button" class="fm-fy">위아래 뒤집기</button><button type="button" class="fm-reset">제자리</button></div>' + (P.word ? keypadHtml(P, 'kp-phone', true) : dialsHtml(P));
        },
        bind: function (root, P, submit) {
          var st = root.querySelector('.fm-stage'), a = st.querySelector('.fa'), b = st.querySelector('.fb'), fx = false, fy = false, x = 0, y = 0, drag = null;
          var needX = P.flip.indexOf('x') >= 0, needY = P.flip.indexOf('y') >= 0, unit = 1;
          // 한 칸 밀린 필름: 아래 필름 앞 칸이 판 밖으로 나가지 않게 위 필름을 한 칸 오른쪽에 둔다
          function size() { var maxW = Math.max(+a.dataset.w + (P.shift || 0) * 56, +b.dataset.w); unit = (st.clientWidth - 32) / maxW; a.style.width = (+a.dataset.w * unit) + 'px'; b.style.width = (+b.dataset.w * unit) + 'px'; a.style.left = (16 + (P.shift || 0) * 56 * unit) + 'px'; }
          function tx() { return 0; }
          function place() { b.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (fx ? -1 : 1) + ',' + (fy ? -1 : 1) + ')'; }
          function home() { size(); x = Math.max(0, st.clientWidth - b.offsetWidth - 32) / 2; y = st.clientHeight - b.offsetHeight - 32; st.classList.remove('aligned'); place(); }
          function check() {
            if (fx === needX && fy === needY && Math.abs(x - tx()) < 16 && Math.abs(y) < 16) { x = tx(); y = 0; place(); if (P.lv < 2 && !st.classList.contains('aligned')) { st.classList.add('aligned'); vib([10, 30, 10]); } }
            else st.classList.remove('aligned');
          }
          b.addEventListener('pointerdown', function (e) { drag = { sx: e.clientX - x, sy: e.clientY - y }; b.setPointerCapture(e.pointerId); b.classList.add('lift'); });
          b.addEventListener('pointermove', function (e) { if (!drag) return; x = e.clientX - drag.sx; y = Math.max(-8, Math.min(st.clientHeight - b.offsetHeight - 8, e.clientY - drag.sy)); place(); });
          function up() { if (!drag) return; drag = null; b.classList.remove('lift'); check(); }
          b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
          root.querySelector('.fm-fx').addEventListener('click', function () { fx = !fx; buzz(); b.classList.add('flipping'); setTimeout(function () { b.classList.remove('flipping'); }, 300); place(); check(); });
          root.querySelector('.fm-fy').addEventListener('click', function () { fy = !fy; buzz(); b.classList.add('flipping'); setTimeout(function () { b.classList.remove('flipping'); }, 300); place(); check(); });
          root.querySelector('.fm-reset').addEventListener('click', function () { fx = fy = false; home(); });
          requestAnimationFrame(home);
          (P.word ? bindKeypad : bindDials)(root, P, submit);
          root.__film = { state: function () { return { x: x, y: y, fx: fx, fy: fy, tx: tx() }; } };
        }
      },
      // 손전등 — 어두운 판을 훑으면 숨은 숫자가 비친다
      uv: {
        html: function (P) {
          var marks = P.hidden.map(function (q) { return '<span class="uv-m" style="left:' + (q.x * 100).toFixed(1) + '%;top:' + (q.y * 100).toFixed(1) + '%;--r:' + q.rot.toFixed(0) + 'deg"><b>' + q.d + '</b><i>' + q.s + '</i></span>'; }).join('');
          var dec = P.decoys.map(function (q) {
            var svg = q.kind === 'arrow' ? '<svg viewBox="0 0 60 30"><path d="M2 15h48M38 4l12 11-12 11" fill="none" stroke-width="3.5" stroke-linecap="round"/></svg>'
              : q.kind === 'ring' ? '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="14" fill="none" stroke-width="3"/></svg>'
              : q.kind === 'cross' ? '<svg viewBox="0 0 40 40"><path d="M8 8l24 24M32 8L8 32" fill="none" stroke-width="3.5" stroke-linecap="round"/></svg>' : '<svg viewBox="0 0 50 30"><path d="M4 18c8-14 30-14 42-4-8 12-30 14-42 4z"/></svg>';
            return '<span class="uv-d ' + q.kind + '" style="left:' + (q.x * 100).toFixed(1) + '%;top:' + (q.y * 100).toFixed(1) + '%;--r:' + q.rot.toFixed(0) + 'deg">' + svg + '</span>';
          }).join('');
          return '<div class="uv-order"><span>순서</span><b>' + P.noteOrder.map(function (s) { return '<i>' + s + '</i>'; }).join('') + '</b></div>' +
            '<div class="uv-wall' + (P.strip ? ' has-strip' : '') + '" style="--rad:' + P.radius + 'px">' + (P.strip ? '<div class="uv-sn"><span>S/N</span><b>' + P.strip.map(function (x, k) { return '<i>' + x + '<small>' + (k + 1) + '</small></i>'; }).join('') + '</b></div>' : '') + '<div class="uv-hidden" aria-hidden="true">' + marks + dec + '</div><div class="uv-torch"></div>' + (P.lv ? '' : '<p class="uv-tip">문질러서 비춰 보세요</p>') + '</div>' + keypadHtml(P);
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
      // 깜빡이는 불빛 — 모스 부호
      morse: {
        html: function (P) {
          var rows = P.chart.map(function (c) { return '<li><b>' + c[0] + '</b><span>' + c[1].split('').map(function (s) { return '<i class="' + (s === '.' ? 'dot' : 'dash') + '"></i>'; }).join('') + '</span></li>'; }).join('');
          return '<div class="mo-board"><div class="mo-lamp"><i></i>' + (P.lv ? '<span class="mo-plate">긴 어둠 뒤부터</span>' : '') + '</div><div class="mo-chart' + (P.chart.length > 6 ? ' full' : '') + (P.test ? ' test' : '') + '">' + (P.test ? '<p class="mo-tag">시험 신호</p>' : '') + '<ul>' + rows + '</ul>' + (P.test ? '' : P.chart.length < 10 ? '<p>나머지는 지워졌어요</p>' : '') + '</div></div>' +
            '<div class="mo-tools"><button type="button" class="mo-restart">처음부터</button><button type="button" class="mo-sound" aria-pressed="false">소리 켜기</button></div>' + keypadHtml(P);
        },
        bind: function (root, P, submit) {
          var board = root.querySelector('.mo-board'), U = P.unit, seq = [], timer2 = 0, k = 0, sound = false;
          P.code.forEach(function (c) { c.split('').forEach(function (s, j) { seq.push([1, s === '.' ? U : U * 3]); seq.push([0, j < c.length - 1 ? U : U * 3]); }); });
          seq[seq.length - 1] = [0, U * 9];
          function step() { if (!d.body.contains(board) || wrap.hidden) return; var s = seq[k % seq.length]; k++; board.classList.toggle('on', !!s[0]); if (s[0] && sound) click(0.05, 660, s[1] / 1000); timer2 = setTimeout(step, s[1]); }
          function restart() { clearTimeout(timer2); k = 0; board.classList.remove('on'); timer2 = setTimeout(step, U * 4); }
          root.querySelector('.mo-restart').addEventListener('click', function () { buzz(); restart(); });
          var sb = root.querySelector('.mo-sound');
          sb.addEventListener('click', function () { sound = !sound; sb.setAttribute('aria-pressed', sound ? 'true' : 'false'); sb.textContent = sound ? '소리 끄기' : '소리 켜기'; });
          restart();
          bindKeypad(root, P, submit);
        }
      },
      // 모양 세기 (고급: CCTV 두 장면 — 사라진 것만)
      count: {
        html: function (P) {
          function shape(s, hex, cx, cy, r, rot) {
            var tr = ' transform="rotate(' + rot + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')"';
            if (s === 'circle') return '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r * 0.92).toFixed(1) + '" fill="' + hex + '"/>';
            if (s === 'square') return '<rect x="' + (cx - r * 0.8).toFixed(1) + '" y="' + (cy - r * 0.8).toFixed(1) + '" width="' + (r * 1.6).toFixed(1) + '" height="' + (r * 1.6).toFixed(1) + '" rx="' + (r * 0.12).toFixed(1) + '" fill="' + hex + '"' + tr + '/>';
            if (s === 'tri') return '<path d="M' + cx.toFixed(1) + ' ' + (cy - r).toFixed(1) + 'L' + (cx + r * 0.95).toFixed(1) + ' ' + (cy + r * 0.72).toFixed(1) + 'H' + (cx - r * 0.95).toFixed(1) + 'Z" fill="' + hex + '"' + tr + '/>';
            var pts = []; for (var i = 0; i < 10; i++) { var a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; pts.push((cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1)); }
            return '<path d="M' + pts.join('L') + 'Z" fill="' + hex + '"' + tr + '/>';
          }
          var S = 300;
          function board(items, cls) { var g = '<g class="' + cls + '">'; items.forEach(function (it) { g += shape(it.shape, it.hex, it.x * S, it.y * S, it.sz * S, it.rot); }); return g + '</g>'; }
          if (P.cctv) {
            var cam = '<svg viewBox="-10 -10 320 320" class="ct-svg" aria-label="CCTV 화면">' + board(P.items, 'f1') + board(P.items2, 'f2') + '</svg>';
            var lab = P.asks.map(function (a) { return '<svg viewBox="-12 -12 24 24" class="ct-ico" aria-label="' + a.label + '"><circle cx="0" cy="0" r="9.5" fill="' + a.hex + '" opacity=".22"/><circle cx="0" cy="0" r="9.5" fill="none" stroke="' + a.hex + '" stroke-width="2" stroke-dasharray="3 2.4"/><path d="M-5 0h10" stroke="' + a.hex + '" stroke-width="3" stroke-linecap="round"/></svg>'; });
            return '<div class="ct-board cc-cam" data-f="1">' + cam + '<span class="cc-rec">REC</span><span class="cc-ts"><b class="t1">CAM 2 ' + P.t1 + '</b><b class="t2">CAM 2 ' + P.t2 + '</b></span></div>' +
              '<div class="cc-sw" role="group" aria-label="장면"><button type="button" data-f="1" aria-pressed="true">' + P.t1 + '</button><button type="button" data-f="2" aria-pressed="false">' + P.t2 + '</button></div>' + dialsHtml(P, lab);
          }
          var svg = '<svg viewBox="-10 -10 320 320" class="ct-svg" aria-label="모양이 흩어진 판">' + board(P.items, 'f1') + '</svg>';
          var labels = P.asks.map(function (a) {
            var inner = a.kind === 'shape' ? shape(a.shape, 'none', 0, 0, 9.5, 0).replace('fill="none"', 'fill="none" stroke="#1d1f23" stroke-width="2.2" stroke-linejoin="round"')
              : a.kind === 'color' ? '<circle cx="0" cy="0" r="10" fill="' + a.hex + '"/><path d="M0-6v12M-5.2-3l10.4 6M-5.2 3l10.4-6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>' : shape(a.shape, a.hex, 0, 0, 10, 0);
            return '<svg viewBox="-12 -12 24 24" class="ct-ico" aria-label="' + a.label + '">' + inner + '</svg>';
          });
          return '<div class="ct-board">' + svg + '</div>' + dialsHtml(P, labels);
        },
        bind: function (root, P, submit) {
          if (P.cctv) {
            var cam = root.querySelector('.cc-cam'), sw = root.querySelector('.cc-sw');
            sw.addEventListener('click', function (e) {
              var b = e.target.closest('button'); if (!b) return; buzz();
              cam.dataset.f = b.dataset.f; [].forEach.call(sw.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
            });
          }
          bindDials(root, P, submit);
        }
      },
      // 문질러 찾기
      rub: {
        html: function (P) {
          return '<div class="rb-pad"><canvas class="rb-cv"></canvas><p class="rb-tip">문질러 보세요</p></div>' + keypadHtml(P, 'kp-light');
        },
        bind: function (root, P, submit) {
          var pad = root.querySelector('.rb-pad'), cv = pad.querySelector('canvas'), ctx = cv.getContext('2d');
          var W, H, dpr = Math.min(2, window.devicePixelRatio || 1), mask, ind, gra;
          function setup() {
            W = pad.clientWidth; H = pad.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
            mask = d.createElement('canvas'); mask.width = cv.width; mask.height = cv.height;
            ind = d.createElement('canvas'); ind.width = cv.width; ind.height = cv.height;
            var ic = ind.getContext('2d'); ic.scale(dpr, dpr); ic.strokeStyle = '#000'; ic.fillStyle = '#000'; ic.lineCap = 'round'; ic.lineJoin = 'round';
            ic.font = '700 22px AppSans, sans-serif';
            if (P.hideStart) { ic.fillText('에서 출발', W * 0.08 + 30, H * 0.24); ic.save(); ic.lineWidth = 3.2; var bx = W * 0.08 - 2, by = H * 0.24 - 21; ic.beginPath(); ic.moveTo(bx, by + 4); for (var sc = 0; sc < 7; sc++) { ic.lineTo(bx + 4 + sc * 3.6, by + (sc % 2 ? 2 : 22)); ic.lineTo(bx + 6 + sc * 3.6, by + (sc % 2 ? 22 : 3)); } ic.stroke(); ic.beginPath(); ic.moveTo(bx - 1, by + 12); ic.bezierCurveTo(bx + 8, by + 4, bx + 18, by + 22, bx + 30, by + 9); ic.stroke(); ic.restore(); }
            else ic.fillText(P.start + '에서 출발', W * 0.08, H * 0.24);
            var n = P.arrows.length, cols = Math.min(n, 6), cw = (W * 0.84) / cols;
            P.arrows.forEach(function (a, i) {
              var ch = a.charAt(0), dbl = a.length > 1;
              var cx = W * 0.08 + cw * i + cw / 2, cy = H * 0.6, L = Math.min(cw, 56) * 0.36, dx = { '→': 1, '←': -1 }[ch] || 0, dy = { '↓': 1, '↑': -1 }[ch] || 0;
              ic.lineWidth = 5; ic.beginPath(); ic.moveTo(cx - dx * L, cy - dy * L); ic.lineTo(cx + dx * L, cy + dy * L); ic.stroke();
              var px = -dy, py = dx;
              [0, dbl ? 10 : -1].forEach(function (back) { if (back < 0) return; var hx = cx + dx * (L - back), hy = cy + dy * (L - back); ic.beginPath(); ic.moveTo(hx - dx * 11 + px * 9, hy - dy * 11 + py * 9); ic.lineTo(hx, hy); ic.lineTo(hx - dx * 11 - px * 9, hy - dy * 11 - py * 9); ic.stroke(); });
            });
            gra = d.createElement('canvas'); gra.width = cv.width; gra.height = cv.height;
            var gc = gra.getContext('2d'); gc.fillStyle = 'rgba(52,54,60,.86)'; gc.fillRect(0, 0, gra.width, gra.height); gc.lineCap = 'round';
            for (var i = 0; i < 900; i++) {
              var x0 = Math.random() * gra.width, y0 = Math.random() * gra.height, len = (20 + Math.random() * 50) * dpr;
              gc.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '30,31,36' : '92,94,102') + ',' + (0.12 + Math.random() * 0.2) + ')'; gc.lineWidth = (0.6 + Math.random() * 1.2) * dpr;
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
          (d.fonts && d.fonts.load ? d.fonts.load('700 20px AppSans') : Promise.resolve()).then(function () { requestAnimationFrame(setup); }, function () { requestAnimationFrame(setup); });
          bindKeypad(root, P, submit);
        }
      },
      // 조각 시계 — 조각을 돌려 맞추면 시계 (중급부터 거울에 비친 시계)
      mirror: {
        html: function (P) {
          var g = P.g, cell = 300 / g;
          var face = '<rect width="300" height="300" fill="#1d2126"/><g transform="translate(25 25) scale(1.25)">' + clockFace(P.dh, P.dm, P.mirrored, P.equal, P.bare) + '</g>' +
            '<g' + (P.mirrored ? ' transform="translate(300 0) scale(-1 1)"' : '') + '><text x="150" y="292" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" letter-spacing="3" fill="#8c949c">MIRU CLOCK</text><rect x="12" y="12" width="34" height="8" rx="2" fill="#cf2a1f"/></g>';
          var tiles = '';
          for (var k = 0; k < g * g; k++) { var tx = (k % g) * cell, ty = Math.floor(k / g) * cell; tiles += '<button type="button" class="mr-t" data-k="' + k + '" style="--r:' + P.rot[k] * 90 + 'deg" aria-label="조각 ' + (k + 1) + '"><svg viewBox="' + tx + ' ' + ty + ' ' + cell + ' ' + cell + '">' + face + '</svg></button>'; }
          return (P.fast ? '<p class="mr-note">이 시계는 ' + P.fast + '분 빠르게 맞춰져 있다</p>' : '') + '<div class="mr-frame"><div class="mr-grid" style="--g:' + g + '">' + tiles + '</div></div><div class="mr-after" hidden>' + clockSetterHtml('이 시각이 맞다') + '</div>';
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
      // 금고 다이얼 — 맞는 눈금에서만 딸깍이 크다, 오른쪽·왼쪽 번갈아
      safe: {
        html: function (P) {
          var ticks = '', leds = '';
          for (var n = 0; n < 40; n++) { var a = n * 9, big = n % 5 === 0; ticks += '<line x1="100" y1="' + (big ? 14 : 18) + '" x2="100" y2="26" transform="rotate(' + a + ' 100 100)" class="' + (big ? 'tb' : 'ts') + '"/>' + (big ? '<text x="100" y="40" transform="rotate(' + a + ' 100 100)">' + n + '</text>' : ''); }
          for (var i = 0; i < P.combo.length; i++) leds += '<i>' + (P.blind ? '' : '<b>' + (i % 2 ? '←' : '→') + '</b>') + '</i>';
          // 고급: 자주 돌린 눈금엔 손때가 묻어 있다 (비밀번호 숫자 + 하나 더)
          if (P.worn) P.worn.forEach(function (n) { ticks += '<ellipse cx="100" cy="21" rx="5.5" ry="7.5" class="sf-worn" transform="rotate(' + n * 9 + ' 100 100)"/>'; });
          return '<div class="sf-door"><div class="sf-leds">' + leds + '</div><div class="sf-dialw"><div class="sf-mark"></div><span class="sf-r" aria-hidden="true">R →</span><svg class="sf-dial" viewBox="0 0 200 200" role="img" aria-label="금고 다이얼"><circle cx="100" cy="100" r="96" class="sf-rim"/><circle cx="100" cy="100" r="88" class="sf-face"/><g class="sf-rot">' + ticks + '<circle cx="100" cy="100" r="44" class="sf-knob"/><circle cx="100" cy="100" r="36" class="sf-knob2"/></g></svg></div>' +
            '<div class="sf-ear"><span class="sf-wave"></span><span class="sf-wave"></span><span class="sf-wave"></span></div><p class="sf-now"><b>0</b></p></div><button type="button" class="ad-open sf-handle">손잡이 돌리기</button>';
        },
        bind: function (root, P, submit) {
          var dial = root.querySelector('.sf-dial'), rotG = dial.querySelector('.sf-rot'), now = root.querySelector('.sf-now b'), ear = root.querySelector('.sf-ear'), leds = root.querySelectorAll('.sf-leds i');
          var theta = 0, lastA = null, num = 0, dir = 0, stage = 0, moved = 0, N = P.combo.length, armed = false;
          function near(n2, t) { var d2 = Math.abs(n2 - t); return Math.min(d2, 40 - d2) <= 1; }
          function need(s) { return s % 2 ? -1 : 1; }
          function numOf(t) { return ((Math.round(-t / 9) % 40) + 40) % 40; }
          function ang(e) { var b = dial.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180 / Math.PI; }
          function pulse(lv) { ear.classList.remove('hit', 'mid', 'tick'); void ear.offsetWidth; ear.classList.add(lv === 2 ? 'hit' : lv === 1 ? 'mid' : 'tick'); }
          function onNum(n2, dd) {
            var big = stage < N && dd === need(stage) && n2 === P.combo[stage];
            if (big) armed = true; else if (armed && !near(n2, P.combo[stage])) armed = false;
            // 고급: 근처 눈금(±1·2)에서도 중간 크기 딸깍이 난다
            var dist = stage < N ? Math.min((n2 - P.combo[stage] + 40) % 40, (P.combo[stage] - n2 + 40) % 40) : 99, mid = !big && P.noisy && dist > 0 && dist <= 2;
            click(big ? 0.12 : mid ? 0.07 : 0.025, big ? 420 : mid ? 700 : 2200, big ? 0.06 : mid ? 0.04 : 0.015); pulse(big ? 2 : mid ? 1 : 0); if (big) vib(25); else if (mid) vib(10);
          }
          function turnTo(t) {
            var dd = t > theta ? 1 : -1, before = num;
            // 방향을 바꾸는 순간: 큰 딸깍을 들은 숫자(±1 눈금까지 봐줌)에서 바꾸면 한 칸 걸린다 — 멈췄다 바꿔도 된다
            if (dir && dd !== dir) {
              if (armed && stage < N - 1 && near(num, P.combo[stage])) { stage++; armed = false; leds[stage - 1].classList.add('on'); click(0.14, 300, 0.08); vib([15, 30, 15]); setMsg('걸쇠 하나가 걸렸어요.'); }
              else if (!armed && stage > 0 && moved > 4) { stage = 0; [].forEach.call(leds, function (l) { l.classList.remove('on'); }); setMsg(P.blind ? '다이얼이 헛돌아요.' : '다이얼이 헛돌아요. 처음부터 오른쪽으로 돌려요.'); }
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
            var ok = stage === N - 1 && (armed || (dir === need(N - 1) && num === P.combo[N - 1]));
            if (ok) leds[N - 1].classList.add('on');
            submit(ok ? P.answer : 'x' + stage, root.querySelector('.sf-door'), ok ? null : P.blind ? (stage === 0 ? '꿈쩍도 안 해요.' : '걸쇠가 덜 풀렸어요.') : stage === 0 ? '꿈쩍도 안 해요. 처음부터 오른쪽으로 돌려요.' : '걸쇠가 덜 풀렸어요. 마지막 숫자를 찾아요.');
          });
          root.__safe = { turnTo: turnTo, state: function () { return { theta: theta, num: num, stage: stage }; } };
        }
      },
      lock: {
        html: function (P) {
          return '<ol class="ad-clues"><li class="ad-rule">같은 숫자는 두 번 쓰지 않음</li>' + P.clues.map(function (c) {
            return '<li><span class="ad-g">' + c.g.map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</span><span class="ad-t">' + c.text + '</span></li>';
          }).join('') + '</ol>' + dialsHtml(P);
        },
        bind: bindDials
      },
      // 마지막 장 — 앞 네 문제에서 얻은 조각(답)과 점 띠
      meta: {
        html: function (P) {
          var cards = P.parts.map(function (q) { return '<div class="mt-card"><span class="mt-sym">' + q.sym + '</span><small>' + esc(q.name) + '</small><b>' + q.digits.split('').map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</b></div>'; }).join('');
          var band = P.picks.map(function (pk) { var dots = ''; for (var i = 0; i < pk.n; i++) dots += '<i></i>'; return '<span><b>' + pk.sym + '</b><em>' + dots + '</em></span>'; }).join('');
          return '<div class="mt-cards">' + cards + '</div><div class="mt-band">' + band + '</div>' + keypadHtml(P);
        },
        bind: function (root, P, submit) { bindKeypad(root, P, submit); }
      }
    };
    var setMsg = function () {};

    // ── 퍼즐 화면 (오늘의 자물쇠 · 문제집 같이 씀) ──
    var BKEY = 'mihaeje-book-v1';
    function bookData() { var v = load(BKEY, {}); v.lv = v.lv || {}; return v; }
    function recGet(P) { if (P.mode === 'daily') return dailyData().days[P.day]; var b = bookData(); return (b.lv[P.lv] || {})[P.idx]; }
    function recSet(P, r) {
      if (P.mode === 'daily') { var v = dailyData(); v.days[P.day] = r; store(DKEY, v); return; }
      var b = bookData(); b.lv[P.lv] = b.lv[P.lv] || {}; b.lv[P.lv][P.idx] = r; store(BKEY, b);
    }
    var wrap = el('div', 'ad-wrap'); wrap.hidden = true; d.body.appendChild(wrap);
    var timer = 0;
    var NO = { film: ['자물쇠가 걸려요.', '필름을 다시 겹쳐 보세요.'], uv: ['삑, 틀린 번호예요.', '순서를 다시 보세요.'], morse: ['삑, 틀린 번호예요.', '불빛을 다시 세어 보세요.'],
      count: ['고리가 꿈쩍도 안 해요.', '다시 세어 보세요.'], rub: ['삑, 틀린 번호예요.', '화살표를 다시 따라가 보세요.'], mirror: ['그 시각이 아니에요.', '시계를 다시 보세요.'], safe: ['꿈쩍도 안 해요.'], lock: ['철컥, 걸리고 안 열려요.', '고리가 꿈쩍도 안 해요.', '다이얼만 헛돌아요.', '쪽지를 다시 보세요.'], meta: ['열리지 않아요.', '조각을 다시 보세요.'] };
    // 중급에서 처음 만나는 장치는 하는 법을 한 번 펼쳐 둔다
    function firstSeen(t) { var k = 'mihaeje-howseen-v1', v = load(k, {}); if (v[t]) return false; v[t] = 1; store(k, v); return true; }
    function openPuzzle(P) {
      var rec = recGet(P) || { tries: 0, hint: false, start: Date.now() };
      if (!recGet(P)) recSet(P, rec);
      var G = GAMES[P.type] || GAMES.lock;
      var sub = P.mode === 'daily' ? '오늘의 자물쇠 No.' + P.no + ' ' + P.level : '문제집 ' + P.level + ' ' + P.no + '번';
      clearInterval(timer);
      wrap.className = 'ad-wrap ad-k-' + P.type + (wrap.hidden ? '' : ' open');
      wrap.innerHTML =
        '<div class="ad-top"><button type="button" class="ad-x" aria-label="닫기"></button><p>' + esc(P.kind.name) + '<small>' + esc(sub) + '</small></p><button type="button" class="ad-q" aria-label="하는 법">?</button></div>' +
        '<div class="ad-body"><p class="ad-how"' + ((P.lv === 0 || (P.lv === 1 && firstSeen(P.type))) && P.how ? '' : ' hidden') + '>' + esc(P.how || '설명이 없는 문제예요. 장치를 만져 보며 규칙을 찾아요. 막히면 힌트를 한 단계씩 열어요.') + '</p>' +
        '<div class="ad-game">' + G.html(P) + '<p class="ad-msg" role="status"></p><button type="button" class="ad-hint">' + hintLabel(0) + '</button></div>' +
        '<div class="ad-done" hidden></div></div>';
      wrap.scrollTop = 0;
      if (wrap.hidden) { wrap.hidden = false; requestAnimationFrame(function () { wrap.classList.add('open'); }); history.pushState({ adOpen: 1 }, ''); }
      var msg = wrap.querySelector('.ad-msg'), game = wrap.querySelector('.ad-game');
      setMsg = function (t) { msg.textContent = t; };
      var topBar = wrap.querySelector('.ad-top');
      wrap.onscroll = function () { topBar.classList.toggle('solid', wrap.scrollTop > 60); };
      function hintLabel(k) { var n = P.hints ? P.hints.length : 1; return k >= n ? '힌트를 다 봤어요' : n > 1 ? (k ? '다음 힌트 (' + k + '/' + n + ' 봄)' : '힌트 보기 (' + n + '단계)') : '힌트 보기'; }
      var coolUntil = 0;
      function submit(ans, shakeEl, extra) {
        var r = recGet(P) || rec;
        // 찍기 막기: 세 번째 틀림부터 잠깐 잠김 (3초씩 늘어 15초까지)
        var leftMs = coolUntil - Date.now();
        if (leftMs > 0) { msg.textContent = '자물쇠가 잠깐 잠겼어요. ' + Math.ceil(leftMs / 1000) + '초'; return; }
        r.tries = (r.tries || 0) + 1;
        if (ans === P.answer) {
          var before = keyInfo().earned;
          r.solved = true; r.time = Math.round((Date.now() - (r.start || Date.now())) / 1000); recSet(P, r);
          vib([20, 40, 60]);
          setTimeout(function () { finish(r, false, P.mode === 'daily' && keyInfo().earned > before); }, P.type === 'safe' ? 700 : 0);
        } else {
          recSet(P, r);
          var L = NO[P.type] || NO.lock;
          msg.textContent = extra || L[(r.tries - 1) % L.length];
          r.wrong = (r.wrong || 0) + 1; recSet(P, r);
          if (r.wrong >= 3 && P.type !== 'safe') coolUntil = Date.now() + Math.min(15, (r.wrong - 2) * 3) * 1000;
          if (shakeEl) { shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); }
          vib(60);
        }
      }
      G.bind(game, P, submit);
      var hintBtn = game.querySelector('.ad-hint'), hintBox = null;
      function showHints(k) {
        if (!hintBox) { hintBox = el('ol', 'ad-hints'); hintBtn.before(hintBox); }
        hintBox.innerHTML = P.hints.slice(0, k).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
        hintBtn.textContent = hintLabel(k); hintBtn.disabled = k >= P.hints.length;
      }
      hintBtn.addEventListener('click', function () {
        var r = recGet(P) || rec, k = Math.min(P.hints.length, (r.hintN || (r.hint ? 1 : 0)) + 1);
        r.hint = true; r.hintN = k; recSet(P, r); buzz(); showHints(k);
      });
      if (rec.hint) showHints(rec.hintN || 1);
      if (rec.solved) finish(rec, true, false);
      wrap.querySelector('.ad-x').addEventListener('click', closeDaily);
      wrap.querySelector('.ad-q').addEventListener('click', function () { var hw = wrap.querySelector('.ad-how'); hw.hidden = !hw.hidden; buzz(); });
      wrap.querySelector('.ad-how').addEventListener('click', function () { this.hidden = true; });

      function finish(r, already, gotKey) {
        wrap.querySelector('.ad-game').hidden = true;
        var box = wrap.querySelector('.ad-done'); box.hidden = false;
        var m = Math.floor((r.time || 0) / 60), s = (r.time || 0) % 60;
        var stamp = '<div class="ad-stamp' + (r.hint ? ' silver' : '') + (already ? '' : ' pop') + '"><b>해제</b><small>' + esc(P.stamp) + '</small></div>';
        if (P.mode === 'book') {
          var nextIdx = P.idx + 1, hasNext = nextIdx < DL.BOOK_N;
          var fragLine = P.frag ? '<p class="ad-frag"><b>' + P.frag + '</b>조각을 얻었어요 ' + (P.idx % 5 === 3 ? '마지막 장이 열렸어요' : '조각 넷이 모이면 마지막 장이 열려요') + '</p>' : '';
          box.innerHTML = stamp + fragLine + '<div class="ad-res"><span><b>' + (r.tries || 1) + '번</b>시도</span>' + (r.time ? '<span><b>' + (m ? m + '분 ' : '') + s + '초</b>걸린 시간</span>' : '') + '<span><b>' + bookSolved(P.lv) + '/' + DL.BOOK_N + '</b>' + P.level + '</span></div>' +
            (hasNext ? '<button type="button" class="ad-tofile ab-next">다음 문제 ' + (nextIdx + 1) + '번</button>' : '<p class="ad-next">' + P.level + ' 마지막 문제까지 풀었어요</p>') +
            '<button type="button" class="ad-share ab-back">문제집으로</button>';
          var nb = box.querySelector('.ab-next'); if (nb) nb.addEventListener('click', function () { buzz(); openPuzzle(DL.book(P.lv, nextIdx)); });
          box.querySelector('.ab-back').addEventListener('click', function () { closeDaily(); });
          if (window.__appDrawBook) window.__appDrawBook();
          return;
        }
        var st = streak(dailyData()), ki = keyInfo(), tt = new Date(P.day + 'T12:00:00');
        box.innerHTML = stamp +
          '<div class="ad-res"><span><b>' + (r.tries || 1) + '번</b>시도</span>' + (r.time ? '<span><b>' + (m ? m + '분 ' : '') + s + '초</b>걸린 시간</span>' : '') + '<span><b>' + st + '일</b>연속</span></div>' +
          (gotKey ? '<div class="ad-gotkey"><i></i><span><b>열쇠 하나를 얻었어요</b><small>' + (anyFin() ? '사건 파일의 봉인된 문서를 하나 열 수 있어요.' : '이야기를 끝내면 그 뒤를 담은 봉인 문서를 열 수 있어요.') + '</small></span></div>'
            : '<p class="ad-keyline"><i></i>다음 열쇠까지 <b>' + ki.left + '일</b></p>') +
          (r.hint ? '<p class="ad-next ad-hintnote">힌트를 보고 열었어요.</p>' : '') + '<p class="ad-next">다음 자물쇠까지 <b class="ad-cd"></b></p>' +
          ((gotKey || ki.spare) && anyFin() ? '<button type="button" class="ad-tofile">봉인된 문서 보러 가기</button>' : '<button type="button" class="ad-tofile ab-go">문제집 풀러 가기</button>') +
          '<button type="button" class="ad-share">결과 자랑하기</button>';
        function cd() { var n = new Date(), z = new Date(n); z.setHours(24, 0, 0, 0); var left = Math.max(0, z - n), hh = Math.floor(left / 36e5), mm = Math.floor(left % 36e5 / 6e4); var e = box.querySelector('.ad-cd'); if (e) e.textContent = hh + '시간 ' + mm + '분'; }
        cd(); clearInterval(timer); timer = setInterval(cd, 30000);
        var tf = box.querySelector('.ad-tofile');
        tf.addEventListener('click', function () {
          var tab = tf.classList.contains('ab-go') ? 'book' : 'record';
          closeDaily(); setTimeout(function () { var tb = app.querySelector('.ah-tabs [data-tab="' + tab + '"]'); if (tb) tb.click(); if (tab === 'record') setTimeout(function () { var s2 = app.querySelector('.sd-sec'); if (s2) s2.scrollIntoView({ behavior: 'smooth' }); }, 300); }, 260);
        });
        box.querySelector('.ad-share').addEventListener('click', function () {
          var txt = '미해제 오늘의 자물쇠 No.' + P.no + ' ' + P.kind.name + '\n' + (r.tries || 1) + '번 만에 열었어요 · 연속 ' + st + '일\nhttps://mihaeje.com';
          if (navigator.share) navigator.share({ text: txt }).catch(function () {});
          else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { box.querySelector('.ad-share').textContent = '복사했어요'; }, function () { box.querySelector('.ad-share').textContent = '복사하지 못했어요'; });
          else box.querySelector('.ad-share').textContent = '복사하지 못했어요';
        });
        if (window.__notiOffer) window.__notiOffer(box);
        if (window.__notiSchedule) window.__notiSchedule();
        drawDailyCard();
      }
    }
    function openDaily() { openPuzzle(DL.make(today())); }
    function closeDaily(fromPop) {
      if (wrap.hidden) return;
      clearInterval(timer);
      wrap.classList.remove('open'); setTimeout(function () { wrap.hidden = true; wrap.innerHTML = ''; }, 220);
      if (fromPop !== true && history.state && history.state.adOpen) history.back();
      drawDailyCard(); if (window.__appDrawBook) window.__appDrawBook();
    }

    // ── 문제집 ──
    function bookSolved(lv) { var b = bookData(), L = b.lv[lv] || {}, n = 0; for (var k in L) if (L[k].solved) n++; return n; }
    var bookLv = 0;
    try { bookLv = +(localStorage.getItem('mihaeje-book-lv') || 0) || 0; } catch (e) {}
    window.__appDrawBook = function () {
      var box = app.querySelector('.ab-book'); if (!box || !DL) return;
      var b = bookData(), all = 0;
      // 목차표: 초급·중급·고급 세 열, 1~30 — 푼 것은 진하게 + 날짜(힌트를 봤으면 '힌트'), 다음 문제는 테두리, 안 푼 것은 연하게
      var open = DL.LEVELS.map(function (nm, lv) { var L = b.lv[lv] || {}, o = 0; while (o < DL.BOOK_N && L[o] && L[o].solved) o++; return o; });
      var hd = DL.LEVELS.map(function (nm, lv) { var n = bookSolved(lv); all += n; return '<div><b>' + nm + '</b><small>' + n + ' / ' + DL.BOOK_N + '</small></div>'; }).join('');
      var rows = '';
      for (var i = 0; i < DL.BOOK_N; i++) {
        rows += '<div class="tr">';
        for (var lv = 0; lv < 3; lv++) {
          var r = (b.lv[lv] || {})[i], meta = DL.isMeta(lv, i), no = pad(i + 1);
          var st = r && r.solved ? 'y' : i === open[lv] ? 'nx' : i < open[lv] ? 'y' : 'off';
          var sub = st === 'y' ? (r && r.hint ? '힌트' : r && r.start ? mmdd(r.start + (r.time || 0) * 1000) : '') : st === 'nx' ? '다음' : meta ? '마지막 장' : '';
          var lab = DL.LEVELS[lv] + ' ' + (i + 1) + '번' + (meta ? ' 마지막 장' : '') + (st === 'y' ? ' 풀었어요' : st === 'nx' ? ' 다음 문제' : ' 잠김');
          rows += '<button type="button" class="ab-c ' + st + (meta ? ' meta' : '') + '" data-lv="' + lv + '" data-i="' + i + '" aria-label="' + lab + '"' + (st === 'off' ? ' aria-disabled="true"' : '') + '><b>' + no + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
        }
        rows += '</div>';
      }
      var tot = app.querySelector('.ab-total'); if (tot) tot.innerHTML = '<b>' + all + '</b> 문제 풀었어요';
      box.innerHTML = '<div class="toc"><div class="hd">' + hd + '</div>' + rows + '</div><p class="ah-note">고급은 다섯 번째 문제마다 앞 네 문제의 답을 모아 푸는 마지막 장이에요.</p>';
      box.querySelector('.toc').onclick = function (e) {
        var t = e.target.closest('.ab-c'); if (!t) return;
        if (t.classList.contains('off')) { t.classList.remove('nudge'); void t.offsetWidth; t.classList.add('nudge'); return; }
        bookLv = +t.dataset.lv; try { localStorage.setItem('mihaeje-book-lv', bookLv); } catch (e2) {}
        buzz(); openPuzzle(DL.book(bookLv, +t.dataset.i));
      };
    };
    window.__openPuzzle = openPuzzle;
    addEventListener('popstate', function () { closeDaily(true); closeDoc(true); });

    // ===== 2. 봉인된 문서 보기 =====
    var docWrap = el('div', 'sd-wrap'); docWrap.hidden = true; d.body.appendChild(docWrap);
    function openDoc(c, fresh) {
      var sdoc = DATA.SECRETS[c.id]; if (!sdoc) return;
      docWrap.innerHTML = '<div class="sd-dim"></div><div class="sd-box">' +
        '<div class="sd-paper"><p class="sd-from">' + (fresh ? '봉인을 열었어요 · ' : '') + esc(c.title) + ' 그 뒤</p><h3>' + esc(sdoc.from) + '</h3>' +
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
        ['hard', '고난도 정복', '난이도 5 이야기를 끝까지', cs.filter(function (c) { return (c.difficultyLevel || 0) >= 5 && finished(c); }).length, Math.max(1, cs.filter(function (c) { return (c.difficultyLevel || 0) >= 5; }).length)]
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
      list.push(['rv1', '다시 간 방', '재수사 하나 종결하기', Object.keys(rvRecGet().done).filter(function (k) { return !/[#]/.test(k); }).length, 1]);
      var rvd = Object.keys(rvRecGet().done);
      list.push(['rv5', '끝난 사건은 없다', '재수사 다섯 번 종결하기', rvd.filter(function (k) { return !/[#]/.test(k); }).length, 5]);
      list.push(['rvace', '숨은 자물쇠', '숨은 자물쇠 하나 열기', rvd.filter(function (k) { return /#b$/.test(k); }).length, 1]);
      list.push(['rvmo', '고수', '고수 사건 하나 종결하기', rvd.filter(function (k) { return /^m#/.test(k); }).length, 1]);
      list.push(['ev1', '눈썰미', '숨은 증거품 하나 찾기', ev, 1]);
      list.push(['evall', '증거품 수집가', '숨은 증거품 전부 찾기', ev, DATA.EVIDENCE.length]);
      return { list: list, fin: fin.length, nh: nh.length, st: st, ki: ki, ev: ev };
    }
    window.__appDrawRecord = function () {
      var box = app.querySelector('.ah-record'), ach = achievements(), cs = A.cases.slice().sort(function (a, b) { return String(a.number).localeCompare(String(b.number)); }), ki = ach.ki;
      var got = ach.list.filter(function (a) { return a[3] >= a[4]; }).length;
      var nDocs = cs.filter(function (c) { return DATA.SECRETS[c.id]; }).length, F0 = evFound().found;
      var rvDone = Object.keys(rvRecGet().done).filter(function (k) { return k.indexOf('#') < 0; }).length;
      box.innerHTML =
        '<div class="stats"><div><small>해결한 이야기</small><b>' + ach.fin + '</b></div><div><small>찾은 증거품</small><b>' + ach.ev + '</b></div><div><small>남은 열쇠</small><b>' + ki.spare + '</b></div></div>' +
        '<section class="fsec"><div class="sh"><h2>이야기</h2></div><ul class="lg af-grid"></ul></section>' +
        '<section class="fsec sd-sec"><div class="sh"><h2>봉인된 문서</h2>' + (ki.opened.length ? '<span class="r">' + ki.opened.length + '장 열었어요</span>' : '') + '</div>' +
        '<p class="ah-note">오늘의 자물쇠를 처음 연속 3일째에 열쇠 하나, 그 뒤로는 연속 7일째마다 하나씩 생겨요. 끝까지 푼 이야기의 그 뒤를 하나씩 열 수 있어요. 다음 열쇠까지 ' + ki.left + '일이에요.</p><ul class="lg sd-grid"></ul></section>' +
        (DATA.REVISITS && DATA.REVISITS.length ? '<section class="fsec"><div class="sh"><h2>재수사</h2><span class="r">' + rvDone + ' / ' + rvOpenGet().length + '</span></div><p class="ah-note">매주 월요일, 끝낸 이야기 방 하나에 다시 가 볼 일이 생겨요.</p><ul class="lg rv-list"></ul></section>' : '') +
        '<details class="af-fold"><summary><span class="af-h">숨은 증거품</span><span class="r">' + ach.ev + ' / ' + DATA.EVIDENCE.length + '</span></summary><p class="ah-note">이야기 장면 곳곳에 풀이와 상관없는 물건이 셋씩 숨어 있어요. 그림을 눌러 찾아보세요.</p><div class="ev-list"></div></details>' +
        '<details class="af-fold"><summary><span class="af-h">업적</span><span class="r">' + got + ' / ' + ach.list.length + '</span></summary><ul class="af-ach"></ul></details>';
      function row(cls, img, gray, title, tcls, sub) {
        var li = el('li', cls), b = el('button', '');
        b.type = 'button';
        b.innerHTML = '<img src="' + img + '" alt="" loading="lazy"' + (gray ? ' class="x"' : '') + '><span class="lg-t"><b class="' + tcls + '">' + title + '</b><small>' + sub + '</small></span>';
        li.appendChild(b); return { li: li, b: b };
      }
      var grid = box.querySelector('.af-grid');
      cs.forEach(function (c) {
        var s = raw(c), fin = finished(c), started = s && s.started, rs = A.readState(c), lk = A.lockOf ? A.lockOf(c) : null;
        var nE = evOf(c.id).length, gE = evOf(c.id).filter(function (e) { return F0[evKey(e)]; }).length;
        var sub = lk ? A.lockText(lk) : fin ? '<span class="solved">해결' + (rs && rs.updatedAt ? ' ' + mmdd(rs.updatedAt) : '') + '</span>' + (nE ? '<span class="sp">증거품 ' + gE + ' / ' + nE + '</span>' : '') + (noHint(c) ? '<span class="sp">힌트 없이</span>' : '')
          : started ? '진행 중 · 자료 ' + (rs ? rs.read : 0) + ' / ' + (c.docCount || 7) : '아직 시작 전';
        var r = row('af-card' + (fin ? ' fin' : started ? ' going' : lk ? ' x lock' : ' lock'), A.poster(c, 360), !!lk, esc(c.title), A.tf(c), sub);
        r.b.setAttribute('aria-label', c.title);
        r.b.addEventListener('click', function () { buzz(); A.openSheet(c); });
        grid.appendChild(r.li);
      });
      // 봉인된 문서
      var sg = box.querySelector('.sd-grid');
      cs.forEach(function (c) {
        if (!DATA.SECRETS[c.id]) return;
        var opened = ki.opened.indexOf(c.id) >= 0, fin = finished(c), can = !opened && fin && ki.spare > 0;
        var r = row('sd-card' + (opened ? ' opened' : can ? ' can' : fin ? ' wait' : ' locked'), A.poster(c, 360), !opened, esc(c.title) + ' 그 뒤', A.tf(c),
          opened ? esc(DATA.SECRETS[c.id].from) : can ? '열쇠로 열 수 있어요' : fin ? '열쇠가 필요해요' : '이야기를 끝내면 열려요');
        var b = r.b;
        b.addEventListener('click', function () {
          buzz();
          if (opened) return openDoc(c, false);
          if (can) { if (!confirm('열쇠 1개를 써서 이 문서를 열까요?')) return; var sv = load(SKEY, {}) || {}; sv.opened = (sv.opened || []).concat(c.id); store(SKEY, sv); openDoc(c, true); return; }
          if (!fin) A.openSheet(c);
          else { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
        });
        sg.appendChild(r.li);
      });
      // 재수사 · 고수 사건
      var rvl = box.querySelector('.rv-list');
      if (rvl) rvOpenGet().forEach(function (rr) {
        var cc = cs.filter(function (x) { return x.id === (rr.ep || rr.id); })[0]; if (!cc) return;
        var dn = rvRecGet().done[rr.id], fn = finished(cc), bd = rvRecGet().done[rr.id + '#b'];
        var li = el('li', ''), b = el('button', 'rv-li' + (dn ? ' done' : fn ? '' : ' lock')); b.type = 'button';
        b.innerHTML = '<span class="lg-t"><b>' + esc(rr.title) + '</b><small><span class="' + A.tf(cc) + '">' + esc(cc.title) + '</span> · ' + (dn ? (rr.bonus && !bd ? '종결 · 숨은 자물쇠 남음' : bd ? '종결 · 숨은 자물쇠까지' : '종결') : fn ? '열 수 있어요' : '이야기를 끝내면 열려요') + '</small></span>';
        b.addEventListener('click', function () { buzz(); if (!fn) return A.openSheet(cc); window.__openRevisit(rr.id); });
        li.appendChild(b); rvl.appendChild(li);
      });
      if (rvl && window.__moList) window.__moList().forEach(function (m) {
        var dn2 = rvRecGet().done['m#' + m.id], got = m.uses.filter(function (id) { return rvRecGet().done[id]; }).length;
        var li = el('li', ''), b2 = el('button', 'rv-li mo-li' + (dn2 ? ' done' : '')); b2.type = 'button';
        b2.innerHTML = '<span class="lg-t"><b>' + esc(m.title) + '</b><small>고수 사건 · ' + (dn2 ? '종결' : '모은 조각 ' + got + ' / ' + m.uses.length) + '</small></span>';
        b2.addEventListener('click', function () { buzz(); window.__openMonthly(m.id); });
        li.appendChild(b2); rvl.appendChild(li);
      });
      // 숨은 증거품
      var evl = box.querySelector('.ev-list'), F = evFound().found;
      cs.forEach(function (c) {
        var items = evOf(c.id); if (!items.length) return;
        var n = items.filter(function (e) { return F[evKey(e)]; }).length;
        var rowE = el('div', 'ev-row');
        rowE.innerHTML = '<p class="ev-ep"><b class="' + A.tf(c) + '">' + esc(c.title) + '</b><small>' + n + ' / ' + items.length + '</small></p><div class="ev-items">' + items.map(function (e) {
          return F[evKey(e)] ? '<span class="ev-it got"><b>' + esc(e[4]) + '</b><small>' + esc(e[5]) + '</small></span>' : '<span class="ev-it"><b>아직 못 찾음</b><small>' + (finished(c) ? esc(sceneName(c.id, e[1])) + ' 어딘가' : '이야기 속 어딘가') + '</small></span>';
        }).join('') + '</div>';
        evl.appendChild(rowE);
      });
      // 업적: 글자로만 (전체 이야기 수가 드러나는 것은 숫자를 빼고 '끝까지'만)
      var ul = box.querySelector('.af-ach');
      ach.list.forEach(function (a) {
        var ok = a[3] >= a[4], cur = Math.min(a[3], a[4]), hideN = a[0] === 'all' || /^cat-/.test(a[0]);
        var li = el('li', ok ? 'ok' : '', '<span class="af-at"><b>' + esc(a[1]) + '</b><small>' + esc(a[2]) + '</small></span><span class="af-prog">' + (ok ? '달성' : hideN ? '' : cur + ' / ' + a[4]) + '</span>');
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
      var old = app.querySelector('.an-slot'); if (old) old.remove();
      if (!NEXT || !NEXT.show) return;
      var dd = '';
      if (NEXT.date) { var left = Math.ceil((new Date(NEXT.date + 'T00:00:00') - new Date()) / 864e5); dd = left > 0 ? left + '일 뒤 공개' : left === 0 ? '오늘 공개' : ''; }
      if (NEXT.date && dd === '') return; // 이미 공개일이 지난 예고는 숨김
      var r = el('section', 'hm-sec an-slot');
      r.innerHTML = '<div class="sh"><h2>다음 이야기</h2><span class="r">' + (dd || '곧 공개') + '</span></div><div class="hm-txt"><b>' + esc(NEXT.title || '다음 사건 파일') + '</b><p>' + esc(NEXT.logline || '') + '</p></div>';
      var view = app.querySelector('[data-view="home"]'); if (view) view.appendChild(r);
    }

    // ===== 5. 재수사: 끝낸 이야기 방에 매주 하나씩 다시 가 볼 일이 생긴다 =====
    var RKEY = 'mihaeje-revisit-v1', RV = DATA.REVISITS || [], RV_EPOCH = '2026-11-30'; // 월요일
    function rvWeek(day) { return Math.floor((new Date((day || today()) + 'T12:00:00') - new Date(RV_EPOCH + 'T12:00:00')) / (7 * 864e5)); }
    function rvWk(r) { return rvWkOf(r, RV.indexOf(r)); }
    function rvAt(w) { var hit = null; RV.forEach(function (r) { if (rvWk(r) === w) hit = r; }); return hit; } // 그 주에 열린 재수사
    function rvOpen() { var w = rvWeek(); return RV.filter(function (r) { return rvWk(r) <= w; }); }
    function rvCur() { var w = rvWeek(); return w >= 0 ? rvAt(w) : null; }
    function rvRec() { var v = load(RKEY, {}); v.done = v.done || {}; v.seen = v.seen || {}; return v; }
    function rvCase(r) { var ep = r.ep || r.id; return (A.cases || []).filter(function (c) { return c.id === ep; })[0]; }
    function rvNextWk() { var w = rvWeek(), n = null; RV.forEach(function (r) { var k = rvWk(r); if (k > w && (n === null || k < n)) n = k; }); return n; }
    function rvMore() { return rvNextWk() !== null; }
    function rvDaysToNext() { var n = rvNextWk(); if (n === null) return 0; return Math.round((new Date(addDays(RV_EPOCH, n * 7) + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5); }
    // 홈: 이번 주 재수사 · 고수 사건 (다른 사건 줄 아래)
    var rvSlot = el('div', 'rv-slot'), moSlot = el('div', 'mo-slot');
    var rowsEl = app.querySelector('.ah-rows'); if (rowsEl) { rowsEl.after(rvSlot); rvSlot.after(moSlot); }
    function rvRow(c, k, title, sub, cls) {
      return '<section class="hm-sec"><div class="sh"><h2>' + k + '</h2></div><button type="button" class="rv-card' + (cls || '') + '">' + (c ? '<img src="' + A.poster(c, 360) + '" alt=""' + (/lock/.test(cls || '') ? ' class="x"' : '') + ' loading="lazy">' : '') +
        '<span class="rv-txt"><b>' + title + '</b><small>' + sub + '</small></span></button></section>';
    }
    function drawRvCard() {
      if (!RV.length) { rvSlot.innerHTML = ''; return; }
      var cur = rvCur(), rec = rvRec(), left = rvDaysToNext();
      var pending = rvOpen().filter(function (r) { var c = rvCase(r); return c && finished(c) && !rec.done[r.id]; });
      var r = cur && !rec.done[cur.id] ? cur : pending[0] || cur;
      if (!r) { // 준비된 재수사를 다 지난 뒤: 남은 숨은 자물쇠로 이끌고, 없으면 준비 중
        var lb = RV.filter(function (x) { var cx = rvCase(x); return x.bonus && rec.done[x.id] && !rec.done[x.id + '#b'] && cx; })[0];
        var cx = lb && rvCase(lb);
        rvSlot.innerHTML = rvRow(cx, '재수사', lb ? '<span class="' + A.tf(cx) + '">' + esc(cx.title) + '</span> · 숨은 자물쇠' : rvMore() ? '다음 재수사까지 ' + rvDaysToNext() + '일' : '새 재수사를 준비하고 있어요',
          lb ? '아직 열리지 않은 게 하나 남았어요.' : '끝낸 재수사는 기록에서 다시 볼 수 있어요.', lb ? '' : ' done');
        rvSlot.querySelector('.rv-card').addEventListener('click', function () { buzz(); if (lb) openRevisit(rvBonusCase(lb)); else { var tb = app.querySelector('.ah-tabs [data-tab="record"]'); if (tb) tb.click(); } });
        drawMo(rec); return;
      }
      var c = rvCase(r); if (!c) { rvSlot.innerHTML = ''; return; }
      var fin = finished(c), done = rec.done[r.id];
      rvSlot.innerHTML = rvRow(c, r === cur ? '이번 주 재수사' : '지난 재수사', esc(r.title) + ' <span class="sub ' + A.tf(c) + '">' + esc(c.title) + '</span>',
        done ? (rvMore() ? '종결했어요. 다음 재수사까지 ' + left + '일 남았어요.' : '종결했어요. 새 재수사를 준비하고 있어요.') : fin ? esc(r.from) + '가 왔어요.' : esc(c.title) + eul(c.title) + ' 끝내면 열려요.',
        done ? ' done' : fin ? '' : ' lock');
      rvSlot.querySelector('.rv-card').addEventListener('click', function () { buzz(); if (!fin) return A.openSheet(c); openRevisit(r); });
      drawMo(rec);
    }
    function drawMo(rec) {
      moSlot.innerHTML = '';
      var mo = (window.__moList ? window.__moList() : []).filter(function (m) { return !rec.done['m#' + m.id]; })[0];
      if (!mo) return;
      var got = mo.uses.filter(function (id) { return rec.done[id]; }).length;
      moSlot.innerHTML = '<section class="hm-sec"><div class="sh"><h2>고수 사건</h2><span class="r">이번 달</span></div><button type="button" class="hm-txt mo-card"><b>' + esc(mo.title) + '</b><p>재수사에서 모은 조각으로 푸는 어려운 사건이에요.</p><small>모은 조각 ' + got + ' / ' + mo.uses.length + '</small></button></section>';
      moSlot.querySelector('.mo-card').onclick = function () { buzz(); window.__openMonthly(mo.id); };
    }
    function eul(w) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '을' : '를'; }

    var rvWrap = el('div', 'ad-wrap rv-wrap'); rvWrap.hidden = true; d.body.appendChild(rvWrap);
    function rvPaper(from, lines, cls) { return '<div class="rv-paper ' + (cls || '') + '"><p class="rv-from">' + esc(from) + '</p>' + lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>'; }
    function rvRibbon(pr) {
      // 리본: 이름표(위)에서 상자(아래)까지 부드럽게 꼬이는 곡선 — 판 밖으로 나가지 않게 조절점은 30~290 안
      var W = 320, H = 300, xs = [40, 120, 200, 280], sway = [52, -46, 40, -58], out = '';
      function cl(v) { return Math.max(30, Math.min(290, v)); }
      if (pr.paths) out = pr.paths.map(function (d) { return '<path d="' + d + '"/>'; }).join('');
      else pr.tops.forEach(function (_, k) {
        var x0 = xs[k], x1 = xs[pr.map[k]], s1 = cl(x1 + sway[k]);
        var m = cl((x0 + x1) / 2 + sway[(k + 1) % 4] * 0.6), c3 = cl(2 * m - s1);
        out += '<path d="M' + x0 + ' 36 C ' + x0 + ' 96, ' + s1 + ' 112, ' + m + ' 150 C ' + c3 + ' 188, ' + x1 + ' 200, ' + x1 + ' 260"/>';
      });
      return '<svg class="rv-rib" viewBox="0 0 ' + W + ' ' + H + '" aria-label="엉킨 리본">' +
        '<g class="rv-rib-l">' + out + '</g>' +
        pr.tops.map(function (t, k) { return '<g transform="translate(' + xs[k] + ' 20)"><rect x="-30" y="-15" width="60" height="28" rx="5"/><text y="5">' + esc(t) + '</text></g>'; }).join('') +
        pr.ends.map(function (n, k) { return '<g class="bx" transform="translate(' + xs[k] + ' 276)"><rect x="-26" y="-14" width="52" height="34" rx="3"/><text y="9">' + n + '</text></g>'; }).join('') + '</svg>';
    }
    function rvPropHtml(r, pr) {
      if (pr.kind === 'note') return rvPaper(pr.label, pr.lines, 'hand');
      if (pr.kind === 'tag') return '<div class="rv-tag' + (pr.flip ? ' flip' : '') + '"' + (pr.flip ? ' role="img" aria-label="거꾸로 적힌 숫자 네 개"' : '') + '><i></i><b' + (pr.flip ? ' aria-hidden="true"' : '') + '>' + esc(pr.text) + '</b></div><p class="rv-cap">' + esc(pr.label) + '</p>';
      if (pr.kind === 'env') { var st = ''; for (var i = 0; i < pr.stamps; i++) st += '<i></i>'; return '<div class="rv-env"><span class="rv-stamps">' + st + '</span><span class="rv-mark">' + esc(pr.mark) + '</span><p class="rv-to">봉수 집배원 앞</p><p class="rv-addr">수림리에서</p></div><p class="rv-cap">' + esc(pr.label) + '</p>'; }
      if (pr.kind === 'postcard') return '<div class="rv-post"><span class="rv-mark">' + esc(pr.mark) + '</span>' + pr.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div><p class="rv-cap">' + esc(pr.label) + '</p>';
      if (pr.kind === 'scale') return '<div class="rv-scale">' + pr.stops.map(function (s, k) { return '<span' + (k === pr.at ? ' class="at"' : '') + '>' + esc(s) + '</span>'; }).join('') + '<p>' + esc(pr.note) + '</p></div><p class="rv-cap">' + esc(pr.label) + '</p>';
      if (pr.kind === 'ribbon') return rvRibbon(pr) + '<p class="rv-cap">' + esc(pr.label) + '</p>';
      return '';
    }
    // 가까이 보기: 그림 + 그 위 작은 글씨(micro)·종이까지 함께 확대한다 (단위는 cqw 라 확대해야 읽힌다)
    // 기계에 붙은 라벨 스티커: 매직 손글씨 번호 + 손으로 그은 바를 정 자 (글자가 아니라 그림이라 복사로 안 읽힌다)
    function rvTally(n, seed) {
      var g = '', k = 0, w = 0, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 - 0.5; };
      var line = function (x1, y1, x2, y2) { g += '<path d="M' + (x1 + rnd() * 0.6).toFixed(2) + ' ' + (y1 + rnd() * 0.6).toFixed(2) + ' Q' + ((x1 + x2) / 2 + rnd() * 0.8).toFixed(2) + ' ' + ((y1 + y2) / 2 + rnd() * 0.8).toFixed(2) + ' ' + (x2 + rnd() * 0.6).toFixed(2) + ' ' + (y2 + rnd() * 0.6).toFixed(2) + '"/>'; };
      // 正 한 글자의 다섯 획: 윗가로, 가운데 세로, 가운데 짧은 가로, 왼쪽 짧은 세로, 아랫가로
      var S = [[1, 1.4, 9, 1.4], [5, 1.4, 5, 9], [5, 5, 8.2, 5], [2.2, 5.4, 2.2, 9], [0.6, 9.2, 9.4, 9.2]];
      while (k < n) { var c = Math.min(5, n - k); for (var i = 0; i < c; i++) { var q = S[i]; line(q[0] + w, q[1], q[2] + w, q[3]); } k += c; w += 11.5; }
      return '<svg viewBox="-0.5 0 ' + (w + 0.5) + ' 10.5" style="height:.95em;width:' + ((w + 1) / 10.5 * .95).toFixed(2) + 'em" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round">' + g + '</svg>';
    }
    // 김 서린 유리에 손가락으로 쓴 숫자: 굵고 흐릿한 선 (mirror 면 밖에서 쓴 글씨)
    var FOGD = { 0: 'M3 .8C.6 .8 .6 9.2 3 9.2S5.4 .8 3 .8', 1: 'M1.8 2.2 3.4.8V9.2', 2: 'M.8 2.6C1.2.4 5.2.4 5 3S1.6 7 .8 9.2H5.2', 3: 'M1 1.4C3 0 5.6 1.6 4 4.4L2.4 4.8 4 5.2C5.8 8 3 10 .8 8.6', 4: 'M4 9.2V.8L.6 6.6H5.4', 5: 'M5 .9H1.4L1 4.6C3.8 3.4 5.6 5.4 5 7.4S1.8 9.6.8 8.4', 6: 'M4.6 1.2C2 .4.8 4 1 6.6S5 9.6 5 6.8 1.6 4.6 1 6.6', 7: 'M.8.9H5.2L2.2 9.2', 8: 'M3 4.8C.4 4 .8.8 3 .8S5.6 4 3 4.8.6 9.2 3 9.2 5.8 5.6 3 4.8', 9: 'M5 3.4C4.4.4 1 .6 1 3.2S4.4 5.6 5 3.4C5.2 6 4.6 9 1.6 9.2' };
    function rvFog(m) {
      var t = String(m.t), w = t.length * 7, g = t.split('').map(function (c, i) { return FOGD[c] ? '<path transform="translate(' + (i * 7) + ' 0)" d="' + FOGD[c] + '"/>' : ''; }).join('');
      return '<span class="rv-micro rv-fog" aria-hidden="true" style="left:' + m.x + '%;top:' + m.y + '%;font-size:' + ((m.size || 2) * 8) + 'cqw;transform:translate(-50%,-50%) rotate(' + (m.rot || 0) + 'deg) scale(.125)' + (m.mirror ? ' scaleX(-1)' : '') + '"><svg viewBox="-1 -0.5 ' + (w + 1) + ' 11" style="height:1em;width:' + ((w + 1) / 11).toFixed(2) + 'em" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' + g + '</svg></span>';
    }
    function rvTag(m) {
      var body = '<b' + (m.lines ? ' class="ml"' : '') + ' data-t="' + esc(m.lines ? m.lines.join('\n') : m.t) + '"></b>';
      return '<span class="rv-micro rv-tag' + (m.paper ? ' p-' + m.paper : '') + '" aria-hidden="true" style="left:' + m.x + '%;top:' + m.y + '%;font-size:' + ((m.size || 1.2) * 8) + 'cqw;transform:translate(-50%,-50%) rotate(' + (m.rot || 0) + 'deg) scale(.125);color:' + (m.color || '#1d2c5a') + '">' + body + (m.tally ? rvTally(m.tally, m.tally * 7 + Math.round(m.x)) : '') + '</span>';
    }
    function rvBakedImg(r) {
      return 'app-rv/' + r.id + '/' + r.scene + (r.isBonus ? '-rvb' : '-rv'); // 모든 재수사 장면은 쪽지·글씨를 사진에 합성해 둔 그림을 쓴다
    }
    function rvLayer(r, si, inZoom) {
      // 숨은 글씨가 있는 장면은 글씨를 사진에 합성해 둔 그림을 쓴다 (app-rv/, 화면 위에 글자를 얹지 않는다)
      var baked = rvBakedImg(r);
      var out = '<img src="' + (baked ? baked + (inZoom ? '' : '-960') : 'assets/v2/' + (r.ep || r.id) + '/' + r.scene + (inZoom ? '' : '-960')) + '.webp" alt="">';
      if (!baked) (r.micro || []).forEach(function (m) { if ((m.stage || 0) > si) return; if (m.tag) { out += rvTag(m); return; } if (m.fog) { out += rvFog(m); return; } out += '<span class="rv-micro" aria-hidden="true" data-t="' + esc(m.t) + '" style="left:' + m.x + '%;top:' + m.y + '%;font-size:' + ((m.size || 0.9) * 8) + 'cqw;transform:translate(-50%,-50%) rotate(' + (m.rot || 0) + 'deg) scale(.125)' + (m.mirror ? ' scaleX(-1)' : '') + ';color:' + (m.color || '#2b2620') + (m.sans ? ';font-family:AppSans,sans-serif;text-shadow:0 0 .25em rgba(0,0,0,.75),0 0 .08em rgba(0,0,0,.9)' : '') + '"' + (m.osd ? ' data-osd="1"' : '') + '></span>'; });
      if (inZoom) r.props.forEach(function (pr, k) { if ((pr.stage || 0) <= si) out += '<button type="button" class="rv-zp k-' + pr.kind + '" data-zp="' + k + '" style="left:' + pr.x + '%;top:' + pr.y + '%" aria-label="' + esc(pr.label) + '"></button>'; });
      if (inZoom && inZoom.mark) { var zw = inZoom.w || 0.28; out += '<span class="rv-zmark" style="left:' + (inZoom.mark[0] * 100).toFixed(2) + '%;top:' + (inZoom.mark[1] * 100).toFixed(2) + '%;width:' + (zw * 9).toFixed(2) + 'cqw;height:' + (zw * 9).toFixed(2) + 'cqw;border-width:' + (zw * 0.6).toFixed(3) + 'cqw;box-shadow:0 0 0 ' + (zw * 0.35).toFixed(3) + 'cqw rgba(0,0,0,.45)"></span>'; }
      return out;
    }
    function rvZoomHtml(r, si, crop, label, extra, mark) {
      var w = crop[2] - crop[0], hh = crop[3] - crop[1], ar = (hh * 645) / (w * 960);
      return '<div class="rv-zoom" style="padding-top:' + (ar * 100).toFixed(1) + '%"><div class="rv-zin" style="width:' + (100 / w).toFixed(2) + '%;left:' + (-crop[0] / w * 100).toFixed(2) + '%;top:' + (-crop[1] / hh * 100).toFixed(2) + '%">' + rvLayer(r, si, mark ? { mark: mark, w: w } : true) + '</div></div><p class="rv-cap">' + esc(label) + '</p>' + (extra || '');
    }
    // 숨은 자물쇠: 같은 방, 본편 물건은 그대로 두고 숨은 단서가 더해진다 (기록은 id#b)
    function rvBonusCase(r) {
      var b = r.bonus;
      return { id: r.id, ep: r.ep, key: r.id + '#b', isBonus: true, base: r, scene: r.scene, title: b.title, from: b.intro.from, intro: b.intro.lines,
        props: r.props.map(function (pr) { var o = {}; for (var k in pr) o[k] = pr[k]; o.stage = 0; return o; }).concat(b.props || []),
        micro: (r.micro || []).map(function (m) { var o = {}; for (var k in m) o[k] = m[k]; o.stage = 0; return o; }).concat(b.micro || []),
        spots: (r.spots || []).concat(b.spots || []), stages: [{ lock: b.lock, hints: [b.hint] }], done: b.done };
    }
    window.__openBonus = function (id) { var r = RV.filter(function (x) { return x.id === id; })[0]; if (r && r.bonus) openRevisit(rvBonusCase(r)); };
    function openRevisit(r) {
      try { (new Image()).src = (rvBakedImg(r) || 'assets/v2/' + (r.ep || r.id) + '/' + r.scene) + '.webp'; } catch (e) {} // 확대용 큰 그림을 미리 받아 둔다 (첫 확대 때 까만 화면 방지)
      var c = rvCase(r), rec = rvRec(); if (!c) return;
      rec.seen[r.id] = 1; rec.prog = rec.prog || {}; store(RKEY, rec); if (!r.isBonus) drawRvCard();
      var KEY = r.key || r.id, my = rec.done[KEY], found = {}, ST = r.stages || [{ lock: r.lock, hints: r.hints }];
      var si = my ? ST.length - 1 : Math.min(rec.prog[KEY] || 0, ST.length - 1), review = false;
      rvWrap.className = 'ad-wrap rv-wrap' + (rvWrap.hidden ? '' : ' open');
      rvWrap.innerHTML = '<div class="ad-top"><button type="button" class="ad-x" aria-label="닫기"></button><p class="ad-tt"><b>' + esc(r.title) + '</b><small>' + (r.isBonus ? '숨은 자물쇠 · ' : '재수사 · ') + esc(c.title) + '</small></p><span class="ad-q-sp"></span></div>' +
        '<div class="rv-body"><section class="rv-intro">' + rvPaper(r.from, r.intro, 'msg') + '<button type="button" class="rv-go">다시 가 보기</button></section>' +
        '<section class="rv-play" hidden><div class="rv-scene-w"><div class="rv-scene"><div class="rv-pan"></div></div><button type="button" class="rv-more" aria-label="그림 오른쪽 보기"></button></div>' +
        '<p class="rv-tip">그림을 옆으로 밀어 보세요. 작은 종이나 물건은 눌러서 집어 들고, 다른 곳을 누르면 가까이 볼 수 있어요.</p><div class="rv-found"></div>' +
        '<div class="rv-lock"></div></section>' +
        '<section class="rv-done" hidden></section></div>' +
        '<div class="rv-card-w" hidden><div class="rv-card-dim"></div><div class="rv-card-box"><div class="rv-card-in"></div><button type="button" class="rv-card-x">닫기</button></div></div>';
      var intro = rvWrap.querySelector('.rv-intro'), play = rvWrap.querySelector('.rv-play'), doneEl = rvWrap.querySelector('.rv-done'), lockEl = rvWrap.querySelector('.rv-lock');
      var cardW = rvWrap.querySelector('.rv-card-w'), cardIn = rvWrap.querySelector('.rv-card-in'), foundEl = rvWrap.querySelector('.rv-found'), panEl = rvWrap.querySelector('.rv-pan');
      var msg = null, tries = 0, wrong = 0, coolUntil = 0, hintN = 0, pickAt = null;
      var hideT = null; // 고르기 자물쇠 뒤에 자물쇠가 더 있으면 닫히는 카드 대신 '열렸어요' 카드가 바로 뜬다 — 늦게 도는 닫기가 그 카드를 지우지 않게
      function showCard(html) { clearTimeout(hideT); cardIn.innerHTML = html; cardW.hidden = false; requestAnimationFrame(function () { cardW.classList.add('on'); }); }
      function hideCard() { cardW.classList.remove('on'); clearTimeout(hideT); hideT = setTimeout(function () { cardW.hidden = true; rvWrap.style.pointerEvents = 'none'; setTimeout(function () { rvWrap.style.pointerEvents = ''; }, 250); }, 180); } // 닫자마자 같은 자리를 또 눌러도 밑의 자물쇠가 안 눌리게
      cardW.querySelector('.rv-card-x').onclick = hideCard; cardW.querySelector('.rv-card-dim').onclick = hideCard;
      cardIn.addEventListener('click', function (e) {
        var z = e.target.closest('[data-zp]');
        if (!z) { var zin = e.target.closest('.rv-zin'); if (zin && cardIn.querySelector('.rv-pickgo')) { var zb = zin.getBoundingClientRect(); pickAt = [(e.clientX - zb.left) / zb.width, (e.clientY - zb.top) / zb.height]; buzz(); pickSel(); } return; }
        buzz();
        var k = +z.dataset.zp, pr = r.props[k]; found['p' + k] = pr.label; drawPan(); drawFound(); showCard(rvPropHtml(r, pr));
      });
      // 고르기 자물쇠: 누른 자리 표시·고른 칸 테두리·버튼 글을 맞춘다 (확대 안에서 다시 눌러 바꿀 수 있다)
      function pickSel() {
        var L = ST[si].lock, zin = cardIn.querySelector('.rv-zin'), pg = cardIn.querySelector('.rv-pickgo'); if (!zin || !pg || L.ui !== 'pick') return;
        var mk = zin.querySelector('.rv-zmark'); if (mk) { mk.style.left = (pickAt[0] * 100).toFixed(2) + '%'; mk.style.top = (pickAt[1] * 100).toFixed(2) + '%'; }
        var old = zin.querySelector('.rv-zsel'); if (old) old.remove();
        if (!L.choices) return;
        var best = null, bd = 9; L.choices.forEach(function (c) { var b = c.box; if (pickAt[0] >= b[0] && pickAt[0] <= b[2] && pickAt[1] >= b[1] && pickAt[1] <= b[3]) { var dd = Math.abs(pickAt[0] - (b[0] + b[2]) / 2) + Math.abs(pickAt[1] - (b[1] + b[3]) / 2); if (dd < bd) { bd = dd; best = c; } } });
        if (best) { var b = best.box, sel = el('span', 'rv-zsel'); sel.style.cssText = 'left:' + b[0] * 100 + '%;top:' + b[1] * 100 + '%;width:' + (b[2] - b[0]) * 100 + '%;height:' + (b[3] - b[1]) * 100 + '%'; zin.appendChild(sel); pickAt = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (mk) mk.style.display = 'none'; }
        else if (mk) mk.style.display = '';
        pg.disabled = !best; pg.textContent = best ? (L.actFmt || '{n}').replace('{n}', best.n) : (L.pickNone || '고를 곳을 눌러요');
      }
      function propsNow() { return r.props.filter(function (pr) { return (pr.stage || 0) <= si; }); }
      function drawPan() {
        panEl.innerHTML = rvLayer(r, si, false) + r.props.map(function (pr, k) { return (pr.stage || 0) <= si ? '<button type="button" class="rv-pin k-' + pr.kind + (found['p' + k] ? ' seen' : '') + '" data-p="' + k + '" style="left:' + pr.x + '%;top:' + pr.y + '%;--k:' + k + '" aria-label="' + esc(pr.label) + '"></button>' : ''; }).join('');
      }
      function drawFound() {
        var tot = propsNow().length + r.spots.filter(function (sp) { return (sp.stage || 0) <= si; }).length;
        var keys = Object.keys(found), n = keys.filter(function (k) { return k.charAt(0) !== 'o'; }).length;
        foundEl.innerHTML = (review ? '' : '<span class="rv-fk">찾은 것 ' + n + '/' + tot + '</span>') + keys.map(function (k) { return '<button type="button" data-f="' + k + '"' + (k.charAt(0) === 'o' ? ' class="op"' : '') + '>' + esc(found[k]) + '</button>'; }).join('');
      }
      foundEl.addEventListener('click', function (e) {
        var b = e.target.closest('[data-f]'); if (!b) return; buzz(); var k = b.dataset.f, n = +k.slice(1);
        if (k.charAt(0) === 'p') showCard(rvPropHtml(r, r.props[n]));
        else if (k.charAt(0) === 's') showCard(rvZoomHtml(r, si, r.spots[n].crop, r.spots[n].label));
        else showCard(rvPaper(ST[n].opened.from, ST[n].opened.lines, 'hand'));
      });
      var downAt = null;
      panEl.addEventListener('pointerdown', function (e) { downAt = [e.clientX, rvWrap.querySelector('.rv-scene').scrollLeft]; });
      panEl.addEventListener('click', function (e) {
        if (downAt && (Math.abs(e.clientX - downAt[0]) > 8 || Math.abs(rvWrap.querySelector('.rv-scene').scrollLeft - downAt[1]) > 4)) return; // 밀다가 뗀 것
        var b = e.target.closest('.rv-pin'); buzz();
        if (b) { var pr = r.props[+b.dataset.p]; found['p' + b.dataset.p] = pr.label; b.classList.add('seen'); showCard(rvPropHtml(r, pr)); drawFound(); return; }
        var bx = this.getBoundingClientRect(), fx = (e.clientX - bx.left) / bx.width, fy = (e.clientY - bx.top) / bx.height;
        var L = ST[si].lock, pickBtn = L.ui === 'pick' && !review ? '<button type="button" class="rv-pickgo">' + esc(L.act || '이걸 열어 본다') + '</button><p class="rv-pickmsg" role="status"></p>' : '';
        pickAt = [fx, fy];
        // 그림 속 원래 물건(spots): 누른 자리를 품은 것 중 가장 작은 것
        var hit = -1, area = 9;
        r.spots.forEach(function (sp, k) { if ((sp.stage || 0) > si) return; var cr = sp.crop; if (fx >= cr[0] && fx <= cr[2] && fy >= cr[1] && fy <= cr[3]) { var ar2 = (cr[2] - cr[0]) * (cr[3] - cr[1]); if (ar2 < area) { area = ar2; hit = k; } } });
        var mk = L.ui === 'pick' ? [fx, fy] : null;
        // 보여 준 확대 안에 통째로 들어 있는 다른 물건(spots)도 찾은 것으로 친다
        var seenIn = function (c) { r.spots.forEach(function (sp, k) { if ((sp.stage || 0) > si) return; var q = sp.crop; if (q[0] >= c[0] - 0.005 && q[1] >= c[1] - 0.005 && q[2] <= c[2] + 0.005 && q[3] <= c[3] + 0.005) found['s' + k] = sp.label; }); drawFound(); };
        if (hit >= 0) { var sp = r.spots[hit]; found['s' + hit] = sp.label; showCard(rvZoomHtml(r, si, sp.crop, sp.label, pickBtn, mk)); seenIn(sp.crop); }
        else { var w = 0.28, hh = w * 960 / 645 * 0.75, x0 = Math.max(0, Math.min(1 - w, fx - w / 2)), y0 = Math.max(0, Math.min(1 - hh, fy - hh / 2)); showCard(rvZoomHtml(r, si, [x0, y0, x0 + w, y0 + hh], '가까이 본 모습', pickBtn, mk)); seenIn([x0, y0, x0 + w, y0 + hh]); }
        var pg = cardIn.querySelector('.rv-pickgo'); pickSel();
        if (pg) pg.onclick = function () {
          var t = L.target, okp = pickAt[0] >= t[0] && pickAt[0] <= t[2] && pickAt[1] >= t[1] && pickAt[1] <= t[3];
          if (okp) { hideCard(); submit('pick'); } else { cardIn.querySelector('.rv-pickmsg').textContent = L.no || '여기엔 아무것도 없어요.'; submit('x', null, true); }
        };
      });
      var scEl = rvWrap.querySelector('.rv-scene'), moreEl = rvWrap.querySelector('.rv-more');
      scEl.addEventListener('scroll', function () { moreEl.classList.toggle('off', scEl.scrollLeft + scEl.clientWidth >= scEl.scrollWidth - 8); });
      moreEl.addEventListener('click', function () { buzz(); scEl.scrollBy({ left: scEl.clientWidth * 0.7, behavior: 'smooth' }); });
      function drawLock() {
        if (review) { lockEl.innerHTML = '<p class="rv-lname">종결한 재수사예요</p><p class="rv-next">자물쇠는 이미 열었어요. 그림과 쪽지는 마음껏 다시 볼 수 있어요.</p><button type="button" class="rv-close rv-back">끝 화면으로</button>'; lockEl.querySelector('button').onclick = function () { buzz(); finish(false); }; return; }
        var L = ST[si].lock, P = { L: L.L || 4 }, H = ST[si].hints;
        var body = L.ui === 'pick' ? '<p class="rv-pickq">' + esc(L.ask) + '</p>' : L.ui === 'clock' ? clockSetterHtml('맞추기') : L.ui === 'dials' ? dialsHtml(P) : keypadHtml(P);
        lockEl.innerHTML = (ST.length > 1 ? '<p class="rv-step">자물쇠 ' + (si + 1) + ' / ' + ST.length + '</p>' : '') + '<p class="rv-lname">' + esc(L.name) + '</p>' + body + '<p class="ad-msg rv-msg" role="status"></p><button type="button" class="ad-hint rv-hint"></button><ol class="ad-hints rv-hints"></ol>';
        msg = lockEl.querySelector('.rv-msg'); setMsg = function (t) { msg.textContent = t; };
        hintN = 0; wrong = 0; coolUntil = 0;
        var hintBtn = lockEl.querySelector('.rv-hint'), hintBox = lockEl.querySelector('.rv-hints');
        var findTips = [];
        function showHints() { hintBox.innerHTML = findTips.map(function (t) { return '<li class="find">' + esc(t) + '</li>'; }).join('') + H.slice(0, hintN).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join(''); hintBtn.textContent = hintN >= H.length ? '힌트를 다 봤어요' : hintN ? '다음 힌트 (' + hintN + '/' + H.length + ' 봄)' : '힌트 보기 (' + H.length + '단계)'; hintBtn.disabled = hintN >= H.length; }
        hintBtn.addEventListener('click', function () {
          buzz();
          // 아직 못 찾은 물건이 있으면 그 자리부터 귀띔 (풀이 힌트 단계는 쓰지 않음)
          var miss = r.props.map(function (pr, k) { return { pr: pr, k: k }; }).filter(function (o) { return (o.pr.stage || 0) <= si && !found['p' + o.k] && findTips.indexOf('아직 못 찾은 것 — ' + o.pr.label + '.') < 0; });
          if (miss.length) { findTips.push('아직 못 찾은 것 — ' + miss[0].pr.label + '.'); showHints(); return; }
          hintN = Math.min(H.length, hintN + 1); showHints();
        });
        showHints();
        if (L.ui === 'clock') bindClockSetter(lockEl, submit); else if (L.ui === 'dials') bindDials(lockEl, P, submit); else if (L.ui !== 'pick') bindKeypad(lockEl, P, submit);
      }
      function startPlay() { intro.hidden = true; play.hidden = false; drawPan(); drawFound(); drawLock(); requestAnimationFrame(function () { scEl.scrollLeft = 0; }); }
      rvWrap.querySelector('.rv-go').addEventListener('click', function () { buzz(); startPlay(); });
      function finish(fresh) {
        intro.hidden = true; play.hidden = true; doneEl.hidden = false;
        var base = r.base, bdone = !r.isBonus && r.bonus && rvRec().done[r.id + '#b'];
        var fragHtml = !r.isBonus && r.frag ? '<div class="rv-frag"><b>' + esc(r.frag.sym) + '</b><span><small>이 사건에서 얻은 조각 · 고수 사건에 쓰여요</small>' + esc(r.frag.text) + '</span></div>' : '';
        var bonusHtml = !r.isBonus && r.bonus ? (bdone ? '<p class="rv-bdone">숨은 자물쇠까지 열었어요.</p>' : '<button type="button" class="rv-bonus"><b>아직 열리지 않은 게 하나 있어요</b><small>숨은 자물쇠 · 숙련자용 · 힌트 1개</small></button>') : '';
        doneEl.innerHTML = (true ? (r.isBonus ? '<div class="ad-stamp rv-stamp rv-ace' + (fresh ? '' : ' rv-still') + '"><span>숨은 자물쇠</span><b>해제</b></div>' : '<div class="ad-stamp rv-stamp' + (fresh ? '' : ' rv-still') + '"><span>재수사</span><b>종결</b></div>') : '') + rvPaper(r.done.from, r.done.lines, 'end') + fragHtml + bonusHtml +
          '<p class="rv-next">' + (rvMore() ? '다음 재수사는 ' + rvDaysToNext() + '일 뒤 월요일에 열려요.' : '새 재수사를 준비하고 있어요.') + '</p>' + (r.isBonus ? '' : '<button type="button" class="rv-close rv-back rv-revisit">방 다시 둘러보기</button>') + '<button type="button" class="rv-close">닫기</button>';
        doneEl.querySelector('.rv-close:not(.rv-revisit)').onclick = function () { closeRevisit(); };
        var rb = doneEl.querySelector('.rv-revisit'); if (rb) rb.onclick = function () { buzz(); review = true; si = ST.length - 1; doneEl.hidden = true; startPlay(); rvWrap.scrollTop = 0; };
        var bb = doneEl.querySelector('.rv-bonus'); if (bb) bb.onclick = function () { buzz(); openRevisit(rvBonusCase(r)); };
        if (r.isBonus && base) { var back = el('button', 'rv-close rv-back', '재수사로 돌아가기'); back.type = 'button'; back.onclick = function () { openRevisit(base); }; doneEl.appendChild(back); }
      }
      function submit(ans, shakeEl, quiet) {
        var L = ST[si].lock, left = coolUntil - Date.now();
        if (left > 0) { msg.textContent = '자물쇠가 잠깐 잠겼어요. ' + Math.ceil(left / 1000) + '초'; return; }
        tries++;
        var ok = L.ui === 'pick' ? ans === 'pick' : L.ui === 'clock' ? (function () { var a2 = String(ans).split(':'), b2 = L.answer.split(':'); return (+a2[0]) % 12 === (+b2[0]) % 12 && +a2[1] === +b2[1]; })() : String(ans) === L.answer;
        if (ok) {
          vib([20, 40, 20]);
          if (si < ST.length - 1) {
            var op = ST[si].opened; found['o' + si] = op.label || op.from; si++;
            var v2 = rvRec(); v2.prog = v2.prog || {}; v2.prog[KEY] = si; store(RKEY, v2);
            drawPan(); drawFound(); drawLock(); showCard('<div class="rv-open-k">열렸어요</div>' + rvPaper(op.from, op.lines, 'hand'));
            return;
          }
          var v = rvRec(); v.done[KEY] = { at: Date.now(), tries: tries, hints: hintN }; store(RKEY, v);
          finish(true); drawRvCard(); if (window.__appDrawRecord) window.__appDrawRecord(); rvSchedule();
          return;
        }
        wrong++; if (wrong >= 3) coolUntil = Date.now() + Math.min(15, (wrong - 2) * 3) * 1000;
        if (!quiet) msg.textContent = ['열리지 않아요.', '아직 아니에요. 찾은 것을 다시 봐요.', '맞지 않아요.'][(tries - 1) % 3];
        if (shakeEl) { shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); }
        vib(60);
      }
      rvWrap.querySelector('.ad-x').addEventListener('click', function () { closeRevisit(); });
      if (my) finish(false);
      if (rvWrap.hidden) { rvWrap.hidden = false; requestAnimationFrame(function () { rvWrap.classList.add('open'); }); history.pushState({ rvOpen: 1 }, ''); }
      rvWrap.scrollTop = 0;
    }
    // ===== 고수 사건: 재수사 넷의 엔딩 조각을 모아 푸는 한 달짜리 메타 =====
    var MO = DATA.MONTHLY || [];
    function moOpenNow(m) { var w = rvWeek(), ks = m.uses.map(function (id) { var k = -1; RV.forEach(function (r) { if (r.id === id) k = rvWk(r); }); return k; }); return ks.indexOf(-1) < 0 && Math.max.apply(null, ks) <= w; }
    function moFrags(m) { var d = rvRec().done; return m.uses.map(function (id) { var r = RV.filter(function (x) { return x.id === id; })[0]; return { id: id, r: r, got: !!(r && d[id]), frag: r && r.frag }; }); }
    function openMonthly(m) {
      var key = 'm#' + m.id, rec = rvRec(), my = rec.done[key], fr = moFrags(m), all = fr.every(function (f) { return f.got; });
      var P = { L: m.lock.L || 4 };
      rvWrap.className = 'ad-wrap rv-wrap mo-wrap' + (rvWrap.hidden ? '' : ' open');
      var cards = fr.map(function (f) { var c = f.r && rvCase(f.r); return '<button type="button" class="mo-frag' + (f.got ? '' : ' no') + '" data-rv="' + esc(f.id) + '"><b>' + (f.got && f.frag ? esc(f.frag.sym) : '?') + '</b><small>' + esc(c ? c.title : '') + ' · ' + esc(f.r ? f.r.title : '') + '</small><span>' + (f.got && f.frag ? esc(f.frag.text) : '그 재수사를 끝내면 얻어요') + '</span>' + (f.got ? '<em>방 다시 보기</em>' : '') + '</button>'; }).join('');
      var pages = (m.pages || []).map(function (pg) { return rvPaper(pg.title, pg.lines, 'hand'); }).join('');
      rvWrap.innerHTML = '<div class="ad-top"><button type="button" class="ad-x" aria-label="닫기"></button><p class="ad-tt"><b>' + esc(m.title) + '</b><small>고수 사건 · 숙련자용</small></p><span class="ad-q-sp"></span></div>' +
        '<div class="rv-body"><section class="rv-intro">' + rvPaper(m.intro.from, m.intro.lines, 'msg') + '<div class="mo-frags">' + cards + '</div>' + pages +
        (all ? '<div class="rv-lock"><p class="rv-lname">' + esc(m.lock.name) + '</p>' + (m.lock.ui === 'dials' ? dialsHtml(P) : keypadHtml(P)) + '<p class="ad-msg rv-msg" role="status"></p><button type="button" class="ad-hint rv-hint">힌트 보기 (1개뿐)</button><ol class="ad-hints rv-hints"></ol></div>' : '<p class="rv-next">조각 넷을 다 모으면 자물쇠가 나타나요.</p>') +
        '</section><section class="rv-done" hidden></section></div>';
      var doneEl = rvWrap.querySelector('.rv-done'), introEl = rvWrap.querySelector('.rv-intro');
      [].forEach.call(rvWrap.querySelectorAll('.mo-frag'), function (b) { b.onclick = function () { var id = b.getAttribute('data-rv'), rr = RV.filter(function (x) { return x.id === id; })[0]; if (!rr || b.classList.contains('no')) return; buzz(); openRevisit(rr); }; });
      function finishM(fresh) {
        introEl.hidden = true; doneEl.hidden = false;
        doneEl.innerHTML = (fresh ? '<div class="ad-stamp rv-stamp rv-ace"><span>고수 사건</span><b>종결</b></div>' : '') + rvPaper(m.done.from, m.done.lines, 'end') + '<button type="button" class="rv-close">닫기</button>';
        doneEl.querySelector('.rv-close').onclick = function () { closeRevisit(); };
      }
      if (all && !my) {
        var lockEl = rvWrap.querySelector('.rv-lock'), msg = lockEl.querySelector('.rv-msg'), tries = 0, wrong = 0, coolUntil = 0, used = false;
        setMsg = function (t) { msg.textContent = t; };
        lockEl.querySelector('.rv-hint').onclick = function () { if (used) return; used = true; buzz(); lockEl.querySelector('.rv-hints').innerHTML = '<li>' + esc(m.hint) + '</li>'; this.disabled = true; this.textContent = '힌트를 봤어요'; };
        var sub = function (ans, shakeEl) {
          var left = coolUntil - Date.now(); if (left > 0) { msg.textContent = '자물쇠가 잠깐 잠겼어요. ' + Math.ceil(left / 1000) + '초'; return; }
          tries++;
          if (String(ans) === m.lock.answer) { var v = rvRec(); v.done[key] = { at: Date.now(), tries: tries, hints: used ? 1 : 0 }; store(RKEY, v); vib([20, 40, 20]); finishM(true); if (window.__appDrawRecord) window.__appDrawRecord(); drawRvCard(); return; }
          wrong++; if (wrong >= 3) coolUntil = Date.now() + Math.min(20, (wrong - 2) * 4) * 1000;
          msg.textContent = ['열리지 않아요.', '조각을 다시 맞춰 봐요.', '맞지 않아요.'][(tries - 1) % 3];
          if (shakeEl) { shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); } vib(60);
        };
        if (m.lock.ui === 'dials') bindDials(lockEl, P, sub); else bindKeypad(lockEl, P, sub);
      }
      rvWrap.querySelector('.ad-x').addEventListener('click', function () { closeRevisit(); });
      if (my) finishM(false);
      if (rvWrap.hidden) { rvWrap.hidden = false; requestAnimationFrame(function () { rvWrap.classList.add('open'); }); history.pushState({ rvOpen: 1 }, ''); }
      rvWrap.scrollTop = 0;
    }
    window.__openMonthly = function (id) { var m = MO.filter(function (x) { return x.id === id; })[0]; if (m) openMonthly(m); };
    window.__moList = function () { return MO.filter(moOpenNow); };

    // 첫 실행 안내: 한 번만, 석 장 (이야기 · 오늘의 자물쇠와 열쇠 · 재수사)
    (function intro() {
      var IK = 'mihaeje-intro-v1';
      try { if (localStorage.getItem(IK)) return; if (anyFin()) { localStorage.setItem(IK, '1'); return; } } catch (e) { return; }
      var C = [
        ['사건 파일', '이야기 한 편을 골라 그림을 눌러 보고, 자료를 맞춰 자물쇠를 열어요. 하던 곳은 이 기기에 남아요.'],
        ['오늘의 자물쇠', '매일 새 자물쇠가 하나 열려요. 연속으로 열면 열쇠가 생기고, 열쇠로 끝낸 이야기의 그 뒤를 담은 봉인 문서를 열 수 있어요.'],
        ['재수사', '매주 월요일, 끝낸 이야기 방 하나에 다시 가 볼 일이 생겨요. 끝까지 파고들면 숨은 자물쇠와 고수 사건도 기다려요.']
      ], k = 0;
      var w = el('div', 'it-wrap'); w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
      function draw() {
        w.innerHTML = '<div class="it-box"><p class="it-n">' + (k + 1) + ' / ' + C.length + '</p><h2>' + C[k][0] + '</h2><p class="it-t">' + C[k][1] + '</p>' +
          '<div class="it-btns">' + (k < C.length - 1 ? '<button type="button" class="it-skip">건너뛰기</button><button type="button" class="it-go">다음</button>' : '<button type="button" class="it-go">시작하기</button>') + '</div></div>';
        w.querySelector('.it-go').onclick = function () { buzz(); if (k < C.length - 1) { k++; draw(); } else done(); };
        var sk = w.querySelector('.it-skip'); if (sk) sk.onclick = done;
      }
      function done() { try { localStorage.setItem(IK, '1'); } catch (e) {} w.classList.remove('on'); setTimeout(function () { w.remove(); }, 220); }
      draw(); d.body.appendChild(w); setTimeout(function () { w.classList.add('on'); }, 900);
    })();
    function closeRevisit(fromPop) {
      if (rvWrap.hidden) return;
      rvWrap.classList.remove('open'); setTimeout(function () { rvWrap.hidden = true; }, 260);
      if (fromPop !== true && history.state && history.state.rvOpen) history.back();
    }
    addEventListener('popstate', function () { closeRevisit(true); });
    window.__openRevisit = function (id) { var r = RV.filter(function (x) { return x.id === id; })[0]; if (r) openRevisit(r); };
    window.__rvDraw = drawRvCard;
    drawRvCard();

    // ===== 6. 알림: 하루 한 번 저녁 8시 (앱에서만 · 서버 없이 기기 안에서 예약) =====
    var NKEY = 'mihaeje-notify', NOTI_H = 20;
    function LN() { try { return window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications; } catch (e) { return null; } }
    function notiPref() { try { return localStorage.getItem(NKEY); } catch (e) { return null; } }
    function setNotiPref(v) { try { localStorage.setItem(NKEY, v); } catch (e) {} }
    function notiPlan() {
      var v = dailyData(), t = today(), st = streak(v), out = [], now = new Date();
      for (var i = 0; i < 7; i++) {
        var day = addDays(t, i), at = new Date(day + 'T' + pad(NOTI_H) + ':00:00');
        if (at <= now) continue;
        if (i === 0 && v.days[t] && v.days[t].solved) continue;
        var dow = (at.getDay() + 6) % 7, wk = rvWeek(day), rv = dow === 0 && wk >= 0 ? rvAt(wk) : null, rc = rv && rvCase(rv);
        var title, body;
        if (rc && finished(rc) && !rvRec().done[rv.id]) { title = '다시 가 볼 일이 생겼어요'; body = rc.title + ' · ' + rv.title + ' 재수사가 열렸어요'; }
        else {
          var P = DL && DL.make(day);
          title = '오늘의 자물쇠';
          body = st > 0 ? '연속 ' + (i === 0 ? st : st + i) + '일째가 걸려 있어요. 오늘의 자물쇠를 열어 보세요.' : (P ? '오늘은 ' + P.level + ' ' + P.kind.name + (/[가-힣]$/.test(P.kind.name) && (P.kind.name.charCodeAt(P.kind.name.length - 1) - 0xAC00) % 28 > 0 ? '이에요' : '예요') + '. 아직 잠겨 있어요.' : '오늘의 자물쇠가 아직 잠겨 있어요.');
        }
        out.push({ id: 700 + i, title: title, body: body, schedule: { at: at, allowWhileIdle: false }, isExactNotification: false, smallIcon: 'ic_stat_mihaeje', iconColor: '#cf2a1f' });
      }
      return out;
    }
    function rvSchedule() {
      var ln = LN(); if (!ln || notiPref() !== 'on') return;
      var ids = []; for (var i = 0; i < 7; i++) ids.push({ id: 700 + i });
      Promise.resolve(ln.cancel({ notifications: ids })).catch(function () {}).then(function () {
        var list = notiPlan(); if (list.length) return ln.schedule({ notifications: list });
      }).catch(function () {});
    }
    window.__notiSchedule = rvSchedule;
    function notiAsk(cb) {
      var ln = LN(); if (!ln) { cb && cb(false); return; }
      Promise.resolve(ln.requestPermissions()).then(function (p) {
        var ok = p && p.display === 'granted'; setNotiPref(ok ? 'on' : 'off'); if (ok) rvSchedule(); cb && cb(ok);
      }).catch(function () { cb && cb(false); });
    }
    function notiOff() {
      setNotiPref('off'); var ln = LN(); if (!ln) return;
      var ids = []; for (var i = 0; i < 7; i++) ids.push({ id: 700 + i });
      Promise.resolve(ln.cancel({ notifications: ids })).catch(function () {});
    }
    // 설정 탭 줄
    (function () {
      var list = app.querySelector('.ah-set .ah-list'); if (!list || !LN()) return;
      var b = el('button', 'ah-item'); b.type = 'button'; b.dataset.act = 'noti';
      function lab() { b.innerHTML = '<span>저녁 8시 알림</span><b class="ah-item-v">' + (notiPref() === 'on' ? '켜짐' : '꺼짐') + '</b>'; }
      lab(); list.appendChild(b);
      b.addEventListener('click', function () { buzz(); if (notiPref() === 'on') { notiOff(); lab(); } else notiAsk(function () { lab(); }); });
    })();
    // 오늘의 자물쇠를 처음 연 뒤 한 번만 권하기
    window.__notiOffer = function (box) {
      if (!LN() || notiPref()) return;
      var p = el('div', 'nt-offer', '<p>매일 저녁 8시에 오늘의 자물쇠와 새 재수사를 알려 드릴까요?</p><div><button type="button" class="nt-yes">알림 받기</button><button type="button" class="nt-no">괜찮아요</button></div>');
      box.appendChild(p);
      p.querySelector('.nt-yes').onclick = function () { buzz(); notiAsk(function (ok) { p.innerHTML = '<p>' + (ok ? '저녁 8시에 알려 드릴게요. 설정에서 끌 수 있어요.' : '알림이 꺼져 있어요. 설정에서 다시 켤 수 있어요.') + '</p>'; }); };
      p.querySelector('.nt-no').onclick = function () { setNotiPref('off'); p.remove(); };
    };
    rvSchedule();
    window.__ahAfterRows = function () { placeNext(); drawDailyCard(); drawRvCard(); };
  });
})();
