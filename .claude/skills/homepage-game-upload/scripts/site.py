#!/usr/bin/env python3
"""홈페이지(jiy3388.github.io)에 게임을 넣는 도구.

  site.py check  --src 게임
  site.py add    --site 저장소 --src 게임 --slug 폴더 --name 이름 --desc 한줄 --overview 개요 --thumb 그림.jpg [--play 장면.jpg] [--tags 가,나] [--update]
  site.py add    --site 저장소 --src 도구 --slug 폴더 --name 이름 --desc 한줄 --tool [--update]   (게임이 아닌 수업 도구)
  site.py verify --site 저장소 --slug 폴더
"""
import argparse, html, json, re, shutil, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

HOME = 'https://jiy3388.github.io/'
SKIP = {'node_modules', '__pycache__', 'Thumbs.db', 'desktop.ini'}
TEXT = {'.html', '.htm', '.js', '.mjs', '.css', '.json', '.txt', '.md', '.svg', '.csv', '.xml'}
MB = 1024 * 1024
SECRET = [
    (r'AIza[0-9A-Za-z_-]{35}', '구글 API 키'),
    (r'sk-[A-Za-z0-9_-]{20,}', '인공지능 API 키'),
    (r'gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}', 'GitHub 열쇠'),
    (r'AKIA[0-9A-Z]{16}', 'AWS 열쇠'),
    (r'-----BEGIN [A-Z ]*PRIVATE KEY-----', '비밀 열쇠'),
]
LOOK = [
    (r'01[016789][-. ]\d{3,4}[-. ]\d{4}', '전화번호로 보이는 숫자'),
    (r'[\w.+-]+@[\w-]+\.[a-z]{2,}', '이메일로 보이는 글자'),
    (r'(?i)(?:password|passwd|비밀번호)\s*[:=]\s*["\'][^"\']+["\']', '비밀번호로 보이는 글자'),
    (r'[가-힣]{2,}(?:초등학교|중학교|고등학교)', '학교 이름'),
    (r'window\.(?:claude|storage)\b', '클로드 안에서만 되는 기능'),
    (r'(?:src|href)\s*=\s*["\']/(?!/)', '/로 시작하는 주소 (폴더 안에서는 열리지 않음)'),
    (r'(?:src|href)\s*=\s*["\']http://', 'http 주소 (https 홈페이지에서 막힘)'),
    (r'(?i)file:///|[a-z]:\\\\?users\\', '내 컴퓨터 안의 주소'),
]


def die(msg):
    sys.exit('막힘: ' + msg)


def collect(src):
    """(올릴 이름, 실제 파일) 목록. 숨김 파일과 개발용 폴더는 뺀다."""
    src = Path(src)
    if src.is_file():
        if src.suffix.lower() not in ('.html', '.htm'):
            die(f'{src.name}: HTML 파일이나 폴더를 주세요')
        return [('index.html', src)]
    if not src.is_dir():
        die(f'{src}: 찾을 수 없어요')
    out = []
    for p in sorted(src.rglob('*')):
        rel = p.relative_to(src)
        if any(x.startswith('.') or x in SKIP for x in rel.parts):
            continue
        if p.is_symlink():
            die(f'{rel}: 바로 가기(링크) 파일은 올릴 수 없어요')
        if p.is_file():
            out.append((rel.as_posix(), p))
    names = [n for n, _ in out]
    if 'index.html' not in names:
        top = [i for i, n in enumerate(names) if '/' not in n and n.lower().endswith(('.html', '.htm'))]
        if len(top) != 1:
            die('첫 파일을 정할 수 없어요. 시작 파일의 이름을 index.html로 바꾸세요')
        out[top[0]] = ('index.html', out[top[0]][1])
    return out


def inspect(files):
    bad, note = [], []
    names = {n for n, _ in files}
    total = 0
    for n, p in files:
        size = p.stat().st_size
        total += size
        if size > 95 * MB:
            bad.append(f'{n}: {size // MB}MB. GitHub는 100MB가 넘는 파일을 받지 않아요')
        elif size > 15 * MB:
            note.append(f'{n}: {size // MB}MB. 휴대폰에서 여는 데 오래 걸려요')
        if p.suffix.lower() not in TEXT:
            continue
        t = p.read_text('utf-8', 'replace')
        if '\ufffd' in t:
            note.append(f'{n}: UTF-8이 아니면 한글이 깨져요')
        for pat, what in SECRET:
            m = re.search(pat, t)
            if m:
                bad.append(f'{n}:{t.count(chr(10), 0, m.start()) + 1}: {what}')
        for pat, what in LOOK:
            m = re.search(pat, t)
            if m:
                note.append(f'{n}:{t.count(chr(10), 0, m.start()) + 1}: {what} → {m.group(0)[:50]}')
        if n.lower().endswith(('.html', '.htm')):
            for u in re.findall(r'<(?:script|link|img|audio|video|source|iframe)\b[^>]*?\s(?:src|href)\s*=\s*["\']([^"\']+)', t):
                host = re.match(r'(?:https?:)?//([^/]+)', u)
                if host:
                    msg = f'{n}: 바깥 사이트에서 받아 와요 → {host[1]}'
                    if msg not in note:
                        note.append(msg)
                elif not re.match(r'[a-z]+:|#|/|\$', u):
                    base = Path(n).parent / urllib.parse.unquote(re.split(r'[?#]', u)[0])
                    parts = []
                    for x in base.parts:
                        parts = parts[:-1] if x == '..' else parts + [x]
                    want = '/'.join(parts)
                    if want and want not in names and want + '/index.html' not in names:
                        same = [x for x in names if x.lower() == want.lower()]
                        bad.append(f'{n}: 없는 파일을 불러요 → {u}' + (f' (대소문자가 다른 {same[0]}이 있어요)' if same else ''))
        if n == 'index.html':
            if not re.search(r'(?i)<meta[^>]+charset', t):
                note.append('index.html: <meta charset="UTF-8">이 없어 한글이 깨질 수 있어요')
            if not re.search(r'(?i)name=["\']?viewport', t):
                note.append('index.html: viewport가 없어 휴대폰에서 작게 보여요')
            if not re.search(r'(?i)<!doctype html', t):
                note.append('index.html: <!DOCTYPE html>이 없어요 (아티팩트의 본문만 받은 것일 수 있어요)')
    print(f'파일 {len(files)}개, {total / MB:.1f}MB')
    for x in note:
        print('확인:', x)
    for x in bad:
        print('막힘:', x)
    if not bad and not note:
        print('걸리는 것이 없어요')
    return not bad


def has_card(page, slug):
    return re.search(r'href=["\'](?:\.\.?/)?' + re.escape(slug) + r'/?(?:index\.html)?["\']', page)


def put_card(page, slug, name, desc):
    """개발 중인 카드들 앞, 없으면 카드 묶음의 끝에 넣는다."""
    e = html.escape
    card = (
        f'        <!-- {name.replace("--", "")} -->\n        <div class="card">\n            <h2>{e(name)}</h2>\n'
        f'            <p>{e(desc)}</p>\n            <a href="../{slug}/" class="btn">실행하기</a>\n        </div>\n'
    )
    nl = '\r\n' if '\r\n' in page else '\n'
    card = card.replace('\n', nl)
    grid = re.search(r'<div class="grid">', page)
    if not grid:
        die('수업 도구 탭의 모양이 바뀌어 카드 자리를 찾지 못했어요. tools/index.html을 읽고 직접 넣으세요')
    # 카드 하나 = (앞의 설명 주석 +) <div class="card"> … </div>. 카드 안에는 div가 없다
    cards = list(re.finditer(r'[ \t]*(?:<!--(?:(?!-->).)*-->\s*)?<div class="card">(?:(?!</?div).)*</div>[ \t]*\r?\n?', page[grid.end():], re.S))
    if not cards:
        die('수업 도구 탭에서 카드를 찾지 못했어요. tools/index.html을 읽고 직접 넣으세요')
    off = next((c for c in cards if 'btn-disabled' in c[0]), None)
    at = grid.end() + (off.start() if off else cards[-1].end())
    return page[:at] + (card + nl if off else nl + card) + page[at:]


def put_game(site, a):
    """첫 화면의 게임 목록(games/list.js)과 썸네일을 넣거나 바꾼다. 준 것만 바뀐다."""
    f = site / 'games' / 'list.js'
    head = 'window.GAMES = '
    text = f.read_text('utf-8') if f.is_file() else ''
    if not text.startswith(head):
        die('games/list.js의 모양이 바뀌었어요. 읽고 직접 넣으세요')
    games = json.loads(text[len(head):].strip().rstrip(';'))
    game = next((g for g in games if g['slug'] == a.slug), None)
    new = game is None
    if new:
        if not a.overview or not a.thumb:
            die('새 게임에는 개요(--overview)와 썸네일(--thumb)이 있어야 해요')
        game = {'slug': a.slug, 'name': a.name.strip(), 'tagline': a.desc.strip()}
        games.insert(0, game)
    if a.overview:
        game['overview'] = a.overview.strip()
    if a.tags:
        game['tags'] = [t.strip() for t in a.tags.split(',') if t.strip()]
    pics = [(p, end) for p, end in ((a.thumb, '.jpg'), (a.play, '-play.jpg')) if p]
    for p, _ in pics:
        if not Path(p).is_file() or Path(p).read_bytes()[:2] != b'\xff\xd8':
            die(f'{p}: JPG 그림이 아니에요')

    def save():
        (site / 'games' / 'img').mkdir(exist_ok=True)
        for p, end in pics:
            shutil.copyfile(p, site / 'games' / 'img' / (a.slug + end))
        f.write_text(head + json.dumps(games, ensure_ascii=False, indent=2) + ';\n', 'utf-8')
        print('첫 화면:', '게임을 넣었어요' if new else '목록에 이미 있어 준 것만 바꿨어요')
    return save


def add(a):
    site = Path(a.site)
    first = site / 'tools' / 'index.html'
    if not (site / '.git').exists() or not first.is_file():
        die(f'{site}: 홈페이지 저장소가 아니에요')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]{0,39}', a.slug):
        die('폴더 이름은 영어 소문자, 숫자, -만 쓸 수 있어요')
    if not a.name.strip() or not a.desc.strip():
        die('이름과 설명을 적어 주세요')
    files = collect(a.src)
    if not inspect(files):
        sys.exit(1)
    to = site / a.slug
    if to.exists() and not a.update:
        die(f'{a.slug}/ 폴더가 이미 있어요. 같은 게임의 새 버전이면 --update, 다른 게임이면 이름을 바꾸세요')
    if a.update and not to.exists():
        die(f'{a.slug}/ 폴더가 없어요. 처음 올리는 것이면 --update를 빼세요')
    # 바이트 그대로 읽고 써야 줄 끝이 바뀌지 않는다
    page = first.read_bytes().decode('utf-8')
    save = None if a.tool else put_game(site, a)
    new = page if save or has_card(page, a.slug) else put_card(page, a.slug, a.name.strip(), a.desc.strip())
    old = {p.relative_to(to).as_posix() for p in to.rglob('*') if p.is_file()} if to.exists() else set()
    for n, p in files:
        (to / n).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, to / n)
    # 방문자 수를 세는 코드
    start = to / 'index.html'
    b = start.read_bytes()
    if b'visit.js' not in b and b'</title>' in b:
        start.write_bytes(b.replace(b'</title>', b'</title>\n<script async src="../visit.js"></script>', 1))
    first.write_bytes(new.encode('utf-8'))
    # 검색 로봇이 읽는 주소 목록
    smap = site / 'sitemap.xml'
    loc = f'<loc>{HOME}{a.slug}/</loc>'
    if smap.is_file() and loc not in smap.read_text('utf-8'):
        smap.write_text(smap.read_text('utf-8').replace('</urlset>', f'  <url>{loc}</url>\n</urlset>'), 'utf-8')
    print(f'넣음: {a.slug}/ ({len(files)}개)')
    if save:
        save()
    else:
        print('수업 도구 탭:', '카드를 넣었어요' if new != page else '카드가 이미 있어 그대로 두었어요')
    for n in sorted(old - {n for n, _ in files}):
        print('남은 옛 파일:', f'{a.slug}/{n}')


def verify(a):
    site = Path(a.site)
    todo = [site / 'index.html', site / 'tools' / 'index.html', site / 'games' / 'list.js'] + list((site / 'games' / 'img').glob(a.slug + '*.jpg')) + [p for p in (site / a.slug).rglob('*') if p.is_file()]
    if not (site / a.slug / 'index.html').is_file():
        die(f'{a.slug}/ 폴더가 비어 있어요')
    end = time.time() + 90
    while True:
        left = []
        for p in todo:
            url = HOME + urllib.parse.quote(p.relative_to(site).as_posix())
            try:
                req = urllib.request.Request(url, headers={'Cache-Control': 'no-cache', 'User-Agent': 'site-check'})
                with urllib.request.urlopen(req, timeout=20) as r:
                    ok = r.read() == p.read_bytes()
            except (urllib.error.URLError, OSError):
                ok = False
            if not ok:
                left.append(p)
        todo = left
        if not todo:
            print('확인됨:', HOME + a.slug + '/')
            return
        if time.time() > end:
            for p in todo:
                print('아직 다름:', p.relative_to(site).as_posix())
            sys.exit(1)
        time.sleep(5)


ap = argparse.ArgumentParser()
sub = ap.add_subparsers(dest='cmd', required=True)
c = sub.add_parser('check')
c.add_argument('--src', required=True)
c = sub.add_parser('add')
for x in ('site', 'src', 'slug', 'name', 'desc'):
    c.add_argument('--' + x, required=True)
c.add_argument('--update', action='store_true')
c.add_argument('--tool', action='store_true')
for x in ('overview', 'thumb', 'play', 'tags'):
    c.add_argument('--' + x)
c = sub.add_parser('verify')
c.add_argument('--site', required=True)
c.add_argument('--slug', required=True)
a = ap.parse_args()
if a.cmd == 'check':
    sys.exit(0 if inspect(collect(a.src)) else 1)
(add if a.cmd == 'add' else verify)(a)
