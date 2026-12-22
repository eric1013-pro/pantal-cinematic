# source/pantal.html → 저장소 맨 위의 index.html (깃허브 페이지에 뜨는 파일)
import re, pathlib
here = pathlib.Path(__file__).resolve().parent
URL = 'https://eric1013-pro.github.io/pantal-cinematic/'
t = 'PANTAL · 판탈 예고 시네마틱'
d = '2133년, 공중 제국이 버린 고철 도시에서 깨어난 로봇 T BO. 60초 실시간 3D 시네마틱.'
h = (here / 'pantal.html').read_text(encoding='utf-8')
head = f'''<title>{t}</title>
<meta name="description" content="{d}">
<meta property="og:type" content="website">
<meta property="og:url" content="{URL}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="{URL}cover.jpg">
<meta name="twitter:card" content="summary_large_image">'''
h, n = re.subn(r'<title>[^<]*</title>', lambda m: head, h, count=1); assert n == 1
h = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', h, count=1)
(here.parent / 'index.html').write_text(h, encoding='utf-8')
print('index.html', len(h.encode()) // 1024, 'KB')
