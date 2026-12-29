# only on this branch: the parts named on the command line, with what they need
import re,sys
s=open('tests/check.py',encoding='utf-8').read().split('\n')
heads=[i for i,l in enumerate(s) if re.match(r'    # -{4,} \d',l)]
sec={re.match(r'    # -+ (\w+)',s[i]).group(1):(i,(heads+[next(k for k,l in enumerate(s) if l.startswith('    br.close()'))])[n+1]) for n,i in enumerate(heads)}
a,b=sec['16'];cut=next(i for i in range(a,b) if '# no sync address, or a relay' in s[i])
want=[w for w in sys.argv[1:] if w!='old'];out=s[:heads[0]]
need=s[a:cut]+[l for l in s if l.startswith(('    def seq(','    def go_label','    def bar')) or l.startswith(('    LS=lambda','    go_label=','    bar=','    go_label =','    P=lambda','    OPT=lambda'))]
for w in want:
    out+=(need if w!='16' else [])+s[sec[w][0]:sec[w][1]];
out+=s[next(k for k,l in enumerate(s) if l.startswith('    br.close()')):]
open('tests/_part.py','w',encoding='utf-8').write('\n'.join(out))
