// 내 기록: v2 테마별 진행 상황 (이 브라우저에 저장된 것)
// 화면: 위에 '끝낸 이야기 · 하는 중' 두 칸, 아래에 표지 작은 그림 + 제목 + 상태 한 줄 (하는 중 → 끝냄 → 시작 전)
(function () {
  const MARK = 'data-v2-vault';
  let cases = null;
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  async function render() {
    const box = document.getElementById('vaultContent'); if (!box) return;
    if (!cases) { try { cases = await (await fetch('cases.json', { cache: 'no-cache' })).json(); } catch { return; } }
    const rows = cases.map((c) => {
      let S = null; try { S = JSON.parse(localStorage.getItem(c.storageKey) || 'null'); } catch {}
      const started = S && (S.started || (S.solved && S.solved.length) || (S.read && S.read.length));
      const st = !S || !started ? ['아직 시작 전', 'none'] : S.ended ? ['끝까지 봤음', 'done'] : [`진행 중 · 장치 ${Array.isArray(S.solved) ? S.solved.length : 0}개 풀었음`, 'doing'];
      return { c, st };
    });
    const order = { doing: 0, done: 1, none: 2 };
    rows.sort((a, b) => order[a.st[1]] - order[b.st[1]]);
    const done = rows.filter((r) => r.st[1] === 'done').length, doing = rows.filter((r) => r.st[1] === 'doing').length;
    box.setAttribute(MARK, '1');
    box.innerHTML = `<dl class="vault-stats"><div><dt>끝낸 이야기</dt><dd>${done}</dd></div><div><dt>하는 중</dt><dd>${doing}</dd></div></dl>`
      + `<ul class="v2-vault">${rows.map(({ c, st }) => `<li class="${st[1]}"><a href="${esc(c.href)}"><img src="assets/posters/${esc(c.id)}-360.webp" width="720" height="1080" alt="" loading="lazy" decoding="async"><span class="vault-text"><b>${esc(c.title)}</b><em>${esc(st[0])}</em><small>난이도 ${Number(c.difficultyLevel) || 0} / 5 · 약 ${Number(c.minutes) || 0}분</small></span></a></li>`).join('')}</ul>`;
  }
  function boot() {
    render();
    const box = document.getElementById('vaultContent');
    if (box) new MutationObserver(() => { if (!box.hasAttribute(MARK) || !box.querySelector('.v2-vault')) render(); }).observe(box, { childList: true });
    window.addEventListener('hashchange', () => { if (location.hash === '#vault') render(); });
    window.addEventListener('pageshow', () => render());
    window.addEventListener('storage', () => render());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
