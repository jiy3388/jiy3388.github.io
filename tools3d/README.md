# 3D 웹 게임 제작 도구
휴대폰용 3D 게임을 HTML 한 장으로 만들 때 쓴 원본 스크립트.

- 준비: 파이썬 가상환경 `ve`에 `requirements.txt` 설치(Blender가 bpy로 들어 있음), `js/`에서 `npm install`, `ffmpeg`, `fluidsynth`, `musescore-general-soundfont`(`/usr/share/sounds/sf3/MuseScore_General_Full.sf3`)
- 주인공: `hero.py`(SDF 조각, `sdf.py`) -> `prev.py`(미리보기) -> `pack_hero.py`(뼈대와 압축)
- 글자: `letters.py`(미리 4조각으로 깨 둔 3D 한글)
- 실행부 묶음 준비: `js/`에서 `npx esbuild vendor.js --bundle --minify --format=iife --outfile=../vendor.min.js`
- 배경: `SPP=40 python env.py <alley|market|bridge|mount|school> <0|1> <view|bake>`(Cycles로 빛을 구워 그림에 저장, 하나에 3~6분)
- 소리: `music.py`(악기별 층으로 나눈 반복곡), `sfx.py`
- 실행부: `game.js`, `index.src.html`, 묶기: `build.py`
- 점검: `node shot.js <시험.js> [가로] [세로]`, `sim.js`(난이도 로봇), `t7.js`(터치 조작)
