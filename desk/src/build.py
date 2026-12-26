# 合成单个网页：python build.py 输出.html
# three.js（MIT）只打包用到的部分，从上一级的 three.min.js 读；没有就从上一级已合成的 index.html 里取
import sys, re, pathlib
d = pathlib.Path(__file__).resolve().parent
read = lambda p: p.read_text(encoding='utf-8')
three = d / 'three.min.js'
three = read(three).replace('</script', '<\\/script') if three.exists() else re.search(r'<script>(.*?)</script>', read(d.parent / 'index.html'), re.S).group(1)
js = '\n'.join(read(d / f) for f in ['vox.js', 'cast.js', 'me.js', 'room.js', 'gym.js', 'acts.js', 'main.js', 'live.js'])
strip = lambda s: re.sub(r'/\*.*?\*/|<!--.*?-->|(?m:(?<=[\s;])// [^\n]*$)', '', s, flags=re.S)  # 注释不进网页
h = strip(read(d / 'live.html')).replace('__SRC__', strip(js)).replace('__THREE__', three)
pathlib.Path(sys.argv[1]).write_text(h, encoding='utf-8'); print(len(h.encode()))
