# 2026-12 앱·사이트 디자인 개편 기준

- 사장님 승인안: sheet.png(앱 5화면), posters-sheet.png(표지 10장) — 2026-12-13
- 시안 원본: index.html (글꼴·이미지 경로는 시안 작업 폴더 기준이라 그대로는 안 열림, 값 참고용)
- 표지: 사진 원본 src-<id>.webp(1664×2496, seedream 5.5로 세로 재구성) → poster-src(base.py → render.js → finish.py)
- 완성 표지: mystery-site/web/assets/posters, mystery-app/shell/posters (<id>-360/720/1080.webp)
- 글꼴: mystery-site/web/fonts-ui-v1.css (IBM Plex Sans KR 400/600/700, Gowun Dodum) — SIL OFL

## 규칙
- 바탕 #121110, 구분선 #34312D, 주 글자 #F4F0E8, 보조 #BDB6AB, 잠김 #8F897F, 주 버튼 종이색 #F2EEE6 + 먹 글자
- 추리·미스터리 제목 IBM Plex Sans KR Bold / 감동·힐링 제목 Gowun Dodum / 나머지 전부 IBM Plex Sans KR
- 표지: 왼쪽 위 '미해제', 오른쪽 위 No.01, 제목 1~2줄+부제 한 줄, 사진의 빈 곳에 얹음. 단색 칸·그라디언트·스티커·네온·도장 금지
- 금지: 둥근 카드+그림자, 그라디언트, 빛나는 효과, 진행 링, 별점, NEW 배지, 이모지, 느낌표, 순서 아닌 01/02 번호, 전체 이야기 수(/10) 표시
- 잠긴 이야기: 같은 표지 흑백·어둡게 + 제목 보임 + 열리는 조건 한 줄
- 안내문 해요체+마침표, 짧은 라벨·버튼은 마침표 없음
