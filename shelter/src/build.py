# 合成单个网页：
#   python build.py 输出.html          演示用的样子（用 rules.js 和 page.html）
#   python build.py 输出.html live     接进时间记录 App 的那份（用 live.js 和 live.html）
# three.js 0.186.0（MIT）从上一级目录的 three.min.js 读；没有就从上一级已经合成好的 index.html 里取
import sys, re, pathlib
d = pathlib.Path(__file__).resolve().parent
live = sys.argv[2:] == ['live']
read = lambda p: p.read_text(encoding='utf-8')
three = d.parent / 'three.min.js'
three = read(three).replace('</script', '<\\/script') if three.exists() else re.search(r'<script>(.*?)</script>', read(d.parent / 'index.html'), re.S).group(1)
js = '\n'.join(read(d / f) for f in ['tex.js', 'world.js', 'mobs.js', 'happen.js', 'station.js', 'events.js', 'live.js' if live else 'rules.js'])
h = read(d / ('live.html' if live else 'page.html')).replace('__THREE__', three).replace('__SRC__', js)
pathlib.Path(sys.argv[1]).write_text(h, encoding='utf-8'); print(len(h.encode()))
