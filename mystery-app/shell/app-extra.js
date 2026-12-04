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

    // ── 요일마다 다른 놀이: 머리(사진이 있는 날만 사진) + 단서 + 손으로 푸는 부분 ──
    function dialsHtml(P) {
      var h = '';
      for (var i = 0; i < P.L; i++) h += '<div class="ad-dial-w">' + (P.labels ? '<span class="ad-lab">' + P.labels[i] + '</span>' : '') + '<div class="ad-dial" data-i="' + i + '"><button type="button" class="dn" aria-label="' + (i + 1) + '번째 숫자 내리기"></button><s class="p">9</s><b>0</b><s class="n">1</s><button type="button" class="up" aria-label="' + (i + 1) + '번째 숫자 올리기"></button></div></div>';
      return '<div class="ad-lock"><div class="ad-dials' + (P.labels ? ' labeled' : '') + '">' + h + '</div></div><button type="button" class="ad-open">열기</button>';
    }
    function bindDials(root, P, submit) {
      var val = [], dials = root.querySelectorAll('.ad-dial'); for (var i = 0; i < P.L; i++) val.push(0);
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
      root.querySelector('.ad-open').addEventListener('click', function () { submit(val.join(''), root.querySelector('.ad-lock')); });
    }
    var GAMES = {
      lock: {
        html: function (P) {
          return '<p class="ad-h">자물쇠 옆에 남은 쪽지</p><ol class="ad-clues">' + P.clues.map(function (c) {
            return '<li><span class="ad-g">' + c.g.map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</span><span class="ad-t">' + c.text + '</span></li>';
          }).join('') + '</ol>' + dialsHtml(P);
        },
        bind: bindDials
      },
      symbol: {
        html: function (P) {
          return '<div class="ad-chalk"><p>금고 옆 칠판</p><ol>' + P.clues.map(function (c) { return '<li>' + esc(c.text) + '</li>'; }).join('') + '</ol><i class="ad-chalk-stick"></i></div>' + dialsHtml(P);
        },
        bind: bindDials
      },
      clock: {
        html: function (P) {
          var ticks = '', nums = '';
          for (var k = 0; k < 60; k++) { var a = k * 6 * Math.PI / 180, r1 = k % 5 ? 88 : 83; ticks += '<line x1="' + (100 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (100 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (100 + Math.sin(a) * 92).toFixed(1) + '" y2="' + (100 - Math.cos(a) * 92).toFixed(1) + '" class="' + (k % 5 ? 'mi' : 'ma') + '"/>'; }
          for (var n = 1; n <= 12; n++) { var b = n * 30 * Math.PI / 180; nums += '<text x="' + (100 + Math.sin(b) * 70).toFixed(1) + '" y="' + (100 - Math.cos(b) * 70 + 5).toFixed(1) + '">' + n + '</text>'; }
          return '<div class="ad-report"><div class="ad-report-h"><b>목격자 진술서</b><span>미루동 연립 관리실</span></div><p class="ad-report-q">거실 벽시계가 멈춰 있던 시각</p><ol>' +
            P.clues.map(function (c) { return '<li>' + esc(c.text) + '</li>'; }).join('') + '</ol></div>' +
            '<div class="ad-clockw"><svg class="ad-clock" viewBox="0 0 200 200" role="img" aria-label="바늘을 끌어서 맞추는 시계"><circle cx="100" cy="100" r="96" class="rim"/><circle cx="100" cy="100" r="92" class="face"/>' + ticks + nums +
            '<line class="hh" x1="100" y1="100" x2="100" y2="52"/><line class="mh" x1="100" y1="100" x2="100" y2="22"/><circle cx="100" cy="100" r="4.5" class="pin"/></svg>' +
            '<p class="ad-clock-read">지금 맞춘 시각 <b></b></p><p class="ad-clock-tip">긴바늘이나 짧은바늘 끝을 잡고 돌려요</p></div><button type="button" class="ad-open">이 시각이 맞다</button>';
        },
        bind: function (root, P, submit) {
          var svg = root.querySelector('.ad-clock'), hh = svg.querySelector('.hh'), mh = svg.querySelector('.mh'), read = root.querySelector('.ad-clock-read b');
          var h = 10, m = 10, drag = null;
          function draw() {
            var ma = m * 6, ha = (h % 12) * 30 + m * 0.5;
            mh.setAttribute('transform', 'rotate(' + ma + ' 100 100)'); hh.setAttribute('transform', 'rotate(' + ha + ' 100 100)');
            read.textContent = h + '시 ' + (m < 10 ? '0' : '') + m + '분';
          }
          function ang(e) { var b = svg.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360; }
          svg.addEventListener('pointerdown', function (e) {
            var a = ang(e), ma = m * 6, ha = (h % 12) * 30 + m * 0.5;
            var dm = Math.min(Math.abs(a - ma), 360 - Math.abs(a - ma)), dh = Math.min(Math.abs(a - ha), 360 - Math.abs(a - ha));
            var b = svg.getBoundingClientRect(), dist = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / (b.width / 2);
            drag = dm <= dh || dist > 0.62 ? (dh < dm && dist < 0.62 ? 'h' : 'm') : 'h';
            svg.setPointerCapture(e.pointerId); move(e);
          });
          function move(e) {
            if (!drag) return;
            var a = ang(e);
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
      },
      drawer: {
        html: function (P) {
          var cells = '';
          for (var n = 1; n <= P.R * P.C; n++) cells += '<button type="button" class="ad-dr' + (P.red.indexOf(n) >= 0 ? ' red' : P.open.indexOf(n) >= 0 ? ' open' : '') + '" data-n="' + n + '" aria-label="' + n + '번 서랍"><b>' + n + '</b></button>';
          return '<div class="ad-notice"><p class="ad-notice-h">관리실 안내</p><p class="ad-notice-r">붉은 딱지 서랍과 이미 열린 서랍은 비어 있습니다 맞닿았다는 건 위아래나 양옆으로 붙어 있다는 뜻입니다</p><ol>' +
            P.clues.map(function (c) { return '<li>' + esc(c.text) + '</li>'; }).join('') + '</ol></div>' +
            '<div class="ad-cab2" style="--c:' + P.C + '">' + cells + '</div><p class="ad-cab-tip">열쇠가 들었을 서랍을 눌러 열어요</p>';
        },
        bind: function (root, P, submit) {
          [].forEach.call(root.querySelectorAll('.ad-dr'), function (b) {
            b.addEventListener('click', function () {
              var n = +b.dataset.n;
              if (b.classList.contains('red') || b.classList.contains('open') || b.classList.contains('tried')) { setMsg(b.classList.contains('tried') ? '이미 열어 본 서랍이에요' : '비어 있는 서랍이에요'); return; }
              b.classList.add('pulled');
              if (n === P.target) { b.classList.add('key'); setTimeout(function () { submit(P.answer, null); }, 650); }
              else { b.classList.add('tried'); submit(String(n).padStart(2, '0'), b.parentNode); }
            });
          });
        }
      },
      witness: {
        html: function (P) {
          var floors = '';
          for (var f = 6; f >= 1; f--) {
            var ps = P.people.map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.p.floor === f; });
            floors += '<div class="ad-fl' + (ps.length ? '' : ' empty') + '"><span class="ad-fl-n">' + f + '층</span>' + (ps.length ? ps.map(function (x) {
              return '<button type="button" class="ad-door" data-i="' + x.i + '"><span class="ad-door-p"><b>' + x.p.room + '호</b><small>' + esc(x.p.role) + '</small></span><span class="ad-bub">' + esc(x.p.say) + '</span></button>';
            }).join('') : '<span class="ad-fl-dark">불 꺼진 집</span>') + '</div>';
          }
          return '<p class="ad-event">' + esc(P.event) + '</p><div class="ad-bldg">' + floors + '</div><p class="ad-rule-line">한 사람이 했고, 거짓말을 한 사람은 딱 한 명이에요 했다고 생각하는 집을 눌러요</p><button type="button" class="ad-open" disabled>집을 골라요</button>';
        },
        bind: function (root, P, submit) {
          var pick = -1, go = root.querySelector('.ad-open');
          [].forEach.call(root.querySelectorAll('.ad-door'), function (b) {
            b.addEventListener('click', function () {
              pick = +b.dataset.i; buzz();
              [].forEach.call(root.querySelectorAll('.ad-door'), function (x) { x.classList.toggle('sel', x === b); });
              go.disabled = false; go.textContent = P.people[pick].room + '호가 했다';
            });
          });
          go.addEventListener('click', function () { if (pick >= 0) submit(String(P.people[pick].room), root.querySelector('.ad-bldg')); });
        }
      },
      order: {
        html: function (P) {
          var items = ['생수 하나', '세탁 코인', '인화 한 장', '등기 우편', '소화제', '식빵 반 줄', '안개꽃 한 단', '못 한 봉지'];
          var start = P.shops.map(function (_, i) { return i; }); if (start.join('') === P.answer) start.reverse(); // 처음부터 정답 순서로 놓이지 않게
          return '<div class="ad-memo"><p>주머니에서 같이 나온 메모</p><ol>' + P.clues.map(function (c) { return '<li>' + esc(c.text) + '</li>'; }).join('') + '</ol></div>' +
            '<p class="ad-h ad-h-dark">들른 순서대로 위에서부터 놓아요 두 장을 차례로 누르면 자리가 바뀌어요</p><ol class="ad-rcpts">' + start.map(function (i) {
              return '<li><button type="button" class="ad-rc" data-i="' + i + '"><span class="ad-rc-no"></span><span class="ad-rc-b"><b>' + esc(P.shops[i]) + '</b><small>' + items[SHOPS_IDX(P.shops[i])] + '</small></span><span class="ad-rc-bar"></span></button></li>';
            }).join('') + '</ol><button type="button" class="ad-open">이 순서가 맞다</button>';
        },
        bind: function (root, P, submit) {
          var list = root.querySelector('.ad-rcpts'), sel = null;
          function nums() { [].forEach.call(list.querySelectorAll('.ad-rc-no'), function (n, k) { n.textContent = k + 1; }); }
          list.addEventListener('click', function (e) {
            var b = e.target.closest('.ad-rc'); if (!b) return; buzz();
            if (!sel) { sel = b; b.classList.add('sel'); return; }
            if (sel === b) { b.classList.remove('sel'); sel = null; return; }
            var la = sel.parentNode, lb = b.parentNode; la.appendChild(b); lb.appendChild(sel);
            sel.classList.remove('sel'); [sel, b].forEach(function (x) { x.classList.remove('swap'); void x.offsetWidth; x.classList.add('swap'); }); sel = null; nums();
          });
          nums();
          root.querySelector('.ad-open').addEventListener('click', function () { submit([].map.call(list.querySelectorAll('.ad-rc'), function (b) { return b.dataset.i; }).join(''), list); });
        }
      },
      'switch': {
        html: function (P) {
          var lamps = '', sw = '', plate = '';
          for (var f = 4; f >= 0; f--) lamps += '<div class="ad-lamp' + (P.start[f] ? ' on' : '') + '" data-f="' + f + '"><i></i><span>' + (f + 1) + '층</span></div>';
          for (var j = 0; j < P.wires.length; j++) {
            sw += '<button type="button" class="ad-sw" data-j="' + j + '" aria-pressed="false"><span class="ad-sw-k"><i></i></span><b>' + String.fromCharCode(65 + j) + '</b></button>';
            plate += '<li><b>' + String.fromCharCode(65 + j) + '</b><span>' + P.wires[j].map(function (x) { return (x + 1) + '층'; }).join(' ') + '</span></li>';
          }
          return '<div class="ad-panel"><div class="ad-lamps">' + lamps + '</div><div class="ad-plate"><p>배선표 스위치를 올리면 적힌 층 불이 켜졌다 꺼졌다 바뀐다</p><ul>' + plate + '</ul></div>' +
            '<div class="ad-sws">' + sw + '</div></div><button type="button" class="ad-open">전원 넣기</button>';
        },
        bind: function (root, P, submit) {
          var ups = P.wires.map(function () { return 0; });
          function lamps(st) { [].forEach.call(root.querySelectorAll('.ad-lamp'), function (l) { l.classList.toggle('on', !!st[+l.dataset.f]); }); }
          [].forEach.call(root.querySelectorAll('.ad-sw'), function (b) {
            b.addEventListener('click', function () { var j = +b.dataset.j; ups[j] ^= 1; b.setAttribute('aria-pressed', ups[j] ? 'true' : 'false'); buzz(); lamps(P.start); root.querySelector('.ad-panel').classList.remove('tested'); });
          });
          root.querySelector('.ad-open').addEventListener('click', function () {
            var st = DL.switchResult(P, ups), panel = root.querySelector('.ad-panel'); panel.classList.add('tested'); lamps(st);
            var on = st.filter(function (x) { return x; }).length; submit(ups.join(''), panel, on ? on + '개 층만 불이 들어왔다' : '불이 하나도 안 들어왔다');
          });
        }
      }
    };
    var SHOP_LIST = ['편의점', '빨래방', '사진관', '우체국', '약국', '빵집', '꽃집', '철물점'];
    function SHOPS_IDX(n) { return Math.max(0, SHOP_LIST.indexOf(n)); }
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
      var NO = { lock: ['철컥 걸린다 열리지 않는다', '고리가 꿈쩍도 않는다', '다이얼만 헛돌았다', '아니다 쪽지를 다시 본다'], symbol: ['금고 문이 꿈쩍도 않는다', '다이얼만 헛돌았다', '칠판을 다시 본다'],
        clock: ['진술과 안 맞는다', '그 시각은 아니었다고 한다', '진술서를 다시 읽는다'], drawer: ['비어 있다', '먼지만 있다', '여기도 아니다'], witness: ['그 집은 아니었다', '말이 안 맞는다', '증언을 다시 듣는다'],
        order: ['순서가 안 맞는다', '영수증 시각이 꼬인다', '메모를 다시 본다'], 'switch': [] };
      function submit(ans, shakeEl, extra) {
        var vv = dailyData(), r = vv.days[day] || rec;
        r.tries = (r.tries || 0) + 1;
        if (ans === P.answer) {
          var before = keyInfo().earned;
          r.solved = true; r.time = Math.round((Date.now() - (r.start || Date.now())) / 1000); vv.days[day] = r; store(DKEY, vv);
          vib([20, 40, 60]);
          setTimeout(function () { finish(r, false, keyInfo().earned > before); }, P.type === 'switch' ? 700 : 0);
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
