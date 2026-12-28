# 배구 한판

빌드 없이 `index.html` 을 열면 돌아간다. 아래 순서로 불러온다.

| 파일 | 하는 일 |
| --- | --- |
| `engine.js` | 경기 계산: 공, 선수, 타이밍 판정, 컴퓨터 선수. 화면을 전혀 모른다 |
| `sync.js` | 친구와 하는 경기를 두 휴대폰에서 똑같이 맞추는 계산. 방장이 진짜 경기를 돌린다. 화면도 인터넷도 모른다 |
| `net.js` | 방 번호로 만나기: 무료 공용 중계(MQTT)와 바로 잇기(WebRTC). 보내는 것은 잠근다 |
| `qr.js` | 방 링크를 QR 로 그린다 |
| `career.js` | 대회 상대와 꾸미기 자료, 저장된 기록 되살리기 |
| `data.js` | 게임에 나오는 글, 유니폼 색, 자세 이름 |
| `gym.js`, `model.js` | 체육관과 선수 3D 자료 (자동으로 만든 파일이라 직접 고치지 않는다) |
| `ref.js`, `refcut.js` | 심판석의 심판 3D 와 판정 장면 그림 (`tools/build_ref.py`, `tools/build_refcut.py` 가 만든다) |
| `unpack.js` | 손실 없이 줄여 둔 3D 자료를 원래대로 푼다 (줄이는 쪽은 `tools/pack.py`) |
| `players.js` | 선수 모형과 동작 |
| `music.js`, `sound.js` | 배경음악과 효과음 |
| `stage.js` | 체육관, 코트, 네트, 응원단 |
| `hub.js` | 버튼에 붙는 선수 얼굴 사진 |
| `cutin.js` | 멋진 장면의 짤. 점수가 난 다음에만 나온다 |
| `game.js` | 조작, 화면 글자, 진행, 카메라, 그리기, 필살기 장면 |
| `style.css` | 화면 모양. 화면별로 묶여 있다 |

자주 고치는 값

- 스파이크 속도: `engine.js` 의 `ULTV` 와 `attack()`
- 스파이크가 닿는 거리: `engine.js` 의 `HIT`
- 타이밍 폭: `engine.js` 의 `WIN`, 속공은 `qg()`
- 서브: `engine.js` 의 `SERVE`, 서는 자리는 `POST`, `RUNUP`, `HOP`
- 블로킹 수 싸움과 빈 곳: `engine.js` 의 `LOCK`(고를 수 있는 시간), `FAKE`(속임수), `STUFF`(바로 떨어뜨리는 비율), `GAP`(빈 곳 효과)
- 상대 실력과 블로킹: `engine.js` 의 `LEVEL`, 대회 팀은 `career.js` 의 `CUP`
- 화면 글: `data.js` 와 `index.html`

점검: `node tools/simtest.js 5 normal` (사람 대신 여러 솜씨의 가짜 손이 경기해 승률을 잰다). 코드 모양은 `prettier --print-width 130 --single-quote` 로 맞춘다.
