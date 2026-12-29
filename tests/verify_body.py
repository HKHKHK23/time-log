import random, traceback
PART=os.environ.get('PART','fixed')
W=lambda:[seq(1,'专业课：BIO',10,plan='约 1 小时。4 题'),seq(2,'午饭',12.75,'生活','约 1 小时。'),seq(3,'散步',14.5,'可丢','约 20 分钟。'),seq(4,'求职：登录',15,'应做','约 20 分钟。'),seq(5,'专业课：FOG',15.5,plan='约 1 小时。'),seq(6,'取快递',16,'应做','约 10 分钟。')]
NIGHT=[('sleep',-0.2,8.2),('misc',8.2,9)]
KEYS=['tt.didname','tt.begun','tt.begun.at','tt.pause','tt.mid']
LS=lambda g,k: g.evaluate("k=>localStorage.getItem(k)",k)
def S(g): return {'d':json.dumps(raw(g)['days'],sort_keys=True),'k':{k:LS(g,k) for k in KEYS}}
def EN(g): return sorted([{k:v for k,v in e.items()} for e in entries(g)],key=lambda e:(e['s'],e['id']))
def ticks(rl): return [(r['id'][0],bool(r['done']),bool(r['skip'])) for r in rl.rows]
def run_(g): l=[e for e in entries(g) if e['e'] is None]; return l[0] if l else None
def ASK(g): return g.locator('#swap-ask button').all_inner_texts()
def names(g): return json.loads(LS(g,'tt.didname') or '{}')
def show(g): return [(e['k'],(names(g).get(e['id']) or {}).get('n'),datetime.datetime.fromtimestamp(e['s']/1000).strftime('%H:%M:%S'),None if e['e'] is None else datetime.datetime.fromtimestamp(e['e']/1000).strftime('%H:%M:%S')) for e in EN(g)]
def off(g): g.mouse.click(195,40); go(g,400)
def tap(g,n): g.locator('#hero .next',has_text=n).first.click(); go(g,600)
def more(g):
    b=g.locator('button',has_text='还在')
    if b.count(): b.first.click(); go(g,900)
    q=next((q for q in ('#line-more','#line-mid') if g.locator(q).count()),None)
    if not q: raise Exception('no list button; page: '+tx(g,'.app')[:400])
    g.click(q); go(g,300)
def pick(g,n):
    more(g)
    if not g.locator('#swap button',has_text=n).count() and g.locator('#swap-more').count(): g.click('#swap-more'); go(g,200)
    g.locator('#swap button',has_text=n).first.click(); go(g,800)
def say(g,t): more(g); g.fill('#say',t); g.click('#say-go'); go(g,900)
def yes(g): g.click('#ask-end-start',timeout=3000); go(g,900)
def turn(g): g.click('#ask-turn',timeout=3000); go(g,900)
def undo(g):
    for q in ('#turn-undo','#just-undo'):
        if g.locator(q).count() and g.locator(q).is_visible(): g.click(q); go(g,900); return q
    b=g.locator('#toast button',has_text='撤销')
    if b.count(): b.first.click(); go(g,900); return 'toast'
    return None
def inv(g,name):
    l=EN(g); ok(sum(e['e'] is None for e in l)<=1,'one running: '+name,show(g))
    ok(all(l[i]['e'] is not None and l[i]['e']<=l[i+1]['s'] for i in range(len(l)-1)),'no overlap: '+name,show(g))
def scn(name):
    def d(f):
        if name not in ONLY: return
        print('##',name)
        try: f()
        except Exception as x: ok(False,'EXC '+name,str(x)[:500])
    return d
BEG=lambda i,t,n,rid='x1':{'tt.begun':str(i)*32,'tt.begun.at':'%s|%d'%(str(i)*32,T(0,round(t*60))),'tt.didname':json.dumps({rid:{'n':n,'t':T(0,round(t*60))}})}
def splitcheck(g,rl,a0,name,tick=None):
    """after 结束A，开始B"""
    e={x['id']:x for x in EN(g)}; a=e.get(a0['id']); r=run_(g)
    good=bool(a and r and r['id']!=a0['id'] and a['k']==a0['k'] and a['s']==a0['s'] and a['e'] is not None and a['e']==r['s'])
    ok(good,'结束A，开始B gives A its time and B its own start: '+name,(show(g),tx(g,'#toast'),tx(g,'#now-name')))
    if tick is not None: ok(dict((x[0],x[1]) for x in ticks(rl)).get(str(tick)) is True,'A ticked: '+name,ticks(rl))

ONLY=('kind 运动 -> row 散步','long A 5 h','odd then answer','long A, no question')
if PART=='fixed':
    def pair(name,rows,ents,act,h,tick=None,pre=None,mode='ok',turn_=True,want=None):
        ctx,pg,rl=at(h,rows(),ents,pre=pre,ask=True,mode=mode)
        try:
            b=S(pg); tk0=ticks(rl); e0=EN(pg); a0=run_(pg); act(pg); t=ASK(pg); print('  ',name,t)
            ok(len(t)>=1,'asked: '+name,(t,tx(pg,'.app')[:200]))
            if not t: return
            ok(S(pg)==b and ticks(rl)==tk0,'tap changes nothing: '+name); off(pg); ok(not ASK(pg) and S(pg)==b and ticks(rl)==tk0,'dismissed, byte-identical: '+name)
            act(pg); yes(pg); print('   after end:',show(pg),ticks(rl),'|',tx(pg,'#toast'),'|',tx(pg,'#just')[:80],'|',tx(pg,'#overlay')[:120])
            inv(pg,name); splitcheck(pg,rl,a0,name,tick)
            u=undo(pg); ok(u and EN(pg)==e0 and ticks(rl)==tk0,'undo of end: '+name,(u,show(pg),ticks(rl)))
            if EN(pg)==e0 and turn_:
                act(pg)
                if len(ASK(pg))==2:
                    turn(pg); r=run_(pg); ok(r and r['id']==a0['id'] and r['s']==a0['s'] and len(EN(pg))==len(e0),'whole stretch turned: '+name,show(pg)); inv(pg,name+' turn')
                    u=undo(pg); ok(u and EN(pg)==e0 and ticks(rl)==tk0,'undo of turn: '+name,(u,show(pg),ticks(rl)))
                else: print('   no turn offered',ASK(pg))
        finally: bye(ctx,pg,name)
    fun=NIGHT+[('fun',9,None)]
    def P_(name,*a,**k): scn(name)(lambda: pair(name,*a,**k))
    P_('fun->row FOG',W,fun,lambda g:tap(g,'专业课：BIO'),10.5)
    P_('fun->appt-like 取快递 via list',W,fun,lambda g:pick(g,'取快递'),10.5)
    P_('kind 专业课 -> row BIO',W,NIGHT+[('course',9,None)],lambda g:tap(g,'专业课：BIO'),10.5)
    P_('kind 专业课 (named by tap) -> row BIO',W,NIGHT+[('course',9,None)],lambda g:tap(g,'专业课：BIO'),10.5,pre={'tt.didname':json.dumps({'x2':{'n':'专业课','t':T(9)}})})
    P_('kind 运动 -> row 散步',lambda:[seq(3,'散步',14.5,'可丢','约 20 分钟。'),seq(5,'专业课：FOG',15.5)],NIGHT+[('gym',12.5,None)],lambda g:(print('   page',tx(g,'.app')[:300]),tap(g,'散步')),13.5)
    P_('kind 支线探索 -> 求职：登录',W,NIGHT+[('side',9,None)],lambda g:pick(g,'求职：登录'),10.5)
    P_('row BIO -> row FOG',W,NIGHT+[('course',9,None)],lambda g:pick(g,'专业课：FOG'),10.5,tick=1,pre=BEG(1,9,'专业课：BIO','x2'))
    P_('row BIO -> kind 专业课',W,NIGHT+[('course',9,None)],lambda g:pick(g,'专业课'),10.5,tick=1,pre=BEG(1,9,'专业课：BIO','x2'))
    P_('row BIO -> said',W,NIGHT+[('course',9,None)],lambda g:say(g,'给房东打电话'),10.5,tick=1,pre=BEG(1,9,'专业课：BIO','x2'))
    P_('said -> said',W,NIGHT+[('misc',9.2,None)],lambda g:say(g,'修自行车'),10.5,pre={'tt.didname':json.dumps({'x2':{'n':'给房东打电话','t':T(9.2),'free':1}})})
    P_('fun -> sheet 现在做这件',W,fun,lambda g:(g.evaluate("0"),pick(g,'取快递')),10.5)
    P_('long A 5 h',W,NIGHT+[('course',9,None)],lambda g:(print('   page',tx(g,'.app')[:300]),pick(g,'娱乐')),13.3,pre=BEG(1,9,'专业课：BIO','x2'))
    # order with morning and night
    O=lambda:[seq(1,'起床流程',8.5,done=True),seq(2,'专业课 1',10),seq(3,'专业课 2',13),seq(4,'晚饭',18,'生活'),seq(5,'洗澡睡觉',23)]
    P_('order: 洗漱 -> 洗澡睡觉',O,NIGHT+[('wash',22,None)],lambda g:tap(g,'洗澡'),23.2)
    P_('order: 专业课 1 -> 洗澡',O,NIGHT+[('course',21.5,None)],lambda g:tap(g,'洗澡'),23.2,tick=2,pre=BEG(2,21.5,'专业课 1','x2'))
    P_('order: 专业课 1 -> list 娱乐',O,NIGHT+[('course',10,None)],lambda g:pick(g,'娱乐'),11,tick=2,pre=BEG(2,10,'专业课 1','x2'))
    P_('order: 专业课 1 -> 专业课 2',O,NIGHT+[('course',10,None)],lambda g:tap(g,'专业课 2'),11,tick=2,pre=BEG(2,10,'专业课 1','x2'))
    # timed plan
    TM=lambda:[row(1,'晨间',8,9,True),row(2,'健身',14,15),row(3,'洗澡',15,15.5),row(4,'专业课 1',16,17),row(5,'专业课 2',17,18)]
    P_('timed: 换成 same kind 专业课 1->2',TM,[('course',16,None)],lambda g:(g.click('#swap-next'),go(g,600)),16.95,tick=4)
    P_('timed: 换成 健身->洗澡',TM,[('gym',14,None)],lambda g:(g.click('#swap-next'),go(g,600)),14.9,tick=2)
    def sw(n): return lambda g:(g.click('#switch-toggle'),go(g,300),g.locator('#swap-temp button',has_text=n).first.click(),go(g,800))
    P_('timed: 换别的 健身->娱乐',TM,[('gym',14,None)],sw('娱乐'),14.9,tick=2)
    P_('timed: no plan tiles',TM,[('gym',14,None)],lambda g:(tile(g,'娱乐'),go(g,600)),14.9,mode='old')

    @scn('odd then answer')
    def f():
        ctx,pg,rl=at(12.8,W(),NIGHT+[('course',9,None)],pre=BEG(1,9,'专业课：BIO','x2'),ask=True); pg.clock.fast_forward(32*60000); go(pg,900); print('  page',tx(pg,'.app')[:300]); e0=EN(pg); tk0=ticks(rl); pick(pg,'娱乐'); yes(pg)
        print('  sheet:',tx(pg,'#overlay'),pg.locator('#overlay button').all_inner_texts(),ticks(rl)); print('  ',show(pg)); inv(pg,'odd')
        b=pg.locator('#overlay .btn.primary, #overlay .btn.go'); 
        if b.count(): b.first.click(); go(pg,900)
        print('  after:',show(pg),ticks(rl),tx(pg,'#just')[:100],tx(pg,'#toast')); inv(pg,'odd 2'); ok(ticks(rl)[0][1],'long A ticked',ticks(rl)); u=undo(pg); ok(EN(pg)==e0 and ticks(rl)==tk0,'odd: undo restores',(u,show(pg),ticks(rl))); bye(ctx,pg,'odd')

    @scn('plan refetch / minute / reload / tick elsewhere with the bar up')
    def f():
        ctx,pg,rl=at(9.7,W(),NIGHT+[('course',9,None)],pre=BEG(1,9,'专业课：BIO','x2'),ask=True); b=S(pg); pick(pg,'娱乐'); t=ASK(pg)
        rl.rows[4]['name']='专业课：FOG 真题'; refetch(pg); ok(ASK(pg)==t and S(pg)==b,'refetch, other row renamed: bar stays',(ASK(pg)))
        pg.clock.fast_forward(35*60000); go(pg,1500); ok(ASK(pg)==t and S(pg)['d']==b['d'],'35 min pass: bar stays, records same',(ASK(pg),show(pg)))
        rl.rows[0]['done']=True; refetch(pg); print('  A ticked elsewhere: bar',ASK(pg),tx(pg,'#now-name'),show(pg))
        if ASK(pg):
            pg.click('#ask-end-start'); go(pg,900); print('   pressed ->',show(pg),tx(pg,'#toast'),tx(pg,'#now-name'),'overlay',pg.locator('#overlay .sheet').count()); inv(pg,'ticked elsewhere'); ok(len([e for e in EN(pg) if e['k']=='fun'])==1,'press after A was ticked elsewhere still does what it says',show(pg))
        bye(ctx,pg,'refetch')
        ctx,pg,rl=at(9.7,W(),NIGHT+[('fun',9,None)],ask=True); b=S(pg); tap(pg,'专业课：BIO'); pg.goto(BASE); go(pg,1500); ok(not ASK(pg) and S(pg)==b,'reload with bar',ASK(pg)); 
        tap(pg,'专业课：BIO'); rl.rows=[r for r in rl.rows if r['id'][0]!='1']; refetch(pg); print('  B gone from plan: bar',ASK(pg)); 
        if ASK(pg): yes(pg); print('  ->',show(pg),tx(pg,'#now-name')); inv(pg,'B gone')
        bye(ctx,pg,'reload')
    @scn('midnight with the bar up')
    def f():
        ctx,pg,rl=at(23.9,W(),NIGHT+[('fun',22,None)],ask=True); b=S(pg); pick(pg,'杂事'); t=ASK(pg); pg.clock.fast_forward(12*60000); go(pg,1500); print('  bar',t,'->',ASK(pg)); ok(S(pg)['d']==b['d'],'over midnight unchanged')
        if ASK(pg): yes(pg); inv(pg,'midnight'); print('  ',show(pg))
        bye(ctx,pg,'midnight')
    @scn('pause: mid A -> B, ticks, resume')
    def f():
        ctx,pg,rl=at(9.8,W(),NIGHT+[('course',9,None)],pre=BEG(1,9,'专业课：BIO','x2'),ask=True); pg.click('#go-pause'); go(pg,400); pg.locator('#swap-temp button',has_text='杂事').first.click(); go(pg,900); ok(not ASK(pg),'pause asks nothing')
        pg.clock.fast_forward(10*60000); go(pg,900); e0=EN(pg); k0=S(pg); tk=ticks(rl); print('  mid',show(pg))
        pg.click('#line-mid'); go(pg,300); pg.locator('#swap-temp button',has_text='运动').first.click(); go(pg,900); print('  ',ASK(pg)); yes(pg); inv(pg,'mid'); ok(ticks(rl)==tk,'BIO on hold is not ticked',ticks(rl)); print('  ',show(pg),tx(pg,'#hero')[:120])
        u=undo(pg); ok(EN(pg)==e0 and ticks(rl)==tk and S(pg)['k']['tt.pause']==k0['k']['tt.pause'],'mid undo',(u,show(pg),S(pg)['k'],k0['k']))
        pg.clock.fast_forward(3*60000); go(pg,900); pg.locator('#hero .next',has_text='专业课：FOG').first.click() if pg.locator('#hero .next',has_text='专业课：FOG').count() else None; go(pg,600); print('  mid->row',ASK(pg))
        if len(ASK(pg))>1:
            e0=EN(pg); p0=LS(pg,'tt.pause'); turn(pg); inv(pg,'mid turn'); print('  ',show(pg)); u=undo(pg); ok(EN(pg)==e0 and LS(pg,'tt.pause')==p0,'mid turn undo',(u,show(pg)))
        pg.click('#go-next'); go(pg,900); r=run_(pg); ok(r and r['k']=='course' and not ASK(pg),'接着做',show(pg)); bye(ctx,pg,'pause')
    @scn('<1 min and exactly 60 s')
    def f():
        ctx,pg,rl=at(10,W(),NIGHT+[('fun',9,10)],ask=True); pick(pg,'杂事'); n=len(EN(pg)); pg.clock.run_for(20000); go(pg,900); tap(pg,'专业课：BIO'); ok(not ASK(pg) and len(EN(pg))==n and run_(pg)['k']=='course','under a minute: turned',show(pg)); pg.clock.run_for(45000); go(pg); tap(pg,'取快递') if pg.locator('#hero .next',has_text='取快递').count() else pick(pg,'娱乐'); ok(len(ASK(pg))==2,'over a minute: asked',ASK(pg)); bye(ctx,pg,'min')
    @scn('fast double taps on the answer; both buttons')
    def f():
        ctx,pg,rl=at(10.5,W(),fun,ask=True); tap(pg,'专业课：BIO'); pg.evaluate("()=>{const a=document.getElementById('ask-end-start'),b=document.getElementById('ask-turn');a.click();b.click();a.click()}"); go(pg,1200); ok([e['k'] for e in EN(pg)]==['sleep','misc','fun','course'],'one press counts',show(pg)); inv(pg,'double'); bye(ctx,pg,'double')
    @scn('layout')
    def f():
        for sc in ('light','dark'):
            for size in ((320,568),(844,390)):
                ctx,pg,rl=at(10.5,W(),NIGHT+[('misc',9,None)],size=size,scheme=sc,ask=True,pre={'tt.didname':json.dumps({'x2':{'n':'跟室友一起去超市买菜然后回来打扫厨房再把垃圾倒掉顺便取快递再去图书馆还书Supercalifragilisticexpialidocious','t':T(9),'free':1}})})
                pg.click('#line-more'); go(pg,300); pg.fill('#say','W'*60); pg.click('#say-go'); go(pg,900)
                d=pg.evaluate("()=>{const q=document.getElementById('swap-ask');if(!q)return null;const r=q.getBoundingClientRect(),cs=e=>getComputedStyle(e);return {over:document.documentElement.scrollWidth-innerWidth,l:r.left,r:innerWidth-r.right,top:r.top,b:[...q.querySelectorAll('button')].map(b=>[b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight,b.offsetHeight,cs(b).color,cs(b).backgroundColor,cs(b).fontSize]),bg:cs(q).backgroundColor}}")
                print('  ',sc,size,d); ok(d and d['over']<=0 and d['l']>=0 and d['r']>=0 and d['top']>=0 and all(x[0]<=0 for x in d['b']),'layout %s %s'%(sc,size),d); bye(ctx,pg,'layout')
else:
    for seed_ in [int(x) for x in PART.split(',')]:
        R=random.Random(seed_); log=[]
        ctx,pg,rl=at(9.05,W(),NIGHT+[('fun',9,None)],ask=True); clk=9.05
        try:
            for step in range(45):
                if pg.locator('#swap-ask').count()==0 and pg.locator('#overlay .sheet').count():
                    t=tx(pg,'#overlay')[:80]; log.append('sheet '+t); b=pg.locator('#overlay .btn.primary'); (b.first.click() if b.count() else off(pg)); go(pg,900)
                    if pg.locator('#overlay .sheet').count(): pg.goto(BASE); go(pg,1500)
                if clk<20.5:
                    d=R.choice([5,20,70,300,900,1800]); pg.clock.fast_forward(d*1000); clk+=d/3600; go(pg,900)
                if R.random()<.08: refetch(pg)
                a0=run_(pg); e0=EN(pg); s0=S(pg); tk0=ticks(rl); age=(pg.evaluate('Date.now()')-a0['s'])/1000 if a0 else 0
                act=R.choice(['row']*4+['kind']*3+['say','next','pause'])
                if act=='row':
                    l=pg.locator('#hero .next'); n=l.count()
                    if not n: continue
                    i=R.randrange(n); what=l.nth(i).inner_text(); l.nth(i).click(); go(pg,700)
                elif act=='kind':
                    more(pg); l=pg.locator('#swap .cats button'); i=R.randrange(l.count()); what=l.nth(i).inner_text(); l.nth(i).click(); go(pg,900)
                elif act=='say': what=R.choice(['剪头发','给妈妈打电话','散步','写信']); say(pg,what)
                else:
                    q='#go-next' if act=='next' else '#go-pause'; what=''
                    if not pg.locator(q).count(): continue
                    pg.click(q); go(pg,900)
                    if pg.locator('#swap').count(): off(pg)
                what=what.replace('\n',' '); tag='seed %d step %d %s %s'%(seed_,step,act,what); bar_=ASK(pg); log.append((step,act,what,bar_)); inv(pg,tag)
                if act in('row','kind','say') and a0 and age>=60 and not bar_: ok(S(pg)['d']==s0['d'],'changed without asking: '+tag,(show(pg),tx(pg,'#toast')))
                if act in('row','kind','say') and not a0: ok(run_(pg) is not None and not bar_,'one tap starts: '+tag,(bar_,show(pg)))
                if bar_:
                    ok(S(pg)==s0 and ticks(rl)==tk0,'bar up, nothing changed: '+tag,(s0,S(pg)))
                    c=R.choice(['off','end','end','turn','reload'])
                    if c=='turn' and len(bar_)<2: c='end'
                    log.append(c)
                    if c=='off': off(pg); ok(S(pg)==s0 and ticks(rl)==tk0,'dismiss: '+tag)
                    if c=='reload': pg.goto(BASE); go(pg,1500); ok(S(pg)['d']==s0['d'] and ticks(rl)==tk0,'reload: '+tag)
                    if c in('end','turn'):
                        tt0=pg.evaluate('Date.now()'); (yes if c=='end' else turn)(pg); inv(pg,tag+' '+c)
                        if pg.locator('#overlay .sheet').count(): log.append('odd '+tx(pg,'#overlay')[:60]); continue
                        e1=EN(pg); old=[e for e in e0 if e['id']!=a0['id']]; ids={e['id']:e for e in e1}
                        ok(all(ids.get(e['id'])==e for e in old),'other records untouched: %s %s'%(tag,c),show(pg))
                        if '接着记' in tx(pg,'#toast'): print('KNOWN merge',tag,c,bar_[0]); continue
                        if c=='end': splitcheck(pg,rl,a0,tag+' '+str(bar_[0]))
                        else: r=run_(pg); ok(r and r['id']==a0['id'] and r['s']==a0['s'] and len(e1)==len(e0),'turned: '+tag,show(pg))
                        if R.random()<.5:
                            u=undo(pg); log.append('undo '+str(u)); k=S(pg)['k']
                            ok(u and EN(pg)==e0 and ticks(rl)==tk0,'undo %s: %s'%(c,tag),(u,show(pg),ticks(rl),tk0)); ok(k['tt.pause']==s0['k']['tt.pause'] and (k['tt.begun'] or '')==(s0['k']['tt.begun'] or ''),'undo state: '+tag,(k,s0['k']))
            # the old version reads the same store
            a=EN(pg); d=raw(pg)['days']; nn=show(pg); pg.goto(BASE.replace('index.html','old.html')); go(pg,1500); ok(EN(pg)==a,'old version reads the same entries',(show(pg),nn)); pg.goto(BASE); go(pg,1500); ok(EN(pg)==a,'and new again',show(pg))
            print('seed',seed_,'day:',nn)
        except Exception as x: ok(False,'EXC seed %d'%seed_,(str(x)[:400],traceback.format_exc()[-300:]))
        if any('seed %d '%seed_ in f for f in fails): print('LOG',seed_,log)
        bye(ctx,pg,'seed %d'%seed_)
