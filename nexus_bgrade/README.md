# 넥서스 B급 AI 영상 릴스 (2026-11-30~)

인스타 @nexus_studio.kr (Metricool 브랜드 7758775) 전용. 꿀팁·뉴스·정보 콘텐츠는 하지 않는다.
목표: 웃기고 공유하고 싶은 B급 AI 영상으로 채널부터 키우기.

## ★ 11/30 교훈 (김장 좀비 편 '개별로' → 월급 편으로 교체)
- 망한 이유: 장면이 느리고 칙칙한 실사 톤, 웃음 포인트가 약함, 내레이션이 농담을 설명함(어색), 자막 밋밋
- 한국에서 터진 AI B급(vidIQ 11/30): 정장 발차기 춤+정색 친구(350만), 이발하다 머리가 소프트아이스크림(430만), [속보] 자막+멍때리기, 한국어 더빙 고양이
- 공식: **웃음 포인트 1개 + 첫 1초부터 이상한 장면 + 빠른 컷 + 음악·효과음만(목소리 없음) + 끝에 반전/정색 컷 + 밈 자막('~할 때' / 'N초 뒤')**
- 자막: 흰 둥근 박스+검은 글씨(PIL PNG 오버레이), 반전 컷에서 문구 바뀜(장면 전환 시점은 ffmpeg scene 검출)

## 포맷 (돌아가며)
1. 반전 액션 — 평범한 인물(할머니·아저씨·급식 조리사 등)이 괴물·좀비·저승사자를 생활용품으로 무심하게 제압
2. 동물 밈 — 고양이·강아지·펭귄 등이 진지하게 춤·무술·직장인 행동
3. 현생 공감 B급 — 월요일 출근, 회식, 택배, 다이어트 등을 게임/영화 연출로 과장
4. 진지한 얼굴 웃긴 행동 — 다큐·뉴스 톤으로 말도 안 되는 상황

## 제작
- Higgsfield seedance_2_5, text-to-video, 9:16, 720p, 8~10초, generate_audio 켜기
- 먼저 estimate_video_cost. 1편 80크레딧 넘으면 길이 줄이기. 잔액 300 미만이면 만들지 않고 멈춤
- 화면에 글자 넣지 말라고 프롬프트에 쓰기. 잔인한 피·고어 금지(만화 같은 슬랩스틱)
- 연예인·실존 인물 얼굴, 남의 캐릭터·로고·게임 캐릭터(GTA 등) 금지 → 분위기만 오리지널로
- 결과 프레임(처음·중간·끝) 확인 후 이상하면 1회까지 다시 생성
- 위쪽 자막: ffmpeg drawtext, Pretendard-Black(nexus_cards/fonts 의 woff2 → ttf 변환, `pip install brotli --break-system-packages` 필요)
  - 1줄 흰색 78px + 2줄 노랑(0xFFE14D) 92px, 검은 테두리, y=210/310, 1080x1920으로 키워서
- 썸네일: 가장 웃긴 장면 한 컷 jpg

## 목소리(TTS) — 기본은 넣지 않음(11/30 Chris 내레이션 '어색'). 사용자가 요청할 때만
- **vidIQ 보이스 'Chris - Warm and Clear'(한국어 남성, voiceId `PDoCXqBQFGsvfO0hNkEs`)만 사용** (2026-11-30 지시)
- 타입캐스트 쓰지 않음. Higgsfield TTS 절대 금지
- vidiq_voiceover_generate(scriptLines로 줄별) → mp3. 이 셸에서 assets.vidiq.com·d2ol7oe51mr4n9.cloudfront.net 다운로드가 막히면 Higgsfield sandbox_exec에서 영상·mp3 받아 ffmpeg로 섞고(효과음 40%, 목소리 115%) 거기서 media_upload URL로 PUT
- 섞기 전 faster-whisper(sandbox에 있음)로 발음 한 번 확인

## 업로드 (Metricool createScheduledPost, blogId "7758775")
- instagramData: type REEL, showReelOnFeed true, isAiGenerated true
- 인스타 하루 2편까지, 서로 3시간 이상 간격. 분은 :00/:30 피하기. 저녁 19~22시 우선
- 이미 그날 2편이거나 간격이 안 되면 다음 날로
- 음악: 원하면 audioConfiguration(audioId에 곡 검색어). 후보 여러 개로 거절되면 음악 없이 올림
- 캡션: 짧고 웃기게 + 댓글 유도 질문 1개 + "※ AI로 만든 영상이에요" + 해시태그 5~6개(매번 다른 조합, #넥서스 포함)
- 금지어: 최초·유일·완벽·가장·제일·최고·최대·100%·무조건
- 기존 예약 글 수정·삭제 금지. 브랜드 7088172 사용 금지. 인스타 페이지 브라우저로 열지 않기, 팔로우·좋아요·댓글·DM 금지

## 기록
- 편마다 `nexus_bgrade/NN_slug/`에 prompt.txt 남기고, done.md에 한 줄 추가 후 커밋
