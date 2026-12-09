# 재수사 숨은 글씨 합성

재수사·숨은 자물쇠의 숨은 글씨(`micro`)는 화면에 글자로 얹지 않고, 장면 사진에 합성한 그림(`shell/rv-scenes/`)을 쓴다.
`app-data.js`의 `micro`를 고치면 그림을 다시 만들어야 한다.

1. 손글씨 글꼴을 TTF로: `python3 -c "from fontTools.ttLib import TTFont; f=TTFont('../../www/assets/fonts/MihaejeHand-400.woff2'); f.flavor=None; f.save('hand.ttf')"`
2. micro·props 내보내기 (shell 폴더에서): `node -e "global.window=global;require('./app-data.js');const o={},p={};for(const r of window.__appData.REVISITS){o[r.id]={scene:r.scene,ep:r.ep,micro:r.micro||[],bmicro:(r.bonus&&r.bonus.micro)||[]};p[r.id]={props:r.props||[],bprops:(r.bonus&&r.bonus.props)||[]}};require('fs').writeFileSync('../scripts/bake-rv/micro.json',JSON.stringify(o));require('fs').writeFileSync('../scripts/bake-rv/props.json',JSON.stringify(p))"`
3. 이 폴더에서 `python3 bake_all.py` (특정 사건만: `python3 bake_all.py laundry ohang`)
4. `node scripts/copy-web.mjs` 로 www에 반영 (`app-rv/`)

글씨 종류: 손글씨(어두운 잉크는 곱하기, 밝은 잉크는 조명 따라), `tag`(종이 라벨·놋쇠 이름판·스티커, `tally`=바를 정 자, `lean`/`nearL`/`nearR`=원근), `fog`(김 서린 유리에 손가락), `osd`(모니터 화면 글씨).

## 쪽지·물건도 사진에 합성 (2026-12-06)
- 재수사 쪽지·엽서·봉투·꼬리표: `props_bake.py`의 `LOOK`에 사건별 모양(탁자에 누움/벽에 붙음/걸림)을 적고 `bake_all.py`가 함께 합성한다. 화면의 핀은 반짝이는 점만 남고 종이 모양은 그리지 않는다.
- 이야기 장면 원본에서 덧붙인 티가 나던 종이(우체국 캐비닛 쪽지, 빨래방 건조기 쪽지, 아파트 안내판·벽 안내문·평면도)는 `story_bake.py`가 `orig/`의 원본에서 다시 만들어 `mystery-site/web/assets/v2/`에 쓴다. 다시 돌리면 늘 원본에서 시작한다.
- 원칙: 그림 위에 CSS 상자나 글자를 얹지 않는다. 실제로 붙어 있을 법한 종이·라벨로 사진에 합성하고, 누르는 자리는 투명하게 둔다.
- `tags_bake.py` (2026-12-08): 장치 소품 사진의 CSS 이름표·물건을 사진에 합성 — `python3 tags_bake.py mailwall keys box platform board` (아파트 우편함 이름표·열쇠함 꼬리표·테이프 롤 볼펜 글씨, 승강장 기둥 네컷사진, 열차 안내판 배경). 301호 가계부·쪽지(`unit-book*.webp`)와 둑길 종이컵(`bank-cup*.webp`)은 `story_bake.py`가 unit/bank를 만든 직후 이어서 만든다.

## 2027년 3월 재수사 (2026-12-09)
- 재수사 id 와 이야기 id 가 다를 수 있다: `ep` 가 이야기 id (원본 그림 `assets/v2/<ep>/`), 결과는 `rv-scenes/<재수사 id>/`. `opens`('YYYY-MM-DD' 월요일)가 있으면 목록 차례 대신 그 주에 열린다.
- `scene_prep.py`: 합성 전에 장면을 손본다(편의점 근무표 야간 줄 이름 지우기) + micro 의 `star`(별 스티커), `dial`(보관함 다이얼 숫자). micro 의 `blur`(손글씨 흐림), `light`(라벨 밝기) 도 받는다.
- 새 것만 굽기: `python3 bake_all.py laundry-store station-surim letter-alley studio-front`
