# 재수사 숨은 글씨 합성

재수사·숨은 자물쇠의 숨은 글씨(`micro`)는 화면에 글자로 얹지 않고, 장면 사진에 합성한 그림(`shell/rv-scenes/`)을 쓴다.
`app-data.js`의 `micro`를 고치면 그림을 다시 만들어야 한다.

1. 손글씨 글꼴을 TTF로: `python3 -c "from fontTools.ttLib import TTFont; f=TTFont('../../www/assets/fonts/MihaejeHand-400.woff2'); f.flavor=None; f.save('hand.ttf')"`
2. micro 내보내기 (shell 폴더에서): `node -e "global.window=global;require('./app-data.js');const o={};for(const r of window.__appData.REVISITS)o[r.id]={scene:r.scene,micro:r.micro||[],bmicro:(r.bonus&&r.bonus.micro)||[]};require('fs').writeFileSync('../scripts/bake-rv/micro.json',JSON.stringify(o))"`
3. 이 폴더에서 `python3 bake_all.py` (특정 사건만: `python3 bake_all.py laundry ohang`)
4. `node scripts/copy-web.mjs` 로 www에 반영 (`app-rv/`)

글씨 종류: 손글씨(어두운 잉크는 곱하기, 밝은 잉크는 조명 따라), `tag`(종이 라벨·놋쇠 이름판·스티커, `tally`=바를 정 자, `lean`/`nearL`/`nearR`=원근), `fog`(김 서린 유리에 손가락), `osd`(모니터 화면 글씨).
