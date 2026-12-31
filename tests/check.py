"""Checks for the time log. Run from the repository root:

    python -m http.server 8765 --bind 127.0.0.1 &
    pip install playwright && playwright install chromium
    python tests/check.py

It drives the page in a headless browser: the start-to-end sliders (mouse, touch, keyboard), saving and
editing, moving records from older formats, export and import, the range export, a full store, two tabs,
a 320 px screen in dark mode and a history of 5,600 stretches. It exits with 1 if anything fails.
"""
import json, sys, time, os, re, tempfile
from playwright.sync_api import sync_playwright
BASE=os.environ.get('TT_URL','http://127.0.0.1:8765/index.html')+'?tt_test=1'
TMP=tempfile.mkdtemp()
fails=[]; passed=0
def ok(cond,name,extra=''):
    global passed
    if cond: passed+=1
    else: fails.append(name+' '+str(extra)); print('FAIL',name,extra)
def entries(pg): return pg.evaluate('window.__tt.entries()')
def raw(pg): return json.loads(pg.evaluate("localStorage.getItem('tt.v1')"))
def slider(pg,label,scope='#overlay'): return pg.locator(f'{scope} .sl[aria-label="{label}"]')
def xy(pg,label,v,scope='#overlay'):
    b=slider(pg,label,scope).bounding_box(); return b['x']+b['width']*(v-1)/9, b['y']+b['height']/2
def drag(pg,label,a,b,scope='#overlay'):
    x,y=xy(pg,label,a,scope); pg.mouse.move(x,y); pg.mouse.down()
    x2,y2=xy(pg,label,b,scope); pg.mouse.move((x+x2)/2,y2,steps=3); pg.mouse.move(x2,y2,steps=3); pg.mouse.up()
def rv(pg,label,scope='#overlay'): return pg.locator(f'{scope} .rate:has(.sl[aria-label="{label}"]) .rv > span').inner_text().replace(' ','')
# 2.1: while something runs, the plan's next stretch is on the smaller 换成 button; the big one only ends
def review(pg): pg.click('#go-review' if pg.locator('#go-review').count() else '.tabs button:nth-child(2)')
def nxt(pg): pg.click('#swap-next' if pg.locator('#swap-next').count() else '#go-next')
def openx(pg):
    if pg.locator('#export-open').count(): pg.click('#export-open')
    else: godata(pg); pg.click('#export-open')
    pg.wait_for_timeout(450)
# 3.4: on the dark pages one button in one place goes back, a step at a time
def back1(pg): pg.click('#go-back' if pg.locator('#go-back').count() else '#setup-back'); pg.wait_for_timeout(80)
def gosetup(pg):
    if pg.locator('#go-back').count() and tx(pg,'#top-day')!='回顾':
        if tx(pg,'#top-day')!='设置': back1(pg)
        return
    if pg.locator('#setup-back').count():
        if pg.locator('#setup-back').inner_text().strip()=='设置': pg.click('#setup-back'); pg.wait_for_timeout(80)
        return
    if not pg.locator('#gear-open').count(): review(pg)
    pg.click('#gear-open'); pg.wait_for_timeout(120)
def goitems(pg): gosetup(pg); pg.click('#setup-items'); pg.wait_for_timeout(100)
def godata(pg): gosetup(pg); pg.click('#setup-data'); pg.wait_for_timeout(100)
def gonow(pg):
    while pg.locator('#go-back').count(): back1(pg)
    while pg.locator('#setup-back').count(): back1(pg)
    if not pg.locator('#go-review').count(): pg.click('.tabs button:nth-child(1)'); pg.wait_for_timeout(100)
def goreview(pg):
    while pg.locator('#setup-back').count(): back1(pg)
    if not (pg.locator('#go-back').count() and tx(pg,'#top-day')=='回顾'): review(pg); pg.wait_for_timeout(100)
def open_more(pg):
    if pg.locator('#f-more').count(): pg.click('#f-more'); pg.wait_for_timeout(120)
def pick_swap(pg,name):
    if not pg.locator('#swap-temp button',has_text=name).count() and pg.locator('#swap-more').count():
        pg.click('#swap-more'); pg.wait_for_timeout(120)
    pg.locator('#swap-temp button',has_text=name).first.click()
def tile(pg,name): pg.locator('.tile',has_text=name).first.click()
NOPROBE="try{if(!localStorage.getItem('tt.acc'))localStorage.setItem('tt.acc','{\"from\":\"9999\",\"slots\":[]}');if(!localStorage.getItem('tt.gapoff'))localStorage.setItem('tt.gapoff','1')}catch(e){}"  # 3.5 the question at random times, and 3.6 the one about empty time, would stand over the page; they have their own checks
# 3.19: a tap on another thing asks first. Everywhere but in its own checks (31) he answers 结束 A，开始 B, as soon as the bar takes an answer
YES="new MutationObserver(()=>{const b=document.getElementById('ask-end-start');if(b&&!b._y&&!window.__ask){b._y=1;setTimeout(()=>{const c=document.getElementById('ask-end-start');if(c)c.click();},510);}}).observe(document,{childList:true,subtree:true});"
def fresh(br,wake=False,tank=False,**kw):
    ctx=br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='zh-CN',timezone_id='Europe/London',service_workers='block',**kw)
    if not wake: ctx.add_init_script("try{localStorage.setItem('tt.wakeask','off')}catch(e){}")  # 1.43 起床精力 question off except in its own test
    if not tank: ctx.add_init_script("try{localStorage.setItem('tt.tank.on','0')}catch(e){}")  # 2.3 the fish tank is off except in its own test
    ctx.add_init_script(NOPROBE); ctx.add_init_script(YES)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg._errs=errs
    return ctx,pg
def seed(pg,obj,key='tt.v1'):
    pg.goto(BASE); pg.evaluate('([k,v])=>localStorage.setItem(k,v)',[key,obj if isinstance(obj,str) else json.dumps(obj)]); pg.goto(BASE)

with sync_playwright() as p:
    br=p.chromium.launch()
    # ---------- 1 fresh: start, switch, check-in with a dragged span ----------
    ctx,pg=fresh(br); pg.goto(BASE)
    ok(pg.locator('.hero .name').inner_text()=='没有在记录' and pg.locator('.hero button').count()==0,'fresh idle')
    tile(pg,'专业课'); ok(pg.locator('#overlay .sheet').count()==0,'no sheet on first start')
    ok(pg.locator('.hero button').count()==0 and pg.locator('.cover').count()==0 and pg.locator('main button:not(.tile)').count()==0,'timer page: nothing to press but the items')
    review(pg); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450); open_more(pg)
    ok(pg.locator('#f-end').count()==0 and pg.locator('#overlay .sl').count()==0 and pg.locator('#f-start').count()==1,'running stretch: start only')
    pg.fill('#f-note','先记一笔'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    e=entries(pg); ok(len(e)==1 and e[0]['e'] is None and e[0].get('n')=='先记一笔','running stretch saved, still running',e)
    pg.click('.tabs button:nth-child(1)')
    pg.wait_for_timeout(1100); tile(pg,'实验室项目')
    ok(pg.locator('#overlay .sheet').count()==0 and '专业课' in pg.locator('#just').inner_text(),'just card shows on switch without modal')
    pg.wait_for_timeout(200); ok(rv(pg,'精力','#just')=='空','unset shows 空')
    drag(pg,'精力',4,6,'#just'); ok(rv(pg,'精力','#just')=='4→6','energy 4→6',rv(pg,'精力','#just'))
    drag(pg,'开心',9,3,'#just'); ok(rv(pg,'开心','#just')=='9→3','happy 9→3',rv(pg,'开心','#just'))
    ok('down' in slider(pg,'开心','#just').get_attribute('class') and 'down' not in slider(pg,'精力','#just').get_attribute('class'),'down class')
    ok(slider(pg,'开心','#just').get_attribute('aria-valuetext')=='9 到 3','aria text')
    pg.wait_for_timeout(50)
    # adjust either end
    drag(pg,'精力',6,8,'#just'); ok(rv(pg,'精力','#just')=='4→8','drag end handle',rv(pg,'精力','#just'))
    drag(pg,'精力',4,2,'#just'); ok(rv(pg,'精力','#just')=='2→8','drag start handle',rv(pg,'精力','#just'))
    drag(pg,'精力',5,7,'#just'); ok(rv(pg,'精力','#just')=='5→7','drag from elsewhere draws a new span',rv(pg,'精力','#just'))
    # tap = one level, no change
    x,y=xy(pg,'精力',9,'#just'); pg.mouse.click(x,y); ok(rv(pg,'精力','#just')=='5→9','tap moves the end',rv(pg,'精力','#just'))
    drag(pg,'精力',9,5,'#just'); ok(rv(pg,'精力','#just')=='5' and 'moved' not in slider(pg,'精力','#just').get_attribute('class'),'end back on the start: one number, no span',rv(pg,'精力','#just'))
    # clear, keyboard
    pg.locator('#just .rate:has(.sl[aria-label="精力"]) .rv').click(); ok(rv(pg,'精力','#just')=='空','number clears')
    slider(pg,'精力','#just').focus()
    pg.keyboard.press('ArrowLeft'); ok(rv(pg,'精力','#just')=='5','(3.7) arrows start from the middle',rv(pg,'精力','#just'))
    for k in ['Shift+ArrowLeft']*4: pg.keyboard.press(k)
    ok(rv(pg,'精力','#just')=='1→5','shift arrows give it a start',rv(pg,'精力','#just'))
    pg.keyboard.press('Shift+ArrowRight'); pg.keyboard.press('Shift+ArrowRight'); ok(rv(pg,'精力','#just')=='3→5','shift arrows move start',rv(pg,'精力','#just'))
    for k in ['ArrowRight']*9: pg.keyboard.press(k)
    ok(rv(pg,'精力','#just')=='3→10','end clamps at 10',rv(pg,'精力','#just'))
    for k in ['ArrowLeft']*10: pg.keyboard.press(k)
    ok(rv(pg,'精力','#just')=='空','arrow down to zero clears',rv(pg,'精力','#just'))
    drag(pg,'精力',4,6,'#just')
    pg.click('#just .just-edit'); pg.wait_for_timeout(400); open_more(pg)
    ok(pg.input_value('#f-note')=='先记一笔','note carried into edit'); pg.fill('#f-note','第 7 讲'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    ok('en' not in entries(pg)[0] and pg.inner_text('#just-ok')=='保存','(3.7) a draft until 保存 is tapped',entries(pg)[0]); pg.click('#just-ok'); pg.wait_for_timeout(200)
    e=entries(pg); ok(len(e)==2 and e[0].get('en0')==4 and e[0].get('en')==6 and e[0].get('hp0')==9 and e[0].get('hp')==3 and e[0].get('n')=='第 7 讲','saved span',e)
    ok(raw(pg)['v']==4,'stored as v4')
    # the next item ends this one → just card again, leave empty
    pg.wait_for_timeout(1100); tile(pg,'驾照'); ok('实验室项目' in pg.locator('#just').inner_text(),'just card on the next switch')
    pg.wait_for_timeout(200); ok(rv(pg,'精力','#just')=='空' and rv(pg,'开心','#just')=='空' and pg.evaluate("document.querySelector('#just .sl b').style.left")=='50%','(3.7) nothing chosen yet: the knob waits in the middle, whatever the level before',[rv(pg,'精力','#just'),rv(pg,'开心','#just')])
    drag(pg,'精力',6,8,'#just'); ok(rv(pg,'精力','#just')=='6→8','drag from the carried level',rv(pg,'精力','#just'))
    drag(pg,'精力',8,3,'#just'); ok(rv(pg,'精力','#just')=='6→3','carried start: end can go down too',rv(pg,'精力','#just'))
    drag(pg,'精力',9,7,'#just'); ok(rv(pg,'精力','#just')=='9→7','carried start can be replaced: drag from anywhere',rv(pg,'精力','#just'))
    drag(pg,'精力',9,10,'#just'); ok(rv(pg,'精力','#just')=='10→7','start handle can be dragged',rv(pg,'精力','#just'))
    pg.locator('#just .rate:has(.sl[aria-label="精力"]) .rv').click(); pg.wait_for_timeout(150)
    e=entries(pg); ok(len(e)==3 and e[2]['e'] is None and 'en' not in e[1] and 'hp' not in e[1],'cleared stores nothing',e)
    pg.wait_for_timeout(1100); tile(pg,'支线探索'); pg.wait_for_timeout(200); ok(rv(pg,'精力','#just')=='空' and rv(pg,'开心','#just')=='空','(2.1) skipped stretch: carry from the last stretch that has levels',[rv(pg,'精力','#just'),rv(pg,'开心','#just')])
    e=entries(pg); ok(not [f for f in ('en','en0','hp','hp0') if f in e[2]],'(2.1) levels he has not chosen are not saved',e[2])
    ok(pg.evaluate("localStorage.getItem('tt.sync')") is None or json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['url']=='','no sync without an address')
    # review shows spans (newest on top)
    review(pg); t=pg.locator('.row.entry',has_text='专业课').first.inner_text()
    ok('精力 4→6' in t and '开心 9→3' in t,'log text',t)
    # edit sheet keeps the span and shows it
    pg.locator('.row.entry',has_text='专业课').first.click(); pg.wait_for_timeout(450); open_more(pg); ok(rv(pg,'精力')=='4→6' and rv(pg,'开心')=='9→3','edit sheet shows span')
    # end before start is refused, typed content stays
    st=pg.input_value('#f-start'); pg.fill('#f-end','2020-01-01T00:00'); pg.fill('#f-note','改过'); pg.click('#overlay .btn.primary')
    ok(pg.locator('#f-err').inner_text()!='' and pg.input_value('#f-note')=='改过','end before start refused')
    pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); pg.wait_for_timeout(200); pg.click('#f-discard'); pg.wait_for_timeout(350)
    # 1.45: tap the chosen point again = not chosen; only study shows 精力/开心; switching the item redraws
    pg.locator('.row.entry',has_text='专业课').first.click(); pg.wait_for_timeout(450); open_more(pg)
    x,y=xy(pg,'精力',6); pg.mouse.click(x,y); ok(rv(pg,'精力')=='4→6','tap on the end of a span keeps it',rv(pg,'精力'))
    drag(pg,'精力',6,4); ok(rv(pg,'精力')=='4','end back on start',rv(pg,'精力'))
    x,y=xy(pg,'精力',4); pg.wait_for_timeout(450); pg.mouse.click(x,y); ok(rv(pg,'精力')=='空','tap the chosen point again clears',rv(pg,'精力'))
    pg.locator('#overlay .rate:has(.sl[aria-label="开心"]) .rv').click(); ok(rv(pg,'开心')=='空','clear tap clears a span')
    x,y=xy(pg,'开心',3); pg.mouse.click(x,y); ok(rv(pg,'开心')=='3','tap sets',rv(pg,'开心')); pg.wait_for_timeout(450); pg.mouse.click(x,y); ok(rv(pg,'开心')=='空','happy tapped again later: cleared',rv(pg,'开心'))
    ok(pg.locator('#overlay .rate .rv em').count()==0,'no 清除 label on slider')
    x,y=xy(pg,'开心',7); pg.mouse.click(x,y); ok(rv(pg,'开心')=='7' and pg.locator('#overlay .rate .rv em').count()==0,'one tap sets, no 清除 text',rv(pg,'开心'))
    pg.locator('#overlay .rate:has(.sl[aria-label="开心"]) .rv').click(); ok(rv(pg,'开心')=='空','value tap clears')
    pg.fill('#f-note','改项目前'); pg.select_option('#f-item','theory'); pg.wait_for_timeout(150)
    ok(pg.locator('#overlay .sl').count()==2 and pg.input_value('#f-note')=='改项目前','study item: both rows, note kept')
    other=pg.evaluate("window.__tt&&0||[...document.querySelectorAll('#f-item option')].map(o=>o.value).find(v=>!['course','kif','theory','side','sleep'].includes(v))")
    pg.select_option('#f-item',other); pg.wait_for_timeout(150)
    ok(pg.locator('#overlay .sl').count()==0 and pg.input_value('#f-note')=='改项目前','non-study item: no 精力/开心',other)
    pg.select_option('#f-item','sleep'); pg.wait_for_timeout(150)
    ok(pg.locator('#overlay .sl').count()==1 and pg.locator('#overlay .rate .rh span').first.inner_text()=='起床精力','sleep: one 起床精力 row')
    pg.select_option('#f-item','kif'); pg.wait_for_timeout(150); pg.fill('#f-start','2026-12-01T10:00'); pg.fill('#f-end','2026-12-01T10:30'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    e=[o for o in entries(pg) if o.get('n')=='改项目前'][0]; ok(e['k']=='kif' and not any(k in e for k in ['en','en0','hp','hp0']),'cleared levels save as empty',e)
    ok(not pg._errs,'no errors (1)',pg._errs); ctx.close()

    # ---------- 2 touch drag through CDP ----------
    ctx,pg=fresh(br,has_touch=True,is_mobile=True); pg.goto(BASE)
    now=int(time.time()*1000)
    pg.evaluate("([n])=>localStorage.setItem('tt.v1',JSON.stringify({v:4,items:null,days:{'2026-12-04':{e:[{id:'a1',k:'course',s:n-7200000,e:n-3600000}],u:1}}}))",[now]); pg.goto(BASE)
    review(pg); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450); open_more(pg)
    cdp=ctx.new_cdp_session(pg)
    def tdrag(label,a,b):
        x,y=xy(pg,label,a); x2,_=xy(pg,label,b)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for i in range(1,7): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(x2-x)*i/6,'y':y}]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    slider(pg,'精力').scroll_into_view_if_needed()
    tdrag('精力',7,2); ok(rv(pg,'精力')=='7→2','touch drag 7→2',rv(pg,'精力'))
    tdrag('开心',1,10); ok(rv(pg,'开心')=='1→10','touch drag 1→10',rv(pg,'开心'))
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    e=entries(pg); ok(e[0].get('en0')==7 and e[0].get('en')==2 and e[0].get('hp0')==1 and e[0].get('hp')==10,'touch saved',e)
    ok(not pg._errs,'no errors (2)',pg._errs); ctx.close()

    # ---------- 3 migrations ----------
    base=int(time.mktime((2026,12,4,10,0,0,0,0,0))*1000)
    v3={'v':3,'items':[{'id':'course','name':'专业课','group':'学习','color':0},{'id':'x1','name':'自定','group':'自定','color':5}],'itemsU':123,'lastBackup':0,'ask':True,
        'days':{'2026-12-04':{'u':1,'e':[{'id':'a','k':'course','s':base,'e':base+3600000,'en':4,'hp':5,'n':'旧'},{'id':'b','k':'x1','s':base+3600000,'e':base+5400000,'en':1},{'id':'c','k':'x1','s':base+5700000,'e':base+7200000}]}}}
    ctx,pg=fresh(br); pg.clock.install(time=(base+3*3600000)/1000); seed(pg,v3)  # pinned: the record page opens on today
    e=entries(pg); ok(e[0]['en']==8 and e[0]['hp']==10 and 'en0' not in e[0] and e[1]['en']==2 and 'hp' not in e[1] and 'en' not in e[2],'v3 → doubled, end level only',e)
    ok(raw(pg)['v']==4,'v3 rewritten as v4'); ok(json.loads(pg.evaluate("localStorage.getItem('tt.v1.v3')"))['v']==3,'v3 original kept')
    ok(len(pg.evaluate('window.__tt.items()'))==2,'edited items kept')
    pg.goto(BASE); e2=entries(pg); ok(e2[0]['en']==8,'not doubled twice',e2)
    # 3.14: what was under 杂事 goes by its name, as strictly as a sentence written today; once, so a copy he goes back to stays as it was
    ITEMS=[{'id':i,'name':n,'group':g,'color':c} for i,n,g,c in (('course','专业课','学习',1),('side','支线探索','学习',2),('misc','杂事','杂事',19))]
    NAMES=['洗澡','采购','回邮件','没去超市','跟室友聊签证','打球然后洗澡',None]
    v313={'v':4,'items':ITEMS,'itemsU':5,'lastBackup':0,'ask':True,'days':{'2026-12-04':{'u':1,'e':[{'id':'p%d'%i,'k':'misc','s':base+i*600000,'e':base+i*600000+500000} for i in range(7)]}}}
    c14,p14=fresh(br); p14.clock.install(time=(base+3*3600000)/1000); p14.goto(BASE); p14.evaluate("m=>localStorage.setItem('tt.didname',JSON.stringify(m))",{'p%d'%i:{'n':n,'t':base} for i,n in enumerate(NAMES) if n}); seed(p14,v313)
    ks=lambda: [x['k'] for x in entries(p14)]
    ok(ks()==['wash','chore','side','misc','misc','misc','misc'],'3.14: by name, and only when it is plain',ks())
    p14.evaluate("localStorage.setItem('tt.v1',JSON.parse(localStorage.getItem('tt.v1.snap'))[0].raw)"); p14.goto(BASE); ok(ks()==['misc']*7 and any(x['id']=='wash' for x in p14.evaluate('window.__tt.items()')),'a copy from before stays as it was, the parts are there',ks()); c14.close()
    review(pg); t=pg.locator('.row.entry',has_text='专业课').first.inner_text(); ok('精力 8' in t and '精力 8→' not in t and '开心 10' in t,'old value shown as one number',t)
    pg.locator('.row.entry',has_text='专业课').first.click(); open_more(pg); ok(rv(pg,'精力')=='8','old value in sheet',rv(pg,'精力'))
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350); e=entries(pg); ok(e[0]['en']==8 and 'en0' not in e[0],'saving untouched keeps it',e)
    ok(not pg._errs,'no errors (3)',pg._errs); ctx.close()
    # earliest format: no version, old built-in ids
    v1={'items':[{'id':'ai','name':'AI','group':'AI','color':0}],'days':{'2026-12-03':{'e':[{'id':'q','k':'ai','s':base-86400000,'e':base-86400000+600000},{'id':'r','k':'rest','s':base-80000000,'e':base-79000000,'en':3}]}}}
    ctx,pg=fresh(br); seed(pg,v1); e=entries(pg)
    ok(len(e)==2 and e[0]['k']=='misc' and e[1]['k']=='fun' and e[1]['en']==6,'v1 migrated',e); ok(not pg._errs,'no errors (v1)',pg._errs); ctx.close()
    v2=dict(v3); v2['v']=2; ctx,pg=fresh(br); seed(pg,v2); e=entries(pg); ok(len(e)==3 and e[0]['en']==8,'v2 migrated',e); ctx.close()
    # corrupt
    ctx,pg=fresh(br); seed(pg,'{not json'); ok(pg.evaluate("localStorage.getItem('tt.v1.broken')")=='{not json' and len(entries(pg))==0,'corrupt kept aside')
    ok('没读出来' in pg.locator('#status').inner_text(),'corrupt status'); ok(not pg._errs,'no errors (corrupt)',pg._errs); ctx.close()

    # ---------- 4 export / import ----------
    v4={'v':4,'items':None,'days':{'2026-12-04':{'u':1,'e':[
        {'id':'a','k':'course','s':base,'e':base+5400000,'en0':7,'en':4,'hp0':5,'hp':6,'n':'含,逗号'},
        {'id':'b','k':'gym','s':base+5400000,'e':base+9000000,'en0':4,'en':8,'hp0':6,'hp':9},
        {'id':'c','k':'course','s':base+9000000,'e':base+10800000,'en0':8,'en':5,'hp0':9,'hp':9},
        {'id':'d','k':'life','s':base+10800000,'e':base+12600000,'en':6}]}}}
    ctx,pg=fresh(br,accept_downloads=True); seed(pg,v4)
    gosetup(pg); ok(pg.locator('#run-mode').count()==0 and '浏览器' in pg.locator('#version').inner_text(),'settings home version')
    godata(pg); ok('4 段' in pg.locator('#stored').inner_text(),'stored row',pg.locator('#stored').inner_text())
    ok(pg.locator('label.row',has_text='从备份恢复').count()==1 and pg.locator('#backup').count()==1,'settings data rows')
    pg.click('#stat-all-go'); pg.wait_for_timeout(120); openx(pg)
    with pg.expect_download() as d: pg.locator('#export .btn',has_text='CSV 文件').click()
    pg.wait_for_timeout(300); godata(pg)
    csv=open(d.value.path(),encoding='utf-8').read().splitlines()
    ok(csv[0]=='date,start,end,minutes,item,group,energy_from,energy_to,energy_change,happy_from,happy_to,happy_change,note,running','csv header',csv[0])
    ok(csv[1].endswith('专业课,学习,7,4,-3,5,6,1,"含,逗号",') and csv[4].endswith('做饭吃饭,做饭吃饭,,6,,,,,,'),'csv rows',csv[1:])
    with pg.expect_download() as d: pg.click('#backup')
    jpath=os.path.join(TMP,'backup.json'); d.value.save_as(jpath); j=json.load(open(jpath,encoding='utf-8')); ok(j['v']==4 and j['entries'][0]['en0']==7,'json export v4'); pg.wait_for_timeout(200); ok(pg.locator('#last-backup').inner_text()=='今天','backup row shows when')
    ctx.close()
    ctx,pg=fresh(br); pg.goto(BASE); godata(pg); pg.set_input_files('#import-file',jpath); pg.locator('.btn.primary',has_text='合并导入').click()
    e=entries(pg); ok(len(e)==4 and e[0]['en0']==7 and e[0]['en']==4 and e[3]['en']==6,'v4 import not rescaled',e)
    old={'exportedAt':'x','items':None,'entries':[{'id':'o1','k':'fun','s':base-9000000,'e':base-8000000,'en':5,'hp':2}]}
    oldp=os.path.join(TMP,'old.json'); open(oldp,'w').write(json.dumps(old)); pg.set_input_files('#import-file',oldp); pg.locator('.btn.primary',has_text='合并导入').click()
    e=entries(pg); o=[x for x in e if x['id']=='o1'][0]; ok(o['en']==10 and o['hp']==4 and 'en0' not in o,'old export doubled on import',o)
    ok(not pg._errs,'no errors (4)',pg._errs); ctx.close()

    # ---------- 5 stats: effects, range, text, files ----------
    ctx,pg=fresh(br,accept_downloads=True); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    review(pg)
    al=pg.locator('#alloc .stat').first.inner_text(); ok('学习' in al and '2:00' in al and '专业课 2:00' in al,'time by category, items inside',al)
    ok(pg.locator('.timeline .ribbon.big').count()==1 and pg.locator('.ticks span').count()==7,'day timeline with hour marks')
    pg.locator('.seg button',has_text='周').first.click(); pg.wait_for_timeout(100)
    ok(pg.locator('.chart .col').count()==5 and '日均' in pg.locator('#alloc').inner_text(),'week: a column per day so far, daily averages',pg.locator('.chart .col').count())
    pg.locator('.chart .col').nth(4).click(); pg.wait_for_timeout(100)
    ok('12 月 4 日' in pg.locator('.nav strong').inner_text() and pg.locator('.seg button[aria-pressed=true]').first.inner_text()=='日','tapping a day opens it')
    fx=pg.locator('#effects').inner_text(); ok('专业课' in fx and '精力 −3.0' in fx and '开心 +0.5' in fx and '运动' in fx and '精力 +4.0' in fx and '做饭' not in fx,'effects card',fx)
    pg.wait_for_timeout(50)
    pg.evaluate("navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}")
    openx(pg); pg.locator('#export .btn',has_text='复制文字').click(); pg.wait_for_timeout(300); txt=pg.evaluate('window.__copied')
    ok('各项的平均变化' in txt and '学习/专业课 精力 −3.0，开心 +0.5（2 段）' in txt and '精力 7→4，开心 5→6，备注：含,逗号' in txt and '精力 6' in txt,'full text',txt)
    openx(pg); ok('4 段' in pg.locator('#text-size').inner_text() and pg.locator('#export .sub').inner_text()=='12 月 4 日 周五','size line',pg.locator('#text-size').inner_text())
    pg.locator('#export .seg button',has_text='每天一行').click(); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); pg.wait_for_timeout(300); pg.evaluate("navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}")
    openx(pg); pg.locator('#export .btn',has_text='复制文字').click(); pg.wait_for_timeout(300); b=pg.evaluate('window.__copied')
    ok('2026/12/4，3:30，学习/专业课 2:00，运动 1:00，做饭吃饭 0:30；精力 −0.7，开心 +1.3' in b and '7→4' not in b,'brief text',b)
    openx(pg)
    with pg.expect_download() as d: pg.locator('#export .btn',has_text='文本文件').click()
    pg.wait_for_timeout(300)
    ok(d.value.suggested_filename=='time-log-2026-12-04_2026-12-04.txt' and open(d.value.path(),encoding='utf-8').read()==b,'txt file',d.value.suggested_filename)
    # range mode (via 设置 → 数据和其他 → 按自选日期统计)
    godata(pg); pg.click('#stat-range-go'); pg.wait_for_timeout(120)
    ins=pg.locator('#range input'); ok(ins.nth(0).input_value()=='2026-11-28' and ins.nth(1).input_value()=='2026-12-04','range default last 7 days',[ins.nth(0).input_value(),ins.nth(1).input_value()])
    ins.nth(0).fill('2026-12-05'); pg.wait_for_timeout(100); ins=pg.locator('#range input')
    ok(ins.nth(0).input_value()=='2026-12-04' and ins.nth(1).input_value()=='2026-12-04','start clamps to today / order kept',[ins.nth(0).input_value(),ins.nth(1).input_value()])
    ins.nth(0).fill('2026-12-01'); pg.wait_for_timeout(100)
    openx(pg)
    with pg.expect_download() as d: pg.locator('#export .btn',has_text='CSV 文件').click()
    pg.wait_for_timeout(300)
    c=open(d.value.path(),encoding='utf-8').read().splitlines(); ok(d.value.suggested_filename=='time-log-2026-12-01_2026-12-04.csv' and len(c)==5,'range csv',[d.value.suggested_filename,len(c)])
    ok(pg.locator('.dayrow').count()==4,'daily rows in range',pg.locator('.dayrow').count())
    ins=pg.locator('#range input'); ins.nth(1).fill('2026-12-03'); pg.wait_for_timeout(100)
    ok(pg.locator('#export-open').count()==0 and '还没有记录' in pg.locator('main .note').first.inner_text(),'empty range has nothing to export')
    # date picker on day mode (shared between log and stats)
    pg.locator('.seg button',has_text='日').first.click(); pg.locator('.when input').fill('2026-12-02'); pg.wait_for_timeout(100)
    ok('12 月 2 日' in pg.locator('.nav strong').inner_text(),'review date pick',pg.locator('.nav strong').inner_text())
    pg.locator('.when input').fill('2026-11-20'); pg.wait_for_timeout(100)
    ok('11 月 20 日' in pg.locator('.nav strong').inner_text(),'review date pick 2')
    ok(not pg._errs,'no errors (5)',pg._errs); ctx.close()

    # ---------- 6 carve: a stretch cut in two keeps the change once ----------
    ctx,pg=fresh(br); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    review(pg); ok(pg.locator('main .btn:not(.gear)').count()==0,'review day page has no extra buttons'); pg.locator('.row.gap').first.click(); pg.wait_for_timeout(450)
    def lt(ms): return time.strftime('%Y-%m-%dT%H:%M',time.localtime(ms/1000))
    pg.select_option('#f-item',index=1); pg.fill('#f-start',lt(base+1800000)); pg.fill('#f-end',lt(base+3600000)); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    ok(pg.locator('#f-err').inner_text().startswith('还没保存。会改短'),'1.46: warning shown before a save cuts another stretch',pg.locator('#f-err').inner_text())
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(200); ok(pg.locator('#f-err').count()==1 and pg.locator('#f-force').is_visible(),'(2.1) 保存 again does not go through')
    pg.click('#f-force'); pg.wait_for_timeout(350)
    e=entries(pg); cs=[x for x in e if x['id']=='a' or x.get('en0')==7]
    ok(len(cs)==2 and 'en' not in cs[0] and cs[1].get('en0')==7 and cs[1].get('en')==4,'split keeps change on later part',cs)
    ctx.close()

    # ---------- 7 storage full: spare copies give way ----------
    ctx,pg=fresh(br); seed(pg,v3); pg.goto(BASE)
    ok(pg.evaluate("localStorage.getItem('tt.v1.snap')") is not None,'snapshot exists')
    pg.evaluate("""()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='tt.v1'&&(this.getItem('tt.v1.snap')!=null||this.getItem('tt.v1.v3')!=null))throw new Error('quota');return o.call(this,k,v);};}""")
    tile(pg,'专业课'); pg.wait_for_timeout(100)
    ok(pg.evaluate("localStorage.getItem('tt.v1.snap')") is None and pg.evaluate("localStorage.getItem('tt.v1.v3')") is None and len(raw(pg)['days'])>=1 and pg.locator('#status').inner_text()=='','frees spare copies and saves',pg.locator('#status').inner_text())
    ok(any(x['e'] is None for x in sum([d['e'] for d in raw(pg)['days'].values()],[])),'running entry stored after retry')
    pg.evaluate("()=>{Storage.prototype.setItem=function(){throw new Error('quota')}}"); tile(pg,'自定'); pg.wait_for_timeout(100)
    ok('没存上' in pg.locator('#status').inner_text(),'warns when it truly cannot save'); ctx.close()

    # ---------- 8 two tabs ----------
    ctx,pg=fresh(br); pg.goto(BASE); pg2=ctx.new_page(); pg2.goto(BASE)
    tile(pg,'驾照'); pg2.wait_for_timeout(300); ok(pg2.locator('.hero .name').inner_text()=='驾照','second tab follows')
    pg2.wait_for_timeout(1100); tile(pg2,'娱乐'); pg2.wait_for_timeout(500)
    ok(len(entries(pg))==2 and pg.locator('.hero .name').inner_text()=='娱乐','first tab follows back',entries(pg)); ctx.close()

    # ---------- 9 small screen, dark, long history ----------
    big={'v':4,'items':None,'days':{}}; t0=base-400*86400000; ks=['course','kif','theory','side','sleep','gym','life','misc','fun']
    n=0
    for d in range(400):
        day=time.strftime('%Y-%m-%d',time.localtime((t0+d*86400000-5*3600000)/1000)); lst=[]
        for i in range(14):
            s=t0+d*86400000+i*5400000; lst.append({'id':'e%d'%n,'k':ks[n%9],'s':s,'e':s+5400000,'en0':1+n%10,'en':1+(n*7)%10,'hp0':1+(n*3)%10,'hp':1+(n*5)%10,'n':'备注备注备注'}); n+=1
        big['days'].setdefault(day,{'u':1,'e':[]})['e']+=lst
    ctx=br.new_context(viewport={'width':320,'height':568},device_scale_factor=2,locale='zh-CN',timezone_id='Europe/London',service_workers='block',color_scheme='dark'); ctx.add_init_script(NOPROBE); ctx.add_init_script("try{localStorage.setItem('tt.wakeask','off')}catch(e){}"); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.clock.install(time=(base+13000000)/1000); seed(pg,big)
    t=time.time(); pg.goto(BASE); load=time.time()-t
    ok(len(entries(pg))==5600,'5600 entries load',len(entries(pg)))
    def overflow(): return pg.evaluate("()=>{const m=document.getElementById('main');return [m.scrollWidth-m.clientWidth,document.documentElement.scrollWidth-innerWidth]}")
    for name,fn in [('now',lambda:gonow(pg)),('review',lambda:goreview(pg)),('setup',lambda:gosetup(pg)),('items',lambda:goitems(pg)),('data',lambda:godata(pg))]:
        fn(); pg.wait_for_timeout(120); ok(overflow()==[0,0],'no sideways overflow 320 '+name,overflow())
    goreview(pg)
    for m in ['周','月']:
        pg.locator('.seg button',has_text=m).first.click(); pg.wait_for_timeout(80); ok(overflow()==[0,0],'no overflow stats '+m,overflow())
    godata(pg); pg.click('#stat-range-go'); pg.wait_for_timeout(80); ok(overflow()==[0,0],'no overflow stats 自选',overflow())
    godata(pg); t=time.time(); pg.click('#stat-all-go'); pg.wait_for_timeout(50); allr=time.time()-t; ok(overflow()==[0,0],'no overflow stats 全部',overflow())
    openx(pg); sz=pg.locator('#text-size').inner_text(); ok('5,600 段' in sz,'all: size',sz)
    ok(pg.locator('#export .seg button[aria-pressed="true"]').inner_text()=='每天一行','long range starts brief'); ok(overflow()==[0,0],'no overflow with export sheet',overflow())
    pg.evaluate("navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}"); pg.locator('#export .btn',has_text='复制文字').click(); pg.wait_for_timeout(300); brief=pg.evaluate('window.__copied')
    openx(pg); pg.locator('#export .seg button',has_text='每一段').click(); pg.wait_for_timeout(80); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); pg.wait_for_timeout(300); pg.evaluate("navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}"); openx(pg); pg.locator('#export .btn',has_text='复制文字').click(); pg.wait_for_timeout(300); full=pg.evaluate('window.__copied')
    print('load %.2fs, all-range render %.2fs, stored chars %d, brief %d chars / %d lines, full %d chars / %d lines'%(load,allr,len(pg.evaluate("localStorage.getItem('tt.v1')")),len(brief),brief.count(chr(10))+1,len(full),full.count(chr(10))+1))
    pg.locator('.seg button',has_text='日').first.click(); pg.click('.nav .round[aria-label="往前"]'); pg.wait_for_timeout(200)
    g=pg.evaluate("(()=>{const m=document.getElementById('main'),l=document.getElementById('day-list');return [l.getBoundingClientRect().height,l.scrollHeight,m.scrollHeight>m.clientHeight]})()")
    ok(abs(g[0]-g[1])<1 and g[2],'log list keeps its full height and the page scrolls',g)
    pg.evaluate("document.getElementById('main').scrollTop=1e6"); pg.wait_for_timeout(150)
    lb=pg.locator('.cover').last.bounding_box(); ok(lb['y']+lb['height']<=568-54,'bottom of review reachable above the tab bar',lb)
    pg.evaluate("document.getElementById('main').scrollTop=0")
    pg.locator('.row.entry').first.click(); pg.wait_for_timeout(400); ok(overflow()==[0,0],'no overflow with sheet')
    sb=pg.locator('#overlay .sheet').bounding_box(); ok(sb['width']<=320,'sheet fits'); open_more(pg); pg.select_option('#f-item','course'); pg.wait_for_timeout(150); slider(pg,'精力').scroll_into_view_if_needed(); pg.locator('#overlay .rate:has(.sl[aria-label="精力"]) .rv').click(); drag(pg,'精力',1,10); sl=pg.evaluate("document.querySelector('#f-item').selectedOptions[0].textContent").find('睡')>=0; ok(rv(pg,'精力')==('10' if sl else '1→10'),'320 drag full width (one number on 睡觉 since 1.44)',rv(pg,'精力'))
    ok(not errs,'no errors (9)',errs); ctx.close()
    # ---------- 10 sync: queue, send whole days, clear on success, keep on failure ----------
    ctx,pg=fresh(br); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    sent=[]; mode={'ok':True}
    def relay(route):
        b=json.loads(route.request.post_data)
        if 'plan' in b: return route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"ok":true}')  # a relay without a plan; the plan request is not part of the day queue
        sent.append(b)
        if mode['ok']: route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'ok':True}))
        else: route.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'ok':False,'error':'no notion token'}))
    pg.route('https://relay.test/**',relay)
    pg.wait_for_timeout(2500); ok(len(sent)==0,'nothing sent without an address')
    godata(pg); ok(pg.locator('#sync-state').inner_text()=='关闭','sync off by default')
    pg.click('#sync-row'); pg.wait_for_timeout(450); pg.fill('#sync-url','http://x'); pg.click('#sync .btn.primary'); ok('https' in pg.locator('#sync-err').inner_text(),'non-https refused')
    pg.fill('#sync-url','https://relay.test/exec?k=abc'); pg.click('#sync .btn.primary'); pg.wait_for_timeout(1500)
    ok(len(sent)==1 and list(sent[0]['days'].keys())==['2026-12-04'] and len(sent[0]['days']['2026-12-04'])==4,'whole day sent once',sent)
    r0=sent[0]['days']['2026-12-04'][0] if sent else {}
    ok(r0.get('item')=='专业课' and r0.get('group')=='学习' and r0.get('en0')==7 and r0.get('en')==4 and r0.get('min')==90 and r0.get('start','').endswith('+00:00') and r0.get('note')=='含,逗号','row content',r0)
    ok(pg.locator('#sync-state').inner_text().startswith('已同步'),'state after success',pg.locator('#sync-state').inner_text())
    ok(json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['pending']=={},'queue empty after success')
    mode['ok']=False; gonow(pg); tile(pg,'娱乐'); pg.wait_for_timeout(3600)
    ok(len(sent)==2 and len(sent[1]['days']['2026-12-04'])==5,'a change sends the day again',len(sent))
    st=json.loads(pg.evaluate("localStorage.getItem('tt.sync')")); ok('2026-12-04' in st['pending'] and st['err']=='no notion token','failure keeps the day queued',st)
    gosetup(pg); ok('no notion token' in pg.locator('#data-sync-state').inner_text(),'settings home shows error text directly',pg.locator('#data-sync-state').inner_text())
    godata(pg); ok(pg.locator('#sync-state').inner_text()=='没连上','state after failure')
    mode['ok']=True; pg.click('#sync-row'); pg.wait_for_timeout(450); pg.locator('#sync .btn',has_text='立即同步').click(); pg.wait_for_timeout(1500)
    ok(len(sent)==3 and json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['pending']=={},'retry clears the queue',len(sent))
    pg.click('#sync-row'); pg.wait_for_timeout(450); pg.fill('#sync-url',''); pg.click('#sync .btn.primary'); pg.wait_for_timeout(600)
    ok(pg.locator('#sync-state').inner_text()=='关闭','turned off'); gonow(pg); tile(pg,'杂事'); pg.wait_for_timeout(3600); ok(len(sent)==3,'nothing sent once off')
    ok(not pg._errs,'no errors (10)',pg._errs); ctx.close()
    # ---------- 11 feel: the knob follows the finger, settles on a level, sheets pull down to close ----------
    ctx,pg=fresh(br,has_touch=True,is_mobile=True); pg.goto(BASE)
    tile(pg,'专业课'); pg.wait_for_timeout(1100); tile(pg,'运动'); pg.wait_for_timeout(200)
    b=slider(pg,'精力','#just').bounding_box(); y=b['y']+b['height']/2; X=lambda v:b['x']+b['width']*(v-1)/9
    pg.mouse.move(X(3),y); pg.mouse.down(); pg.mouse.move(X(5.4),y,steps=4)
    left=pg.evaluate("parseFloat(document.querySelector('#just .sl[aria-label=\"精力\"] b').style.left)")
    pg.wait_for_timeout(50)
    left=pg.evaluate("parseFloat(document.querySelector('#just .sl[aria-label=\"精力\"] b').style.left)")
    ok(abs(left-(4.4/9*100))<1.5,'knob follows the finger between levels',left)
    ok(rv(pg,'精力','#just')=='3→5','label shows the nearest level while dragging',rv(pg,'精力','#just'))
    pg.mouse.up(); pg.wait_for_timeout(50)
    left=pg.evaluate("parseFloat(document.querySelector('#just .sl[aria-label=\"精力\"] b').style.left)")
    ok(abs(left-(4/9*100))<0.01,'knob settles on the level on release',left)
    h=pg.evaluate("(()=>{const l=document.querySelector('.hapt');return l?[l.querySelector('input').hasAttribute('switch'),document.activeElement&&document.activeElement.closest&&!!document.activeElement.closest('.hapt')]:null})()")
    ok(h==[True,False],'haptic switch present and never keeps focus',h)
    pg.click('#just .just-edit'); pg.wait_for_timeout(450); open_more(pg); pg.fill('#f-note','未保存')
    g=pg.locator('#overlay .sheet .grab').bounding_box(); gx,gy=g['x']+g['width']/2,g['y']+2
    pg.mouse.move(gx,gy); pg.mouse.down()
    for k in range(1,7): pg.mouse.move(gx,gy+k*10); pg.wait_for_timeout(60)
    pg.wait_for_timeout(200); pg.mouse.up(); pg.wait_for_timeout(500)
    ok(pg.locator('#overlay .sheet').count()==1,'a short slow pull springs back')
    pg.mouse.move(gx,gy); pg.mouse.down(); pg.mouse.move(gx,gy+200,steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
    ok(pg.locator('#overlay .sheet').count()==1 and pg.locator('#f-discard').is_visible() and pg.locator('#f-discard').inner_text()=='放弃更改','a long pull with changes springs back and asks')
    pg.click('#f-discard'); pg.wait_for_timeout(500)
    ok(pg.locator('#overlay .sheet').count()==0 and 'n' not in entries(pg)[0],'放弃更改 closes it without saving',entries(pg))
    pg.click('#just .just-edit'); pg.wait_for_timeout(450)
    g=pg.locator('#overlay .sheet .grab').bounding_box(); gx,gy=g['x']+g['width']/2,g['y']+2
    pg.mouse.move(gx,gy); pg.mouse.down(); pg.mouse.move(gx,gy+200,steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
    ok(pg.locator('#overlay .sheet').count()==0,'a long pull with no changes closes at once')
    ok(abs(pg.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)")-17)<0.01,'root text size is the 17 px body size')
    ok(not pg._errs,'no errors (11)',pg._errs); ctx.close()
    # ---------- 12 settings: items in sheets, delete, snapshots, backup carries the sync address ----------
    ctx,pg=fresh(br,accept_downloads=True); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    goitems(pg)
    ok(pg.locator('#items .row.item').count()==11 and pg.locator('main input').count()==0,'items listed as rows, no inline fields',pg.locator('main input').count())
    pg.locator('#items .row.item',has_text='驾照').click(); pg.wait_for_timeout(450)
    pg.fill('#item-name','驾照理论'); ok(pg.locator('#item .swatches button').count()==4,'(1.37) a 学习 item is offered only the blue shades',pg.locator('#item .swatches button').count())
    pg.locator('#item .swatches button').nth(0).click(); pg.click('#item .btn.primary'); pg.wait_for_timeout(450)
    it=[x for x in pg.evaluate('window.__tt.items()') if x['id']=='theory'][0]; ok(it['name']=='驾照理论' and it['color']==1 and it['group']=='学习','edit item saved',it)
    pg.click('#item-add'); pg.wait_for_timeout(450); pg.click('#item .btn.primary'); ok('名字' in pg.locator('#item-err').inner_text(),'empty name refused')
    pg.fill('#item-name','阅读'); pg.click('#item .btn.primary'); pg.wait_for_timeout(450)
    ok(pg.locator('#items .row.item',has_text='阅读').count()==1,'new item added')
    pg.locator('#items .row.item',has_text='阅读').click(); pg.wait_for_timeout(450); pg.click('#item-del'); ok('确认删除' in pg.locator('#item-del').inner_text(),'delete asks once')
    pg.click('#item-del'); pg.wait_for_timeout(450); ok(not any(x['name']=='阅读' for x in pg.evaluate('window.__tt.items()')),'unused item removed')
    pg.locator('#items .row.item',has_text='专业课').click(); pg.wait_for_timeout(450); pg.click('#item-del'); ok('已有记录保留' in pg.locator('#item-del').inner_text(),'used item: records kept')
    pg.click('#item-del'); pg.wait_for_timeout(450)
    c=[x for x in pg.evaluate('window.__tt.items()') if x['id']=='course'][0]; ok(c.get('gone') and pg.locator('#items .row.item',has_text='专业课').count()==0,'used item hidden away, kept for its records',c)
    goreview(pg); ok('专业课' in pg.locator('.row.entry',has_text='专业课').first.inner_text(),'old records keep the name')
    gonow(pg); ok(pg.locator('.tile',has_text='专业课').count()==0,'deleted item off the timer page')
    goitems(pg)
    pg.locator('#items .row.item',has_text='娱乐').click(); pg.wait_for_timeout(450); pg.click('#item-show'); pg.click('#item .btn.primary'); pg.wait_for_timeout(450)
    ok('已隐藏' in pg.locator('#items .row.item',has_text='娱乐').inner_text(),'hidden shown in list')
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    pg.route('https://relay.test/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"ok":true}'))
    godata(pg)
    with pg.expect_download() as d: pg.click('#backup')
    bp=os.path.join(TMP,'b2.json'); d.value.save_as(bp); bj=json.load(open(bp,encoding='utf-8')); ok(bj.get('sync')=='https://relay.test/x?k=1','backup carries the sync address')
    ctx.close()
    ctx,pg=fresh(br); pg.route('https://relay.test/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"ok":true}'))
    pg.goto(BASE); godata(pg); pg.set_input_files('#import-file',bp); pg.locator('.btn.primary',has_text='合并导入').click(); pg.wait_for_timeout(400)
    ok(json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['url']=='https://relay.test/x?k=1' and pg.locator('#sync-state').inner_text()!='关闭','restoring a backup turns sync back on',pg.locator('#sync-state').inner_text())
    ok(any(x.get('gone') for x in pg.evaluate('window.__tt.items()')),'deleted flag survives a backup')
    pg.goto(BASE); godata(pg)
    if pg.locator('#snap-row').count():
        pg.click('#snap-row'); pg.wait_for_timeout(450); ok(pg.locator('#snaps .row').count()>=1,'snapshots open in a sheet')
        pg.locator('#snaps .row').first.click(); ok('再点一次' in pg.locator('#snaps .row').first.inner_text(),'snapshot asks once')
    ok(not pg._errs,'no errors (12)',pg._errs); ctx.close()
    # ---------- 13 undo: a deleted stretch comes back; selected tile and ribbon are readable ----------
    ctx,pg=fresh(br); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    n0=len(entries(pg)); review(pg); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    pg.locator('#overlay .btn.danger').click(); pg.wait_for_timeout(450)
    ok(len(entries(pg))==n0-1 and pg.locator('#toast button').inner_text()=='撤销','delete is immediate and offers undo')
    pg.click('#toast button'); pg.wait_for_timeout(300)
    ok(len(entries(pg))==n0,'undo brings the stretch back',len(entries(pg)))
    pg.click('.tabs button:nth-child(1)')
    ok('：' in (pg.locator('.ribbon').first.get_attribute('aria-label') or ''),'ribbon has a spoken summary',pg.locator('.ribbon').first.get_attribute('aria-label'))
    ok(not pg._errs,'no errors (13)',pg._errs); ctx.close()
    # ---------- 14 colours: one family per kind (1.37: 睡觉 grey, 学习 blue, 运动 red, 做饭吃饭 green, 娱乐 orange, 杂事 black); no two items share one ----------
    ctx,pg=fresh(br); its=[{'id':'course','name':'专业课','group':'学习','color':1},{'id':'kif','name':'实验室项目','group':'学习','color':9},{'id':'misc','name':'杂事','group':'杂事','color':9},
      {'id':'sleep','name':'睡觉','group':'睡觉','color':11},{'id':'life','name':'做饭吃饭','group':'做饭吃饭','color':3},{'id':'gym','name':'运动','group':'运动','color':4},{'id':'x','name':'自定','group':'自定','color':12}]
    seed(pg,{'v':4,'items':its,'itemsU':5,'days':{}})
    m={x['id']:x['color'] for x in pg.evaluate('window.__tt.items()')}
    ok(len(set(m.values()))==len(m),'no two items share a colour',m)
    ok(m['kif'] in (13,17,2) and m['misc']==19 and m['sleep']==11 and m['gym']==7 and m['life']==3 and m['course']==1 and m['x']==12,'(1.37) every item wears its kind\'s family; others untouched',m)
    ok(json.loads(pg.evaluate("localStorage.getItem('tt.v1')"))['items'][1]['color']==m['kif'],'the fix is saved')
    goitems(pg); pg.locator('#items .row.item',has_text='专业课').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#item .swatches button.used').count()==1,'the other blue in use is marked',pg.locator('#item .swatches button.used').count())
    k=[13,17,2].index(m['kif']); order=sorted([1,13,17,2]); pg.locator('#item .swatches button').nth(order.index(m['kif'])).click(); ok('对调' in pg.locator('#item-color').inner_text(),'says it will swap')
    pg.click('#item .btn.primary'); pg.wait_for_timeout(450)
    m2={x['id']:x['color'] for x in pg.evaluate('window.__tt.items()')}
    ok(m2['course']==m['kif'] and m2['kif']==1,'picking a taken shade swaps the two',m2)
    ok(not pg._errs,'no errors (14)',pg._errs); ctx.close()
    # ---------- 15 overnight: (2.1) a night's sleep is one piece on the day he wakes up; it is set by two clock times ----------
    ctx,pg=fresh(br); n0=int(time.mktime((2026,12,5,11,47,0,0,0,0))*1000); pg.clock.install(time=n0/1000)
    s0=int(time.mktime((2026,12,5,2,34,0,0,0,0))*1000); e0=int(time.mktime((2026,12,5,9,40,0,0,0,0))*1000)
    seed(pg,{'v':4,'items':None,'days':{'2026-12-04':{'u':1,'e':[{'id':'z','k':'sleep','s':s0,'e':e0}]}}})
    review(pg); pg.wait_for_timeout(300)
    row=pg.locator('.row.entry',has_text='睡觉').first.inner_text()
    ok('接前一天' not in row and '02:34' in row and '09:40' in row and '7:06' in row,'(2.1) the night is whole on the day he wakes up',row)
    pg.locator('.nav .round').first.click(); pg.wait_for_timeout(300)
    ok(pg.locator('.row.entry',has_text='睡觉').count()==0,'(2.1) and not listed a second time on the day before')
    pg.locator('.nav .round').last.click(); pg.wait_for_timeout(300)
    pg.locator('.row.entry',has_text='睡觉').first.click(); pg.wait_for_timeout(450)
    pg.fill('#f-end','09:55'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(450)
    ok(entries(pg)[0]['e']==e0+15*60000,'end moved past 05:00 is saved',entries(pg))
    ok('09:55' in pg.locator('.row.entry',has_text='睡觉').first.inner_text(),'and shown')
    # 1.33: saving joins two touching stretches of the same item into one
    s1=int(time.mktime((2026,12,5,9,55,0,0,0,0))*1000); e1=int(time.mktime((2026,12,5,11,0,0,0,0,0))*1000)
    seed(pg,{'v':4,'items':None,'days':{'2026-12-04':{'u':1,'e':[{'id':'z','k':'sleep','s':s0,'e':e0+15*60000}]},'2026-12-05':{'u':1,'e':[{'id':'y','k':'sleep','s':s1,'e':e1}]}}})
    pg.reload(); pg.wait_for_timeout(400); review(pg); pg.wait_for_timeout(300)
    pg.locator('.row.entry',has_text='睡觉').first.click(); pg.wait_for_timeout(450)
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(450)
    es=entries(pg); ok(len(es)==1 and es[0]['s']==s0 and es[0]['e']==e1,'two touching 睡觉 become one on save',es)
    ok(not pg._errs,'no errors (15)',pg._errs); ctx.close()
    # ---------- 16 (2.0) the front page with a plan. The clock is fixed: Wednesday 2026-11-18, made-up records ----------
    import datetime
    HDR={'Access-Control-Allow-Origin':'*'}
    def T(h,m=0): return int(time.mktime((2026,11,18,0,0,0,0,0,0))+h*3600+m*60)*1000
    def I(ms): return datetime.datetime.fromtimestamp(ms/1000,datetime.timezone.utc).isoformat()
    def row(i,n,a,b,done=False,skip=False,plan=''): return {'id':str(i)*32,'name':n,'plan':plan,'start':I(T(0,round(a*60))),'end':I(T(0,round(b*60))),'done':done,'skip':skip}
    class Relay:
        """a stand-in for the relay: mode ok / down (no answer) / no (refuses to move) / hold (answers wait) / old (knows no plan)"""
        def __init__(s,rows): s.rows=rows; s.before=None; s.log=[]; s.days={}; s.mode='ok'; s.held=[]
        def ops(s,op): return [q for q in s.log if q['op']==op]
        def __call__(s,route):
            b=json.loads(route.request.post_data or '{}'); q=b.get('plan')
            if s.mode=='down': return route.abort()
            if not q or s.mode=='old': s.days.update(b.get('days',{})); return s.ans(route,{'ok':True})
            if q.get('knock')=='at': s.at=q['at']
            if q.get('acc') or q.get('knock'): return s.ans(route,{'ok':False,'why':'empty'})  # 3.5: a relay before no. 31
            if q.get('whoop')=='work' and hasattr(s,'work'): return s.ans(route,s.work)
            if q.get('whoop'): s.asked=getattr(s,'asked',0)+1; return s.ans(route,getattr(s,'sleep',None) or {'ok':False,'why':'empty'})
            s.log.append(q)
            if s.mode=='hold' and q['op'] in ('shift','pull'): return s.held.append((route,q))
            s.do(route,q)
        def ans(s,route,o): route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps(o))
        def do(s,route,q):
            op=q['op']
            if op=='list': return s.ans(route,{'ok':True,'rows':s.rows})
            if op=='set':
                for r in s.rows:
                    if r['id']==q['id']: r['done'],r['skip']=q['done'],q['skip']
                return s.ans(route,{'ok':True})
            if s.mode=='no': return s.ans(route,{'ok':False,'why':'busy'})
            if op=='undo':
                s.rows=s.before or s.rows; return s.ans(route,{'ok':True,'rows':s.rows})
            s.before=json.loads(json.dumps(s.rows))
            if op=='ai': return s.ans(route,{'ok':False,'why':'empty'})
            i=[r['id'] for r in s.rows].index(q['id']); ms=lambda x:int(datetime.datetime.fromisoformat(x).timestamp()*1000)
            if op=='shift': d=q['end']-ms(s.rows[i]['end']); s.rows[i]['end']=I(q['end']); s.rows[i]['done']=q['done']; i+=1
            else: d=q['start']-ms(s.rows[i]['start'])
            n=0
            for r in s.rows[i:]:
                if r['name'] in ('上床',) or r['done'] or r['skip']: continue
                r['start'],r['end']=I(ms(r['start'])+d),I(ms(r['end'])+d); n+=1
            s.ans(route,{'ok':True,'moved':n,'undo':True,'rows':s.rows})
    def rec(l): return [{'id':f'x{i}','k':k,'s':T(0,round(a*60)),'e':None if b is None else T(0,round(b*60))} for i,(k,a,b) in enumerate(l)]
    def at(h,rows,ents,size=(390,844),pre=None,init=None,mode='ok',tank=False,ask=False,scheme=None):
        ctx=br.new_context(viewport={'width':size[0],'height':size[1]},locale='zh-CN',timezone_id='Europe/London',service_workers='block',color_scheme=scheme)
        ctx.add_init_script('window.__ask=1' if ask else YES); ctx.add_init_script(NOPROBE); ctx.add_init_script("try{localStorage.setItem('tt.wakeask','off')"+('' if tank else ";localStorage.setItem('tt.tank.on','0')")+"}catch(e){}"+(init or ''))
        pg=ctx.new_page(); pg._errs=[]; pg.on('pageerror',lambda e:pg._errs.append(str(e)))
        pg.clock.install(time=T(0,round(h*60))/1000); rl=Relay(rows); rl.mode=mode; pg.route('https://relay.test/**',rl)
        pg.goto(BASE)
        pg.evaluate("([v,p])=>{localStorage.setItem('tt.v1',v);localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:Date.now(),err:''}));Object.keys(p||{}).forEach(k=>localStorage.setItem(k,p[k]))}",[json.dumps({'v':4,'items':None,'days':{'d':{'u':1,'e':rec(ents)}}}),pre])
        pg.goto(BASE); go(pg,1500); return ctx,pg,rl
    def go(pg,ms=700): pg.clock.run_for(ms); pg.wait_for_timeout(180); pg.clock.run_for(50); pg.wait_for_timeout(60)
    def refetch(pg): pg.evaluate("window.dispatchEvent(new Event('online'))"); go(pg)
    def E(pg): return [(e['k'],round((e['s']-T(0))/60000)/60,None if e['e'] is None else round((e['e']-T(0))/60000)/60) for e in sorted(entries(pg),key=lambda x:x['s'])]
    def tx(pg,sel): return pg.locator(sel).inner_text().replace('\n',' ') if pg.locator(sel).count() else ''
    def bye(ctx,pg,name): ok(not pg._errs,'no errors ('+name+')',pg._errs); ctx.close()
    def DAY(): return [row(1,'晨间',8,9,True),row(2,'健身',14,15,plan='1. 热身\n2. 深蹲\n第三行\n第四行\n第五行'),row(3,'洗澡',15,15.5),row(4,'专业课 1',16,18,plan='1. 打开讲义第 3 页\n2. 做题'),row(5,'晚饭',18,19),row(6,'上床',23.5,24)]

    set_end=lambda pg,v:(pg.locator('#catch-when input').evaluate("(x,v)=>{x.value=v;x.dispatchEvent(new Event('change'))}",v),go(pg,100))
    # no sync address, or a relay that knows no plan: the page of items
    ctx,pg=fresh(br); hits=[]; pg.route('https://relay.test/**',lambda r:hits.append(1) or r.abort()); pg.goto(BASE); pg.wait_for_timeout(1600)
    ok(pg.locator('#tabs').inner_text().split()==['今天','回顾'],'two tabs')
    ok(not hits and pg.locator('#plan-list').count()==0 and pg.locator('#ai-bar').count()==0 and pg.locator('#go-next').count()==0,'no plan and no request without a sync address'); ctx.close()
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)],mode='old')
    ok(pg.locator('#plan-list').count()==0 and pg.locator('main .tile').count()==9 and tx(pg,'#now-name')=='运动','a relay that knows no plan: hero, strip and item buttons')
    # 3.14: 杂事 held, its two parts in a column above the finger (3.18.2, before that to the sides); back on 不记 nothing is taken; a tap is 杂事 as before
    def part(dy,back=False):
        b=pg.locator('main .tile.parts').bounding_box(); x,y=b['x']+b['width']/2,b['y']+b['height']/2; pg.mouse.move(x,y); pg.mouse.down(); pg.clock.run_for(500); pg.mouse.move(x,y-dy,steps=4)
        if back: pg.mouse.move(x,y,steps=4)
        t=tx(pg,'#parts'); pg.mouse.up(); go(pg,1000); return t
    ok('往上滑' in part(60,True) and E(pg)==[('gym',14,None)] and pg.locator('#parts').count()==0,'杂事 held, back on 不记: nothing',E(pg))
    ok('记「家务采购」' in part(110) and E(pg)[-1]==('chore',14.5,None) and '记「洗漱」' in part(50) and E(pg)[-1][0]=='wash','two rows up 家务采购, one row up 洗漱',E(pg))
    pg.clock.run_for(1000); pg.locator('main .tile.parts').click(); go(pg,300); ok(E(pg)[-1][0]=='misc','a tap: 杂事',E(pg)); bye(ctx,pg,'16 old')

    # one 现在, one big button that says what it does
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)])
    ok(tx(pg,'#now-name')=='健身' and '运动 · 14:00 开始' in tx(pg,'#hero') and pg.locator('#hero').count()==1 and pg.content().count('id="clock"')==1,'one 现在: the stretch, its item, one clock',tx(pg,'#hero'))
    ok('到 15:00，还有 30 分' in tx(pg,'#plan-line'),'the plan only says when it was meant to end',tx(pg,'#plan-line'))
    ok(tx(pg,'#go-next')=='结束 健身' and tx(pg,'#swap-next')=='换成 洗澡' and tx(pg,'#switch-toggle')=='换别的','(2.1) the big button ends what runs; the next stretch is below it',tx(pg,'#go-next'))
    for s in ('#go-next','#swap-next','#switch-toggle'):
        bb=pg.locator(s).bounding_box(); ok(bb['height']>=44 and bb['width']>=44,s+' is a real target',bb)
    ok([tx(pg,f'#plan-list .prow:nth-child({i}) .what') for i in (1,2,3,4)]==['洗澡','专业课 1','晚饭','上床'],'接下来 lists what is still to come',tx(pg,'#plan-list'))
    pg.click('#plan-more'); go(pg,100); ok(pg.locator('#plan-list .prow').count()==6 and '已完成' in tx(pg,'#plan-list .prow:nth-child(1)') and '当前' in tx(pg,'#plan-list .prow:nth-child(2)'),'全部 shows the whole day',tx(pg,'#plan-list'))
    pg.click('#plan-more'); go(pg,100)
    ok(pg.locator('#strip i.soon').count()==5 and pg.locator('#strip .nowline').count()==1,'the strip: planned stretches pale, a line for now',pg.locator('#strip i.soon').count())
    # emoji-free, and every icon-only button has a name
    ok(pg.evaluate("[...document.querySelectorAll('button')].filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')).length")==0,'icon-only buttons are named')
    ok(not [c for c in open('index.html',encoding='utf8').read() if ord(c)>=0x1f000 or ord(c) in (0x2728,0xfe0f)],'no emoji anywhere in the page')
    # tap: the stretch ends now, the next starts now, the rest moves up; one 撤销 takes both back
    nxt(pg); go(pg)
    ok(E(pg)==[('gym',14,14.5),('wash',14.5,None)],'one tap: 运动 ends, 洗漱 runs',E(pg))
    ok(len(rl.ops('shift'))==1 and rl.ops('shift')[0]['done'] and not rl.ops('set'),'(1.51) one shift call carries 完成, no separate set',rl.log)
    ok(tx(pg,'#now-name')=='洗澡' and tx(pg,'#go-next')=='结束 洗澡' and pg.locator('#swap-next').count()==0,'the page has moved on; before a gap only 结束',tx(pg,'#hero'))
    ok('后面 4 段跟上了' in tx(pg,'#toast') or '段跟上了' in tx(pg,'#toast'),'the bar says the rest moved',tx(pg,'#toast'))
    tb=pg.locator('#toast').bounding_box(); ok(tb['y']<80,'the bar sits at the top',tb)
    pg.locator('#toast button',has_text='撤销').click(); go(pg)
    ok(E(pg)==[('gym',14,None)] and tx(pg,'#now-name')=='健身' and rl.ops('undo'),'撤销: the plan and the timer are both back',(E(pg),tx(pg,'#hero')))
    # skip from the panel
    pg.click('#plan-line'); go(pg,400)
    ok(tx(pg,'#plan-sheet h3')=='健身' and '第五行' in tx(pg,'#plan-how') and '30 分' in tx(pg,'#plan-actual'),'the panel: whole plan, minutes really recorded',tx(pg,'#plan-sheet'))
    ok(pg.locator('#plan-sheet .pdo').all_inner_texts()==['完成','跳过'],'panel: 完成 and 跳过 in words')
    pg.click('#plan-sheet .pdo.skip'); go(pg)
    ok(rl.ops('set')[-1]=={'op':'set','id':'2'*32,'done':False,'skip':True,'by':'手动'},'skip is sent as 手动',rl.log[-2:])
    ok(E(pg)==[('gym',14,None)] and tx(pg,'#go-next')=='结束 运动' and tx(pg,'#swap-next')=='换成 洗澡','a skip leaves the timer alone',tx(pg,'#go-next'))
    pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(not rl.rows[1]['skip'] and tx(pg,'#now-name')=='健身','undo of a skip')
    # finishing from the panel does the same as the button (1.51)
    pg.click('#plan-line'); go(pg,400); pg.click('#plan-sheet .pdo.do'); go(pg,900); ok(rl.rows[1]['done'] and len(rl.ops('shift'))==2 and E(pg)[-1][0]=='wash','完成 in the panel also ends it now and moves the timer',(E(pg),rl.log[-1]))
    # linear: a later stretch cannot be done or skipped
    pg.locator('#plan-list .prow',has_text='晚饭').click(); go(pg,400); ok(pg.locator('#plan-sheet .pdo').count()==0 and pg.locator('#plan-order').count()==1,'a later stretch waits its turn'); pg.locator('#plan-sheet .shead .btn').click(); go(pg,400)
    # 换一件 opens a sheet with 4 temp items + 更多
    pg.click('#switch-toggle'); go(pg,400); ok(pg.locator('#swap').count()==1 and pg.locator('#swap-temp button').count()==5,'换一件 opens with 4 temp items + 更多')
    pick_swap(pg,'娱乐'); go(pg,700)
    ok(E(pg)[-1][0]=='fun' and pg.locator('#overlay .sheet').count()==0 and '改时间' in tx(pg,'#toast'),'a tap starts it, no sheet for 杂事 ending, 改时间 on the bar',(E(pg),tx(pg,'#toast')))
    pg.locator('#toast button',has_text='撤销').click(); go(pg,200); ok(E(pg)[-1][0]=='wash' and E(pg)[-1][2] is None,'a wrong tap is taken back',E(pg))
    # one style for primary buttons; gear and settings
    godata(pg); go(pg,200)
    ok(pg.locator('h1').inner_text()=='数据和其他' and pg.locator('#mode-switch').get_attribute('aria-checked')=='true','settings data has the 计时 switch, on')
    # 计时 off: the plan by the clock, nothing timed
    pg.click('#mode-switch'); gonow(pg); go(pg,200)
    ok(pg.locator('#go-next').count()==0 and pg.locator('#clock').count()==0 and pg.locator('#still-on').count()==1,'计时 off: only the plan, and the record still running is pointed out',tx(pg,'main')); bye(ctx,pg,'16')
    ctx,pg,rl=at(16.5,DAY(),[('gym',14,15)],pre={'tt.mode':'plan'}); ok(tx(pg,'#now-name')=='专业课 1' and '还有 1 小时 30 分' in tx(pg,'#plan-line') and pg.locator('#tidy').count()<=1 and pg.locator('#guess').count()==0,'计时 off: 现在 follows the clock',tx(pg,'main')); bye(ctx,pg,'16 mode')

    # the timer is on something else than the plan: it is still the one 现在; one tap goes to the planned stretch
    ctx,pg,rl=at(16.25,[dict(r,done=i<3) for i,r in enumerate(DAY())],[('gym',14,15.25),('fun',15.25,None)])
    ok(tx(pg,'#now-name')=='娱乐' and '安排是 专业课 1，到 18:00' in tx(pg,'#plan-line') and '先做 5 分钟：打开讲义第 3 页' in tx(pg,'#nudge') and tx(pg,'#swap-next')=='换成 专业课 1','15 minutes late for study: said once, with a first step',tx(pg,'#hero'))
    nxt(pg); go(pg); ok(E(pg)[-1]==('course',16.25,None) and tx(pg,'#now-name')=='专业课 1' and pg.locator('#nudge').count()==0 and not rl.ops('pull'),'one tap starts it',E(pg)); bye(ctx,pg,'16 other')
    # 复习 FOG has no item of its own (1.51)
    ctx,pg,rl=at(16.25,[row(1,'复习 FOG',16,17)],[('fun',15.5,None)]); nxt(pg); go(pg); ok(E(pg)[-1][0]=='course','复习 FOG is timed as 专业课',E(pg)); bye(ctx,pg,'16 fog')
    # not begun yet: ▶ pulls it to now
    ctx,pg,rl=at(14.75,[dict(r,done=i<2) for i,r in enumerate(DAY())],[('gym',14,None)]); nxt(pg); go(pg)
    ok(len(rl.ops('pull'))==1 and rl.ops('pull')[0]['start']==T(14,45) and E(pg)[-1]==('wash',14.75,None) and tx(pg,'#now-name')=='洗澡','a stretch still ahead: starts now and is pulled to now',(rl.log,E(pg))); bye(ctx,pg,'16 pull')
    # the timer was on the wrong item during the finished stretch
    ctx,pg,rl=at(17,[row(1,'实验室演讲',15,17),row(2,'晚饭',17,18)],[('misc',14,None)]); pg.click('#plan-line'); go(pg,400); pg.click('#plan-sheet .pdo.do'); go(pg)
    ok(E(pg)==[('misc',14,17),('life',17,None)] and pg.locator('#toast button').inner_text()=='改成实验室项目','✓ offers to put the item right',(E(pg),tx(pg,'#toast')))
    pg.click('#toast button'); go(pg); ok(E(pg)==[('misc',14,15),('kif',15,17),('life',17,None)],'and does',E(pg)); bye(ctx,pg,'16 fix')
    # bedtime
    ctx,pg,rl=at(25.3,[dict(r,done=i<5) for i,r in enumerate(DAY())],[('fun',22.5,None)]); ok(tx(pg,'#go-next')=='结束 娱乐' and tx(pg,'#swap-next')=='换成 睡觉' and tx(pg,'#now-name')=='娱乐' and pg.locator('#guess').count()==0,'deep in the night the one button is 睡觉',tx(pg,'#hero'))
    nxt(pg); go(pg); ok(E(pg)[-1]==('sleep',25.3,None) and rl.rows[5]['done'] and tx(pg,'#go-next')=='结束 睡觉' and pg.locator('#swap-next').count()==0,'and it ends the day',(E(pg),rl.rows[5])); bye(ctx,pg,'16 bed')

    # ---------- 16b (1.51) the network fails or refuses ----------
    ctx,pg,rl=at(15.4,DAY(),[('gym',14,None)])
    ok('原定 15:00 结束，多了 24 分' in tx(pg,'#plan-line'),'run over: said in one quiet line',tx(pg,'#plan-line'))
    rl.mode='down'; nxt(pg); go(pg)
    ok(tx(pg,'#now-name')=='洗澡' and E(pg)[-1]==('wash',15.4,None),'no answer: the tap still counts here',(tx(pg,'#hero'),E(pg)))
    rl.mode='ok'; refetch(pg); refetch(pg); ok(rl.rows[1]['done'] and tx(pg,'#now-name')=='洗澡','and reaches the relay later',rl.rows[1]); bye(ctx,pg,'16b down')
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)]); ctx.set_offline(True); nxt(pg); go(pg)
    ok(tx(pg,'#now-name')=='洗澡' and E(pg)==[('gym',14,14.5),('wash',14.5,None)],'offline: works the same',(tx(pg,'#hero'),E(pg))); bye(ctx,pg,'16b offline')
    ctx,pg,rl=at(14.75,[dict(r,done=i<2) for i,r in enumerate(DAY())],[('gym',14,None)]); rl.mode='no'; nxt(pg); go(pg)
    ok(E(pg)[-1][0]=='misc' and '15:00' in tx(pg,'#plan-more')+pg.evaluate("localStorage.getItem('tt.plan')") or json.loads(pg.evaluate("localStorage.getItem('tt.plan')"))['rows'][2]['s']==T(15),'refused: the guess is taken back, the timer runs'); bye(ctx,pg,'16b no')
    # nothing waits for the server; a second tap queues behind the first, and the first answer does not undo the second
    ctx,pg,rl=at(15.4,[row(1,'晨间',8,9,True),row(2,'健身',14,15),row(3,'洗澡',15,16),row(4,'专业课 1',16,18)],[('gym',14,None)]); rl.mode='hold'; nxt(pg); go(pg,1400); nxt(pg); go(pg,200)
    ok(tx(pg,'#now-name')=='专业课 1' and len(rl.held)==1 and E(pg)[-1][0]=='course','two taps in a row, one call out',(tx(pg,'#hero'),len(rl.held)))
    r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg); ok(tx(pg,'#now-name')=='专业课 1','the first answer leaves the second tap alone',tx(pg,'#hero'))
    while rl.held: r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg,300)
    ok(rl.rows[1]['done'] and rl.rows[2]['done'],'both are on the relay',rl.rows[1:3]); bye(ctx,pg,'16b queue')
    # yesterday's plan is not today's
    ctx,pg,rl=at(9,[row(1,'晨间',8.5,9.5)],[('misc',8.5,None)],mode='down',pre={'tt.plan':json.dumps({'rows':[{'id':'y','name':'健身','plan':'','s':T(-10),'e':T(-9),'done':False,'skip':False}],'at':T(-9),'ok':True,'pending':{}})})
    ok('健身' not in tx(pg,'main') and pg.locator('#plan-wait').count()==1,'an old plan is not shown as today\'s',tx(pg,'main')); bye(ctx,pg,'16b old plan')

    # ---------- 16c (2.0) forgot to switch ----------
    HIST=[(k,a-24*d,b-24*d) for d in range(1,8) for k,a,b in (('sleep',0.5,8.5),('gym',14,15.2))]
    ctx,pg,rl=at(23.8,DAY(),HIST+[('gym',14,None)])
    ok(tx(pg,'#now-name')=='运动几点结束的？' and '14:00 开始，到现在 9 小时 48 分' in tx(pg,'#hero') and pg.locator('#hero button').count()==2,'(3.2) left on: one question, the whole time, one big button and 还在运动',tx(pg,'#hero'))
    ok(E(pg)[-1]==('gym',14,None) and not rl.ops('set') and tx(pg,'#catch-go')=='15:12 结束' and '不记得就按这个，估计 1 小时 12 分' in tx(pg,'#catch-hint'),'(3.18.4) it opens on the usual end; nothing is written before a tap',tx(pg,'#hero'))
    ok(pg.evaluate("document.querySelector('#catch-go').getBoundingClientRect().bottom<document.querySelector('.tabs').getBoundingClientRect().top"),'the button is on the first screen')
    b=pg.locator('#catch-track').bounding_box(); pg.mouse.move(b['x']+b['width'],b['y']+22); pg.mouse.down(); pg.mouse.move(b['x']+b['width']/2,b['y']+22,steps=5); pg.mouse.up(); go(pg,200); ok(tx(pg,'#catch-go')=='18:55 结束','dragged to the middle',tx(pg,'#catch-go'))
    set_end(pg,'13:00'); ok(tx(pg,'#catch-go')=='18:55 结束' and '要在 14:00 和现在之间' in tx(pg,'#toast'),'a time before it began is not taken',(tx(pg,'#catch-go'),tx(pg,'#toast')))
    set_end(pg,'15:10'); ok(tx(pg,'#catch-go')=='15:10 结束' and '一共 1 小时 10 分' in tx(pg,'#catch-hint'),'a time typed in',tx(pg,'#hero'))
    n0=len(entries(pg)); pg.click('#catch-go'); go(pg)
    ok(E(pg)[-1]==('gym',14,15+10/60) and len(entries(pg))==n0,'one tap: it ended then, the time after it stays empty',E(pg)[-2:])
    ok([r['done'] or r['skip'] for r in rl.rows]==[True]+[False]*5,'nothing of the plan is ticked',rl.rows)
    pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(E(pg)[-1]==('gym',14,None) and len(entries(pg))==n0 and '几点结束' in tx(pg,'#hero'),'撤销 puts everything back',E(pg)[-2:])
    pg.click('#catch-keep'); go(pg,200); ok(pg.locator('#catch-go').count()==0 and tx(pg,'#clock').startswith('9:48') and E(pg)[-1]==('gym',14,None),'还在运动: the timer goes on, not asked again',tx(pg,'#hero'))
    ok(pg.locator('#tidy').count()==1 and '接下来' in tx(pg,'main') and '专业课 1' not in tx(pg,'#plan-list'),'what has passed is not listed as 接下来',tx(pg,'#plan-list')); pg.click('#tidy-go'); go(pg); ok(rl.rows[1]['done'] and rl.rows[3]['skip'] and pg.locator('#tidy').count()==0,'one tap settles it from the records',rl.rows); bye(ctx,pg,'16c')
    # over a night, no plan for yesterday: only the end is asked
    ctx,pg,rl=at(11,[row(1,'午饭',12,13)],HIST+[('misc',-4,None)]); ok('昨天 20:00 开始，到现在 15 小时' in tx(pg,'#hero'),'left on overnight: says which day',tx(pg,'#hero')); set_end(pg,'23:30'); ok('昨天，一共 3 小时 30 分' in tx(pg,'#catch-hint'),'and takes a time of the evening before',tx(pg,'#catch-hint')); pg.click('#catch-go'); go(pg); ok(E(pg)[-1]==('misc',-4,-0.5),'written',E(pg)[-1]); bye(ctx,pg,'16c night')
    # a long stretch the plan agrees with is not questioned; 4 hours of 娱乐 late with nothing to go on neither
    ctx,pg,rl=at(17,[row(1,'实验',9,18)],[('kif',9,None)]); ok(pg.locator('#catch-go').count()==0,'8 hours, as planned: not asked'); bye(ctx,pg,'16c plan')
    ctx,pg,rl=at(20.5,DAY(),HIST+[('gym',14,None)],size=(320,640)); ok(pg.evaluate('document.documentElement.scrollWidth<=320'),'the timeline fits 320 px'); bye(ctx,pg,'16c 320')

    # ---------- 16f (2.0) what the review found ----------
    def tap2(pg,sel,gap=250):
        b=pg.locator(sel).bounding_box(); x,y=b['x']+b['width']/2,b['y']+b['height']/2
        pg.mouse.click(x,y); pg.clock.run_for(gap); pg.mouse.click(x,y); go(pg,1500)
    def clean(l): l=sorted(l,key=lambda x:x[1]); return all(p[2] is not None and p[2]<=q[1]+1e-6 for p,q in zip(l,l[1:]))
    P=lambda pg:[(r['name'],r['s'],r['e'],r['done'],r['skip']) for r in json.loads(pg.evaluate("localStorage.getItem('tt.plan')"))['rows']]
    # a double tap is one tap
    ctx,pg,rl=at(15,DAY(),[('gym',14,None)]); tap2(pg,'#swap-next')
    ok(rl.rows[1]['done'] and not rl.rows[2]['done'] and tx(pg,'#now-name')=='洗澡','a double tap ends one stretch, not two',(tx(pg,'#hero'),rl.rows[1:3])); bye(ctx,pg,'16f double')
    ctx,pg,rl=at(23.8,DAY(),HIST+[('gym',14,None)]); tap2(pg,'#catch-go'); ok(clean(E(pg)+[('misc',99,None)]) and len(entries(pg))==len(HIST)+1 and not rl.rows[5]['done'],'a double tap on the usual end writes it once and starts nothing',E(pg)[-6:]); bye(ctx,pg,'16f double end')
    # the record changed after an end was chosen: the question starts where the record now starts
    ctx,pg,rl=at(23.8,DAY(),HIST+[('gym',14,None)]); set_end(pg,'15:10')
    review(pg); go(pg); pg.locator('.row.entry',has_text='运动').first.click(); go(pg); pg.fill('#f-start','2026-11-18T19:00'); pg.click('#overlay .btn.primary'); go(pg)
    if pg.locator('#f-err').count() and tx(pg,'#f-err'): pg.click('#overlay .btn.primary'); go(pg)
    pg.click('.tabs button:nth-child(1)'); go(pg)
    ok('19:00 开始' in tx(pg,'#hero') and tx(pg,'#catch-go')=='20:12 结束','an end before the new start is dropped, the usual one stands there',tx(pg,'#hero')); pg.click('#catch-go'); go(pg)
    ok(clean(E(pg)+[('misc',99,None)]),'no two records overlap',E(pg)[-6:]); bye(ctx,pg,'16f stale')
    # one 撤销 takes back both the timer and the plan: on time, offline, bedtime, a start ahead of time
    for nm,h,rows,ents,off in (('on time',15,DAY(),[('gym',14,None)],False),('offline',14.5,DAY(),[('gym',14,None)],True),('bed',23.6,[dict(r,done=i<5) for i,r in enumerate(DAY())],[('fun',22.5,None)],False),('ahead',14.75,[dict(r,done=i<2) for i,r in enumerate(DAY())],[('gym',14,None)],False),('early',14.5,DAY(),[('gym',14,None)],False)):
        ctx,pg,rl=at(h,rows,ents); ctx.set_offline(off); p0,e0,h0=P(pg),E(pg),tx(pg,'#now-name'); nxt(pg); go(pg)
        u=pg.locator('#toast button',has_text='撤销'); ok(u.count()==1 and E(pg)!=e0,'撤销 is offered ('+nm+')',tx(pg,'#toast'))
        if u.count(): u.click(); go(pg,1500)
        ok(E(pg)==e0 and P(pg)==p0 and tx(pg,'#now-name')==h0,'撤销 restores timer and plan ('+nm+')',(E(pg),P(pg),p0,tx(pg,'#hero')))
        if not off: ok([(r['done'],r['skip'],r['start']) for r in rl.rows]==[(d,s,I(a)) for _,a,_,d,s in p0],'and on the relay ('+nm+')',rl.rows)
        bye(ctx,pg,'16f undo '+nm)
    # 撤销 before the server has answered
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)]); p0=P(pg); rl.mode='hold'; nxt(pg); go(pg,300); u=pg.locator('#toast button',has_text='撤销')
    if u.count():
        u.click(); go(pg,300); rl.mode='ok'; r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg); go(pg)
        ok(P(pg)==p0 and E(pg)==[('gym',14,None)] and not rl.rows[1]['done'],'撤销 before the answer: the late answer changes nothing',(P(pg),E(pg)))
    bye(ctx,pg,'16f undo held')
    # what is over is neither 当前 nor 接下来
    ctx,pg,rl=at(15.8,DAY(),[('gym',14,15.25),('misc',15.25,None)])
    ok('健身' not in tx(pg,'#hero')+tx(pg,'#plan-list') and '洗澡' not in tx(pg,'#plan-list'),'over and recorded: gone from the front page',(tx(pg,'#hero'),tx(pg,'#plan-list'))); bye(ctx,pg,'16f passed')
    # 按记录补上 leaves the stretch under way alone
    ctx,pg,rl=at(18.2,DAY(),[('gym',14,15.25),('misc',15.25,16),('course',16,None)])
    if pg.locator('#tidy-go').count(): pg.click('#tidy-go'); go(pg)
    ok(rl.rows[1]['done'] and not rl.rows[3]['done'] and tx(pg,'#now-name')=='专业课 1','补上 does not finish what is still running',(rl.rows,tx(pg,'#hero'))); bye(ctx,pg,'16f settle')
    # 计时 off: the clock alone; nothing to put right
    ctx,pg,rl=at(17,DAY(),[],pre={'tt.mode':'plan'})
    ok(pg.locator('#tidy').count()==0 and '专业课 1' in tx(pg,'#hero') and '健身' not in tx(pg,'main') and '晚饭' in tx(pg,'#plan-list'),'计时 off: no 补上, only what is ahead',tx(pg,'main')); bye(ctx,pg,'16f plan mode')
    # opened the next day: yesterday's plan was kept
    old=json.dumps({'rows':[{'id':str(i)*32,'name':n,'plan':'','s':T(a-24),'e':T(b-24),'done':False,'skip':False} for i,n,a,b in ((7,'健身',14,15),(8,'晚饭',18,19))],'at':T(-10),'ok':True,'pending':{}})
    ctx,pg,rl=at(9.5,[row(1,'午饭',12,13)],HIST[2:]+[('sleep',-23.5,-15.5),('gym',-10,None)],pre={'tt.plan':old})
    ok('昨天 14:00 开始，到现在 19 小时 30 分' in tx(pg,'#hero'),'the next morning: one question too',tx(pg,'#hero')); bye(ctx,pg,'16f next day')
    # an end he has chosen stays while the clock goes on
    ctx,pg,rl=at(19.5,DAY(),HIST+[('gym',14,None)]); set_end(pg,'15:10'); pg.clock.run_for(3600000*2); go(pg); ok(tx(pg,'#catch-go')=='15:10 结束','two hours later his time is kept',tx(pg,'#hero')); bye(ctx,pg,'16f touched')
    # 完成 and the panel: 撤销 is whole there too
    LUN=lambda:[row(1,'午饭',11.75,12.5),row(2,'健身',14,15),row(3,'洗澡',15,15.5)]
    def panel(pg): pg.click('#plan-line'); go(pg,400); pg.click('#plan-sheet .pdo.do'); go(pg)
    for nm,h,rows,ents,off,act in (('完成 early',12+1/6,LUN(),[('life',11.75,None)],False,None),('完成 offline',12+1/6,LUN(),[('life',11.75,None)],True,None),('panel early',14.6,DAY(),[('gym',14,None)],False,panel),('panel on time',15,DAY(),[('gym',14,None)],False,panel)):
        ctx,pg,rl=at(h,rows,ents); ctx.set_offline(off); p0,e0=P(pg),E(pg); (act or (lambda pg:(nxt(pg),go(pg))))(pg)
        u=pg.locator('#toast button',has_text='撤销'); ok(u.count()==1 and P(pg)!=p0,'撤销 is offered ('+nm+')',tx(pg,'#toast'))
        if u.count(): u.click(); go(pg,1500)
        ok(E(pg)==e0 and P(pg)==p0 and (off or not any(r['done'] for r in rl.rows[-2:]) and not next(r for r in rl.rows if r['name'] in ('午饭','健身'))['done']),'撤销 restores timer and plan ('+nm+')',(E(pg),P(pg),p0)); bye(ctx,pg,'16f undo '+nm)
    # two steps before the server answers: 撤销 is always the last one
    ctx,pg,rl=at(15.5,DAY(),[('gym',14,None)]); rl.mode='hold'; nxt(pg); go(pg,1000); e1=E(pg); n1=tx(pg,'#now-name'); nxt(pg); go(pg,300); t2=tx(pg,'#just') if pg.locator('#just-undo').count() else tx(pg,'#toast')
    r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg,300); ok((tx(pg,'#just') if pg.locator('#just-undo').count() else tx(pg,'#toast'))==t2,'a late answer does not cover the later step',(t2,tx(pg,'#just'),tx(pg,'#toast')))
    pg.click('#just-undo') if pg.locator('#just-undo').count() else pg.locator('#toast button',has_text='撤销').click(); go(pg,300); rl.mode='ok'
    while rl.held: r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg)
    go(pg); ok(E(pg)==e1 and tx(pg,'#now-name')==n1 and rl.rows[1]['done'] and not rl.rows[2]['done'],'撤销 takes back the second step only',(E(pg),e1,rl.rows)); bye(ctx,pg,'16f two steps')
    # tap, 撤销, tap, 撤销, all before an answer
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)]); p0=P(pg); rl.mode='hold'
    for _ in range(2): nxt(pg); go(pg,300); pg.locator('#toast button',has_text='撤销').click(); go(pg,700)
    while rl.held: r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg)
    go(pg); ok(E(pg)==[('gym',14,None)] and P(pg)==p0 and not rl.rows[1]['done'],'tap and 撤销 twice before an answer',(E(pg),P(pg),rl.rows[1])); bye(ctx,pg,'16f twice')
    # the same with a server that answers after 1.5 s, and marks sent in between
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)]); p0=P(pg); do0=rl.do; seq=[]
    rl.do=lambda r,q:(seq.append(q['op']+str(q.get('done',''))),do0(r,q))[1]; rl.mode='hold'
    nxt(pg); go(pg,300); pg.locator('#toast button',has_text='撤销').click(); go(pg,700); nxt(pg); go(pg,200)
    r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg,300); pg.locator('#toast button',has_text='撤销').click(); go(pg,300)
    while rl.held: r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg)
    go(pg,1500); refetch(pg); ok(E(pg)==[('gym',14,None)] and P(pg)==p0 and not rl.rows[1]['done'],'tap, 撤销, tap, answer, 撤销: nothing is left done',(seq,P(pg),rl.rows[1])); bye(ctx,pg,'16f slow')
    # a skip after a slow 完成 keeps its own bar
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)]); rl.mode='hold'; nxt(pg); go(pg,900); pg.click('#plan-line'); go(pg,400); pg.click('#plan-sheet .pdo.skip'); go(pg); t2=tx(pg,'#toast')
    r0,q0=rl.held.pop(0); rl.do(r0,q0); go(pg,300); ok('已跳过' in t2 and tx(pg,'#toast')==t2,'the late answer leaves 已跳过 alone',(t2,tx(pg,'#toast')))
    pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(rl.rows[1]['done'] and not rl.rows[2]['skip'],'撤销 takes back the skip only',rl.rows[1:3]); bye(ctx,pg,'16f skip')
    # just over, the timer elsewhere: not offered again
    ctx,pg,rl=at(15+2/60,DAY(),[('gym',14,14.8),('misc',14.8,None)]); ok('健身' not in tx(pg,'#go-next'),'a stretch that ended 2 minutes ago is not offered',tx(pg,'#hero')); bye(ctx,pg,'16f just over')
    # targets of 44 px, names on one line at 320
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)],size=(320,640)); pg.click('#switch-toggle'); go(pg)
    ok(pg.evaluate("[...document.querySelectorAll('#swap-temp button')].every(t=>{const r=t.getBoundingClientRect();return r.height>=44&&r.right<=320})"),'换一件 fits 320 px'); bye(ctx,pg,'16f 320')

    # ---------- 16d (3.8) no AI any more: no sentence box, no microphone, nothing of the kind is sent ----------
    ctx,pg,rl=at(16.5,[dict(r,done=i<3) for i,r in enumerate(DAY())],[('course',16,None)]); go(pg,1500)
    ok(pg.locator('#ai-bar,#ai-text,#ai-mic,#replan').count()==0,'no sentence box, no microphone')
    ok(not [q for q in rl.log if isinstance(q,dict) and (q.get('text') or q.get('audio') or q.get('fill') or q.get('op')=='wake')],'nothing for an AI is sent',rl.log); bye(ctx,pg,'16d')

    # ---------- 16e the backup reminder (1.41); the copy kept from 1.50 ----------
    def bk(days):
        ctx,pg=fresh(br); pg.route('https://relay.test/**',lambda r:r.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')); now=int(time.time()*1000); pg.goto(BASE)
        pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.v1',json.dumps({'v':4,'items':None,'days':{'d':{'u':1,'e':[{'id':'bk1','k':'course','s':now-9*86400000,'e':now-9*86400000+3600000}]}}})])
        if days is not None: pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.sync',json.dumps({'url':'https://relay.test/x?k=1','pending':{},'last':now-days*86400000,'err':''})])
        pg.goto(BASE); pg.wait_for_timeout(700); review(pg); pg.wait_for_timeout(150); n=pg.locator('#backup-due').count(); ctx.close(); return n
    ok((bk(None),bk(0),bk(8))==(1,0,1),'backup reminder: only without a recent sync (on 回顾)')
    ctx,pg=fresh(br); pg.goto(BASE); old={'v':4,'items':None,'days':{'d':{'u':1,'e':[{'id':'o1','k':'gym','s':1764000000000,'e':1764003600000}]}}}; pg.evaluate("localStorage.removeItem('tt.v1.pre2')"); seed(pg,old)
    ok(json.loads(json.loads(pg.evaluate("localStorage.getItem('tt.v1.pre2')"))['raw'])['days']['d']['e'][0]['id']=='o1','the records as 1.50 left them are kept once'); tile(pg,'杂事')
    godata(pg); pg.click('#snap-row'); pg.wait_for_timeout(400); b=pg.locator('#snaps .row',has_text='换新版前'); ok(b.count()==1,'and are listed'); b.click(); pg.wait_for_timeout(100); pg.locator('#snaps .row',has_text='再点一次').click(); pg.wait_for_timeout(500)
    ok(len(entries(pg))==1 and entries(pg)[0]['id']=='o1','and can be gone back to',entries(pg)); ctx.close()
    # 16c. (1.30) 精力 / 开心 are asked only when a study stretch (学习, incl. 支线探索) ends; the 1.29 one-tap row is gone
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    nowms=pg.evaluate('Date.now()'); M=60000
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-40*M):{'u':1,'e':[{'id':'l1','k':'gym','s':nowms-40*M,'e':None}]}}})
    pg.wait_for_timeout(300); tile(pg,'支线探索'); pg.wait_for_timeout(1100)
    ok(pg.locator('#overlay .sheet').count()==0 and pg.locator('#just').count()==0,'(2.0/3.0) 运动 ending asks nothing')
    pg.locator('#toast button',has_text='改时间').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#checkin h3').inner_text()=='运动 结束了' and pg.locator('#checkin .sl').count()==0 and pg.locator('#c-back').count()==1,'改时间 opens only its end time, no 精力 / 开心')
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(350)
    pg.wait_for_timeout(1100); tile(pg,'娱乐'); pg.wait_for_timeout(300)
    ok(pg.locator('#overlay .sheet').count()==0 and '支线探索' in pg.locator('#just').inner_text() and pg.locator('#just .sl').count()==2,'支线探索 ending asks 精力 and 开心 in #just card, no modal')
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-90*M):{'u':1,'e':[{'id':'l2','k':'course','s':nowms-90*M,'e':nowms-60*M,'lv':2}]}}})
    pg.reload(); pg.wait_for_timeout(400)
    ok({e['id']:e for e in entries(pg)}['l2'].get('lv')==2,'a 1.29 精力档 value on an old record is kept')
    ok(not [e for e in pg._errs if 'ERR_FAILED' not in e and 'Failed to load resource' not in e],'no errors (16c)',pg._errs); ctx.close()
    # 16e. (1.32) the night's sleep ending asks once for 起床精力 (the day's baseline); naps do not
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    nowms=pg.evaluate('Date.now()')
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-8*60*M):{'u':1,'e':[{'id':'w1','k':'sleep','s':nowms-8*60*M,'e':None}]}}})
    pg.goto(BASE); pg.wait_for_timeout(400); tile(pg,'杂事'); pg.wait_for_timeout(1100)
    ok(pg.locator('#overlay .sheet').count()==0 and pg.locator('#just .sl').count()==1 and pg.locator('#just .sl[aria-label="起床精力"]').count()==1,'8 hours of sleep ending: #just card with one 起床精力 slider')
    x,y=xy(pg,'起床精力',4,'#just'); pg.mouse.click(x,y); pg.wait_for_timeout(100)
    x,y=xy(pg,'起床精力',7,'#just'); pg.mouse.click(x,y); pg.wait_for_timeout(100)
    ok(rv(pg,'起床精力','#just')=='7' and pg.locator('#just .sl .from').count()==0,'(1.44) 起床精力 is one number: a second tap moves it, no start marker',rv(pg,'起床精力','#just'))
    x0,y0=xy(pg,'起床精力',7,'#just'); x1,_=xy(pg,'起床精力',3,'#just'); pg.mouse.move(x0,y0); pg.mouse.down(); pg.mouse.move((x0+x1)/2,y0,steps=4); pg.mouse.move(x1,y0,steps=4); pg.mouse.up(); pg.wait_for_timeout(100)
    ok(rv(pg,'起床精力','#just')=='3','(1.44) dragging moves the one number',rv(pg,'起床精力','#just'))
    x,y=xy(pg,'起床精力',7,'#just'); pg.mouse.click(x,y); pg.wait_for_timeout(200); pg.click('#just-ok'); pg.wait_for_timeout(200)
    ok('en0' not in {e['id']:e for e in entries(pg)}['w1'],'(1.44) no start level saved for 起床精力',entries(pg))
    ok({e['id']:e for e in entries(pg)}['w1'].get('en')==7,'saved as the sleep stretch 精力 (syncs to 精力止)',entries(pg))
    ok('起床精力 7' in pg.locator('#day-head').inner_text(),'the date line shows 起床精力 7',pg.locator('#day-head').inner_text())
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-60*M):{'u':1,'e':[{'id':'w2','k':'sleep','s':nowms-60*M,'e':None}]}}})
    pg.goto(BASE); pg.wait_for_timeout(400); tile(pg,'杂事'); pg.wait_for_timeout(1100)
    ok(pg.locator('#overlay .sheet').count()==0 and pg.locator('#just .sl').count()==0,'a 1-hour nap: nothing is asked')
    ctx.close()
    # 1.46 a. 杂事 left running through the night: on the next switch the sheet says so; 实际结束于 00:40 + 中间算睡觉 splits it
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    t0=int(time.mktime((2026,12,18,10,30,0,0,0,0))*1000); pg.clock.install(time=t0/1000)
    ev=int(time.mktime((2026,12,17,21,0,0,0,0,0))*1000)
    seed(pg,{'v':4,'items':None,'days':{'2026-12-17':{'u':1,'e':[{'id':'n1','k':'misc','s':ev,'e':None}]}}})
    pg.wait_for_timeout(300); tile(pg,'做饭吃饭'); pg.wait_for_timeout(450)
    ok(pg.locator('#checkin h3').inner_text()=='杂事 结束了' and '忘了切到睡觉' in pg.locator('#odd-q').inner_text(),'overnight 杂事: warned on switch',pg.locator('#checkin').inner_text())
    ok(pg.locator('#odd-gap button').all_inner_texts()==['睡觉','做饭吃饭'] and pg.locator('#odd-gap button[aria-pressed=true]').inner_text()=='睡觉','gap choices: 睡觉 (default) or the new item')
    pg.fill('#odd-at','00:40'); pg.dispatch_event('#odd-at','change'); pg.click('#checkin .btn.primary'); pg.wait_for_timeout(400)
    es=sorted(entries(pg),key=lambda x:x['s']); mk=lambda d,h,m:int(time.mktime((2026,12,d,h,m,0,0,0,0))*1000)
    ok([(x['k'],x['s'],x['e']) for x in es][:2]==[('misc',ev,mk(18,0,40)),('sleep',mk(18,0,40),es[2]['s'])] and es[2]['k']=='life' and es[2]['e'] is None,'split: 杂事 to 00:40, 睡觉 00:40 to the switch, 做饭吃饭 running',es)
    # b. 结束于 on an ordinary switch: 15 分前 moves the edge, no warning
    pg.wait_for_timeout(1100); tile(pg,'杂事'); pg.wait_for_timeout(200); pg.locator('#toast button',has_text='改时间').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#odd').count()==0 and '结束于' in pg.locator('#checkin .cback h2').inner_text(),'short stretch: plain 结束于 row',pg.locator('#checkin').inner_text())
    # c. a save that would wipe other stretches asks first, and can be undone
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(350)
    n0=len(entries(pg)); review(pg); pg.wait_for_timeout(300)
    pg.locator('.row.entry',has_text='杂事').first.click(); pg.wait_for_timeout(450)
    pg.fill('#f-start','2026-12-17T20:00'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(300)
    ok(pg.locator('#f-err').inner_text().startswith('还没保存。会删掉') and len(entries(pg))==n0,'wipe guarded: warning, nothing changed yet',[pg.locator('#f-err').inner_text(),entries(pg)])
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(200); ok(len(entries(pg))==n0,'(2.1) a second 保存 changes nothing')
    pg.click('#f-force'); pg.wait_for_timeout(400)
    ok(len(entries(pg))<n0,'the red button saves',entries(pg))
    pg.locator('#toast button',has_text='撤销').click(); pg.wait_for_timeout(300)
    ok(len(entries(pg))==n0,'撤销 brings them back',entries(pg))
    ok(not [e for e in pg._errs if 'Failed to load resource' not in e],'no errors (1.46)',pg._errs)
    ctx.close()
    # 17. (1.23) 改时间: the new stretch can start 5/15/30 minutes or any minute earlier; edit end time directly in 3.0
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    nowms=pg.evaluate('Date.now()'); M=60000
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-60*M):{'u':1,'e':[{'id':'p1','k':'misc','s':nowms-60*M,'e':None}]}}})
    pg.wait_for_timeout(300); tile(pg,'娱乐'); pg.wait_for_timeout(250)
    pg.locator('#toast button',has_text='改时间').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#c-back button').count()==4,'改时间 offers 现在 / 5 / 15 / 30 分前')
    t0=entries(pg)[0]['e']
    pg.locator('#c-back button',has_text='15 分前').click(); pg.wait_for_timeout(300)
    es=sorted(entries(pg),key=lambda e:e['s'])
    ok(es[0]['e']==t0-15*M and es[1]['s']==t0-15*M,'15 分前 moves the shared edge back 15 minutes',es)
    ok(pg.locator('#c-back button[aria-pressed="true"]').inner_text()=='15 分前','and stays marked')
    at17=pg.evaluate('t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}',t0-7*M)
    pg.fill('#c-at',at17); pg.dispatch_event('#c-at','change'); pg.wait_for_timeout(300)
    es=sorted(entries(pg),key=lambda e:e['s'])
    ok(abs(es[1]['s']-(t0-7*M))<M and es[0]['e']==es[1]['s'],'any minute from the 钟点 field',(es,at17))
    early=pg.evaluate('t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}',nowms-90*M)
    pg.fill('#c-at',early); pg.dispatch_event('#c-at','change'); pg.wait_for_timeout(300)
    ok('不能早于' in pg.locator('#c-err').inner_text() and sorted(entries(pg),key=lambda e:e['s'])[1]['s']==es[1]['s'],'earlier than the start of the stretch before: refused, nothing changes')
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(400)
    ok(len(entries(pg))==2,'still two stretches, end to end')
    # edit end time directly (时长 removed in 3.0)
    review(pg); pg.wait_for_timeout(300)
    pg.locator('.row.entry',has_text='杂事').first.click(); pg.wait_for_timeout(450)
    ok(pg.locator('#f-dur').count()==0,'3.0 edit panel has no 时长')
    s0=pg.input_value('#f-start')
    pg.fill('#f-end',pg.evaluate('([a])=>{const d=new Date(new Date(a).getTime()+33*60000);const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())}',[s0]))
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(400)
    e=[x for x in entries(pg) if x['k']=='misc'][0]; ok(abs(e['e']-e['s']-33*M)<M,'saved with that length',e)
    pg.set_viewport_size({'width':320,'height':640}); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    ok(pg.evaluate('document.documentElement.scrollWidth<=320'),'edit panel fits 320 px')
    ok(not pg._errs,'no errors (17)',pg._errs); ctx.close()
    # ---------- 18 (1.38) a running stretch can be ended from its edit panel, at a chosen minute ----------
    ctx,pg=fresh(br); pg.goto(BASE); tile(pg,'专业课'); pg.wait_for_timeout(200)
    review(pg); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    pg.fill('#f-start',pg.evaluate("(()=>{const d=new Date(Date.now()-100*60000);const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())})()"))
    ok(pg.locator('#f-endnow').inner_text()=='结束这一段','running stretch: 结束这一段 button')
    open_more(pg); pg.fill('#f-note','改了备注'); pg.click('#f-endnow'); pg.wait_for_timeout(200)
    ok(pg.locator('#f-end').count()==1 and pg.input_value('#f-note')=='改了备注','结束这一段 shows 结束 and keeps typed note')
    s0=pg.input_value('#f-start')
    pg.fill('#f-end',pg.evaluate('([a])=>{const d=new Date(new Date(a).getTime()+90*60000);const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())}',[s0]))
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(450)
    e=entries(pg); ok(len(e)==1 and e[0]['e'] is not None and e[0]['e']-e[0]['s']==90*60000 and e[0].get('n')=='改了备注','running stretch ended at start+90 min',e)
    ok(not pg._errs,'no errors (18)',pg._errs); ctx.close()
    # ---------- 20 (1.43) 起床精力: asked on the first open after 05:00 ----------
    ctx,pg=fresh(br,wake=True); pg.clock.install(time=datetime.datetime(2026,12,17,9,30,tzinfo=datetime.timezone.utc))
    pg.goto(BASE); n0=pg.evaluate('Date.now()')
    pg.evaluate("([n])=>{localStorage.setItem('tt.v1',JSON.stringify({v:4,items:null,days:{'2026-12-16':{e:[{id:'sl',k:'sleep',s:n-8*3600000,e:null}],u:1}}}))}",[n0])
    pg.goto(BASE); pg.clock.run_for(1500); pg.wait_for_timeout(300)
    ok(pg.locator('#wake-q').count()==0 and pg.locator('#overlay .sheet').count()==0,'(3.9) opening the App in the morning asks nothing')
    ok(not pg._errs,'no errors (20)',pg._errs); ctx.close()
    # ---------- 23 (2.1) one thing running: end it, change to the next, take it back; nights; WHOOP ----------
    P=lambda pg:[(r['name'],r['s'],r['e'],r['done'],r['skip']) for r in json.loads(pg.evaluate("localStorage.getItem('tt.plan')"))['rows']]
    OPT=lambda:[row(1,'起床流程',8,9.25,True),row(2,'升级（可选）',9.75,11.75),row(3,'午饭',11.75,13.25),row(4,'驾照20题',13.5,14)]
    ctx,pg,rl=at(10.5,OPT(),[('course',10.4,None)]); e0=E(pg)
    ok(tx(pg,'#now-name')=='专业课' and tx(pg,'#go-next')=='结束 专业课' and tx(pg,'#swap-next')=='换成 升级（可选）','timing 专业课 while the plan says 升级（可选）: the big button is about 专业课',tx(pg,'#hero'))
    a,b=pg.locator('#go-next').bounding_box(),pg.locator('#swap-next').bounding_box(); ok(b['y']>=a['y']+a['height'] and b['height']<a['height'] and b['height']>=44,'换成 is below and smaller',(a,b))
    pg.click('#swap-next'); go(pg)
    ok(E(pg)==[('course',10.4,10.5),('misc',10.5,None)] and '专业课' in tx(pg,'#just') and pg.locator('#just-undo').count()==1,'换成: ends 专业课 into #just card with 撤销',(E(pg),tx(pg,'#just')))
    pg.click('#just-undo'); go(pg); ok(E(pg)==e0 and tx(pg,'#go-next')=='结束 专业课' and pg.locator('#just').count()==0,'and it goes on from 10:24 as one stretch',E(pg))
    pg.click('#go-next'); go(pg)
    ok(E(pg)==[('course',10.4,10.5)] and not [k for k in ('en','hp') if k in entries(pg)[0]],'结束 stops the timer, starts nothing, and saves no level he has not chosen',entries(pg))
    ok(tx(pg,'#now-name')=='没有在记录' and tx(pg,'#go-next')=='选一件开始' and tx(pg,'#swap-next')=='开始 升级（可选）','nothing timed: an optional stretch does not take the big button',tx(pg,'#hero'))
    pg.click('#go-next'); go(pg,400); ok(pg.locator('#swap').count()==1,'选一件开始 opens 换一件'); pick_swap(pg,'驾照'); go(pg); ok(E(pg)[-1][0]=='theory','and starts one',E(pg)); bye(ctx,pg,'23 buttons')
    # 结束 taken back from #just; its minute put right by clicking #just edit
    ctx,pg,rl=at(16.5,DAY(),[('misc',16,None)]); pg.click('#go-next'); go(pg); ok(E(pg)==[('misc',16,16.5)] and pg.locator('#just-undo').count()==1 and pg.locator('#toast').count()==0,'结束 杂事: #just card with 撤销, no toast',tx(pg,'#just'))
    ok(tx(pg,'#go-next')=='开始 专业课 1','then the big button says 开始',tx(pg,'#go-next'))
    pg.click('#just .just-edit'); go(pg,400); ok(pg.input_value('#f-end').endswith('16:30'),'edit opens at the real end',pg.input_value('#f-end'))
    pg.fill('#f-end',pg.input_value('#f-end')[:11]+'16:20'); pg.click('#overlay .btn.primary'); go(pg); ok(E(pg)==[('misc',16,round(16+1/3,10))] or abs(E(pg)[0][2]-16-1/3)<.01,'and moves it',E(pg)); bye(ctx,pg,'23 end')
    ctx,pg,rl=at(16.5,DAY(),[('misc',16,None)]); pg.click('#go-next'); go(pg); pg.click('#just-undo'); go(pg); ok(E(pg)==[('misc',16,None)],'撤销 of 结束 goes on with it',E(pg)); bye(ctx,pg,'23 end undo')
    # 结束 on a stretch of the plan: done, later ones follow, one 撤销 for both
    ctx,pg,rl=at(14.5,DAY(),[('gym',14,None)]); p0=P(pg); pg.click('#go-next'); go(pg,900)
    ok(E(pg)==[('gym',14,14.5)] and rl.rows[1]['done'] and pg.locator('#just-undo').count()==1 and tx(pg,'#now-name')=='没有在记录','结束 健身: done in the plan, nothing else runs',(E(pg),tx(pg,'#just')))
    pg.click('#just-undo'); go(pg,1200); ok(E(pg)==[('gym',14,None)] and P(pg)==p0 and not rl.rows[1]['done'],'one 撤销 takes back both',(E(pg),P(pg))); bye(ctx,pg,'23 end plan')
    # 睡觉: two clock times, no date. A slip of the hour wheel (23 to 05) stays inside the night and cannot wipe the day before
    PREV=[('course',-12.95,-11.55),('misc',-11.55,-11.48),('life',-11.48,-9.8),('gym',-9.8,-0.1833),('sleep',-0.1833,8.1833),('misc',8.1833,None)]
    ctx,pg,rl=at(10.4,OPT(),PREV); e0=entries(pg); review(pg); go(pg)
    r0=tx(pg,'.row.entry:has-text("睡觉")'); ok('昨晚 23:49 → 今早 08:11' in r0 and '8:22' in r0 and '接前一天' not in r0,'the night is whole: 昨晚 to 今早',r0)
    pg.locator('.row.entry',has_text='睡觉').click(); go(pg,400)
    ok(pg.input_value('#f-start')=='23:49' and pg.input_value('#f-end')=='08:11' and pg.get_attribute('#f-start','type')=='time' and pg.locator('#f-dur').count()==0,'the fields hold the real times, no date',(pg.input_value('#f-start'),pg.input_value('#f-end')))
    ok(tx(pg,'#f-night')=='昨晚 23:49 → 今早 08:11，共 8 小时 22 分','and one line says the night',tx(pg,'#f-night'))
    pg.fill('#f-start','05:49'); go(pg,100); ok(tx(pg,'#f-night')=='今早 05:49 → 今早 08:11，共 2 小时 22 分','05:49 is this morning, not yesterday',tx(pg,'#f-night'))
    pg.fill('#f-start','00:49'); pg.click('#overlay .btn.primary'); go(pg); e1={e['id']:e for e in entries(pg)}
    ok(e1['x4']['s']==T(0,49) and all(e1[k]==next(x for x in e0 if x['id']==k) for k in ('x0','x1','x2','x3')),'a later start touches nothing else',E(pg)); 
    # a time that would remove others is refused, twice
    pg.locator('.row.entry',has_text='睡觉').click(); go(pg,400); pg.fill('#f-start','12:00'); n=E(pg); pg.click('#overlay .btn.primary'); go(pg,100); pg.click('#overlay .btn.primary'); go(pg,100)
    ok(E(pg)==n and '20 小时 11 分' in tx(pg,'#f-err') and '删掉' in tx(pg,'#f-force'),'20 hours over other records: 保存 is refused however often',(tx(pg,'#f-err'),tx(pg,'#f-force'))); bye(ctx,pg,'23 night edit')
    # the day before ends where the night begins, and the minutes of the night count once
    ctx,pg,rl=at(10.4,OPT(),PREV); review(pg); go(pg); pg.locator('.nav .round').first.click(); go(pg); ok('睡觉' not in tx(pg,'#day-list') and '专业课' in tx(pg,'#day-list'),'yesterday does not list the night',tx(pg,'main'))
    pg.locator('.nav .round').last.click(); go(pg); ok('8:22' in tx(pg,'#alloc') and '睡觉' in tx(pg,'#alloc'),'回顾: the whole night on the day he wakes up',tx(pg,'#alloc')); pg.locator('.nav .round').first.click(); go(pg); ok('睡觉' not in tx(pg,'#alloc'),'and none of it on the day before',tx(pg,'#alloc'))
    pg.click('.seg button:nth-child(2)'); go(pg); ok('8:22' in tx(pg,'#alloc'),'a week counts it once',tx(pg,'#alloc')); bye(ctx,pg,'23 night stats')
    # every way in to a time opens on the real one
    ctx,pg,rl=at(16.5,DAY(),[('life',-1.5,1.25),('course',12,13.5),('misc',15.5,None)]); review(pg); go(pg)
    D='2026-11-18T'
    pg.locator('.row.entry',has_text='专业课').click(); go(pg,400); ok((pg.input_value('#f-start'),pg.input_value('#f-end'))==(D+'12:00',D+'13:30'),'an ended stretch'); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); go(pg)
    pg.locator('.row.entry',has_text='杂事').click(); go(pg,400); ok(pg.input_value('#f-start')==D+'15:30' and pg.locator('#f-end').count()==0,'the running one'); pg.click('#f-endnow'); go(pg,200); ok(pg.input_value('#f-end')==D+'16:30','ended now'); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); go(pg,200); pg.click('#f-discard'); go(pg)
    pg.locator('.row.gap',has_text='13:30').click(); go(pg,400); ok((pg.input_value('#f-start'),pg.input_value('#f-end'))==(D+'13:30',D+'15:30'),'a gap'); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); go(pg)
    pg.locator('.nav .round').first.click(); go(pg); pg.locator('.row.entry',has_text='做饭吃饭').click(); go(pg,400); ok((pg.input_value('#f-start'),pg.input_value('#f-end'))==('2026-11-17T22:30',D+'01:15'),'across midnight'); bye(ctx,pg,'23 initial')
    ctx,pg,rl=at(16.5,[row(1,'午饭',12,13,True)],[('life',11,None)]); pg.click('#catch-keep'); go(pg); pg.click('#switch-toggle') if pg.locator('#switch-toggle').count() else None; go(pg,400); pick_swap(pg,'杂事'); go(pg); ok(pg.locator('#odd').count()==1 and pg.input_value('#odd-at')=='16:30','a stretch that looks wrong: its real end, not an empty clock',tx(pg,'#checkin')); bye(ctx,pg,'23 odd initial')
    # a level is not carried into a new stretch
    ctx,pg,rl=at(10.4,OPT(),[('sleep',-0.2,8.2),('course',10.38,None)]); pg.evaluate("(()=>{var o=JSON.parse(localStorage.getItem('tt.v1'));Object.values(o.days).forEach(d=>d.e.forEach(e=>{if(e.k==='sleep')e.en=6}));localStorage.setItem('tt.v1',JSON.stringify(o))})()"); pg.goto(BASE); go(pg,1500)
    review(pg); go(pg); pg.locator('.row.gap').first.click(); go(pg,400); pg.select_option('#f-item','misc'); pg.click('#overlay .btn.primary'); go(pg); m=[e for e in entries(pg) if e['k']=='misc']; ok(len(m)==1 and 'en' not in m[0] and 'en0' not in m[0],'补录 杂事 after 起床精力 6: no 6→6',m); bye(ctx,pg,'23 no carry')
    # WHOOP: he forgot. Still running, or ended when he switched
    def wh(h,ents,s,e,pre=None,mode='ok'):
        c,g_,q=at(h,OPT(),ents,pre=pre,mode='down'); q.mode=mode; q.sleep={'ok':True,'s':T(0,round(s*60)),'e':T(0,round(e*60))}; g_.goto(BASE); go(g_,1500); return c,g_,q
    ctx,pg,rl=wh(10.4,[('gym',-3,-0.2),('sleep',-0.2,None)],0.8,8.2)
    ok(E(pg)==[('gym',-3,-0.2),('sleep',0.8,8.2)] and pg.locator('#toast').count()==0,'(3.9) still running at 10:24: both ends from the band, nothing said',(E(pg),tx(pg,'#toast')))
    review(pg); go(pg); pg.locator('.row.entry',has_text='睡觉').first.click(); go(pg,400); pg.locator('#f-auto button').click(); go(pg,900); ok(E(pg)[-1]==('sleep',-0.2,None),'改回去: it runs again',E(pg)); pg.goto(BASE); go(pg,1500); ok(E(pg)[-1]==('sleep',-0.2,None),'and is not changed a second time',E(pg)); bye(ctx,pg,'23 whoop running')
    ctx,pg,rl=wh(11,[('sleep',-0.2,10.4),('misc',10.4,None)],0.8,8.2); ok(E(pg)==[('sleep',0.8,8.2),('misc',10.4,None)],'switched late: the end moves back, what he recorded after stays',E(pg))
    review(pg); go(pg); ok('手环记的' in tx(pg,'.row.entry:has-text("睡觉")') and pg.locator('.row.gap',has_text='08:12').count()==1,'the record says so, the time after is open to fill in',tx(pg,'main'))
    pg.locator('.row.entry',has_text='睡觉').click(); go(pg,400); ok('原来 23:48–10:24' in tx(pg,'#f-auto'),'its sheet says what it was',tx(pg,'#f-auto')); pg.locator('#f-auto button').click(); go(pg,900); ok(E(pg)==[('sleep',-0.2,10.4),('misc',10.4,None)],'改回去 puts it back',E(pg)); bye(ctx,pg,'23 whoop late')
    ctx,pg,rl=at(11,OPT(),[('sleep',-0.2,10.4),('misc',10.4,None)]); review(pg); go(pg); pg.locator('.row.entry',has_text='睡觉').click(); go(pg,400); pg.fill('#f-end','09:30'); pg.click('#overlay .btn.primary'); go(pg); rl.sleep={'ok':True,'s':T(0,48),'e':T(8,12)}; pg.goto(BASE); go(pg,1500)
    ok(E(pg)[0]==('sleep',-0.2,9.5),'a time he has set himself is never touched',E(pg)); bye(ctx,pg,'23 whoop hand')
    for nm,ents,s,e in (('another night',[('sleep',-0.2,10.4),('misc',10.4,None)],-24,-16),('a nap in the relay',[('sleep',-0.2,10.4),('misc',10.4,None)],9,10)):
        ctx,pg,rl=wh(11,ents,s,e); ok(E(pg)==ents,'left alone: '+nm,E(pg)); bye(ctx,pg,'23 whoop '+nm)
    for nm,x in (('ended about then',8.25),('later than his end',7)):
        ctx,pg,rl=wh(11,[('sleep',-0.2,x),('misc',x,None)],0.8,8.2); ok(E(pg)==[('sleep',0.8,x),('misc',x,None)],'(3.9) his own end stays, the beginning is the band\'s: '+nm,E(pg)); bye(ctx,pg,'23 whoop '+nm)
    ctx,pg,rl=wh(11,[('sleep',-0.2,10.4),('misc',10.4,None)],0.8,8.2); rl.sleep['e']=T(8,30); pg.clock.run_for(360000); go(pg); ok(E(pg)[0]==('sleep',0.8,8.5),'WHOOP corrects itself: followed',E(pg)); bye(ctx,pg,'23 whoop revised')
    # #just 起床精力 is open while WHOOP answers: the time is put right in it, what he has chosen stays
    ctx,pg,rl=at(10.4,OPT(),[('sleep',-0.2,None)]); rl.sleep={'ok':True,'s':T(0,48),'e':T(8,12)}; pg.click('#go-next'); go(pg); ok(pg.locator('#just .sl[aria-label="起床精力"]').count()==1,'结束 睡觉 asks 起床精力 in #just'); x,y=xy(pg,'起床精力',7,'#just'); pg.mouse.click(x,y); pg.clock.run_for(300000); go(pg)
    ok(pg.locator('#just').count()==1 and 'en' not in entries(pg)[0],'(3.7) not saved yet: the card stays, nothing is in the record',tx(pg,'main')); pg.click('#just-ok'); go(pg); ok(pg.locator('#just').count()==0,'(3.7) 保存 folds the card away',tx(pg,'main')); e=entries(pg)[0]; ok(e['e']==T(8,12) and e.get('en')==7,'and saves both',e); bye(ctx,pg,'23 whoop sheet')

    # ---------- 24 (2.2/3.0) one thing after another: simplified front page + 换一件 + 整理 ----------
    def seq(i,n,a,lv='必做',plan='',b=None,done=False): return {'id':str(i)*32,'name':n,'plan':plan,'level':lv,'start':I(T(0,round(a*60))),'end':None if b is None else I(T(0,round(b*60))),'done':done,'skip':False}
    def DAY(*more,done=()):
        r=[seq(1,'起床流程',8.5,'生活'),seq(2,'一道题',10,plan='约 30 分钟。平板打开 PDF，只做 D1'),seq(3,'过一遍英文',10.6,'应做','约 5 分钟'),seq(4,'午饭',11.75,'生活','约 1 小时 40 分钟，做饭加吃'),
           seq(5,'散步',14,'应做','约 20 分钟'),seq(6,'晚饭',18,'生活','约 1.5 小时'),seq(7,'再做 4 道题（可选）',19.5,'可丢','约 1 小时 5 分钟'),seq(8,'洗澡睡觉',23,'生活')]+list(more)
        for x in r: x['done']=int(x['id'][0]) in done
        return sorted(r,key=lambda x:x['start'])
    NIGHT=('sleep',-0.2,9.9)
    swap_names=lambda g,s='#swap-main': [x.strip().split('\n')[0] for x in g.locator(s+' .swap-row .what').all_inner_texts()]
    marks=lambda q: [(x['id'][0],x['done'],x['skip']) for x in q.ops('set')]
    go_label=lambda g: g.locator('#go-next').get_attribute('aria-label') or tx(g,'#go-next')
    # 3.4: the rest of the day stands below on the line, all of it behind the last row
    def rest(g):
        if not g.locator('#line-more').count(): return ''
        g.click('#line-more'); go(g,300); r='、'.join(swap_names(g)+swap_names(g,'#swap-extra')); g.locator('#overlay .scrim').click(position={'x':5,'y':5}); go(g,300); return r
    line=lambda g: g.locator('.ln.next .what').all_inner_texts()
    # late: nothing has expired, simplified front page
    ctx,pg,rl=at(15.5,DAY(done=(1,)),[NIGHT]); m=tx(pg,'main')
    ok(tx(pg,'#now-name')=='午饭' and tx(pg,'#go-next')=='开始' and go_label(pg)=='开始 午饭','15:30, nothing done: big button says 开始',m)
    ok('一道题、过一遍英文、散步、晚饭、洗澡' in rest(pg) and rest(pg).endswith('再做 4 道题'),'below: the rest in order, the optional last',rest(pg)); ok(line(pg)==['一道题','过一遍英文','散步'] and '还有 3 件' in tx(pg,'#line-more'),'(3.4) the next three on the line, how many more behind the last row',tx(pg,'main'))
    ok('11:45' not in m and '14:00' not in m and '没点' not in m and pg.locator('#tidy,#replan,#strip,#appt,#swap-next,#switch-toggle').count()==0,'clean 3.0 front page',m)
    pg.click('#line-now'); go(pg,300); ok('做饭加吃' in tx(pg,'#plan-how') and '约' not in tx(pg,'#plan-how'),'a tap on the name: how it is done',tx(pg,'#plan-how')); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); go(pg,300); pg.click('#line-more'); go(pg,300)
    ok(swap_names(pg)==['一道题','过一遍英文','散步','晚饭','洗澡睡觉'] and swap_names(pg,'#swap-extra')==['再做 4 道题'],'换一件 lists remaining and extra',(swap_names(pg),swap_names(pg,'#swap-extra')))
    ok('预计 1 小时 40 分' in m and '约 1 小时 30 分' in tx(pg,'#swap'),'换一件 shows estimates',tx(pg,'#swap'))
    pg.locator('#swap-main .swap-row',has_text='一道题').click(); go(pg); ok(E(pg)[-1]==('course',15.5,None) and tx(pg,'#go-next')=='结束' and go_label(pg)=='结束 一道题','running: the big button says 结束',(E(pg),tx(pg,'#go-next'),go_label(pg)))
    ok('15:30 开始，预计 30 分' in tx(pg,'#hero'),'began 15:30, about 30 minutes',tx(pg,'#hero'))
    pg.clock.run_for(29*60000); go(pg); pg.click('#go-next'); go(pg); ok(E(pg)[-1][2] is not None and marks(rl)==[('2',True,False)],'结束: the record stops, the thing is done',(E(pg),marks(rl)))
    ok(tx(pg,'#go-next')=='开始' and go_label(pg)=='开始 午饭' and rl.ops('shift')==[] and rl.ops('pull')==[],'the next one waits; nothing is moved on the server',rl.log); bye(ctx,pg,'24 late')
    # switching from 换一件 ends, ticks and begins in one tap; 撤销 takes all three back
    ctx,pg,rl=at(10.5,DAY(done=(1,)),[NIGHT,('course',10,None)]); pg.click('#line-more'); go(pg,300); pg.locator('#swap-main .swap-row',has_text='过一遍英文').click(); go(pg)
    ok(E(pg)[1:]==[('course',10,10.5),('misc',10.5,None)] and tx(pg,'#now-name')=='过一遍英文' and marks(rl)==[('2',True,False)],'换一件 pick: ended, ticked, begun',(E(pg),marks(rl)))
    ok('一道题' in tx(pg,'#just') and pg.locator('#just-undo').count()==1,'just card shows ended study with 撤销',tx(pg,'#just')); pg.click('#just-undo'); go(pg)
    ok(E(pg)[1:]==[('course',10,None)] and marks(rl)[-1]==('2',False,False) and tx(pg,'#now-name')=='一道题','撤销 puts all of it back',(E(pg),marks(rl))); bye(ctx,pg,'24 swap')
    # two in a row of the same item: 3.19, two things, two records
    ctx,pg,rl=at(20,DAY(done=(1,3,4,5,6)),[NIGHT,('course',19.5,None)]); pg.click('#line-more'); go(pg,300); pg.locator('#swap-extra .swap-row').first.click(); go(pg)
    ok(E(pg)[1:]==[('course',19.5,20),('course',20,None)] and tx(pg,'#now-name')=='再做 4 道题' and '20:00 开始' in tx(pg,'#hero') and marks(rl)==[('2',True,False)],'same item: the first ended and ticked, the second begun',(E(pg),tx(pg,'#hero'),marks(rl)))
    pg.click('#just-undo'); go(pg); ok(tx(pg,'#now-name')=='一道题' and '19:30 开始' in tx(pg,'#hero'),'and can be taken back',tx(pg,'#hero')); bye(ctx,pg,'24 same item')
    # stopped early
    ctx,pg,rl=at(14.2,DAY(done=(1,2,3,4)),[NIGHT,('gym',14.1,None)]); pg.click('#go-next'); go(pg); pg.click('#just-keep'); go(pg)
    ok(E(pg)[-1]==('gym',14.1,14.2) and go_label(pg)=='开始 散步','没做完，留着: the record stays, so does the thing',(E(pg),go_label(pg))); bye(ctx,pg,'24 early')
    # something else is on: never taken for a thing of the plan; the big button ends it
    ctx,pg,rl=at(15,DAY(done=(1,)),[NIGHT,('course',10,10.5),('fun',14.3,None)]); ok(go_label(pg)=='结束 娱乐' and '做了吗' not in tx(pg,'.app') and '一道题' in rest(pg) and marks(rl)==[],'(3.2) done but not ticked: stays on the line, no question, not ticked for him',tx(pg,'main')); bye(ctx,pg,'24 other')
    ctx,pg,rl=at(15,DAY(done=(1,)),[NIGHT,('misc',14.3,None)]); ok(tx(pg,'#now-name')=='杂事' and go_label(pg)=='结束 杂事','杂事 is not taken for 过一遍英文',tx(pg,'#hero')); pg.click('#go-next'); go(pg); ok(marks(rl)==[],'and ending it ticks nothing',marks(rl)); bye(ctx,pg,'24 misc')
    # a snack in the afternoon is not dinner
    ctx,pg,rl=at(15,DAY(done=(1,2,3,4)),[NIGHT,('life',14.9,None)]); ok(tx(pg,'#now-name')=='做饭吃饭' and '散步' in rest(pg),'15:00 做饭吃饭 is not 晚饭',tx(pg,'main')); bye(ctx,pg,'24 snack')
    # went on to something further down: what was passed over stays on the line, once, and nothing is asked
    ctx,pg,rl=at(15,DAY(done=(1,4)),[NIGHT,('gym',14.8,None)]); ok('做了' not in tx(pg,'.app') and rest(pg).startswith('一道题、过一遍英文') and tx(pg,'.app').count('一道题')==1,'passed over: listed once, not asked',tx(pg,'.app')); bye(ctx,pg,'24 passed')
    # 换一件 + 整理: pick to start, 做过了/不做/放回 stay in sheet with toast undo
    ctx,pg,rl=at(11,DAY(done=(1,)),[NIGHT]); pg.click('#line-more'); go(pg,300)
    ok('约 1 小时 40 分' in tx(pg,'#swap') and '11:45' not in tx(pg,'#swap'),'swap sheet estimates',tx(pg,'#swap'))
    pg.locator('#swap-main .swap-row',has_text='午饭').click(); go(pg); ok(tx(pg,'#now-name')=='午饭' and '做了吗' not in tx(pg,'.app') and marks(rl)==[],'chosen from the list: no question about the others',tx(pg,'main'))
    pg.click('#line-more'); go(pg,300); pg.click('#swap-tidy'); go(pg,200)
    ok('做饭加吃' in tx(pg,'#swap') and '午饭' in tx(pg,'#swap-main'),'tidy shows full note and includes running/first item',tx(pg,'#swap'))
    pg.locator('#swap-main .tidy-item',has_text='过一遍英文').locator('button',has_text='不做').click(); go(pg)
    ok(marks(rl)==[('3',False,True)] and pg.locator('#swap').count()==1 and '撤销' in tx(pg,'#toast') and '过一遍英文' in tx(pg,'#swap-did'),'不做 stays in sheet with undo toast',marks(rl))
    pg.locator('#swap-did .tidy-item',has_text='过一遍英文').locator('button',has_text='放回').click(); go(pg)
    ok('过一遍英文' in tx(pg,'#swap-main') and marks(rl)[-1]==('3',False,False) and '撤销' in tx(pg,'#toast'),'放回 puts it back with undo toast',marks(rl)); bye(ctx,pg,'24 sheet')
    # an appointment keeps its time: counted down on top, shown with clock time in 换一件, offered ten minutes before
    GP=seq(9,'GP 电话',14.6,'固定',b=14.85)
    ctx,pg,rl=at(12.8,DAY(GP,done=(1,2,3)),[NIGHT,('life',11.8,None)]); ok(pg.locator('.ln.fix').count()==1 and 'GP 电话' in tx(pg,'.ln.fix') and '14:36，还有 1 小时 48 分' in tx(pg,'.ln.fix'),'on the line with its time, counted down',tx(pg,'main'))
    pg.click('#line-more'); go(pg,300); ok(swap_names(pg)==['散步','GP 电话','晚饭','洗澡睡觉'] and '14:36–14:51' in tx(pg,'#swap-main'),'where the day will be by then with clock time',swap_names(pg))
    pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); go(pg,300); pg.clock.run_for(int(1.65*3600000)); go(pg)
    pg.click('#go-next'); go(pg); ok(go_label(pg)=='开始 GP 电话','ten minutes before it is next',tx(pg,'main')); bye(ctx,pg,'24 appointment')
    ctx,pg,rl=at(16,DAY(GP,done=(1,2,3,4)),[NIGHT,('fun',15.5,None)]); ok(pg.locator('.ln.fix').count()==0 and '做了吗' not in tx(pg,'.app') and '散步' in rest(pg),'over: no longer on top, not asked',tx(pg,'main')); bye(ctx,pg,'24 appointment over')
    ctx,pg,rl=at(13.9,DAY(GP,done=(1,2,3)),[NIGHT]); ok('会碰上' not in tx(pg,'main') and go_label(pg)=='开始 午饭','before it: the order goes on',tx(pg,'main')); bye(ctx,pg,'24 fits')
    # dinner is not offered in the afternoon
    ctx,pg,rl=at(14.5,DAY(done=(1,2,3,4,5)),[NIGHT]); ok(go_label(pg)=='选一件开始' and '晚饭' in rest(pg) and tx(pg,'#now-name')=='现在没有必做的','14:30: his own time until dinner',tx(pg,'main')); bye(ctx,pg,'24 free')
    ctx,pg,rl=at(17.8,DAY(done=(1,2,3,4,5)),[NIGHT]); ok(go_label(pg)=='开始 晚饭','17:48: dinner',tx(pg,'main')); bye(ctx,pg,'24 dinner')
    # the night: 洗澡, then 睡觉
    ctx,pg,rl=at(23.2,DAY(done=(1,2,3,4,5)),[NIGHT]); ok(go_label(pg)=='开始 洗澡','23:12: 洗澡',tx(pg,'main')); pg.click('#go-next'); go(pg)
    ok(tx(pg,'#now-name')=='洗澡' and go_label(pg)=='结束 洗澡' and marks(rl)==[],'洗澡 is only the first half',(tx(pg,'main'),marks(rl)))
    pg.clock.run_for(20*60000); go(pg); pg.click('#go-next'); go(pg); ok(go_label(pg)=='开始 睡觉' and marks(rl)==[],'then 睡觉',tx(pg,'main')); pg.click('#go-next'); go(pg)
    ok(E(pg)[-1][0]=='sleep' and marks(rl)==[('8',True,False)] and go_label(pg)=='结束 睡觉' and '做了吗' not in tx(pg,'.app'),'asleep: nothing is asked',(E(pg),marks(rl),tx(pg,'main'))); bye(ctx,pg,'24 night')
    # forgotten: one question; what he did not start from the plan is not ticked
    ctx,pg,rl=at(15.2,DAY(done=(1,)),[NIGHT,('course',10.2,None)]); ok('专业课几点结束的？' in tx(pg,'#hero') and '到现在 5 小时' in tx(pg,'#hero') and pg.locator('.line').count()==0,'left on for five hours',tx(pg,'#hero')[:200])
    set_end(pg,'10:42'); pg.click('#catch-go'); go(pg); ok(marks(rl)==[] and E(pg)[-1]==('course',10.2,10.7),'one tap: the record, no ticks',(E(pg),marks(rl)))
    pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(E(pg)[1:]==[('course',10.2,None)] and marks(rl)==[],'撤销',(E(pg),marks(rl))); bye(ctx,pg,'24 forgotten')
    ctx,pg,rl=at(10.2,DAY(done=(1,)),[NIGHT]); pg.click('#go-next'); go(pg); pg.clock.run_for(5*3600000); go(pg); ok('专业课几点结束的？' in tx(pg,'#hero') and '还在' in tx(pg,'#catch-keep'),'started from the plan: called by its name',tx(pg,'#hero')); set_end(pg,'10:42'); pg.click('#catch-go'); go(pg); ok(marks(rl)==[('2',True,False)],'and ticked, only that one',marks(rl))
    pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(E(pg)[-1][2] is None and marks(rl)[-1]==('2',False,False),'撤销 takes back both',(E(pg),marks(rl))); bye(ctx,pg,'24 forgotten own')
    ctx,pg,rl=at(11.6,DAY(done=(1,)),[NIGHT,('course',10.2,None)]); ok(go_label(pg)=='结束 一道题','84 minutes on a 30 minute thing is only slow',tx(pg,'#hero')); bye(ctx,pg,'24 slow')
    # yesterday's order is not today's
    OLD=[dict(x,start=I(int(datetime.datetime.fromisoformat(x['start']).timestamp()*1000)-864*10**5)) for x in DAY()]
    ctx,pg,rl=at(8.2,OLD,[('sleep',-0.2,None)]); ok( go_label(pg)=='结束 睡觉' and '一道题' not in tx(pg,'main'),"yesterday's plan is not offered",tx(pg,'main')); bye(ctx,pg,'24 old')
    # 计时 off
    ctx,pg,rl=at(11,DAY(done=(1,)),[NIGHT],init="try{localStorage.setItem('tt.mode','plan')}catch(e){}"); ok(tx(pg,'#go-next')=='做完 一道题' and '过一遍英文' in tx(pg,'#plan-list'),'计时 off: the order and one button',tx(pg,'main')); pg.click('#go-next'); go(pg); ok(tx(pg,'#go-next')=='做完 过一遍英文' and marks(rl)==[('2',True,False)] and len(entries(pg))==1,'ticked, nothing recorded',marks(rl)); bye(ctx,pg,'24 off')
    # offline: ticks wait, nothing is lost
    ctx,pg,rl=at(10.5,DAY(done=(1,)),[NIGHT,('course',10,None)]); rl.mode='down'; pg.click('#line-more'); go(pg,300); pg.locator('#swap-main .swap-row',has_text='过一遍英文').click(); go(pg); ok(tx(pg,'#now-name')=='过一遍英文','no answer from the relay: the page goes on',tx(pg,'main')); rl.mode='ok'; pg.goto(BASE); go(pg,1800); ok(marks(rl)==[('2',True,False)] and tx(pg,'#now-name')=='过一遍英文','the tick arrives later',(marks(rl),tx(pg,'#hero'))); bye(ctx,pg,'24 offline')
    # the plan gets its times back: the page follows the clock as before
    ctx,pg,rl=at(10.5,DAY(done=(1,)),[NIGHT,('course',10,None)]); 
    for x in rl.rows: x['end']=x['end'] or I(int(datetime.datetime.fromisoformat(x['start']).timestamp()*1000)+18*10**5)
    pg.goto(BASE); go(pg,1500); ok(pg.locator('#strip').count()==1 and tx(pg,'.phead h2')=='接下来','way back: end times in the plan',tx(pg,'main')); bye(ctx,pg,'24 back')
    # the clock of the second one ticks from its own start, not from that of the record
    ctx,pg,rl=at(20,DAY(done=(1,3,4,5,6)),[NIGHT,('course',19.5,None)]); pg.click('#line-more'); go(pg,300); pg.locator('#swap-extra .swap-row').first.click(); go(pg)
    pg.clock.run_for(5000); go(pg); ok(tx(pg,'#clock').replace('\n','').startswith('0:00'),'the second one: its clock starts at zero and stays there',tx(pg,'#clock')); bye(ctx,pg,'24 clock')
    # 改这一段: 开始 alone moves neither the end nor the stretch after it
    for to,h in (('14:32',14.53),('13:52',13.87)):
        ctx,pg,rl=at(20,DAY(done=(1,)),[NIGHT,('gym',14.2,18),('life',18,19)]); review(pg); go(pg); pg.locator('.row.entry',has_text='运动').click(); go(pg,400)
        d=pg.input_value('#f-start')[:11]; e=pg.input_value('#f-end'); pg.fill('#f-start',d+to); go(pg,100); ok(pg.input_value('#f-end')==e,'开始 '+to+': the end stays',pg.input_value('#f-end'))
        pg.click('#overlay .btn.primary'); go(pg); ok([(k,round(a,2),b) for k,a,b in E(pg)[1:]]==[('gym',h,18),('life',18,19)],'saved: the next one is where it was',E(pg)); bye(ctx,pg,'24 start '+to)
    # left open over night: 回顾 goes along to the new day, a day he turned to stays
    ctx,pg,rl=at(23.5,DAY(done=(1,)),[NIGHT]); review(pg); go(pg); a=tx(pg,'main .nav'); pg.clock.run_for(9*3600000); go(pg); ok('今天' in a and '今天' in tx(pg,'main .nav') and tx(pg,'main .nav')!=a,'next morning: 回顾 shows the new day',(a,tx(pg,'main .nav')))
    pg.locator('.nav .round').first.click(); go(pg); a=tx(pg,'main .nav'); pg.clock.run_for(3*60000); go(pg); ok('今天' not in a and tx(pg,'main .nav')==a,'the day before stays when chosen',tx(pg,'main .nav')); bye(ctx,pg,'24 day turns')
    ctx,pg,rl=at(11,DAY(done=(1,)),[NIGHT]); rl.sleep={'ok':False,'why':'none'}; go(pg,1500); pg.click('#line-more'); go(pg,300); pg.click('#swap-tidy'); go(pg,200); ok(pg.locator('#ai-bar,#ai-text').count()==0,'(3.8) no AI box in 整理',tx(pg,'#swap')); bye(ctx,pg,'24 relay')
    # the morning is over once he has studied: 起床流程 is asked about, not offered at noon
    ctx,pg,rl=at(11.9,DAY(),[NIGHT,('misc',8.2,10.4),('course',10.4,11.6),('fun',11.6,None)]); ok('起床流程' not in tx(pg,'.app')+rest(pg) and not any(r['done'] for r in rl.rows),'after studying the morning routine is neither next nor asked about',rest(pg)); pg.click('#line-more'); go(pg,300); pg.click('#swap-tidy'); go(pg,200); ok('起床流程' in tx(pg,'#swap'),'整理 still has it',tx(pg,'#swap')); bye(ctx,pg,'24 morning over')
    ctx,pg,rl=at(12,DAY(),[('sleep',-0.2,8.2),('misc',8.2,10.4),('course',10.4,11.6),('fun',11.6,None)]); ok('起床流程' not in rest(pg) and '起床流程' not in rest(pg),'at 12:00 morning routine is past and not asked',(rest(pg),rest(pg))); bye(ctx,pg,'24 morning past')
    ctx,pg,rl=at(9,DAY(),[NIGHT,('misc',8.2,None)]); ok('起床流程' in tx(pg,'#hero')+rest(pg) and '做了吗' not in tx(pg,'.app'),'in the morning it is there as before',tx(pg,'main')); bye(ctx,pg,'24 morning')
    # small phone, dark
    ctx,pg,rl=at(12.8,DAY(GP,done=(1,2,3)),[NIGHT,('life',11.8,None)],size=(320,640)); ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),'320 px: nothing sticks out'); bye(ctx,pg,'24 small')

    # ---------- 25 (2.2.1) an app that is only woken, never loaded, still finds the new version by itself ----------
    import http.server,threading,shutil,tempfile
    root=os.path.join(os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() and 'tests' in __file__ else os.path.join(os.getcwd(),'tests'),'..'); tmp=tempfile.mkdtemp()
    for f in ('sw.js','manifest.webmanifest','app-icon-180.png','app-icon-512.png'): shutil.copy(os.path.join(root,f),tmp)
    SRC=open(os.path.join(root,'index.html'),encoding='utf-8').read(); V=re.search(r"APP_VERSION='([^']+)'",SRC).group(1)
    def put(v): open(os.path.join(tmp,'index.html'),'w',encoding='utf-8').write(SRC.replace("APP_VERSION='"+V+"'","APP_VERSION='"+v+"'"))
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k): super().__init__(*a,directory=tmp,**k)
        def log_message(s,*a): pass
        def do_GET(s): (s.send_response(204),s.end_headers()) if 'favicon' in s.path else super().do_GET()
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); U='http://127.0.0.1:%d/'%srv.server_port
    ver=lambda g: g.evaluate("(document.documentElement.innerHTML.match(/APP_VERSION='([^']+)'/)||[])[1]")
    wake="Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__h===true});"
    def sleepwake(g): g.evaluate("window.__h=true;document.dispatchEvent(new Event('visibilitychange'));window.__h=false;document.dispatchEvent(new Event('visibilitychange'))")
    def until(g,v,s=9):
        for _ in range(int(s*5)):
            try:
                if ver(g)==v: return True
            except Exception: pass
            g.wait_for_timeout(200)
        return False
    for w,sw in (('allow','with the worker'),('block','without one')):
        put('A'); ctx=br.new_context(viewport={'width':390,'height':844},locale='zh-CN',service_workers=w); ctx.add_init_script(NOPROBE); ctx.add_init_script(wake+"try{localStorage.setItem('tt.wakeask','off')}catch(e){}")
        pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto(U); pg.wait_for_timeout(2500); pg.reload(); pg.wait_for_timeout(1500); n=[0]; pg.on('load',lambda *_:n.__setitem__(0,n[0]+1))
        sleepwake(pg); pg.wait_for_timeout(1500); ok(ver(pg)=='A' and n[0]==0,'woken, nothing new: stays '+sw,(ver(pg),n)); put('B'); pg.wait_for_timeout(300); pg.evaluate("Date.now=(f=>()=>f()+61000)(Date.now)")
        sleepwake(pg); ok(until(pg,'B'),'woken: the new version comes by itself '+sw,ver(pg)); pg.wait_for_timeout(9000); ok(n[0]==1 and ver(pg)=='B' and not errs,'and only one reload '+sw,(n,errs))
        # (2.3) a new fish tank is fetched for next time, the page stays
        os.makedirs(os.path.join(tmp,'tank'),exist_ok=True); tk=lambda t: open(os.path.join(tmp,'tank','index.html'),'w').write(t); g="fetch('tank/index.html?embed=1').then(r=>r.text())"; tk('one'); pg.evaluate(g); pg.wait_for_timeout(1300); tk('two!'); pg.evaluate(g); pg.wait_for_timeout(4500)
        ok(n[0]==1 and pg.evaluate(g.replace("embed=1'","embed=1',{cache:'no-cache'}"))=='two!','a new tank does not reload the page '+sw,n)
        # not under his fingers: a sheet that is open waits, closing it is the moment
        put('C'); pg.click('#line-more') if pg.locator('#line-more').count() else (review(pg), pg.wait_for_timeout(150), pg.locator('.row.gap').first.click()); pg.wait_for_timeout(500); busy=pg.locator('#overlay .sheet').count()>0; pg.evaluate("Date.now=(f=>()=>f()+61000)(Date.now)")
        sleepwake(pg); pg.wait_for_timeout(2500); ok(not busy or ver(pg)=='B','an open sheet is not taken away '+sw,(busy,ver(pg))); ctx.close()
    srv.shutdown(); shutil.rmtree(tmp)

    # ---------- 26 (2.3) the fish tank: it follows 开始 / 结束 / 睡觉 by itself, and the page never waits for it ----------
    ORD=lambda done=():[dict(row(i,n,h,h,i in done,plan='约 1 小时。'),end=None,level=lv) for i,n,h,lv in ((1,'起床流程',8.5,'必做'),(2,'专业课 1',13.5,'必做'),(3,'散步',15,'应做'),(4,'晚饭',18,'生活'))]
    NT=('sleep',-0.2,8.2)
    TK="()=>((JSON.parse(localStorage.getItem('cyberAquarium.v3')||'{}')).sim||{}).todayCheckins||null"
    SV="()=>({q:JSON.parse(localStorage.getItem('tt.tank.q')||'null'),c:((JSON.parse(localStorage.getItem('cyberAquarium.v3')||'{}')).sim||{}).todayCheckins||{}})"
    HID="Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__h===true});"
    def tank_until(pg,f,s=25):
        for _ in range(s*4):
            t=pg.evaluate(TK)
            if t and f(t): return True
            pg.wait_for_timeout(250)
        return False
    # 3.11: what he does chooses the picture; held, another one is chosen by hand and stays until the next thing
    def hold(pg,k):
        b=pg.locator('#tank').bounding_box(); pg.mouse.move(b['x']+b['width']/2,b['y']+b['height']/2); pg.mouse.down(); pg.clock.run_for(700); pg.wait_for_timeout(100); pg.mouse.up(); pg.wait_for_timeout(200); pg.click('.backs button[value=%s]'%k); go(pg,500)
    bar=lambda pg: pg.locator('.app.tank').count()==1
    ctx,pg,rl=at(13.6,ORD((1,)),[NT,('misc',8.2,13.5)],tank=True)
    ok(tank_until(pg,lambda t:t['wake'] and not t['study']) and bar(pg),'up: counted by itself, the work of the day is not'); pg.click('#go-next'); go(pg,300); ok(pg.get_attribute('#tank','aria-label')=='逆流','begun: the picture of studying'); hold(pg,'tank'); pg.wait_for_timeout(2500)
    ok(tank_until(pg,lambda t:not t['study'],3),'begun: not counted yet'); pg.clock.fast_forward(50*60000); pg.wait_for_timeout(300)
    pg.click('#go-next'); ok(tank_until(pg,lambda t:t['study']),'ended: counted'); pg.click('#just-undo'); ok(tank_until(pg,lambda t:not t['study'] and t['wake']),'撤销 takes it back in the tank too')
    pg.clock.run_for(1000); pg.click('#go-next'); ok(tank_until(pg,lambda t:t['study']),'ended again: counted again'); bye(ctx,pg,'26 day')
    # the phone is locked right after 睡觉: it waits in line and is counted for the evening it was pressed
    ctx,pg,rl=at(23.5,ORD((1,2,3,4)),[NT,('life',21.5,None)],tank=True,init=HID); tank_until(pg,lambda t:t['study'])
    pg.click('#line-more'); go(pg,300); ok('睡觉' not in tx(pg,'#swap'),'3.12: 睡觉 is not in the list, the band writes it'); pg.fill('#say','睡觉'); pg.evaluate("document.querySelector('#say-go').click()"); pg.clock.run_for(720); pg.evaluate("window.__h=true;document.dispatchEvent(new Event('visibilitychange'))"); pg.clock.run_for(300); pg.wait_for_timeout(500)
    x=pg.evaluate(SV); ok(pg.locator('#tank iframe').count()==0 and any(y['k']=='sleep' for y in x['q'] or []),'locked: the tank stops, 睡觉 waits',x)
    pg.evaluate("window.__h=false;document.dispatchEvent(new Event('visibilitychange'))"); ok(tank_until(pg,lambda t:t['sleep']),'back: counted'); bye(ctx,pg,'26 night')
    # a nap puts the light out while it lasts and is not the night
    ctx,pg,rl=at(18.5,ORD((1,2)),[NT,('life',8.2,18.4)],tank=True); tank_until(pg,lambda t:t['study']); pg.click('#line-more'); go(pg,300); pg.fill('#say','睡觉'); pg.click('#say-go'); go(pg); ok(tank_until(pg,lambda t:t['sleep']),'nap: light out')
    pg.clock.fast_forward(40*60000); pg.wait_for_timeout(300); pg.click('#go-next'); ok(tank_until(pg,lambda t:not t['sleep'] and t['study'] and t['wake']),'up after 40 minutes: not the night, the rest is kept'); bye(ctx,pg,'26 nap')
    # off in 设置; not there without a plan; a tank that cannot be loaded leaves the page as it was
    ctx,pg,rl=at(13.6,ORD((1,)),[NT],tank=True); gosetup(pg); go(pg,300); pg.click('#tank-switch'); gonow(pg); go(pg,300)
    ok(not bar(pg) and pg.locator('#tank iframe').count()==0,'switched off: gone'); bye(ctx,pg,'26 off')
    ctx,pg=fresh(br,tank=True); pg.goto(BASE); pg.wait_for_timeout(800); ok(not bar(pg) and pg.locator('#tank iframe').count()==0,'no sync address: no tank unless asked for'); ctx.close()
    ctx,pg,rl=at(13.6,ORD((1,)),[NT],tank=True,init="Object.defineProperty(navigator,'serviceWorker',{value:undefined});"); pg.route('**/tank/**',lambda r:r.fulfill(status=404,body='no')); pg.goto(BASE); pg.clock.run_for(30000); pg.wait_for_timeout(500); pg.clock.run_for(5000)
    ok(not bar(pg) and go_label(pg)=='开始 专业课 1','no tank to be had: the page as before',tx(pg,'main')); pg.click('#go-next'); go(pg); ok(go_label(pg)=='结束 专业课 1','and it works'); bye(ctx,pg,'26 no tank')
    # a new version waits while 撤销 is offered
    ctx,pg,rl=at(13.6,ORD((1,)),[NT],init=HID); src=open(os.path.join(os.getcwd(),'index.html'),encoding='utf-8').read(); src=re.sub(r"APP_VERSION='[^']+'","APP_VERSION='9'",src,count=1)
    pg.route(lambda u:'127.0.0.1' in u and 'icon' not in u and 'manifest' not in u,lambda rt:rt.fulfill(body=src,content_type='text/html; charset=utf-8')); pg.click('#go-next'); go(pg,300); pg.evaluate("Date.now=(f=>()=>f()+61000)(Date.now);window.__h=true;document.dispatchEvent(new Event('visibilitychange'));window.__h=false;document.dispatchEvent(new Event('visibilitychange'))"); go(pg,1000)
    is9=lambda: "APP_VERSION='9'" in pg.content(); ok(not is9() and pg.locator('#toast').count()==1,'撤销 is there: no reload'); pg.clock.run_for(12000); pg.wait_for_timeout(800); ok(is9(),'it is gone: the new version comes'); bye(ctx,pg,'26 update')

    # ---------- 27 (3.0 fix 4) past meals and morning routine in order mode ----------
    def F4(done=(),m_plan=''):
        r=[seq(1,'起床流程',8.5,'生活',m_plan),seq(2,'一道题（可丢）',10+23/60,'可丢','约 30 分钟'),
           seq(3,'午饭',11+50/60,'生活','约 1 小时 40 分钟'),seq(4,'GBA1 看懂总结',13.5,'必做','约 1 小时'),
           seq(5,'散步',14+40/60,'应做','约 20 分钟'),seq(6,'GBA1 核对 3 处',15+10/60,'必做','约 1 小时'),
           seq(7,'晚饭',18,'生活','约 1 小时 15 分钟'),seq(8,'洗澡睡觉',23,'生活')]
        for x in r: x['done']=int(x['id'][0]) in done
        return sorted(r,key=lambda x:x['start'])
    F4N=('sleep',-0.2,8.2)
    # scenario 1: 18:34 after ending 娱乐 at 18:33 -> 晚饭, no 午饭/起床流程, next starts with GBA1 看懂总结, 0 writes
    ctx,pg,rl=at(18+34/60,F4(),[F4N,('fun',18,18+33/60)])
    ok(go_label(pg)=='开始 晚饭' and '午饭' not in tx(pg,'main') and '起床流程' not in tx(pg,'main') and rest(pg).startswith('GBA1 看懂总结') and marks(rl)==[],'27 s1 18:34 dinner only',(go_label(pg),tx(pg,'main'),marks(rl))); bye(ctx,pg,'27 s1')
    # scenario 3: 18:34 pick 做饭吃饭 from 换一件 -> matches 晚饭, ends ticks 晚饭 not 午饭, next GBA1 看懂总结
    ctx,pg,rl=at(18+34/60,F4(),[F4N,('fun',18,18+33/60)])
    pg.click('#line-more'); go(pg,300); pick_swap(pg,'做饭吃饭'); go(pg)
    ok(tx(pg,'#now-name')=='晚饭' and go_label(pg)=='结束 晚饭','27 s3 matched dinner',tx(pg,'#hero'))
    pg.clock.run_for(5*60000); go(pg); pg.click('#go-next'); go(pg)
    ok(marks(rl)==[('7',True,False)] and go_label(pg)=='开始 GBA1 看懂总结','27 s3 ticks dinner only',(marks(rl),go_label(pg))); bye(ctx,pg,'27 s3')
    # scenario 4: 11:55, 起床流程 undone, idle -> 开始 午饭
    ctx,pg,rl=at(11+55/60,F4(),[F4N])
    ok(go_label(pg)=='开始 午饭','27 s4 11:55 lunch',go_label(pg)); bye(ctx,pg,'27 s4')
    # scenario 7: 16:29 lunch, 16:31 GBA1 看懂总结 without lunch
    ctx,pg,rl=at(16+29/60,F4(),[F4N])
    ok(go_label(pg)=='开始 午饭','27 s7 16:29 lunch',go_label(pg)); bye(ctx,pg,'27 s7a')
    ctx,pg,rl=at(16+31/60,F4(),[F4N])
    ok(go_label(pg)=='开始 GBA1 看懂总结' and '午饭' not in tx(pg,'main'),'27 s7 16:31 past lunch',(go_label(pg),tx(pg,'main'))); bye(ctx,pg,'27 s7b')
    # scenario 8: start lunch at 16:20, still eating at 16:40, end ticks lunch, 18:05 offers dinner
    ctx,pg,rl=at(16+20/60,F4(),[F4N]); pg.click('#go-next'); go(pg)
    pg.clock.run_for(20*60000); go(pg)
    ok(tx(pg,'#now-name')=='午饭' and go_label(pg)=='结束 午饭','27 s8 16:40 still lunch',tx(pg,'#hero'))
    pg.click('#go-next'); go(pg)
    ok(marks(rl)==[('3',True,False)],'27 s8 ticks lunch',marks(rl))
    pg.clock.run_for(85*60000); go(pg)
    ok(go_label(pg)=='开始 晚饭','27 s8 18:05 offers dinner',go_label(pg)); bye(ctx,pg,'27 s8')
    # a late lunch of an hour is lunch, not dinner: 18:05 still offers dinner
    ctx,pg,rl=at(16+20/60,F4(),[F4N]); pg.click('#go-next'); go(pg)
    pg.clock.run_for(60*60000); go(pg); pg.click('#go-next'); go(pg); pg.clock.run_for(45*60000); go(pg)
    ok(marks(rl)==[('3',True,False)] and go_label(pg)=='开始 晚饭','27 s8 an hour of late lunch is not dinner',(marks(rl),go_label(pg))); bye(ctx,pg,'27 s8b')
    # tomorrow's rows are already in the plan: its morning and lunch do not come before what is left of today
    ctx,pg,rl=at(18+34/60,F4()+[seq(9,'起床流程',32.5),seq('a','午饭',35.8,'生活','约 1 小时')],[F4N,('fun',18,18+33/60)])
    ok(go_label(pg)=='开始 晚饭' and rest(pg).startswith('GBA1 看懂总结'),'27 tomorrow does not come before today',(go_label(pg),rest(pg))); bye(ctx,pg,'27 tomorrow')
    ctx,pg,rl=at(20,F4(done=(1,2,3,4,5,6,7))+[seq(9,'起床流程',32.5),seq('a','午饭',35.8,'生活','约 1 小时')],[F4N,('fun',19,19.9)])
    ok(go_label(pg)=='开始 洗澡' and '起床流程' not in tx(pg,'main') and '午饭' not in tx(pg,'main'),'27 all done today: still not tomorrow',(go_label(pg),tx(pg,'main'))); bye(ctx,pg,'27 tomorrow b')
    # 饭后散步 is a walk, not a meal: dinner is still offered
    ctx,pg,rl=at(18+5/60,F4()+[seq(9,'饭后散步',19,'应做','约 20 分钟')],[F4N,('fun',17,18)])
    ok(go_label(pg)=='开始 晚饭' and '饭后散步' in rest(pg),'27 a walk after dinner is not a meal',(go_label(pg),rest(pg))); bye(ctx,pg,'27 walk')
    # 3.0.1: a meal at its hour comes before what is left: he is not asked whether the rest is done
    ctx,pg,rl=at(18+34/60,F4(),[F4N,('fun',18,18+33/60)]); pg.click('#go-next'); go(pg); pg.clock.run_for(40*60000); go(pg)
    ok(tx(pg,'#now-name')=='晚饭' and '做了吗' not in tx(pg,'.app') and marks(rl)==[],'27 at dinner: the rest is not asked about',(rest(pg),marks(rl))); bye(ctx,pg,'27 dinner ask')
    # scenario 11: dinner undone at 21:59, 22:01, 23:01
    ctx,pg,rl=at(21+59/60,F4(),[F4N]); ok(go_label(pg)=='开始 晚饭','27 s11 21:59 dinner',go_label(pg)); bye(ctx,pg,'27 s11a')
    ctx,pg,rl=at(22+1/60,F4(),[F4N]); ok(go_label(pg)=='开始 GBA1 看懂总结' and '晚饭' not in tx(pg,'main'),'27 s11 22:01 past dinner',(go_label(pg),tx(pg,'main'))); bye(ctx,pg,'27 s11b')
    ctx,pg,rl=at(23+1/60,F4(),[F4N]); ok(go_label(pg)=='开始 洗澡','27 s11 23:01 bedtime',go_label(pg)); bye(ctx,pg,'27 s11c')
    # scenario 13: 整理 shows past items in 今天处理过的 as 过点了 with 做了 button + undo
    ctx,pg,rl=at(18+34/60,F4(),[F4N,('fun',18,18+33/60)])
    pg.click('#line-more'); go(pg,300); pg.click('#swap-tidy'); go(pg,200)
    did_t=tx(pg,'#swap-did')
    ok('午饭' in did_t and '起床流程' in did_t and '过点了' in did_t and marks(rl)==[],'27 s13 tidy shows past items without writing',(did_t,marks(rl)))
    pg.locator('#swap-did .tidy-item',has_text='午饭').locator('button',has_text='做了').click(); go(pg)
    ok(marks(rl)==[('3',True,False)] and '已完成' in tx(pg,'#swap-did') and '撤销' in tx(pg,'#toast'),'27 s13 做了 ticks and toasts',(marks(rl),tx(pg,'#swap-did')))
    pg.locator('#toast button',has_text='撤销').click(); go(pg)
    ok(marks(rl)[-1]==('3',False,False) and '过点了' in tx(pg,'#swap-did'),'27 s13 undo restores 过点了',(marks(rl),tx(pg,'#swap-did'))); bye(ctx,pg,'27 s13')
    # scenario 16: late wake 03:00-12:20, at 12:25 offers 起床流程 and next is 午饭
    LATE=('sleep',3,12+20/60)
    ctx,pg,rl=at(12+25/60,F4(),[LATE])
    ok(go_label(pg)=='开始 起床流程' and rest(pg).startswith('午饭'),'27 s16 late wake 12:25 morning then lunch',(go_label(pg),rest(pg))); bye(ctx,pg,'27 s16')
    # scenario 17: late wake, 起床流程 done, at 12:50 offers 午饭
    ctx,pg,rl=at(12+50/60,F4(done=(1,)),[LATE])
    ok(go_label(pg)=='开始 午饭','27 s17 late wake 12:50 lunch',go_label(pg)); bye(ctx,pg,'27 s17')
    # scenario 18: late wake, 起床流程 约 1 小时, 15:19 -> 起床流程, 15:21 -> 午饭 without 起床流程
    ctx,pg,rl=at(15+19/60,F4(m_plan='约 1 小时'),[LATE])
    ok(go_label(pg)=='开始 起床流程','27 s18 15:19 morning',go_label(pg)); bye(ctx,pg,'27 s18a')
    ctx,pg,rl=at(15+21/60,F4(m_plan='约 1 小时'),[LATE])
    ok(go_label(pg)=='开始 午饭' and '起床流程' not in tx(pg,'main'),'27 s18 15:21 lunch no morning',(go_label(pg),tx(pg,'main'))); bye(ctx,pg,'27 s18b')

    # ---------- 28 (3.3) the background: the tank unless another one is chosen; the tank's account goes on behind it ----------
    LS=lambda pg,k: pg.evaluate("k=>localStorage.getItem(k)",k)
    SH="()=>{const f=document.querySelector('#tank iframe,#tankfull iframe');return !!(f&&f.contentWindow&&f.contentWindow.__shelter)}"
    def wait_js(pg,js,s=25):
        for _ in range(s*4):
            if pg.evaluate(js): return True
            pg.wait_for_timeout(250)
        return False
    def choose(pg,k): gosetup(pg); pg.click('#setup-tank'); pg.wait_for_timeout(300); pg.click('#tankfull .pick button[value=%s]'%k); pg.wait_for_timeout(300)
    DAY28=[NT,('misc',8.2,13.5)]
    ctx,pg,rl=at(13.6,ORD((1,)),DAY28,tank=True)
    ok(tank_until(pg,lambda t:t['wake']) and LS(pg,'tt.back') is None and pg.get_attribute('#tank','aria-label')=='鱼缸','nothing chosen: the tank')
    n0=pg.evaluate("[...document.querySelectorAll('.app button')].filter(b=>b.offsetParent).length"); choose(pg,'shelter')
    ok(LS(pg,'tt.back')=='shelter' and float(LS(pg,'tt.shelter.since'))==T(0,5*60) and wait_js(pg,SH),'设置, the opened picture: the shelter, counted from this morning',LS(pg,'tt.shelter.since'))
    pg.click('#tank-done'); gonow(pg); go(pg,300); ok(pg.get_attribute('#tank','aria-label')=='避难所' and pg.evaluate("[...document.querySelectorAll('.app button')].filter(b=>b.offsetParent).length")==n0,'今天 has no button more')
    wait_js(pg,SH); a=LS(pg,'tt.v1'); d0=json.loads(LS(pg,'tt.shelter.seen'))['done']; pg.click('#go-next'); go(pg,300); hold(pg,'shelter'); wait_js(pg,SH); pg.clock.fast_forward(50*60000); pg.wait_for_timeout(300); pg.click('#go-next'); go(pg,300)
    ok(any(x['k']=='study' for x in pg.evaluate(SV)['q'] or []),'the tank behind it has the work of the day waiting',pg.evaluate(SV))
    ok(wait_js(pg,"()=>JSON.parse(localStorage.getItem('tt.shelter.seen')).done>%d"%d0),'the shelter shows it'); pg.click('#just-undo'); go(pg,500)
    ok(not any(x['k']=='study' for x in pg.evaluate(SV)['q'] or []),'撤销 takes it out of the line',pg.evaluate(SV)); ok(wait_js(pg,"()=>JSON.parse(localStorage.getItem('tt.shelter.seen')).done==%d"%d0),'and out of the shelter')
    pg.clock.run_for(1000); pg.click('#go-next'); go(pg,300); choose(pg,'tank'); pg.click('#tank-done'); gonow(pg); ok(tank_until(pg,lambda t:t['study'] and t['wake']) and LS(pg,'tt.back')=='tank','back to the tank: it has missed nothing'); bye(ctx,pg,'28 day')
    # a stroke to the side on the picture brings the next one; up and down, a short one, or a tap do not; it lives like the tank does
    def stroke(pg,dx,dy=0):
        b=pg.locator('#tank').bounding_box(); x,y=b['x']+b['width']/2,b['y']+b['height']*.45; pg.mouse.move(x-dx/2,y-dy/2); pg.mouse.down(); pg.mouse.move(x,y); pg.mouse.move(x+dx/2,y+dy/2); pg.mouse.up(); pg.wait_for_timeout(200)
    nm=lambda pg: pg.get_attribute('#tank','aria-label')
    ctx,pg,rl=at(13.6,ORD((1,)),DAY28,tank=True); tank_until(pg,lambda t:t['wake']); a=LS(pg,'tt.v1'); stroke(pg,20,-160); ok(nm(pg)=='鱼缸' and LS(pg,'tt.back') is None,'up and down: not another picture',nm(pg))
    stroke(pg,-160); ok(nm(pg)=='鱼缸' and '按住' in tx(pg,'#toast'),'(3.11) to the side: nothing but a word on how it is done',nm(pg))
    hold(pg,'shelter'); ok(nm(pg)=='避难所' and pg.locator('#tankfull').count()==0 and pg.locator('#backs').count()==0 and tx(pg,'#tank')=='','held: the small pictures, the shelter, no word on the picture',(nm(pg),tx(pg,'#tank')))
    FR="()=>{try{return document.querySelector('#tank iframe').contentWindow.__fx.frames()}catch(e){return -1}}"
    ok(wait_js(pg,SH) and wait_js(pg,"()=>(%s)()>3"%FR),'it moves'); f0=pg.evaluate(FR); pg.wait_for_timeout(1500); ok(pg.evaluate(FR)>f0,'and goes on moving'); ok(LS(pg,'tt.v1')==a,'the records are as they were')
    pg.evaluate("document.querySelector('#tank iframe').contentWindow.document.getElementById('glCanvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()"); pg.wait_for_timeout(300); pg.clock.run_for(1000); pg.wait_for_timeout(500); ok(wait_js(pg,"()=>{const f=document.querySelector('#tank iframe');return !!(f&&f.contentWindow.__fx&&!f.contentWindow.__fx.lost())}"),'the drawing surface taken away: made anew')
    hold(pg,'tank'); ok(nm(pg)=='鱼缸' and LS(pg,'tt.back')=='tank','and back'); bye(ctx,pg,'28 stroke')
    # the shelter page only reads the records; a page that cannot be loaded leaves the rest as it was
    SHB=";localStorage.setItem('tt.back','shelter');localStorage.setItem('tt.shelter.since','%d');"%T(0,5*60)
    ctx,pg,rl=at(13.6,ORD((1,)),DAY28,tank=True,init=SHB); wait_js(pg,SH); a=LS(pg,'tt.v1'); pg.evaluate("document.querySelector('#tank iframe').contentWindow.__fx.play()"); pg.wait_for_timeout(500); ok(LS(pg,'tt.v1')==a,'the records are not touched'); bye(ctx,pg,'28 read only')
    ctx,pg,rl=at(13.6,ORD((1,)),DAY28,tank=True,init="Object.defineProperty(navigator,'serviceWorker',{value:undefined});"+SHB); pg.route('**/shelter/**',lambda r:r.fulfill(status=404,body='no')); pg.evaluate("localStorage.removeItem('tt.shelter.still')"); pg.goto(BASE); pg.clock.run_for(30000); pg.wait_for_timeout(500); pg.clock.run_for(5000)
    ok(not bar(pg) and go_label(pg)=='开始 专业课 1','no shelter to be had: the page as before'); pg.click('#go-next'); go(pg); pg.clock.fast_forward(50*60000); pg.wait_for_timeout(300); pg.click('#go-next'); go(pg,300); ok(any(x['k']=='study' for x in pg.evaluate(SV)['q'] or []),'and the tank still gets its share'); bye(ctx,pg,'28 no shelter')
    ctx,pg,rl=at(13.6,ORD((1,)),DAY28,tank=True,init=";localStorage.setItem('tt.back','nowhere');"); ok(tank_until(pg,lambda t:t['wake']),'an unknown name in tt.back: the tank'); bye(ctx,pg,'28 unknown')

    # ---------- 29 (3.15) the rest of the day stands below what runs; a tap on the lock screen asks (3.20); what was forgotten ends where the band shows it ----------
    PLAN29=lambda:[seq(1,'专业课 1',10,plan='约 1 小时。4 题：酶动力学'),seq(2,'午饭',12.75,'生活','约 1 小时。'),seq(3,'散步',14.5,'可丢','约 20 分钟。'),seq(4,'晚饭',18,'生活','约 1 小时。')]
    LATER=lambda g: g.locator('#later .lt .what').all_inner_texts()
    TAP=lambda g,i,t: g.evaluate("([i,t])=>caches.open('tt-knock').then(c=>c.put('tap',new Response(JSON.stringify({id:i,t:t}))))",[i,t])
    DAY29=[('sleep',-0.2,8.2),('misc',8.2,12.5),('life',12.5,None)]
    ctx,pg,rl=at(13,PLAN29(),DAY29); ok(LATER(pg)==['专业课 1','散步','晚饭'] and '酶动力学' in tx(pg,'#hero'),'lunch runs: the task with what it is about, then the rest in order, without the lunch',(LATER(pg),tx(pg,'#hero')))
    ok(pg.locator('#hero button').filter(has_text='结束').count()==1,'what runs keeps its own button'); pg.locator('#later .lt').nth(1).click(); go(pg,900); ok(E(pg)==DAY29[:2]+[('life',12.5,13),('gym',13,None)],'a tap on a row, 结束午饭，开始散步: lunch keeps its time',E(pg)); bye(ctx,pg,'29 later')
    ctx,pg,rl=at(14,PLAN29(),DAY29); i=[e['id'] for e in entries(pg) if e['e'] is None][0]; TAP(pg,i,T(14)); pg.goto(BASE); go(pg,1500); pg.wait_for_timeout(300); go(pg,900)
    ok(E(pg)[-1]==('life',12.5,None) and pg.locator('#tap-ask').count()==1,'tapped on the lock screen with the App shut: asked, nothing ended',E(pg)); pg.click('#tap-end'); go(pg,900); ok(E(pg)[-1]==('life',12.5,14),'做完了: ended',E(pg)); pg.click('#just-undo'); go(pg,900); pg.goto(BASE); go(pg,1500); ok(E(pg)[-1]==('life',12.5,None) and not pg.locator('#tap-ask').count(),'撤销, and the tap counts once',E(pg)); bye(ctx,pg,'29 tap')
    ctx,pg,rl=at(14,PLAN29(),DAY29); TAP(pg,'nobody',T(14)); pg.goto(BASE); go(pg,1500); ok(E(pg)[-1][2] is None,'a tap about something else ends nothing',E(pg)); bye(ctx,pg,'29 other')

    # ---------- 30 (3.17) one line down to now, two from there: the plan on the left, anything else on the right, he picks from either; one colour of dot; every sheet has a way out that can be seen ----------
    XS=lambda g,q: g.evaluate("q=>[...new Set([...document.querySelectorAll(q+' .dot')].filter(d=>d.getClientRects().length).map(d=>{const r=d.getBoundingClientRect();return Math.round(r.left+r.width/2)}))]",q)
    WHITE=lambda g: g.evaluate("[...document.querySelectorAll('#hero .dot')].filter(d=>getComputedStyle(d).backgroundColor=='rgb(255, 255, 255)').length")
    ctx,pg,rl=at(13,PLAN29(),DAY29); ok(len(XS(pg,'#later'))==1 and len(XS(pg,'#other'))==1 and XS(pg,'#later')[0]+100<XS(pg,'#other')[0] and pg.locator('#hero .fork svg').count()==2,'two lines from now on',(XS(pg,'#later'),XS(pg,'#other')))
    ok(WHITE(pg)==1 and pg.evaluate("[...new Set([...document.querySelectorAll('#hero .dot')].map(d=>getComputedStyle(d).borderColor))].length")<=2,'one dot is white, the others one grey',WHITE(pg))
    pg.click('#line-more'); go(pg,300); ok(pg.locator('#swap .btn.tb').first.inner_text()=='取消','the list can be left',tx(pg,'#swap')); pg.locator('#swap .btn.tb').first.click(); go(pg,300); ok(pg.locator('#overlay .sheet').count()==0 and tx(pg,'#now-name') in ('午饭','做饭吃饭'),'and nothing has changed',tx(pg,'#hero'))
    pg.click('#go-pause'); go(pg,300); pg.click('#pause-undo'); go(pg,300); ok(pg.locator('#clock').count()==1 and tx(pg,'#now-name') in ('午饭','做饭吃饭'),'a slip on 暂停: taken back',tx(pg,'#hero'))
    pg.locator('#later .lt',has_text='散步').click(); go(pg); ok(tx(pg,'#later #now-name')=='散步','he need not follow the order',tx(pg,'#hero'))
    pg.click('#line-more'); go(pg,300); pg.locator('#swap-temp button',has_text='娱乐').click(); go(pg); ok(tx(pg,'#other #now-name')=='娱乐' and WHITE(pg)==1 and '散步' in LATER(pg),'nor the plan: it runs on the right, the plan stays',tx(pg,'#hero')); ok(E(pg)[2:]==[('life',12.5,13),('fun',13,None)],'less than a minute of 散步: it is turned into it, not asked about',E(pg)); pg.click('#turn-undo'); go(pg); ok(E(pg)[-1]==('gym',13,None),'and back',E(pg)); bye(ctx,pg,'30 two lines')
    # two taps on a level make both ends that level; an old answer does not bring back what was just ended
    ctx,pg,rl=at(10.5,PLAN29(),[('sleep',-0.2,8.2),('course',10,None)],pre={'tt.begun':'1'*32,'tt.begun.at':'%s|%d'%('1'*32,T(10))}); pg.click('#go-next'); go(pg,900)
    n=[r for r in rl.rows if r['name']=='专业课 1'][0]; ok(n['done'],'he ended it: ticked',rl.rows); ok('接着做' not in tx(pg,'#hero') and LATER(pg)[0]=='午饭','and it is not offered again',tx(pg,'#hero'))
    TWO=lambda g,l,v,gap=120: (lambda p:(g.mouse.click(*p),g.clock.run_for(gap),g.mouse.click(*p)))(xy(g,l,v,'#just'))
    drag(pg,'精力',2,3,'#just'); pg.clock.run_for(1000); TWO(pg,'精力',1); ok(rv(pg,'精力','#just')=='1','2→3, two taps on 1: just 1',rv(pg,'精力','#just'))
    TWO(pg,'开心',10); ok(rv(pg,'开心','#just')=='10','nothing chosen, two taps on 10: 10',rv(pg,'开心','#just')); pg.clock.run_for(1000)
    TWO(pg,'开心',4,900); ok(rv(pg,'开心','#just')=='10→4','two slow taps: two single taps',rv(pg,'开心','#just')); pg.clock.run_for(1000)
    pg.mouse.click(*xy(pg,'开心',7,'#just')); drag(pg,'开心',7,5,'#just'); ok(rv(pg,'开心','#just')=='10→5','a tap, then a pull from there: a pull',rv(pg,'开心','#just')); bye(ctx,pg,'30 taps')

    # ---------- 31 (3.19) a tap on another thing changes nothing: a bar asks whether the first is over, or was never it ----------
    ASK=lambda g: g.locator('#swap-ask button').all_inner_texts()
    W31=lambda:[seq(1,'专业课：BIO',10,plan='约 1 小时。4 题'),seq(2,'午饭',12.75,'生活','约 1 小时。'),seq(3,'散步',14.5,'可丢','约 20 分钟。'),seq(5,'专业课：FOG',15,plan='约 1 小时。')]
    FUN=DAY29[:2]+[('fun',12.5,None)]; CUT=lambda b,at=14: FUN[:2]+[('fun',12.5,at),(b,at,None)]
    off=lambda g:(g.mouse.click(195,60),go(g,400))
    tap=lambda g,n:(g.locator('#later .lt,#later .next',has_text=n).first.click(),go(g,600))
    pick=lambda g,n:(g.click('#line-more'),go(g,300),g.locator('#swap-temp button',has_text=n).first.click(),go(g,800))
    os.makedirs('shots',exist_ok=True)
    ctx,pg,rl=at(14,W31(),FUN,ask=True); was=raw(pg)['days']; c0=tx(pg,'#clock'); tk0=[dict(r) for r in rl.rows]
    tap(pg,'BIO'); ok(ASK(pg)==['结束娱乐，开始专业课：BIO','前面记错了，整段改成专业课：BIO'],'the bar names both',ASK(pg)); ok(E(pg)==FUN and tx(pg,'#now-name')=='娱乐','and nothing has changed',E(pg)); pg.screenshot(path='shots/390.png')
    pg.clock.run_for(65000); ok(tx(pg,'#clock')!=c0 and ASK(pg),'the clock goes on behind it',(c0,tx(pg,'#clock')))
    off(pg); ok(pg.locator('#overlay .sheet').count()==0 and raw(pg)['days']==was and rl.rows==tk0 and tx(pg,'#now-name')=='娱乐' and pg.locator('#turn-undo').count()==0,'a tap beside it: away, not a second lost',E(pg))
    pg.goto(BASE); go(pg,1500); ok(raw(pg)['days']==was,'nor after opening again'); tap(pg,'BIO'); pg.goto(BASE); go(pg,1500); ok(E(pg)==FUN and not ASK(pg),'opened again with the bar up: it runs on',E(pg))
    pg.locator('#later .lt,#later .next',has_text='BIO').first.click(); pg.wait_for_timeout(60); pg.click('#ask-end-start'); pg.mouse.click(195,60); go(pg,300); ok(E(pg)==FUN and len(ASK(pg))==2,'the second half of a double tap neither answers nor shuts it',E(pg)); go(pg,600)
    n0=14+1/60; pg.click('#ask-end-start'); go(pg,900); e=E(pg); ok(e[:2]==FUN[:2] and e[2][:2]==('fun',12.5) and e[2][2]==e[3][1]>=14 and e[3][0]=='course' and e[3][2] is None and len(e)==4,'结束娱乐，开始专业课: 娱乐 keeps its time, the other begins now',e)
    ok(tx(pg,'#now-name')=='专业课：BIO','it runs under its own name',tx(pg,'#hero')); pg.screenshot(path='shots/after.png'); pg.goto(BASE); go(pg,1500); ok(E(pg)==e,'and is still so after opening again',E(pg)); bye(ctx,pg,'31 bar')
    # 撤销 after it; the thing that ends is ticked and rated as 结束 does it
    ctx,pg,rl=at(14,W31(),FUN,ask=True); tap(pg,'BIO'); pg.click('#ask-end-start'); go(pg,900); ok('已结束 娱乐，开始 专业课：BIO' in tx(pg,'#toast'),'what it says',tx(pg,'#toast')); pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(E(pg)==FUN,'撤销: 娱乐 runs on as if nothing had been',E(pg)); bye(ctx,pg,'31 undo')
    B31={'tt.begun':'1'*32,'tt.begun.at':'%s|%d'%('1'*32,T(10)),'tt.didname':json.dumps({'x1':{'n':'专业课：BIO','t':T(10)}})}
    ctx,pg,rl=at(11.5,W31(),[('sleep',-0.2,8.2),('course',10,None)],ask=True,pre=B31); ok(tx(pg,'#now-name')=='专业课：BIO','BIO runs',tx(pg,'#hero')); pick(pg,'娱乐'); ok(ASK(pg)[:1]==['结束专业课：BIO，开始娱乐'],'from the list too',ASK(pg)); ok(not rl.rows[0]['done'],'not ticked yet')
    pg.click('#ask-end-start'); go(pg,900); ok(rl.rows[0]['done'] and not rl.rows[1]['done'],'ended: ticked',rl.rows); ok(pg.locator('#just .sl').count()==2 and 'BIO' in tx(pg,'#just') and '刚结束' in tx(pg,'#just'),'and rated on the card, as after 结束',tx(pg,'#just')); pg.screenshot(path='shots/just.png')
    pg.click('#just-undo'); go(pg,900); ok(E(pg)[-1]==('course',10,None) and len(E(pg))==2 and not rl.rows[0]['done'] and tx(pg,'#now-name')=='专业课：BIO','撤销: tick and record are both back',(E(pg),rl.rows[0]['done'])); bye(ctx,pg,'31 rated')
    # the whole stretch was the other thing
    ctx,pg,rl=at(14,W31(),FUN,ask=True); tap(pg,'散步'); pg.click('#ask-turn'); go(pg,900); ok(E(pg)==FUN[:2]+[('gym',12.5,None)] and tx(pg,'#now-name')=='散步','整段改成散步: one record, same beginning',E(pg)); pg.click('#turn-undo'); go(pg); ok(E(pg)==FUN and tx(pg,'#now-name')=='娱乐','撤销 there',E(pg))
    # a sentence of his own; 杂事 held and slid; the same thing again; the row's own page
    pg.click('#line-more'); go(pg,300); pg.fill('#say','给房东打电话问暖气什么时候修'); pg.click('#say-go'); go(pg,900); ok(ASK(pg)[:1]==['结束娱乐，开始给房东打电话问暖气什么时候修'],'his own words',ASK(pg)); pg.screenshot(path='shots/long.png'); off(pg); ok(E(pg)==FUN,'put away',E(pg))
    pg.click('#line-more'); go(pg,300); b=pg.locator('#swap-temp .parts').first.bounding_box(); x,y=b['x']+b['width']/2,b['y']+b['height']/2; pg.mouse.move(x,y); pg.mouse.down(); pg.clock.run_for(500); up='往上' in tx(pg,'#parts'); pg.mouse.move(x,y+(-50 if up else 50),steps=4); pg.mouse.up(); go(pg,900); ok(ASK(pg)[:1]==['结束娱乐，开始洗漱'] and E(pg)==FUN,'杂事 slid to 洗漱',(ASK(pg),E(pg))); pg.click('#ask-end-start'); go(pg,900); ok(E(pg)==CUT('wash') or E(pg)[-1][0]=='wash' and E(pg)[2][0]=='fun','and begun',E(pg)); bye(ctx,pg,'31 others')
    ctx,pg,rl=at(14,W31(),FUN,ask=True); pg.click('#line-more'); go(pg,300); pg.click('#swap-tidy'); go(pg,300); pg.screenshot(path='shots/tidy.png'); bye(ctx,pg,'31 tidy')
    # less than a minute: as before, turned at once, with a way back. 暂停 asks nothing of the kind
    ctx,pg,rl=at(14,W31(),DAY29[:2]+[('fun',13.995,None)],ask=True); tap(pg,'BIO'); ok(not ASK(pg) and [x[0] for x in E(pg)][-1]=='course' and len(E(pg))==3,'seconds after a wrong tap: it becomes the right one',E(pg)); bye(ctx,pg,'31 minute')
    ctx,pg,rl=at(14,W31(),FUN,ask=True); pg.click('#go-pause'); go(pg,400); ok(tx(pg,'#sheet-title')=='中途去干什么？' and E(pg)[-1]==('fun',12.5,14),'暂停 is as it was',E(pg)); pg.locator('#swap-temp button',has_text='杂事').first.click(); go(pg,900); ok(not ASK(pg) and E(pg)[-1]==('misc',14,None),'nothing runs, nothing to ask',(ASK(pg),E(pg)))
    pg.clock.run_for(120000); pg.click('#line-mid'); go(pg,300); pg.locator('#swap-temp button',has_text='运动').first.click(); go(pg,900); ok(ASK(pg)[:1]==['结束杂事，开始运动'],'in between, one thing to another: asked',ASK(pg)); off(pg); pg.click('#go-next'); go(pg,900); ok(not ASK(pg) and E(pg)[-1][0]=='fun' and E(pg)[-1][2] is None,'接着做 goes straight back',(ASK(pg),E(pg))); bye(ctx,pg,'31 pause')
    # ended meanwhile: on the lock screen, or on another page
    ctx,pg,rl=at(14,W31(),FUN,ask=True); tap(pg,'BIO'); i=[x['id'] for x in entries(pg) if x['e'] is None][0]; TAP(pg,i,T(14)); pg.evaluate("window.__h=true;document.dispatchEvent(new Event('visibilitychange'));window.__h=false;document.dispatchEvent(new Event('visibilitychange'))"); go(pg,2500); go(pg,900); ok(not ASK(pg) and E(pg)==FUN and pg.locator('#tap-ask').count()==1,'a tap on the lock screen: its question takes the place of this one',(ASK(pg),E(pg))); pg.click('#tap-end'); go(pg,900); ok(E(pg)==FUN[:2]+[('fun',12.5,14)],'and ends it',E(pg)); bye(ctx,pg,'31 lock')
    ctx,pg,rl=at(14,W31(),FUN,ask=True); tap(pg,'BIO'); q=ctx.new_page(); q.clock.install(time=T(14,1)/1000); q.route('https://relay.test/**',rl); q.goto(BASE); go(q,1500); q.click('#go-next'); go(q,900); pg.wait_for_timeout(300); go(pg,900); ok(not ASK(pg) and E(pg)[-1][2] is not None and len(E(pg))==3,'ended on another page: the bar is gone',(ASK(pg),E(pg))); bye(ctx,pg,'31 other page')
    # the older kind of plan, the page without a plan, and 换成
    TM=lambda:[row(1,'晨间',8,9,True),row(2,'健身',14,15),row(3,'洗澡',15,15.5),row(4,'专业课 1',16,18)]; GY=[('gym',14,None)]
    ctx,pg,rl=at(14.8,TM(),GY,ask=True); ok(pg.locator('#swap-next').count()==1,'a plan with end times: 换成 stands there',tx(pg,'#hero')); pg.click('#swap-next'); go(pg,600); ok(ASK(pg)[:1]==['结束健身，开始洗澡'] and E(pg)==GY and not rl.rows[1]['done'],'and asks too',(ASK(pg),E(pg),tx(pg,'#hero'))); off(pg); ok(E(pg)==GY,'put away')
    pg.click('#swap-next'); go(pg,600); pg.click('#ask-end-start'); go(pg,900); ok(E(pg)[0][:2]==('gym',14) and E(pg)[0][2] is not None and len(E(pg))==2 and rl.rows[1]['done'],'ended, ticked and begun',(E(pg),rl.rows[1])); bye(ctx,pg,'31 times')
    ctx,pg,rl=at(14.5,TM(),[('gym',14,None)],mode='old',ask=True); tile(pg,'娱乐'); go(pg,600); ok(ASK(pg)==['结束运动，开始娱乐','前面记错了，整段改成娱乐'] and E(pg)==[('gym',14,None)],'no plan at all',(ASK(pg),E(pg))); pg.click('#ask-turn'); go(pg,900); ok(E(pg)==[('fun',14,None)],'turned',E(pg)); pg.locator('#toast button',has_text='撤销').click(); go(pg); ok(E(pg)==[('gym',14,None)],'and back',E(pg))
    tile(pg,'娱乐'); go(pg,600); pg.click('#ask-end-start'); go(pg,900); ok([x[0] for x in E(pg)]==['gym','fun'] and E(pg)[-1][2] is None,'ended and begun',E(pg)); bye(ctx,pg,'31 no plan')
    O31=lambda:[seq(1,'起床流程',8.5,done=True),seq(2,'专业课 1',10),seq(3,'专业课 2',13),seq(4,'睡觉',23.5)]
    ctx,pg,rl=at(11,O31(),[('course',10,None)],ask=True,pre={'tt.begun':'2'*32,'tt.begun.at':'%s|%d'%('2'*32,T(10))}); pg.locator('#hero .next',has_text='专业课 2').first.click(); go(pg,600); ok(ASK(pg)[:1]==['结束专业课 1，开始专业课 2'] and not rl.rows[1]['done'],'an order with its morning and night, two of one kind',(ASK(pg),tx(pg,'#hero'))); pg.click('#ask-end-start'); go(pg,900); ok(E(pg)==[('course',10,11),('course',11,None)] and rl.rows[1]['done'],'two records, the first ticked',(E(pg),rl.rows[1])); bye(ctx,pg,'31 order')
    # one of them the plain kind, the other its row in the plan: two records, now and after opening again, and 撤销 gives the first back
    K31=DAY29[:2]+[('course',12.5,None)]
    ctx,pg,rl=at(14,W31(),K31,ask=True); tap(pg,'BIO'); ok(ASK(pg)[:1]==['结束专业课，开始专业课：BIO'],'专业课, then BIO',ASK(pg)); pg.click('#ask-end-start'); go(pg,900); ok(E(pg)==K31[:2]+[('course',12.5,14),('course',14,None)] and tx(pg,'#now-name')=='专业课：BIO','two records',(E(pg),tx(pg,'#hero')))
    pg.goto(BASE); go(pg,1500); ok(E(pg)==K31[:2]+[('course',12.5,14),('course',14,None)],'still two after opening again',E(pg)); pg.click('#just-undo'); go(pg,900); ok(E(pg)==K31 and tx(pg,'#now-name')=='专业课','撤销: 专业课 runs on',(E(pg),tx(pg,'#hero'))); bye(ctx,pg,'31 kind and row')
    ctx,pg,rl=at(11.5,W31(),[('sleep',-0.2,8.2),('course',10,None)],ask=True,pre=B31); pick(pg,'专业课'); ok(ASK(pg)[:1]==['结束专业课：BIO，开始专业课'],'and the other way',ASK(pg)); pg.click('#ask-end-start'); go(pg,900); ok(E(pg)[1:]==[('course',10,11.5),('course',11.5,None)] and rl.rows[0]['done'],'two records, BIO ticked',(E(pg),rl.rows[0]['done'])); bye(ctx,pg,'31 row and kind')
    BED=lambda:[seq(1,'起床流程',8.5,done=True),seq(2,'洗澡睡觉',23)]
    ctx,pg,rl=at(23.2,BED(),[('wash',22,None)],ask=True); pg.locator('#hero .next').first.click(); go(pg,900); ok(not ASK(pg) and E(pg)==[('wash',22,None)],'洗漱 is the bath: it goes on, nothing is asked',(ASK(pg),E(pg),tx(pg,'#hero'))); bye(ctx,pg,'31 bath')
    # small screens, both schemes
    for sc in ('light','dark'):
        ctx,pg,rl=at(14,W31(),FUN,size=(320,568),ask=True,scheme=sc); pick(pg,'实验室项目'); pg.wait_for_timeout(450)
        d=pg.evaluate("()=>{const q=document.getElementById('swap-ask');if(!q)return null;const r=q.getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,q.scrollWidth-q.clientWidth,Math.round(r.left),Math.round(innerWidth-r.right),Math.round(innerHeight-r.bottom),...[...q.querySelectorAll('button')].map(b=>[b.scrollWidth-b.clientWidth,b.offsetHeight>=44])]}")
        ok(d and d[:5]==[0,0,0,0,0] and all(x[0]<=0 and x[1] for x in d[5:]),'320 px, '+sc,d); pg.screenshot(path='shots/320-%s.png'%sc); bye(ctx,pg,'31 '+sc)

    # ---------- 32 (3.20) a tap on the lock screen ends nothing by itself; what comes next is named, its material opens with one tap, a break has an end ----------
    W32=lambda:[seq(1,'专业课：BIO',10,plan='约 50 分钟。打开这一行，点「第 3 段」整份复制。做 14 题'),seq(2,'午饭',12.75,'生活','约 1 小时。'),seq(5,'求职：登录',15,plan='约 10 分钟。填一页')]
    NOW=lambda g: g.evaluate("()=>caches.open('tt-knock').then(c=>c.match('now')).then(r=>r?r.json():null)")
    TB=lambda g: g.locator('#tap-ask button').all_inner_texts()
    def tapped(g,t,wait=1500): TAP(g,[x['id'] for x in entries(g) if x['e'] is None][0],t); g.goto(BASE); go(g,wait); g.wait_for_timeout(300); go(g,900)
    C32=[('sleep',-0.2,8.2),('course',10,None)]; ACC={'tt.acc':json.dumps({'from':'2026-12-01','slots':[],'off':1,'on':1,'ok':1})}; NOPUSH='delete window.PushManager;'  # reminders on, as on his phone; the browser here cannot subscribe
    ctx,pg,rl=at(11.25,W32(),C32,pre=B31); tapped(pg,T(11.25)); ok(E(pg)==C32 and TB(pg)==['做完了','还在做'],'a study stretch: asked, and it runs on',(E(pg),TB(pg))); pg.screenshot(path='shots/tap.png')
    pg.click('#tap-on'); go(pg,400); ok(E(pg)==C32 and not TB(pg) and not rl.rows[0]['done'],'还在做: not a second lost, not ticked',E(pg)); pg.goto(BASE); go(pg,1500); ok(not TB(pg),'and not asked twice')
    tapped(pg,pg.evaluate('Date.now()')); pg.mouse.click(195,60); go(pg,400); ok(E(pg)==C32 and not TB(pg),'a tap beside it: the same',E(pg))
    tapped(pg,pg.evaluate('Date.now()')); pg.click('#tap-end'); go(pg,900); ok(E(pg)[-1][2] is not None and rl.rows[0]['done'] and pg.locator('#just .sl').count()==2,'做完了: ended, ticked, rated',(E(pg),tx(pg,'#just'))); bye(ctx,pg,'32 study')
    ctx,pg,rl=at(12,W32(),C32,pre=B31); tapped(pg,T(11.5)); pg.click('#tap-end'); go(pg,900); ok(E(pg)[-1]==('course',10,11.5),'the App opened late: it ended when he tapped',E(pg)); bye(ctx,pg,'32 late')
    L32=[('sleep',-0.2,8.2),('life',12.5,None)]
    ctx,pg,rl=at(14,W32(),L32,pre=ACC,init=NOPUSH); go(pg,1500); go(pg,1500); ok((NOW(pg) or {}).get('nx')=='专业课：BIO','the lock screen can name what comes next',NOW(pg)); tapped(pg,T(14)); ok(TB(pg)==['做完了，开始专业课：BIO','做完了，先不开始下一件','还在做'],'after a meal: on to the next with one tap',TB(pg)); pg.screenshot(path='shots/tap-next.png')
    pg.click('#tap-next'); go(pg,900); e=E(pg); ok(e[1][0]=='life' and e[1][2]==e[2][1] and e[2][0]=='course' and e[2][2] is None and tx(pg,'#now-name')=='专业课：BIO','ended, and the next begun at the same moment',e)
    m=pg.locator('#hero a.mat'); ok(m.count()==1 and m.get_attribute('href')=='https://www.notion.so/'+'1'*32 and m.get_attribute('target')=='_blank','its page is one tap away',tx(pg,'#hero')); pg.screenshot(path='shots/mat.png'); bye(ctx,pg,'32 meal')
    ctx,pg,rl=at(14,W32(),L32); tapped(pg,T(14)); q=ctx.new_page(); q.clock.install(time=T(14,1)/1000); q.route('https://relay.test/**',rl); q.goto(BASE); go(q,1500); q.click('#go-next'); go(q,900); go(pg,900); ok(not TB(pg) and len(E(pg))==2,'ended on another page: the question goes',(TB(pg),E(pg))); bye(ctx,pg,'32 other page')
    # he said that he is still at it: nothing that is worked out ends it before that, and it is not asked again at once
    ctx,pg,rl=at(12.45,W32(),C32,pre=B31); tapped(pg,T(12,27)); pg.click('#tap-on'); go(pg,900); ok(E(pg)==C32 and not pg.locator('#catch-go').count(),'还在做 after two hours: no other question about it',tx(pg,'#hero')); ok('"t":' in str(pg.evaluate("localStorage.getItem('tt.keep')")),'kept')
    TAP(pg,[x['id'] for x in entries(pg) if x['e'] is None][0],T(12,27)); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); go(pg,2500); ok(not TB(pg),'a second reminder tapped before the answer: answered as well',TB(pg)); bye(ctx,pg,'32 kept')
    # a workout from the band, and the night, do not go back before it either
    G32=[('sleep',-0.2,8.2),('gym',17,None)]
    for said in (True,False):
        ctx,pg,rl=at(17+50/60,W32(),G32); rl.work={'ok':True,'list':[{'id':'w1','s':T(17,5),'e':T(17,40),'n':'Strength'}]}
        if said: tapped(pg,T(17,50)); pg.click('#tap-on'); go(pg,900)
        pg.clock.fast_forward(10*60000); pg.goto(BASE); go(pg,3000); go(pg,900); ok(E(pg)[-1][2]==(None if said else 17+40/60),'a workout of 17:05 to 17:40, '+('and at 17:50 he was still at it' if said else 'nothing said: it ends there'),E(pg)); bye(ctx,pg,'32 band')
    N32=[('sleep',-24*d-1/6,-24*d+8) for d in range(6,-1,-1)]+[('life',9,10),('course',21,None)]
    for said in (True,False):
        ctx,pg,rl=at(24+40/60,W32(),N32)
        if said: tapped(pg,T(24,40)); pg.click('#tap-on'); go(pg,900)
        pg.clock.fast_forward(int(8.5*3600000)); pg.goto(BASE); go(pg,3000); go(pg,900); e=[x for x in E(pg) if x[:2]==('course',21)][0]; ok(e[2] is not None and (e[2]>=24.65)==said,'left running into the night, '+('at 0:40 he was still at it' if said else 'nothing said: as long as it usually takes'),e); bye(ctx,pg,'32 night kept')
    # the question left open: it ended at the tap, the next begins at the answer
    ctx,pg,rl=at(14,W32(),L32); tapped(pg,T(14)); pg.clock.fast_forward(40*60000); go(pg,900); pg.click('#tap-next'); go(pg,900); e=E(pg); ok(e[1]==('life',12.5,14) and e[2][0]=='course' and e[2][1]>14.6,'answered 40 minutes late',e); pg.locator('#toast button',has_text='撤销').first.click(); go(pg); ok(E(pg)==L32,'撤销 gives it back whole',E(pg)); bye(ctx,pg,'32 left open')
    # something else is on hold: that comes next, and to end what is in between leaves it on hold
    ctx,pg,rl=at(11,W32(),C32,pre=B31); pg.click('#go-pause'); go(pg,400); pg.locator('#swap-temp button',has_text='做饭吃饭').first.click(); go(pg,900); pg.clock.fast_forward(30*60000); go(pg,900); tapped(pg,pg.evaluate('Date.now()')); ok(TB(pg)==['做完了，接着做专业课：BIO','做完了，先不开始下一件','还在做'],'in between: back to what is on hold',TB(pg))
    pg.click('#tap-end'); go(pg,900); ok(all(x[2] is not None for x in E(pg)) and '暂停中' in (pg.get_attribute('#line-now','aria-label') or ''),'ended, and that is still on hold',(E(pg),tx(pg,'#hero'))); bye(ctx,pg,'32 hold')
    # nothing runs: the material of the one put forward; a plain note has none
    I32=[('sleep',-0.2,8.2),('life',12.5,13.5)]
    ctx,pg,rl=at(13.6,W32(),I32,pre=ACC,init=NOPUSH+"localStorage.setItem('tt.gapoff','0');"); go(pg,1500); at_=[round((t-T(0))/6e4) for t in getattr(rl,'at',[])]; ok(at_==[825],'nothing begun: a word a quarter of an hour later',at_); bye(ctx,pg,'32 empty')
    ctx,pg,rl=at(13.6,W32(),I32,pre=ACC,init=NOPUSH); ok(pg.locator('#hero a.mat').count()==1,'before it begins too',tx(pg,'#hero')); pg.screenshot(path='shots/idle.png'); go(pg,1500)
    ok(NOW(pg).get('gap')==T(13.5) and NOW(pg).get('nx')=='专业课：BIO','with the name of the next',NOW(pg))
    # a break
    pg.click('#line-more'); go(pg,300); ok(pg.locator('#swap-rest .pill').all_inner_texts()==['10 分钟','20 分钟','30 分钟'],'how long',tx(pg,'#swap')); pg.screenshot(path='shots/rest.png'); pg.locator('#swap-rest .pill',has_text='20').click(); go(pg,900); go(pg,1500)
    ok(E(pg)[-1][0]=='fun' and E(pg)[-1][2] is None and '歇到 13:56' in tx(pg,'#hero'),'娱乐, with its end on the page',(E(pg),tx(pg,'#hero'))); k=NOW(pg); ok(k.get('rest')==1 and [round((t-T(0))/6e4) for t in k['at']]==[837,847],'said when it is up, once more ten minutes later',k)
    pg.screenshot(path='shots/resting.png'); pg.clock.fast_forward(20*60000); go(pg,900); tapped(pg,pg.evaluate('Date.now()')); ok(TB(pg)==['开始专业课：BIO','再歇 10 分钟'],'up: the next, or ten more',TB(pg)); pg.screenshot(path='shots/restup.png')
    pg.click('#tap-more'); go(pg,900); ok('歇到 14:0' in tx(pg,'#hero') and E(pg)[-1][2] is None,'ten more',tx(pg,'#hero')); pg.clock.fast_forward(10*60000); tapped(pg,pg.evaluate('Date.now()')); pg.click('#tap-next'); go(pg,900); ok([x[0] for x in E(pg)]==['sleep','life','fun','course'] and E(pg)[2][2]==E(pg)[3][1],'and on to the next',E(pg)); bye(ctx,pg,'32 break')
    ctx,pg,rl=at(13.6,[seq(5,'求职：登录',15,plan='约 10 分钟。填一页'),seq(6,'算分',16,plan='约 10 分钟。打开邮箱里的 PDF')],I32); ok(pg.locator('a.mat').count()==0,'nothing to open: no link',tx(pg,'#hero')); pg.click('#line-more'); go(pg,300); ok(pg.locator('#swap-rest').count()==0,'reminders off: no breaks with an end'); bye(ctx,pg,'32 plain')
    ctx,pg,rl=at(22.8,W32(),[('sleep',-0.2,8.2),('life',21.5,22.7)],pre=ACC,init=NOPUSH); pg.click('#line-more'); go(pg,300); ok(pg.locator('#swap-rest .pill').all_inner_texts()==['10 分钟'],'only what ends before 23:00',tx(pg,'#swap')); bye(ctx,pg,'32 night')
    for sc in ('light','dark'):
        ctx,pg,rl=at(14,W32(),L32,size=(320,568),scheme=sc); tapped(pg,T(14)); d=pg.evaluate("()=>{const q=document.getElementById('tap-ask');return [document.documentElement.scrollWidth-innerWidth,q.scrollWidth-q.clientWidth,...[...q.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height>=44?0:1)]}"); ok(not any(d),'320 px, '+sc,d); pg.screenshot(path='shots/tap320-%s.png'%sc); pg.click('#tap-next'); go(pg,900); ok(pg.evaluate("document.documentElement.scrollWidth-innerWidth")==0,'and the page after it'); pg.screenshot(path='shots/mat320-%s.png'%sc); bye(ctx,pg,'32 '+sc)

    # ---------- 33 (3.21) the stretch that is asked about: both ends can be set, what lies next to it gives way ----------
    E33=[('sleep',-0.2,8.2),('misc',8.2,12),('side',12,14.1)]; WH=lambda g: tx(g,'#fill .when').replace(' ','')
    def tm(g,k,v): g.eval_on_selector('#fill-'+k,"(x,v)=>{x.value=v;x.dispatchEvent(new Event('input'));x.dispatchEvent(new Event('change'))}",v); go(g,100)
    def kind(g,n): g.locator('#fill-items button',has_text=n).first.click(); go(g,900)
    ctx,pg,rl=at(14.4,W32(),E33,pre={'tt.gapoff':'0'}); go(pg,1500); a=json.dumps(entries(pg)); ok(WH(pg).startswith('14:06–14:24'),'it asks by itself',WH(pg)); tm(pg,'s','13:59'); ok('支线探索会改成12:00–13:59' in WH(pg) and json.dumps(entries(pg))==a,'says what gives way, changes nothing yet',WH(pg)); pg.screenshot(path='shots/fill-times.png')
    kind(pg,'娱乐'); ok(E(pg)[2:]==[('side',12,round((13+59/60)*60)/60),('fun',round((13+59/60)*60)/60,14.4)],'the two meet at 13:59',E(pg)); pg.locator('#toast button').click(); go(pg,400); ok(json.dumps(entries(pg))==a,'撤销 takes both back',E(pg)); bye(ctx,pg,'33 earlier')
    ctx,pg,rl=at(14.6,W32(),E33,pre={'tt.gapoff':'0'}); go(pg,1500); tm(pg,'e','14:20'); kind(pg,'娱乐'); ok(WH(pg).startswith('14:20–14:36'),'what is left is asked about next',WH(pg)); kind(pg,'杂事'); ok([x[0] for x in E(pg)[3:]]==['fun','misc'] and E(pg)[3][2]==E(pg)[4][1],'both kept',E(pg)); bye(ctx,pg,'33 shorter')
    ctx,pg,rl=at(21.5,W32(),[('sleep',-0.2,8)],pre={'tt.gapoff':'0'}); go(pg,1500); pg.locator('#fill').count() or pg.click('#line-gap'); go(pg,600); ok(WH(pg).startswith('08:00–21:30'),'a whole day not recorded',WH(pg))
    tm(pg,'s','20:45'); ok(WH(pg).startswith('20:45–21:30'),'more than half a day: the hour that lies in it, not the day before',WH(pg)); tm(pg,'s','08:00'); tm(pg,'e','08:40'); ok(WH(pg).startswith('08:00–08:40') and '08:40–21:30接着问' in WH(pg),'nor the day after',WH(pg))
    kind(pg,'做饭吃饭'); ok(E(pg)[-1]==('life',8,8+40/60) and WH(pg).startswith('08:40–21:30'),'kept, the rest asked about next',(E(pg),WH(pg))); bye(ctx,pg,'33 long')
    ctx,pg,rl=at(14.4,W32(),E33,pre={'tt.gapoff':'0'}); go(pg,1500); a=json.dumps(entries(pg))
    for k,v,w in (('s','11:30','会盖掉整段'),('s','14:30','开始要早于结束'),('e','14:40','不能晚于现在')): tm(pg,k,v); ok(w in WH(pg),k+' '+v+': says why not',WH(pg)); kind(pg,'娱乐'); ok(json.dumps(entries(pg))==a and pg.locator('#fill').count()==1,'and keeps nothing'); tm(pg,k,'14:06' if k=='s' else '14:24')
    kind(pg,'娱乐'); ok(E(pg)[2:]==[('side',12,14.1),('fun',14.1,14.4)],'times left as they were: as before',E(pg)); bye(ctx,pg,'33 not')

    br.close()
print('passed',passed,'failed',len(fails)); [print(' -',f) for f in fails]
sys.exit(1 if fails else 0)
