import re
s=open('tests/check.py',encoding='utf-8').read().split('\n')
heads=[i for i,l in enumerate(s) if re.match(r'    # -{4,} \d',l)]
sec={re.match(r'    # -+ (\w+)',s[i]).group(1):i for i in heads}
a=sec['16'];cut=next(i for i in range(a,len(s)) if '# no sync address, or a relay' in s[i])
need=s[a:cut]+[l for l in s if l.startswith('    def seq(')]
end=next(k for k,l in enumerate(s) if l.startswith('    br.close()'))
body=['    '+l if l.strip() else l for l in open('tests/verify_body.py',encoding='utf-8').read().split('\n')]
open('tests/_verify.py','w',encoding='utf-8').write('\n'.join(s[:heads[0]]+need+body+s[end:]))
