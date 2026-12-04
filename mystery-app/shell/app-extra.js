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

    function sheetHtml(P) {
      if (P.type === 'lock') return '<ol class="ad-clues">' + P.clues.map(function (c) {
        return '<li><span class="ad-g">' + c.g.map(function (x) { return '<i>' + x + '</i>'; }).join('') + '</span><span class="ad-t">' + c.text + '</span></li>';
      }).join('') + '</ol>';
      if (P.type === 'symbol') return '<ol class="ad-clues ad-eqs">' + P.clues.map(function (c) { return '<li><span class="ad-eq">' + esc(c.text) + '</span></li>'; }).join('') + '</ol>';
      if (P.type === 'drawer') {
        var cells = '';
        for (var n = 1; n <= P.R * P.C; n++) cells += '<i class="' + (P.red.indexOf(n) >= 0 ? 'red' : P.open.indexOf(n) >= 0 ? 'open' : '') + '"><b>' + n + '</b></i>';
        return '<div class="ad-cab" style="--c:' + P.C + '">' + cells + '</div>' +
          '<ol class="ad-clues ad-plain"><li class="ad-rule"><span class="ad-t">붉은 딱지 서랍과 열린 서랍은 비어 있다</span></li><li class="ad-rule"><span class="ad-t">맞닿았다는 건 위아래나 양옆으로 붙어 있다는 뜻</span></li>' +
          P.clues.map(function (c) { return '<li><span class="ad-t">' + esc(c.text) + '</span></li>'; }).join('') + '</ol>';
      }
      return '<div class="ad-wits">' + P.people.map(function (p) {
        return '<div class="ad-wit"><span class="ad-wit-who"><b>' + p.room + '호</b><small>' + esc(p.role) + '</small></span><p>“' + esc(p.say) + '”</p></div>';
      }).join('') + '</div><p class="ad-rule-line">한 사람이 했고, 거짓말을 한 사람은 딱 한 명</p>';
    }
    function stampText(P) { return P.type === 'drawer' ? P.target + '번 서랍' : P.type === 'witness' ? P.secret.join('') + '호' : P.secret.join(''); }

    var wrap = el('div', 'ad-wrap'); wrap.hidden = true; d.body.appendChild(wrap);
    var timer = 0;
    function openDaily() {
      var day = today(), P = DL.make(day), v = dailyData(), rec = v.days[day] || { tries: 0, hint: false, start: Date.now() };
      if (!v.days[day]) { v.days[day] = rec; store(DKEY, v); }
      var tt = new Date(day + 'T12:00:00');
      var val = []; for (var i = 0; i < P.L; i++) val.push(0);
      wrap.innerHTML =
        '<div class="ad-top"><button type="button" class="ad-x" aria-label="닫기"></button><p>오늘의 자물쇠</p><span></span></div>' +
        '<div class="ad-body"><div class="ad-scene"><img src="' + P.image + '" alt=""><div><small>' + (tt.getMonth() + 1) + '월 ' + tt.getDate() + '일 ' + DAYS[tt.getDay()] + '요일 ' + P.kind.name + '</small><b>' + esc(P.title) + '</b><span>' + esc(P.how) + '</span></div></div>' +
        '<p class="ad-h">' + esc(P.sheetTitle) + '</p>' + sheetHtml(P) +
        '<div class="ad-lock"><div class="ad-dials' + (P.labels ? ' labeled' : '') + '">' + val.map(function (x, i) {
          return '<div class="ad-dial-w">' + (P.labels ? '<span class="ad-lab">' + P.labels[i] + '</span>' : '') + '<div class="ad-dial" data-i="' + i + '"><button type="button" class="dn" aria-label="' + (i + 1) + '번째 숫자 내리기"></button><s class="p">9</s><b>0</b><s class="n">1</s><button type="button" class="up" aria-label="' + (i + 1) + '번째 숫자 올리기"></button></div></div>';
        }).join('') + '</div>' +
        '<p class="ad-msg" role="status"></p><button type="button" class="ad-open">열기</button><button type="button" class="ad-hint">힌트 한 자리 보기</button></div>' +
        '<div class="ad-done" hidden></div></div>';
      wrap.scrollTop = 0;
      // 그림: 그날 물건이 제목 위쪽 한가운데 오도록 당겨서 보여 준다
      (function () {
        var box = wrap.querySelector('.ad-scene'), im = box.querySelector('img');
        function fit() {
          var W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
          var ih = H * 1.55, iw = ih * 1.5; if (iw < W * 1.2) { iw = W * 1.2; ih = iw / 1.5; }
          var x = Math.min(0, Math.max(W - iw, W * 0.5 - P.fx * iw)), y = Math.min(0, Math.max(H - ih, H * 0.4 - P.fy * ih));
          im.style.cssText = 'width:' + iw + 'px;height:' + ih + 'px;left:' + x + 'px;top:' + y + 'px;right:auto;bottom:auto;max-width:none';
        }
        fit(); requestAnimationFrame(fit);
      })();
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
          var before = keyInfo().earned;
          r.solved = true; r.time = Math.round((Date.now() - (r.start || Date.now())) / 1000); vv.days[day] = r; store(DKEY, vv);
          vib([20, 40, 60]);
          finish(r, false, keyInfo().earned > before);
        } else {
          vv.days[day] = r; store(DKEY, vv);
          msg.textContent = NO[(r.tries - 1) % NO.length];
          var lk = wrap.querySelector('.ad-lock'); lk.classList.remove('shake'); void lk.offsetWidth; lk.classList.add('shake');
          vib(60);
        }
      });
      wrap.querySelector('.ad-hint').addEventListener('click', function () {
        var vv = dailyData(), r = vv.days[day] || rec;
        var pos = DL.hash(day + 'hint') % P.L;
        r.hint = true; vv.days[day] = r; store(DKEY, vv);
        msg.textContent = P.hint(pos);
        this.disabled = true; this.textContent = '힌트를 봤어요';
      });
      if (rec.hint) { var hb = wrap.querySelector('.ad-hint'); hb.click(); }
      if (rec.solved) finish(rec, true, false);
      wrap.querySelector('.ad-x').addEventListener('click', closeDaily);

      function finish(r, already, gotKey) {
        var vv = dailyData(), st = streak(vv), ki = keyInfo();
        wrap.querySelector('.ad-lock').hidden = true;
        var box = wrap.querySelector('.ad-done'); box.hidden = false;
        var m = Math.floor((r.time || 0) / 60), s = (r.time || 0) % 60;
        box.innerHTML = '<div class="ad-stamp' + (r.hint ? ' silver' : '') + (already ? '' : ' pop') + '"><b>해제</b><small>' + esc(stampText(P)) + '</small></div>' +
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
