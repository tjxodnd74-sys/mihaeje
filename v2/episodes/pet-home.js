// 첫 번째 보호자 — ★3 이야기·자료·장치가 전부 이 파일에 있습니다
// v125: 장치 안에는 답에 필요한 정보를 그려 두지 않는다 (기록 사본·계약서·학교 안내문을 읽어야 풀린다)
// 손동작: 물건 놓기 + 다이얼 → 서랍 열고 카드 고르기 → 끈 집게를 끌어다 명찰에 물리기
// v126: 기록 사본 줄은 센터 서식 순서(일어난 차례와 다름) → 날짜만 줄 세워서는 통 번호가 안 나오고, 물건 뒷면(도장·글씨)으로 줄을 맞춰야 한다
//       정류장 이야기 하나로: 유나가 전화 → 엄마가 정류장에 나가 사진을 찍음 → 다음 날 엄마와 병원 (엄마는 십 년 뒤 누가 전화했는지 가물가물)
const P = 'assets/v2/pet-home/';
const small = () => typeof matchMedia === 'function' && matchMedia('(max-width:640px), (orientation:landscape) and (max-height:500px)').matches; // 가로 휴대폰도 휴대폰

const REG = '941372608154902'; // 루미 동물등록번호 (게임 속 가상 번호)
const STAMP = {
  sun: { name: '해', svg: '<circle cx="16" cy="16" r="6"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M6.8 25.2l2.8-2.8M22.4 9.6l2.8-2.8"/>' },
  cross: { name: '십자', svg: '<path d="M16 5v22M5 16h22" stroke-width="3.5"/>' },
  sprout: { name: '새싹', svg: '<path d="M16 28V14M16 14c0-6 4-9 10-9 0 6-4 9-10 9zM16 18c0-5-3-8-9-8 0 5 3 8 9 8z"/>' },
  house: { name: '집', svg: '<path d="M5 15L16 5l11 10M8 13v14h16V13M13 27v-8h6v8"/>' },
};
const stampSvg = (id, cls = '') => `<svg class="stamp ${cls}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="${STAMP[id].name} 도장">${STAMP[id].svg}</svg>`;

// 기념품 넷: 뒷면에 남은 것(날짜/도장)이 다 다르다
const ITEMS = [
  { id: 'blanket', name: '접힌 담요', img: 'blanket', stamp: null, date: '2016/7/18', back: '세탁 라벨 안쪽 날짜는 또렷한데 도장은 물에 번져서 무슨 모양인지 읽을 수 없다' },
  { id: 'lanyard', name: '파란 명찰 끈', img: 'lanyard', stamp: null, date: '2016/7/16', back: '도장은 없다 끈 안쪽에 볼펜으로 적은 날짜 하나 글씨가 어리다 겉에 찍혀 있던 글자는 닳아서 하얀 자국만 남았다' },
  { id: 'envelope', name: '진료 봉투', img: 'envelope', stamp: 'cross', date: '2016/7/17', back: '빨간 십자 도장과 날짜 「접수 27 · 진료 V-6384 · 담담동물병원」' },
  { id: 'cert', name: '입양 확인서', img: 'cert', stamp: 'house', date: null, back: '집 모양 도장만 남았다 위쪽 이름 칸과 날짜 칸은 찢어져 없다' },
];
const STAGES = [ // 센터 서식 순서 (일어난 차례가 아니다)
  { id: 'clinic', name: '진료받은 날', shown: '2016/7/▒▒', stamp: 'cross', who: '담담동물병원' },
  { id: 'adopt', name: '오래 살 집이 생긴 날', shown: '2016/8/2', stamp: 'house', who: '박정우' },
  { id: 'rescue', name: '처음 발견한 날', shown: '2016/7/▒▒', stamp: 'sun', who: '보호자 동반 학생 (이름 없음)' },
  { id: 'foster', name: '잠깐 머문 날', shown: '2016/7/▒▒', stamp: 'sprout', who: '햇살 임시보호집' },
];
const TIN_CODE = [7, 2, 6, 8]; // 네 날의 끝자리, 기록 사본 줄 순서대로 (규칙과 8/2는 기록 사본에만 있다) 날짜를 작은 순으로 줄 세우면 6782라 틀린다
const BOX_ANSWER = { rescue: 'lanyard', clinic: 'envelope', foster: 'blanket', adopt: 'cert' };
const DRAWERS = [
  ['6-1', 'V-5900~5999'], ['6-2', 'V-6000~6099'], ['6-3', 'V-6100~6199'],
  ['7-1', 'V-6200~6299'], ['7-2', 'V-6300~6399'], ['7-3', 'V-6400~6499'],
  ['8-1', 'V-6500~6599'], ['8-2', 'V-6600~6699'], ['8-3', 'V-6700~6799'],
  ['9-1', 'V-6800~6899'], ['9-2', 'V-6900~6999'], ['9-3', 'V-7000~7099'],
];
const DRAWER_ANSWER = '7-3'; // 2017년 정리 때 V-6350 이후를 7-3으로 옮김 (게시판 손글씨)
// 서랍장 사진(cabinet.webp 1024×688)에서 잰 자리 (사진 전체 기준 %) — 서랍 앞판 · 황동 이름표 틀
// 장치에서는 서랍장만 보이게 잘라서(CAB) 크게 보여 주고, 번호표는 이름표 틀 위에 정확히 얹는다
const CAB = { x0: 16.5, w: 67, y0: 9.5, h: 86 };
const FRONT_X = [[20.0, 38.7], [40.1, 58.6], [60.3, 78.9]];
const FRONT_Y = [[12.9, 31.1], [33.0, 50.9], [52.6, 70.6], [72.4, 90.6]];
const PLATE_X = [29.6, 49.3, 69.8], PLATE_Y = [18.1, 38.1, 57.85, 77.4], PLATE_W = 8.4, PLATE_H = 4.8;
const cabX = (x) => ((x - CAB.x0) / CAB.w) * 100, cabY = (y) => ((y - CAB.y0) / CAB.h) * 100;

// 7-3 서랍 앞쪽에 올라온 카드 다섯 V-6384가 셋, 계약서 등록번호까지 맞는 건 하나
// x·y·rot = drawer.webp 에서 잰 색 표 가운데와 기울기 (표를 감싸는 선택 테두리가 표 위에 딱 맞게)
const CARDS = [
  { id: 'blue', tab: '파란', x: 32.6, y: 35.6, rot: -17, v: 'V-6381', name: '보리', date: '2016/7/15', reg: '941372608154209', tel: '010-0257-9364' },
  { id: 'green', tab: '초록', x: 39.4, y: 28.9, rot: -10, v: 'V-6384', name: '콩이', date: '2016/7/17', reg: '941372608145902', tel: '010-0395-1127' },
  { id: 'yellow', tab: '노란', x: 47.8, y: 25.0, rot: -3, v: 'V-6384', name: '콩이', date: '2016/7/17', reg: '941372608154902', tel: null },
  { id: 'orange', tab: '주황', x: 55.4, y: 23.3, rot: 4, v: 'V-6384', name: '콩', date: '2016/7/17', reg: '941372680154902', tel: null }, // 같은 날 센터로 넘긴 다른 강아지 — 연락처가 지워진 카드가 노란 표 하나만이 아니게 (지운 자국만 보고 고르는 지름길 막기)
  { id: 'red', tab: '빨간', x: 63.3, y: 23.1, rot: 6, v: 'V-6385', name: '코코', date: '2016/7/18', reg: '941327608154902', tel: '010-0861-4430' },
];
const telOf = (c) => (c.tel ? c.tel : '<span class="erased">지우개로 지운 자국</span>');

// v136 새 장치 · 연필 문지르기: 노란 표 카드의 지운 연락처 칸 (게임 속 가상 번호 · 앞자리 0 이라 실제로 걸리지 않는 형식)
// 칸에는 자국이 셋 겹쳐 있다 — 지우개로 지운 연필 번호(가장 흐림) + 그 위에 쌓아 놓고 쓴 초록·빨간 표 카드의 볼펜 자국
// 답 = 다섯 카드 어디에도 없는 번호 = 우리 집 전화 (가장 또렷한 줄을 고르면 틀린다)
const HOME_TEL = '031-047-2816';
const RUB_LINES = [ // 문지른 종이 위 좌표(320×110 기준) · a = 자국 깊이(밝기)
  { t: '010-0395-1127', x: 18, y: 35, rot: -0.03, a: 0.95, size: 31 },
  { t: HOME_TEL, x: 52, y: 65, rot: 0.015, a: 0.52, size: 29 },
  { t: '010-0861-4430', x: 30, y: 96, rot: 0.035, a: 0.9, size: 31 },
];
const RUB = { W: 320, H: 110, COLS: 16, ROWS: 5, R: 19 };
let rubBase = null; // 흑연 바탕 + 하얀 자국 (한 번만 그림)
function rubBaseCanvas() {
  if (rubBase) return rubBase;
  // 손글씨 글꼴이 아직 안 왔으면 받은 뒤 다시 그린다 (그 전 그림은 잠깐만 쓴다)
  const fontReady = !document.fonts || document.fonts.check('20px MihaejeHand');
  if (!fontReady) document.fonts.load('20px MihaejeHand').then(() => { rubBase = null; document.querySelectorAll('.rub-canvas').forEach((cv) => cv._cells && rubPaint(cv, cv._cells)); }).catch(() => {});
  const k = 2, c = document.createElement('canvas'); c.width = RUB.W * k; c.height = RUB.H * k; const g = c.getContext('2d');
  g.fillStyle = '#5d6066'; g.fillRect(0, 0, c.width, c.height);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.lineWidth = 1.4;
  for (let i = 0; i < 1400; i++) { const x = rnd() * c.width, y = rnd() * c.height, l = 6 + rnd() * 14; g.strokeStyle = rnd() < 0.5 ? 'rgba(30,31,36,.35)' : 'rgba(150,152,158,.25)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.55); g.stroke(); }
  RUB_LINES.forEach((l) => { g.save(); g.translate(l.x * k, l.y * k); g.rotate(l.rot); g.font = `${l.size * k}px MihaejeHand, "Nanum Pen Script", serif`; g.fillStyle = `rgba(246,243,233,${l.a})`; g.fillText(l.t, 0, 0); g.restore(); });
  if (fontReady) rubBase = c;
  return c;
}
function rubPaint(cv, cells) {
  cv._cells = cells;
  const g = cv.getContext('2d'); const W = cv.width, H = cv.height, k = W / RUB.W;
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(253,251,245,.94)'; g.fillRect(0, 0, W, H); // 카드 위에 덮은 얇은 메모지
  if (!cells.size) return;
  const m = document.createElement('canvas'); m.width = W; m.height = H; const mg = m.getContext('2d');
  const cw = RUB.W / RUB.COLS, ch = RUB.H / RUB.ROWS;
  cells.forEach((i) => { const cx = ((i % RUB.COLS) + 0.5) * cw * k, cy = (Math.floor(i / RUB.COLS) + 0.5) * ch * k, r = RUB.R * k; const gr = mg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.55, 'rgba(0,0,0,.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = gr; mg.fillRect(cx - r, cy - r, r * 2, r * 2); });
  mg.globalCompositeOperation = 'source-in'; mg.drawImage(rubBaseCanvas(), 0, 0, W, H);
  g.drawImage(m, 0, 0);
}

const CARD_ANSWER = 'yellow';

// 엄마 사진 상자 속 명찰 넷 — 끈 색은 학년마다 다르다(학교 안내문) 파랑 = 2학년
const BADGES = [
  { id: 'y1', grade: '1학년 5반', name: '김유나', tilt: -3 },
  { id: 's3', grade: '3학년 1반', name: '이서진', tilt: 2 },
  { id: 'y2', grade: '2학년 3반', name: '김유나', tilt: 1.5 },
  { id: 'y3', grade: '3학년 2반', name: '김유나', tilt: -2 },
];
const BADGE_ANSWER = 'y2';

// 장치 창 안에서 방금 열린 것(서랍·카드·확인 버튼)이 화면 밖이면 그만큼만 끌어올린다 (창을 다시 열 때는 그대로)
const lastView = new WeakMap();
function bringIntoView(d, key, node) {
  const prev = lastView.get(d); lastView.set(d, key);
  if (prev === undefined || prev === key) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const box = node.closest('.v2-dialog-box'); if (!box) return;
    const go = box.querySelector('.v2-actions .v2-primary:not([hidden])');
    const b = box.getBoundingClientRect(), r = node.getBoundingClientRect();
    const barB = box.querySelector('.v2-dialog-bar')?.getBoundingClientRect().bottom ?? b.top;
    const top = Math.max(b.top, barB) + 8; // 창 머리 줄(겹쳐 붙는 줄) 아래부터
    const bottom = Math.max(r.bottom, go ? go.getBoundingClientRect().bottom : 0) + 12;
    // 휴대폰 세로: 아래에 붙은 자료판 위까지만 보이는 자리로 친다
    const sh = box.querySelector('.v2-bench-docs'); const floor = sh && getComputedStyle(sh).bottom === '0px' ? sh.getBoundingClientRect().top : b.bottom;
    const dy = r.top < top ? r.top - top : Math.min(bottom - floor, r.top - top);
    if (dy > 0 || r.top < top) box.scrollBy({ top: dy, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
}

const dialRow = (el, save, d, n) => {
  const row = el('div', 'dials');
  for (let i = 0; i < n; i++) {
    const col = el('div', 'dial');
    const up = el('button', 'ctl', '▲'); up.type = 'button'; up.setAttribute('aria-label', `${i + 1}번째 다이얼 올리기`); up.onclick = () => { d.dial[i] = (d.dial[i] + 1) % 10; save(); };
    const num = el('b', 'num', String(d.dial[i]));
    const dn = el('button', 'ctl', '▼'); dn.type = 'button'; dn.setAttribute('aria-label', `${i + 1}번째 다이얼 내리기`); dn.onclick = () => { d.dial[i] = (d.dial[i] + 9) % 10; save(); };
    col.append(up, num, dn); row.append(col);
  }
  return row;
};

export default {
  id: 'pet-home',
  number: '006',
  title: '첫 번째 보호자',
  subtitle: '파란 끈을 버리지 않은 이유',
  genre: '반려동물 · 가족 미스터리',
  minutes: 26,
  difficulty: 3,
  cover: P + 'cover.webp',
  coverAlt: '목줄에 파란 끈을 단 노견 루미',
  music: 'assets/music/pet-home-v33.mp3',
  tagline: '루미를 처음 데려온 아이한테\n이 끈을 돌려주고 싶었어요',
  blurb: '열 살 강아지 루미를 입양한 유나\n전 보호자 정우가 건넨 낡은 상자에는 십 년 전 물건 넷이 들어 있었습니다\n그중 하나는 주인을 모르는 파란 끈',
  storageKey: 'mihaeje-v2-pet-home',
  hintTitle: '정우의 메시지',
  tracesLabel: '루미를 거쳐 간 사람들이 남긴 것',

  opening: {
    eyebrow: '10월 9일, 이사 다음 날',
    paragraphs: [
      '루미는 열 살이다. 전 보호자 정우 씨가 지방으로 이사하면서 새 가족을 찾았고, 한 달 동안 세 번 만나 보고 내가 데려왔다. 상담 때 어디서 자랐냐길래 고향 얘기를 잠깐 했던 게 기억난다. 어제가 첫날이었다.',
      '정우 씨는 사료와 약, 병원 기록을 넘기면서 상자를 하나 더 줬다. "루미가 처음 구조됐을 때 물건들이에요. 저도 받은 거라 누가 뭘 남긴 건지는 몰라요."',
      '파란 끈 얘기는 오래 했다. 루미를 처음 데려온 아이가 쓰던 끈이라고, 닳을까 봐 상자에 넣어 두고 루미 목에는 비슷한 끈을 새로 사서 달아 줬다고, 언젠가 주인한테 돌려주고 싶었다고.',
      '그 말에 괜히 목이 막혔다. 이유는 나도 모르겠다. 상자에서 오래된 담요 냄새가 났다. 뚜껑 안쪽엔 정우 씨 쪽지가 붙어 있었고, 루미는 새 방석에서 자고 있었다.',
    ],
    cta: '상자 열어 보기',
  },

  traces: [
    { device: 'box', label: '기념품 넷' },
    { device: 'cards', label: '진료 카드' },
    { device: 'rub', label: '지운 연락처' },
    { device: 'strap', label: '끈의 주인' },
  ],

  scenes: [
    {
      id: 'home',
      name: '유나의 새집',
      image: P + 'living.webp',
      arrive: '이삿짐 상자가 아직 반이나 남았다 탁자 위에 정우 씨 상자와 입양 계약서 봉투, 창가 방석에선 루미가 잔다 열 살이라더니 자는 모습이 꼭 노인 같다',
      hotspots: [
        { id: 'note', x: 26, y: 68.5, r: 7, label: '뚜껑 안쪽 정우의 쪽지', kind: 'doc', doc: 'jnote' },
        { id: 'center', x: 45.5, y: 69.5, r: 7, label: '상자 맨 밑의 기록 사본', kind: 'doc', doc: 'center' },
        { id: 'box', x: 33, y: 76, r: 8, label: '기념품 상자', kind: 'device', device: 'box' },
        { id: 'contract', x: 62, y: 77, r: 8, label: '입양 계약서 봉투', kind: 'doc', doc: 'contract' },
        { id: 'rumi', x: 72, y: 45, label: '방석의 루미', kind: 'doc', doc: 'rumi' },
      ],
    },
    {
      id: 'clinic',
      name: '담담동물병원',
      image: P + 'clinic.webp',
      unlockedBy: 'box',
      arrive: (S) => (S.solved.includes('rub')
        ? '노란 표 카드는 수의사한테 돌려줬다 연필 가루가 묻은 메모지는 접어서 가방에 넣었다'
        : S.solved.includes('cards')
          ? '노란 표 카드를 접수대에 올려놓았다 연락처 칸만 지우개 자국으로 허옇다 수의사가 연필꽂이를 내 쪽으로 밀어 줬다'
          : '접수증의 병원은 아직 같은 자리에 있었다 "2016년이요? 그땐 전산 들이기 전이라 옛날 건 카드로만 남았어요 저기 서랍장 오른쪽 위 열두 칸이요" 수의사가 접수대 너머 벽을 가리켰다'),
      hotspots: [
        { id: 'vet', x: 38, y: 53, label: '접수대에서 들은 말', kind: 'doc', doc: 'vet' },
        { id: 'rule', x: 86, y: 25, r: 10, label: '게시판의 카드 보관 안내', kind: 'doc', doc: 'rule' },
        { id: 'cabinet', x: 42, y: 24, r: 9, label: '카드 서랍장 오른쪽 위 열두 칸', kind: 'device', device: 'cards' },
        { id: 'pencil', x: 44, y: 38.5, r: 6, label: '접수대 연필꽂이', kind: 'device', device: 'rub', visible: (S) => S.solved.includes('cards') },
      ],
    },
    {
      id: 'mom',
      name: '엄마 집',
      image: P + 'mom.webp',
      unlockedBy: 'rub',
      arrive: (S) => (S.solved.includes('strap')
        ? '엄마는 일기 한 장을 손바닥으로 펴 주고 보리차를 따랐다 사진 상자 뚜껑이 열린 채로 있다'
        : '다음 날 엄마 집 식탁에 앨범이 펼쳐져 있다 엄마는 보리차를 끓이며 "그해 여름이면 서진이가 우리 집에 있을 때다" 했다 식탁 끝엔 엄마가 못 버리는 사진 상자'),
      hotspots: [
        { id: 'phone', x: 53.7, y: 78.5, r: 7, label: '엄마와 주고받은 문자', kind: 'doc', doc: 'momchat' },
        { id: 'album', x: 44, y: 58, r: 13, label: '펼쳐 둔 앨범', kind: 'doc', doc: 'album' },
        { id: 'guide', x: 93.5, y: 19, r: 8, label: '장식장 위 납작한 상자', kind: 'doc', doc: 'guide' },
        { id: 'strap', x: 89, y: 64, r: 10, label: '엄마의 사진 상자', kind: 'device', device: 'strap', visible: (S) => !S.solved.includes('strap') },
        { id: 'diary', x: 89, y: 64, r: 10, label: '사진 상자 밑의 일기 한 장', kind: 'doc', doc: 'diary', visible: (S) => S.solved.includes('strap') },
      ],
    },
  ],

  docs: {
    jnote: {
      title: '뚜껑 안쪽 정우의 쪽지',
      kind: '정우의 글씨',
      html: `<blockquote class="hand">유나 씨께<br>상자 속 물건 넷은 루미(그때 이름은 콩이)를 거쳐 간 사람들이 남긴 거예요.<br>뒷면에 날짜나 도장이 있어요. 센터 기록 사본하고 맞춰 보면 누가 뭘 남겼는지 나와요.<br>그중 파란 끈만 주인을 몰라요. 처음 데려온 아이 거라는데 센터 서류에 이름이 없었어요. 병원에 물어볼 생각은 그땐 못 했고요.<br>저는 못 찾았어요. 유나 씨가 찾아 주시면 좋겠어요.<br>— 정우</blockquote>`,
    },
    center: {
      title: '상자 맨 밑의 기록 사본',
      kind: '보호센터 접수 27번 · 2016년',
      html: `<div class="paper-table"><p class="pt-head">햇살구 동물보호센터 · 접수번호 27</p><table><tr><th>날짜</th><th>도장</th><th>처리</th><th>담당</th></tr>
${STAGES.map((s) => `<tr><td class="nw ${s.shown.includes('▒') ? 'torn' : ''}">${s.shown}</td><td class="nw">${stampSvg(s.stamp, 'ink')} <span class="stamp-name">${STAMP[s.stamp].name}</span></td><td>${s.name.replace(/ 날$/, '\u00a0날')}</td><td>${s.who}</td></tr>`).join('')}
</table><p class="pt-foot">※ 원본에는 신고자가 「보호자 동반 학생」으로만 적혀 있음 · 진료 연계는 담담동물병원 · 줄은 센터 서식 순서</p></div><p>네 줄 다 접수번호 27이다 줄은 센터 서식 순서대로라 일어난 차례와는 다르다 복사가 잘못돼서 날짜 뒤쪽이 세 줄이나 뭉개졌다 처음 발견한 사람 칸만 이름이 없다</p><p class="aside">사본 밑에 자물쇠 달린 양철통이 하나 더 있었다 정우 씨 글씨로 「통 번호는 네 날의 끝자리, 이 사본 줄 순서대로 위에서부터.」</p>`,
    },
    contract: {
      title: '입양 계약서 봉투',
      kind: '2026년 재입양 · 유나 보관',
      html: `<div class="paper-table"><p class="pt-head">반려동물 재입양 계약서 (사본)</p><table><tr><th>동물 이름</th><td>루미 (10세 · 중성화)</td></tr><tr><th>동물등록번호</th><td class="mono">${REG}</td></tr><tr><th>이전 보호자</th><td>박정우</td></tr><tr><th>새 보호자</th><td>김유나</td></tr><tr><th>첫 등록 일자</th><td>2016/7/17 (담담동물병원)</td></tr></table></div><p>등록번호는 열다섯 자리 처음 등록한 곳은 2016년 7월 담담동물병원이다</p>`,
    },
    rumi: {
      title: '방석의 루미',
      kind: '내가 본 것',
      html: `<figure class="prop"><img src="${P}cover.webp" alt="방석에 엎드린 루미, 목줄에 파란 끈" decoding="async"></figure><p>코끝이 하얗게 셌다 목줄에 달린 파란 끈은 정우 씨가 새로 사 준 거다 상자를 열자 고개를 들더니 상자 속 옛 끈 냄새를 한참 맡았다 십 년 된 끈인데</p>`,
    },
    vet: {
      title: '접수대에서 들은 말',
      kind: '수의사가 한 말',
      html: `<blockquote>"2016년 7월이면 카드예요 V 번호 순으로 서랍에 꽂혀 있고요 같은 주에 온 애들은 번호가 붙어 있어서 헷갈려요 이름도 비슷한 애들이 많고, 그때 접수를 손으로 해서 번호가 겹친 카드도 있어요"</blockquote><blockquote>"V 번호만 보지 말고 등록번호까지 맞춰 보세요 그때 칩 넣으면서 등록한 번호가 카드에 적혀 있거든요 그게 지금 서류하고 같아야 같은 개예요"</blockquote><blockquote>"찾으면 카드 뒷면도 보세요 신고자 메모를 거기 적었어요"</blockquote>`,
    },
    rule: {
      title: '게시판의 카드 보관 안내',
      kind: '오래된 안내문',
      html: `<div class="paper-table"><p class="pt-head">진료 카드 보관 안내 (2014~2018 전산 전 기록 · 벽 서랍장 오른쪽 위 열두 칸)</p><table><tr><th>서랍</th><th>번호</th></tr>${DRAWERS.map(([id, r]) => `<tr><td>${id}</td><td class="mono">${r}</td></tr>`).join('')}</table><p class="pt-foot hand-note">※ 2017년 정리 — 7-2가 꽉 차서 V-6350 이후는 7-3 앞쪽으로 옮겨 꽂음. (손글씨 추가)</p></div><p>카드 앞면에는 V 번호, 이름, 첫 진료일, 동물등록번호, 연락처, 뒷면에는 메모</p>`,
    },
    cardshot: {
      title: '휴대폰으로 찍어 둔 카드 다섯 장',
      kind: '7-3 서랍 앞쪽 · 내가 찍은 것',
      html: `<ul class="shot-list">${CARDS.map((c) => `<li><b>${c.tab} 표</b><span class="mono">${c.v}</span><span>${c.name}</span><span class="nw">${c.date}</span><span class="nw mono">${telOf(c)}</span></li>`).join('')}</ul><p>서랍에 도로 꽂기 전에 다섯 장 앞면을 다 찍어 뒀다</p>`,
    },
    momchat: {
      title: '엄마와 주고받은 문자',
      kind: '10월 10일 낮',
      html: `<div class="chat"><div class="chat-head"><span class="chat-back">‹</span><b>엄마</b><span class="chat-icons">☰</span></div><div class="chat-date">2026년 10월 10일 토요일</div>
<div class="chat-row me"><span class="chat-meta">오후 1:12</span><div class="chat-bubble">엄마 2016년 여름에 강아지 주워서 병원 데려간 적 있지? 병원 카드에 우리 집 전화번호가 있어</div></div>
<div class="chat-row them"><span class="chat-avatar">엄</span><div class="chat-col"><span class="chat-name">엄마</span><div class="chat-bubble">갑자기 왠 강아지</div><div class="chat-bubble">기억나지 콩알만한거</div><div class="chat-bubble">정류장에서 전화와서 엄마가 나갔잖아 사진도 그때 찍었고</div></div><span class="chat-time">오후 1:30</span></div>
<div class="chat-row me"><span class="chat-meta">오후 1:31</span><div class="chat-bubble">누가 전화했는데?</div></div>
<div class="chat-row them"><span class="chat-avatar">엄</span><div class="chat-col"><span class="chat-name">엄마</span><div class="chat-bubble">그게 가물가물해</div><div class="chat-bubble">그해 서진이가 우리집에서 학교 다닐때라 둘이 맨날 붙어다녔잖아</div><div class="chat-bubble">센터 데려다주고 둘다 울었지</div><div class="chat-bubble">와서 봐 앨범 꺼내놓을게 서진이 물건도 아직 사진상자에 있다</div></div><span class="chat-time">오후 1:33</span></div>
<div class="chat-input"><span class="chat-field">메시지 입력</span><span>➤</span></div></div>`,
    },
    album: {
      title: '펼쳐 둔 앨범',
      kind: '엄마가 꺼내 둔 것',
      html: `<figure class="prop album"><img src="${P}props/album.webp" alt="펼쳐 둔 앨범 사진 네 칸 가운데 오른쪽 아래 한 칸이 비어 모서리 붙임 종이만 남았다 빈칸 밑에 엄마 글씨로 정류장" decoding="async"><span class="album-cap" aria-hidden="true">정류장</span></figure><p>앨범 뒤쪽 2016년 여름 장 네 칸 가운데 오른쪽 아래 한 칸이 비어 있다 네 모서리에 붙임 종이만 남았고 칸 밑에 엄마 글씨로 「정류장」</p><p>"그 사진은 서진이 물건 정리하다 상자에 같이 들어갔을 거다" 엄마가 식탁 끝 사진 상자를 턱으로 가리켰다</p>`,
    },
    guide: {
      title: '햇살중 생활 안내',
      kind: '장식장 위 납작한 상자 · 2016학년도',
      html: `<div class="paper-table"><p class="pt-head">2016학년도 햇살중학교 생활 안내 (가정통신문)</p><table><tr><th>교복</th><td>하복 6월 ~ 9월</td></tr><tr><th>명찰</th><td>학년마다 새로 나눠 줌. 학교 안에서는 늘 목에 걸 것.</td></tr><tr><th>명찰 끈 색</th><td class="nw">1학년 빨강 · 2학년 파랑 · 3학년 초록</td></tr><tr><th>분실</th><td>교무실에서 같은 색으로 다시 받음.</td></tr></table><p class="pt-foot">햇살중학교장</p></div><p>엄마는 가정통신문을 한 장도 안 버렸다 2015년 것과 2017년 것도 같은 상자에 순서대로 포개져 있다</p>`,
    },
    diary: {
      title: '사진 상자 밑의 일기 한 장',
      kind: '2016년 7월 16일 · 내 글씨',
      html: `<figure class="prop oldphoto"><img src="${P}props/photo2016.webp" alt="2016년 정류장에서 강아지를 안은 중학생 유나, 강아지 목에 파란 끈" decoding="async"></figure><p>일기 사이에 사진 한 장이 끼워져 있었다 정류장 벤치 앞에 쪼그려 앉은 중학생이 손바닥만 한 강아지를 안고 있다 강아지 목엔 파란 끈 사진 뒷면엔 엄마 글씨로 「2016/7/16 햇살동 정류장 유나 콩이」</p><blockquote class="hand">7월 16일 토 맑음 너무 더움<br>토요 방과후 끝나고 오는 길에 정류장 벤치 밑에 강아지가 있었다. 손바닥만 하다. 엄마한테 전화했더니 엄마가 정류장으로 나왔다. 데려가자고 해서 명찰 끈 풀어서 목에 묶었다. 명찰은 빼서 주머니에 넣음. 엄마가 사진 찍어 줌.<br>이름은 콩이로 정했다. 콩같이 생겨서.<br>저녁에 서진 오빠가 와서 자기가 키우겠다고 우겼다. 둘 다 안 된대 (아빠).<br>내일 병원 데려간대.<br>— 햇살중 2학년 3반 김유나</blockquote><p>콩이라는 이름을 지은 것도 나였다 그 이름을 십 년 동안 까맣게 잊고 있었다</p>`,
    },
    final: {
      title: '정우가 남긴 편지',
      kind: '상자 맨 밑에 있던 것',
      locked: true,
      html: `<blockquote class="hand">유나 씨께<br><br>이 편지는 끈 주인을 찾고 나서 읽으시라고 밑에 깔아 뒀어요.<br>사실 입양 상담 때 유나 씨가 햇살동에서 자랐다길래 혹시나 했어요. 센터 사본에는 「보호자 동반 학생」뿐이라 확신이 없었어요.<br>아니면 괜히 마음만 흔들까 봐 말을 못 했고, 대신 물건을 다 넘기면서 찾아봐 달라고 한 거예요.<br>끈은 닳을까 봐 십 년 동안 상자에 넣어 뒀어요. 진짜 끈은 주인 손으로 돌려주고 싶어서요.<br><br>콩이는 십 년 동안 잘 살았어요. 이제 루미로 유나 씨한테 돌아간 거예요.<br>목에는 제가 사 준 끈이 있으니, 옛 끈은 루미 목줄 손잡이에 묶어 주세요. 처음 그 끈 끝을 쥐었던 손으로요.<br>— 정우</blockquote>`,
    },
  },

  devices: {
    box: {
      title: '기념품 상자와 양철통',
      scene: 'home',
      intro: '상자 속 물건을 누르면 집어 들고 뒷면을 본다 들고 있는 물건은 기록 칸을 눌러 그 줄에 놓는다 놓은 물건을 다시 누르면 집어 든다 상자 밑 양철통은 네 자리 자물쇠',
      docs: ['center', 'jnote'],
      hintCode: 'P-S01',
      hints: [
        '물건 뒷면에 남은 날짜와 도장을 센터 기록 사본과 한 줄씩 대 보세요.',
        '사본 줄은 일어난 차례가 아니에요. 물건마다 도장이나 글씨로 어느 줄 것인지 먼저 맞추고, 그 줄 순서대로 끝자리를 읽으세요. 날짜가 찢어진 물건의 날은 사본 쪽에 남아 있어요.',
        '진료받은 날 진료 봉투, 오래 살 집이 생긴 날 입양 확인서, 처음 발견한 날 파란 명찰 끈, 잠깐 머문 날 접힌 담요 그리고 7268.',
      ],
      initial: () => ({ placed: {}, held: null, flip: null, dial: [0, 0, 0, 0] }),
      render(ctx) {
        const { d, el, save } = ctx;
        const wrap = el('div', 'box-wrap');
        const left = el('div', 'box-left');
        const box = el('div', 'prop keepbox'); const im = el('img'); im.src = P + 'props/box.webp'; im.alt = '뚜껑 연 기념품 상자 담요, 파란 끈, 봉투, 확인서'; box.append(im);
        // box.webp(1024×688)에서 잰 물건 자리 [왼쪽, 위, 너비, 높이] % — 누름 자리·고른 테두리·놓은 뒤 빈 자리가 물건에 딱 맞게
        const pos = { blanket: [10.7, 13.8, 43.9, 42.2], lanyard: [57.6, 16, 29.3, 32.7], envelope: [12.2, 57.1, 35.6, 29.4], cert: [50.8, 50.1, 37.6, 37.8] };
        ITEMS.forEach((it) => {
          const placed = Object.values(d.placed).includes(it.id);
          const b = el('button', 'keep-item' + (placed ? ' gone' : '') + (d.held === it.id ? ' picking' : '')); b.type = 'button';
          const [l, t, w, h] = pos[it.id]; b.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%`;
          b.setAttribute('aria-label', it.name + (placed ? ' (기록에 놓음)' : ' 집어 뒷면 보기'));
          b.onclick = () => { if (placed) return; d.held = d.held === it.id ? null : it.id; d.flip = d.held; save(); };
          box.append(b);
        });
        left.append(box);
        if (d.flip) {
          const it = ITEMS.find((x) => x.id === d.flip);
          const back = el('div', 'prop keep-back'); back.innerHTML = `<img src="${P}props/${it.img}.webp" alt="${it.name} 뒷면" decoding="async"><div class="keep-back-note ${it.id}">${it.stamp ? stampSvg(it.stamp, 'ink big') : ''}<span class="keep-date">${it.date || ''}</span>${it.id === 'envelope' ? '<span class="keep-sub">접수 27 · 진료 <span class="nw">V-6384</span> · 담담동물병원</span>' : ''}${it.id === 'blanket' ? '<span class="smudge" aria-hidden="true"></span>' : ''}</div>`;
          const card = el('div', 'keep-backcard'); card.append(back, el('p', 'pick-label', `${it.name} 뒷면 — ${it.date ? it.date + ' · ' : ''}${it.back}`));
          left.append(card);
        }
        const right = el('div', 'box-right');
        const sheet = el('div', 'record-sheet');
        sheet.append(el('p', 'pt-head', '접수 27 · 네 날 (물건을 놓는 칸)'));
        STAGES.forEach((s, i) => {
          const pid = d.placed[s.id]; const it = pid && ITEMS.find((x) => x.id === pid);
          const row = el('button', 'record-row' + (pid ? ' filled' : '') + (d.held && !pid ? ' open' : '')); row.type = 'button';
          row.setAttribute('aria-label', `${s.name}${it ? ': ' + it.name : ' (비어 있음)'}`);
          row.innerHTML = `<span class="rr-n">${i + 1}</span><span class="rr-name">${s.name}</span><span class="rr-item">${it ? it.name : '—'}</span>`;
          row.onclick = () => { if (pid) { delete d.placed[s.id]; d.held = pid; d.flip = pid; save(); return; } if (d.held) { d.placed[s.id] = d.held; d.held = null; d.flip = null; save(); } };
          sheet.append(row);
        });
        right.append(el('p', 'pick-label', d.held ? `${ITEMS.find((x) => x.id === d.held).name} 들고 있다. 기록의 날을 누르면 거기 놓는다.` : '물건을 누르면 집어 든다.'), sheet);
        // 양철통은 사진과 다이얼을 한 줄로 (확인 버튼이 화면 아래로 밀려나지 않게)
        const tinRow = el('div', 'tin-row');
        const tin = el('div', 'prop tinlock'); const ti = el('img'); ti.src = P + 'props/tin.webp'; ti.alt = '네 자리 자물쇠가 달린 양철통'; ti.decoding = 'async'; tin.append(ti);
        const tinCtl = el('div', 'tin-ctl'); tinCtl.append(el('p', 'pick-label', '상자 밑의 양철통 — 자물쇠 네 자리'), dialRow(el, save, d, 4));
        tinRow.append(tin, tinCtl);
        wrap.append(left, right, tinRow);
        // 휴대폰: 물건을 집으면 놓을 기록 칸이 화면에 들어오게
        if (small()) bringIntoView(d, d.held || '', d.held ? (left.querySelector('.keep-backcard') || sheet) : box);
        return wrap;
      },
      commitLabel: '자물쇠 당기기',
      check(d) {
        const code = d.dial.join('');
        const filled = STAGES.filter((s) => d.placed[s.id]).length;
        if (filled < 4) return { ok: false, msg: '자물쇠가 안 열린다. 기록 줄 네 칸에 물건부터 다 올려놓자.' };
        if (!STAGES.every((s) => d.placed[s.id] === BOX_ANSWER[s.id]) || code !== TIN_CODE.join('')) return { ok: false, msg: '안 열린다. 기록 사본과 물건 뒷면을 다시 대 본다.' };
        return { ok: true };
      },
      reveal: {
        title: '양철통이 열렸다',
        text: '자물쇠가 툭 하고 빠졌다 양철통 안에는 병원 접수증 원본과 사진 한 장 접수증에 「V-\u20606384\u00a0·\u00a0카드실\u00a0보관」 사진은 센터에서 찍은 어린 콩이, 목에 파란 끈',
        scene: ['접수증의 병원은 햇살동에 아직 있다 루미를 데리고 갈까 하다가, 열 살짜리를 끌고 다니기 미안해서 혼자 나섰다'],
        unlock: 'clinic',
      },
    },

    cards: {
      title: '카드 서랍장',
      scene: 'clinic',
      intro: '벽 서랍장은 마흔여덟 칸인데 전산 전 카드는 오른쪽 위 열두 칸(가로 셋 세로 넷)에 있다 번호판엔 서랍 번호뿐이다 서랍을 누르면 연다 열린 서랍에 올라와 있는 카드를 누르면 앞면이 보이고, 고른 카드를 꺼낼 수 있다',
      docs: ['rule', 'vet', 'contract'],
      hintCode: 'P-S02',
      hints: [
        '봉투에 적힌 V 번호가 어느 서랍에 있을지 게시판 안내를 끝까지 읽어 보세요.',
        '같은 V 번호가 여러 장이면, 수의사 말대로 다른 번호까지 서류와 한 자리씩 대 봐야 해요.',
        '7-3 서랍 · 노란 표 카드 (V-6384 · 콩이 · 941372608154902).',
      ],
      initial: () => ({ drawer: null, open: null }),
      render(ctx) {
        const { d, el, save } = ctx;
        const wrap = el('div', 'cards-wrap');
        const cab = el('div', 'prop cardcabinet'); const im = el('img'); im.src = P + 'props/cabinet.webp'; im.alt = '벽 서랍장 오른쪽 위 열두 칸 (가로 셋 세로 넷)'; im.decoding = 'async';
        im.style.cssText = `width:${(100 / CAB.w) * 100}%;left:${(-CAB.x0 / CAB.w) * 100}%;top:${(-CAB.y0 / CAB.h) * 100}%`;
        cab.append(im);
        DRAWERS.forEach(([id], i) => {
          const c = i % 3, r = Math.floor(i / 3);
          const [x0, x1] = FRONT_X[c], [y0, y1] = FRONT_Y[r];
          const b = el('button', 'drawer-btn' + (d.drawer === id ? ' picking' : '')); b.type = 'button';
          // 버튼 = 서랍 앞판 그대로, 번호표 = 앞판 안에서 황동 이름표 틀 자리
          b.style.left = cabX(x0) + '%'; b.style.top = cabY(y0) + '%'; b.style.width = (cabX(x1) - cabX(x0)) + '%'; b.style.height = (cabY(y1) - cabY(y0)) + '%';
          const pl = ((PLATE_X[c] - PLATE_W / 2 - x0) / (x1 - x0)) * 100, pt = ((PLATE_Y[r] - PLATE_H / 2 - y0) / (y1 - y0)) * 100;
          const pw = (PLATE_W / (x1 - x0)) * 100, ph = (PLATE_H / (y1 - y0)) * 100;
          b.setAttribute('aria-label', `${id} 서랍 열기`); b.setAttribute('aria-pressed', d.drawer === id ? 'true' : 'false');
          b.innerHTML = `<span class="plate" style="left:${pl}%;top:${pt}%;width:${pw}%;height:${ph}%">${id}</span>`;
          b.onclick = () => { d.drawer = d.drawer === id ? null : id; d.open = null; save(); };
          cab.append(b);
        });
        wrap.append(cab);
        if (!d.drawer) { wrap.append(el('p', 'pick-label', '번호판을 보고 서랍을 하나 연다.')); lastView.set(d, ''); return wrap; }
        if (d.drawer !== DRAWER_ANSWER) {
          const miss = el('p', 'pick-label drawer-miss', `${d.drawer} 서랍 — 카드를 앞에서부터 넘겨 봤지만 봉투에 적힌 번호는 없다.`);
          wrap.append(miss); bringIntoView(d, d.drawer, miss);
          return wrap;
        }
        const drawer = el('div', 'prop carddrawer'); const di = el('img'); di.src = P + 'props/drawer.webp'; di.alt = '열린 7-3 서랍, 앞쪽에 색 표가 달린 카드 다섯 장이 올라와 있다'; drawer.append(di);
        drawer.append(el('span', 'drawer-front-plate', DRAWER_ANSWER)); // 열린 서랍 앞판 이름표 (사진 속 빈 이름표 틀 자리)
        const mob = small();
        CARDS.forEach((c) => {
          const b = el(mob ? 'span' : 'button', 'card-tab ' + c.id + (d.open === c.id ? ' picking' : '')); b.style.left = c.x + '%'; b.style.top = c.y + '%'; b.style.setProperty('--rot', c.rot + 'deg');
          if (!mob) { b.type = 'button'; b.setAttribute('aria-label', `${c.tab} 표 카드 보기`); b.onclick = () => { d.open = d.open === c.id ? null : c.id; save(); }; } else b.setAttribute('aria-hidden', 'true');
          drawer.append(b);
        });
        wrap.append(el('p', 'pick-label', '7-3 서랍 — 앞쪽에 옮겨 꽂은 카드 다섯 장이 올라와 있다'), drawer);
        let tail = drawer;
        if (mob) {
          const row = el('div', 'card-pick-row'); tail = row;
          CARDS.forEach((c) => { const b = el('button', 'card-pick ' + c.id + (d.open === c.id ? ' on' : ''), `${c.tab} 표`); b.type = 'button'; b.setAttribute('aria-label', `${c.tab} 표 카드 보기`); b.onclick = () => { d.open = d.open === c.id ? null : c.id; save(); }; row.append(b); });
          wrap.append(row);
        }
        if (d.open) {
          const c = CARDS.find((x) => x.id === d.open);
          const card = el('div', 'index-card');
          card.innerHTML = `<p class="ic-head">담담동물병원 진료 카드 · ${c.tab} 표</p><div class="ic-row"><span>번호</span><b class="mono">${c.v}</b></div><div class="ic-row"><span>이름</span><b>${c.name}</b></div><div class="ic-row"><span>첫 진료</span><b>${c.date}</b></div><div class="ic-row"><span>동물등록번호</span><b class="mono reg">${c.reg.replace(/(\d{3})(?=\d)/g, '$1 ')}</b></div><div class="ic-row"><span>연락처</span><b class="mono">${telOf(c)}</b></div>`;
          wrap.append(card); bringIntoView(d, d.drawer + d.open, card);
        } else { wrap.append(el('p', 'pick-label', '올라와 있는 카드를 누르면 앞면이 보인다.')); bringIntoView(d, d.drawer, tail); }
        return wrap;
      },
      commitLabel: '이 카드 꺼내기',
      canCommit: (d) => d.drawer === DRAWER_ANSWER && !!d.open,
      check(d) {
        if (d.open === CARD_ANSWER) return { ok: true };
        return { ok: false, msg: '이 카드가 아니다. 서류와 한 자리씩 다시 대 본다.' };
      },
      reveal: {
        title: '콩이 = 루미',
        text: '등록번호는 계약서와 한 자리도 안 틀렸다 콩이가 루미다 카드를 뒤집었다 「신고자: 햇살중 학생 (어머니 동반) · 명찰 끈을 임시 목줄로 사용 · 사진 1매는 어머니가 촬영」 학생 이름 칸은 비어 있고, 앞면 연락처 칸은 지우개로 지운 자국뿐이다',
        scene: ['"센터로 넘긴 애들은 신고자 연락처를 지웠어요 신고자 번호는 연필로 받아 적었거든요 카드는 몇 장씩 쌓아 놓고 볼펜으로 꾹꾹 눌러 썼고요" 수의사가 접수대 연필꽂이를 가리켰다', '서랍에 도로 꽂기 전에 다섯 장 앞면을 휴대폰으로 찍어 뒀다'],
        unlockDoc: 'cardshot',
      },
    },

    rub: {
      title: '노란 표 카드 연락처 칸',
      scene: 'clinic',
      intro: '카드 위에 얇은 메모지를 대고 연필을 눕혀 연락처 칸을 문지른다 (손가락이나 마우스로 끌기, 또는 「연필로 한 번 쓱」) 눌린 자국은 하얗게 남는다 남긴 번호를 알아내면 내 휴대폰으로 걸어 본다',
      docs: ['cardshot', 'vet'],
      hintCode: 'P-S04',
      hints: [
        '메모지를 칸 전체에 고르게 문질러 보세요. 하얗게 떠오른 자국을 위에서부터 읽어요.',
        '떠오른 번호가 전부 이 카드에 쓴 건 아니에요. 그 위에 쌓아 놓고 쓴 카드 자국도 눌려 있어요. 찍어 둔 카드 다섯 장과 대 보세요.',
        '031-047-2816 (초록 표·빨간 표 카드 번호를 빼고 남는 흐린 줄).',
      ],
      initial: () => ({ cells: [], num: '' }),
      render(ctx) {
        const { d, el, save } = ctx;
        const wrap = el('div', 'rub-wrap');
        const c = CARDS.find((x) => x.id === CARD_ANSWER);
        const card = el('div', 'index-card rub-card');
        card.innerHTML = `<p class="ic-head">담담동물병원 진료 카드 · ${c.tab} 표</p><div class="ic-row"><span>번호</span><b class="mono">${c.v}</b></div><div class="ic-row"><span>이름</span><b>${c.name}</b></div><div class="ic-row"><span>첫 진료</span><b>${c.date}</b></div><div class="ic-row rub-label"><span>연락처</span><span class="rub-note">지우개 자국 위에 메모지를 댔다</span></div>`;
        const cv = document.createElement('canvas'); cv.className = 'rub-canvas'; cv.width = RUB.W * 2; cv.height = RUB.H * 2;
        cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '연락처 칸 위에 댄 메모지 끌어서 연필로 문지르기');
        const live = new Set(d.cells);
        let on = false;
        const mark = (e) => {
          const r = cv.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * RUB.W, y = ((e.clientY - r.top) / r.height) * RUB.H;
          const cw = RUB.W / RUB.COLS, ch = RUB.H / RUB.ROWS; let added = false;
          for (let i = 0; i < RUB.COLS * RUB.ROWS; i++) { const cx = ((i % RUB.COLS) + 0.5) * cw, cy = (Math.floor(i / RUB.COLS) + 0.5) * ch; if (!live.has(i) && Math.hypot(cx - x, cy - y) < RUB.R) { live.add(i); added = true; } }
          if (added) rubPaint(cv, live);
        };
        cv.addEventListener('pointerdown', (e) => { on = true; cv.setPointerCapture?.(e.pointerId); mark(e); e.preventDefault(); });
        cv.addEventListener('pointermove', (e) => { if (on) mark(e); });
        const end = () => { if (!on) return; on = false; if (live.size !== d.cells.length) { d.cells = [...live]; save(); } };
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end);
        card.append(cv);
        rubPaint(cv, live);
        const total = RUB.COLS * RUB.ROWS;
        const tools = el('div', 'rub-tools');
        const nextRow = [...Array(RUB.ROWS).keys()].find((r) => [...Array(RUB.COLS).keys()].some((col) => !live.has(r * RUB.COLS + col)));
        const once = el('button', 'chip rub-once', nextRow === undefined ? '다 문질렀다' : '연필로 한 번 쓱'); once.type = 'button'; once.disabled = nextRow === undefined;
        once.setAttribute('aria-label', '연필로 메모지를 한 줄 문지르기');
        once.onclick = () => { for (let col = 0; col < RUB.COLS; col++) live.add(nextRow * RUB.COLS + col); d.cells = [...live]; save(); };
        tools.append(once);
        wrap.append(card, tools);
        if (live.size >= total * 0.85) { const rr = el('p', 'pick-label rub-read'); rr.innerHTML = `하얗게 떠오른 번호 셋 (위에서부터) ${RUB_LINES.map((l) => '<span class="nw">' + l.t + '</span>').join(' · ')}`; wrap.append(rr); }
        else wrap.append(el('p', 'pick-label', live.size ? '자국이 조금씩 올라온다. 칸 끝까지 문질러 본다.' : '메모지 밑으로 지우개 자국만 비친다.'));
        // 내 휴대폰 전화 키패드
        const phone = el('div', 'rub-phone');
        const fmt = (n) => (n.startsWith('010') ? [n.slice(0, 3), n.slice(3, 7), n.slice(7)] : [n.slice(0, 3), n.slice(3, 6), n.slice(6)]).filter(Boolean).join('-');
        const screen = el('div', 'rub-screen'); screen.append(el('span', 'rub-num' + (d.num ? '' : ' empty'), d.num ? fmt(d.num) : '번호 누르기'));
        screen.setAttribute('aria-live', 'polite');
        const pad = el('div', 'rub-pad');
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '⌫'].forEach((k) => {
          const b = el('button', 'rub-key' + (k.length > 1 || k === '⌫' ? ' fn' : ''), k); b.type = 'button';
          b.setAttribute('aria-label', k === '⌫' ? '한 자리 지우기' : k === '지움' ? '번호 다 지우기' : k);
          b.onclick = () => { if (k === '⌫') d.num = d.num.slice(0, -1); else if (k === '지움') d.num = ''; else if (d.num.length < 11) d.num += k; save(); };
          pad.append(b);
        });
        // v137: 통화 버튼은 휴대폰 틀 안 키패드 밑 가운데 (엔진 확인 버튼 대신 ctx.commit)
        const ready = d.num.length >= 9;
        const call = el('button', 'rub-call', '통화'); call.type = 'button'; call.setAttribute('aria-label', '통화 걸기');
        call.classList.toggle('off', !ready);
        call.onclick = () => { if (d.num.length >= 9) ctx.commit?.(); else ctx.status(d.num ? '번호를 끝까지 누른다.' : '번호부터 누른다.'); };
        phone.append(el('p', 'pick-label', '내 휴대폰'), screen, pad, call);
        wrap.append(phone);
        return wrap;
      },
      commitLabel: '통화',
      canCommit: (d) => d.num.length >= 9,
      check(d) {
        if (d.num === HOME_TEL.replace(/-/g, '')) return { ok: true };
        return { ok: false, msg: '신호만 몇 번 가다 끊겼다. 남긴 번호가 이게 맞을까?' };
      },
      reveal: {
        title: '엄마 집',
        text: '통화 버튼을 누르자 화면 위에 이름이 떴다 「엄마 집」 이 번호를 마지막으로 누른 게 언제였는지 모르겠다 신호만 가고 아무도 안 받는다 엄마는 낮엔 늘 밖에 있다',
        scene: ['햇살중 학생이 어머니랑 와서 남긴 번호가 우리 집 전화다 그해 여름 그 집에서 햇살중에 다닌 건 나하고, 우리 집에 와 있던 사촌 서진 오빠 둘이다 내일 엄마 집에 가 보기로 했다'],
        unlock: 'mom',
      },
    },

    strap: {
      title: '사진 상자 속 명찰 넷',
      scene: 'mom',
      intro: '엄마 사진 상자 밑에 끈 빠진 명찰이 넷 굴러다닌다 파란 끈 집게를 끌어다 명찰 구멍에 대거나, 명찰 아래 「여기 대기」를 누른다 다 됐으면 집게를 물린다',
      docs: ['guide', 'momchat', 'album'],
      hintCode: 'P-S03',
      hints: [
        '끈에 이름은 안 남았어요. 끈에서 알 수 있는 건 색이에요.',
        '그 색 끈을 받은 사람이 누구였을지 가정통신문과 명찰의 학년을 맞춰 보세요.',
        '햇살중 2학년 3반 김유나 명찰.',
      ],
      initial: () => ({ pick: null }),
      render(ctx) {
        const { d, el, save } = ctx;
        const wrap = el('div', 'strap-wrap');
        const handle = el('div', 'strap-handle' + (d.pick ? ' parked' : ''));
        handle.innerHTML = `<img src="${P}props/lanyard.webp" alt="" decoding="async" draggable="false"><span class="strap-cap">파란 끈 · 집게를 끌어 명찰에</span>`;
        handle.setAttribute('role', 'img'); handle.setAttribute('aria-label', '상자에서 가져온 파란 명찰 끈 글자는 닳아 없다');
        const grid = el('div', 'badge-grid');
        BADGES.forEach((bd) => {
          const cell = el('div', 'badge-cell' + (d.pick === bd.id ? ' on' : '')); cell.dataset.badge = bd.id;
          const card = el('div', 'prop badge-card'); card.style.setProperty('--tilt', bd.tilt + 'deg');
          card.innerHTML = `<img src="${P}props/badge-card.webp" alt="" decoding="async" draggable="false"><div class="on-badge2"><b>햇살중학교</b><span>${bd.grade}</span><strong>${bd.name}</strong></div>${d.pick === bd.id ? '<i class="clip-on" aria-hidden="true"></i>' : ''}`;
          const b = el('button', 'chip badge-btn' + (d.pick === bd.id ? ' on' : ''), d.pick === bd.id ? '집게 댄 명찰' : '여기 대기'); b.type = 'button';
          b.setAttribute('aria-label', `${bd.grade} ${bd.name} 명찰 구멍에 대기`); b.setAttribute('aria-pressed', d.pick === bd.id ? 'true' : 'false');
          b.onclick = () => { d.pick = d.pick === bd.id ? null : bd.id; save(); };
          cell.append(card, b); grid.append(cell);
        });
        // 끌어다 놓기: 집게를 끌어 명찰 위에서 놓으면 그 명찰에 댄다
        let start = null;
        handle.addEventListener('pointerdown', (e) => { start = { x: e.clientX, y: e.clientY }; handle.setPointerCapture?.(e.pointerId); handle.classList.add('dragging'); e.preventDefault(); });
        handle.addEventListener('pointermove', (e) => { if (!start) return; handle.style.transform = `translate(${e.clientX - start.x}px, ${e.clientY - start.y}px)`; const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset?.badge); grid.querySelectorAll('.badge-cell').forEach((c) => c.classList.toggle('hover', c === hit)); });
        const drop = (e) => {
          if (!start) return; start = null; handle.classList.remove('dragging'); handle.style.transform = '';
          const hit = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset?.badge);
          if (hit) { d.pick = hit.dataset.badge; save(); } else grid.querySelectorAll('.badge-cell').forEach((c) => c.classList.remove('hover'));
        };
        handle.addEventListener('pointerup', drop); handle.addEventListener('pointercancel', drop);
        const picked = BADGES.find((x) => x.id === d.pick);
        const said = el('p', 'pick-label', picked ? `${picked.grade} ${picked.name} 명찰 구멍에 집게를 댔다` : '아직 아무 명찰에도 대지 않았다.');
        wrap.append(handle, grid, said);
        if (picked) bringIntoView(d, d.pick, said); else lastView.set(d, ''); // 휴대폰: 댄 뒤 '집게 물리기'가 화면에 들어오게
        return wrap;
      },
      commitLabel: '집게 물리기',
      canCommit: (d) => !!d.pick,
      check(d) {
        if (d.pick === BADGE_ANSWER) return { ok: true };
        return { ok: false, msg: '집게를 물리려다 손이 멈췄다. 이 명찰은 아닌 것 같다.' };
      },
      reveal: {
        title: '첫 번째 보호자',
        text: '집게가 2학년 3반 명찰 구멍에 딸깍 물렸다 십 년 만에 제자리다 그해 여름 파란 끈을 목에 건 건 이 집에서 나 하나였다',
        scene: [
          '명찰을 들어 올리자 상자 바닥에 접힌 종이가 보였다 내 글씨다 사진 한 장이 같이 끼워져 있었다',
          '엄마가 일기를 들여다보더니 보리차를 내려놓았다 "맞다 너였다 정류장에서 전화한 것도, 사흘 운 것도 너였어 아빠가 강아지 얘기는 꺼내지도 말라고 해서 그 뒤로 너도 다시는 안 물었지"',
        ],
        unlockDoc: 'diary',
        ending: true,
        endingLabel: '집으로, 루미한테',
      },
    },
  },

  ending: {
    image: P + 'ending.webp',
    imageAlt: '가을 공원에서 유나와 정우 사이를 걷는 루미가 유나를 올려다본다 목줄 손잡이엔 리본으로 묶은 옛 파란 끈',
    eyebrow: '그리고 일주일',
    title: '콩이라고 불러 봤다',
    paragraphs: [
      '집에 와서 상자를 다시 뒤집었다 맨 밑 종이 아래 정우 씨 편지가 한 장 더 있었다 「옛 끈은 루미 목줄 손잡이에 묶어 주세요. 처음 그 끈 끝을 쥐었던 손으로요.」',
      '정우 씨한테 전화했다 "찾았어요 저였어요" 수화기 너머가 한참 조용하다가 "그럴 줄 알았다고 하면 거짓말이고요, 그러길 바랐어요" 했다',
      '정우 씨가 올라온 토요일, 셋이 햇살동 공원을 걸었다 루미는 정우 씨를 보고 꼬리를 쳤고 나한테 돌아와서 걸었다 둘 다 제 사람이라는 얼굴로',
      '옛 파란 끈은 정우 씨 말대로 목줄 손잡이에 리본으로 묶었다 십 년 전 정류장에서 쥐었던 그 끈을 다시 쥐고 걷는다 개도 그대로고 끈도 그대로다',
      '"이름은 루미로 둘 거예요"',
      '"루미로 바꾼 거 저였는데, 오늘은 콩이가 더 어울리네요" 정우 씨가 아쉬운 얼굴을 했다',
      '"열 살한테 콩이는 좀" 내가 말하자 정우 씨가 웃었다 장난삼아 "콩이야" 불러 봤다 루미가 고개를 돌려 나를 한참 올려다봤다',
    ],
    afterword: '엄마는 그 사진을 내 집 현관에 걸어 줬다 루미 방석에서 보이는 자리다',
    unlockDoc: 'final',
    next: { href: 'play.html?case=studio', title: '비가 그친 사진관' }, // 설명 줄은 엔진이 버튼 줄 밑(처음 화면 아래)에 붙여서 뺌 — 버튼 글이 이미 '다음 이야기 · 비가 그친 사진관'
  },
};
