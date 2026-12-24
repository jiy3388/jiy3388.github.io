# 칠판 막기 3D 게임 제작 도구

전자칠판 앞에서 빨간 하트는 막고 파란 번개는 보내는 세로 화면 3D 게임을 만드는 도구입니다.
완성된 게임 파일, 주인공 이름, 주인공 모형(`hero.py`)은 여기에 넣지 않습니다.

## 만드는 순서
1. 이 폴더 파일을 `tools3d`의 `hero.py`, `sdf.py`, `pack_hero.py`, `fonts`, `js`와 한 작업 폴더에 모읍니다. 파이썬은 3.13과 `bpy`, `fonttools`, `brotli`, `fast-simplification`, `scipy`가 필요합니다.
2. 모형: `stu.py` → `props.py` → `pack_all.py`
3. 복도: `vc.sh`로 미리 보고, `cor.py bake 01234`로 빛 다섯 벌을 굽습니다(약 25분). 이어서 `fixflat.py`를 한 번 돌립니다.
4. 소리: `music2.py d`, `music2.py n`, `music2.py p`, `sfx2.py`, `rain.py`
5. 묶기: `NAME=이름 python build2.py` → `game.html` 하나

## 파일
- `text.js`, `index2.src.html`: 화면에 나오는 모든 글
- `g1.js` 그리기와 캐릭터, `g2.js` 복도와 칠판, `g3.js` 놀이, `g4.js` 이야기와 화면
- `test/`: `shot2.js`에 시험 파일 이름을 주면 실행됩니다. `r1.js`는 난이도 로봇, `t1.js`는 터치 시험입니다.
