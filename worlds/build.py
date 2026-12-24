# 合成各个世界的单个网页：python worlds/build.py [town ...]，不写名字就全做
# three.js 0.186.0（MIT）从 shelter/index.html 里取，和避难所用同一份；贴图、网格、小人、事件排期也用 shelter/src 里的
import sys, re, pathlib
d = pathlib.Path(__file__).resolve().parent; root = d.parent
WORLDS = {'town': ('Town', '雪山小镇', '#10161f'), 'harbor': ('Harbor', '海边渔港', '#0f1b24'), 'market': ('Market', '夜市小街', '#17141c')}
read = lambda p: p.read_text(encoding='utf-8')
three = re.search(r'<script>(.*?)</script>', read(root / 'shelter/index.html'), re.S).group(1)
for k in sys.argv[1:] or WORLDS:
    fn, name, bg = WORLDS[k]
    js = '\n'.join([read(root / 'shelter/src' / f) for f in ['tex.js', 'world.js', 'mobs.js', 'events.js']] + [read(d / f) for f in ['core.js', k + '.js', 'live.js', k + '.live.js']])
    h = read(d / 'page.html')
    for a, b in [('__THREE__', three), ('__SRC__', js), ('__NAME__', name), ('__BG__', bg), ('__KEY__', k), ('__WORLD__', fn)]: h = h.replace(a, b)
    (root / k).mkdir(exist_ok=True); (root / k / 'index.html').write_text(h, encoding='utf-8'); print(k, len(h.encode()))
