"""Checks for the time log. Run from the repository root:

    python -m http.server 8765 --bind 127.0.0.1 &
    pip install playwright && playwright install chromium
    python tests/check.py

It drives the page in a headless browser: the start-to-end sliders (mouse, touch, keyboard), saving and
editing, moving records from older formats, export and import, the range export, a full store, two tabs,
a 320 px screen in dark mode and a history of 5,600 stretches. It exits with 1 if anything fails.
"""
import json, sys, time, os, tempfile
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
def xy(pg,label,v):
    b=slider(pg,label).bounding_box(); return b['x']+b['width']*(v-1)/9, b['y']+b['height']/2
def drag(pg,label,a,b):
    x,y=xy(pg,label,a); pg.mouse.move(x,y); pg.mouse.down()
    x2,y2=xy(pg,label,b); pg.mouse.move((x+x2)/2,y2,steps=3); pg.mouse.move(x2,y2,steps=3); pg.mouse.up()
def rv(pg,label): return pg.locator(f'#overlay .rate:has(.sl[aria-label="{label}"]) .rv').inner_text().replace(' ','')
def openx(pg): pg.click('#export-open'); pg.wait_for_timeout(450)
def gosetup(pg): pg.click('.tabs button:nth-child(3)'); pg.click('#gear-open'); pg.wait_for_timeout(120)
def tile(pg,name): pg.locator('.tile',has_text=name).first.click()
def fresh(br,wake=False,**kw):
    ctx=br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,locale='zh-CN',timezone_id='Europe/London',service_workers='block',**kw)
    if not wake: ctx.add_init_script("try{localStorage.setItem('tt.wakeask','off')}catch(e){}")  # 1.43 起床精力 question off except in its own test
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
    pg.click('.tabs button:nth-child(2)'); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    ok(pg.locator('#f-end').count()==0 and pg.locator('#overlay .sl').count()==0 and pg.locator('#f-start').count()==1,'running stretch: start only')
    pg.fill('#f-note','先记一笔'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    e=entries(pg); ok(len(e)==1 and e[0]['e'] is None and e[0].get('n')=='先记一笔','running stretch saved, still running',e)
    pg.click('.tabs button:nth-child(1)')
    pg.wait_for_timeout(1100); tile(pg,'实验室项目')
    ok(pg.locator('#checkin h3').inner_text()=='专业课 结束了','checkin pops on switch')
    pg.wait_for_timeout(450); ok(rv(pg,'精力')=='–','unset shows dash')
    drag(pg,'精力',4,6); ok(rv(pg,'精力')=='4→6','energy 4→6',rv(pg,'精力'))
    drag(pg,'开心',9,3); ok(rv(pg,'开心')=='9→3','happy 9→3',rv(pg,'开心'))
    ok('down' in slider(pg,'开心').get_attribute('class') and 'down' not in slider(pg,'精力').get_attribute('class'),'down class')
    ok(slider(pg,'开心').get_attribute('aria-valuetext')=='9 到 3','aria text')
    pg.wait_for_timeout(50)
    # adjust either end
    drag(pg,'精力',6,8); ok(rv(pg,'精力')=='4→8','drag end handle',rv(pg,'精力'))
    drag(pg,'精力',4,2); ok(rv(pg,'精力')=='2→8','drag start handle',rv(pg,'精力'))
    drag(pg,'精力',5,7); ok(rv(pg,'精力')=='5→7','drag from elsewhere draws a new span',rv(pg,'精力'))
    # tap = one level, no change
    x,y=xy(pg,'精力',9); pg.mouse.click(x,y); ok(rv(pg,'精力')=='5→9','tap moves the end',rv(pg,'精力'))
    drag(pg,'精力',9,5); ok(rv(pg,'精力')=='5' and 'moved' not in slider(pg,'精力').get_attribute('class'),'end back on the start: one number, no span',rv(pg,'精力'))
    # clear, keyboard
    pg.locator('#overlay .rate:has(.sl[aria-label="精力"]) .rv').click(); ok(rv(pg,'精力')=='–','number clears')
    slider(pg,'精力').focus()
    for k in ['ArrowRight']*5: pg.keyboard.press(k)
    ok(rv(pg,'精力')=='1→5','arrows move end',rv(pg,'精力'))
    pg.keyboard.press('Shift+ArrowRight'); pg.keyboard.press('Shift+ArrowRight'); ok(rv(pg,'精力')=='3→5','shift arrows move start',rv(pg,'精力'))
    for k in ['ArrowRight']*9: pg.keyboard.press(k)
    ok(rv(pg,'精力')=='3→10','end clamps at 10',rv(pg,'精力'))
    for k in ['ArrowLeft']*10: pg.keyboard.press(k)
    ok(rv(pg,'精力')=='–','arrow down to zero clears',rv(pg,'精力'))
    drag(pg,'精力',4,6)
    ok(pg.input_value('#c-note')=='先记一笔','note carried into check-in'); pg.fill('#c-note','第 7 讲'); pg.click('#checkin .btn.primary'); pg.wait_for_timeout(350)
    e=entries(pg); ok(len(e)==2 and e[0].get('en0')==4 and e[0].get('en')==6 and e[0].get('hp0')==9 and e[0].get('hp')==3 and e[0].get('n')=='第 7 讲','saved span',e)
    ok(raw(pg)['v']==4,'stored as v4')
    # the next item ends this one → check-in again, skip
    pg.wait_for_timeout(1100); tile(pg,'驾照'); ok(pg.locator('#checkin h3').inner_text()=='实验室项目 结束了','checkin on the next switch')
    pg.wait_for_timeout(450); ok(rv(pg,'精力')=='6' and rv(pg,'开心')=='3','levels carried over from the stretch before',[rv(pg,'精力'),rv(pg,'开心')])
    drag(pg,'精力',6,8); ok(rv(pg,'精力')=='6→8','drag from the carried level',rv(pg,'精力'))
    drag(pg,'精力',8,3); ok(rv(pg,'精力')=='6→3','carried start: end can go down too',rv(pg,'精力'))
    drag(pg,'精力',9,7); ok(rv(pg,'精力')=='9→7','carried start can be replaced: drag from anywhere',rv(pg,'精力'))
    drag(pg,'精力',9,10); ok(rv(pg,'精力')=='10→7','start handle can be dragged',rv(pg,'精力'))
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(350)
    e=entries(pg); ok(len(e)==3 and e[2]['e'] is None and 'en' not in e[1] and 'hp' not in e[1],'skip stores nothing',e)
    pg.wait_for_timeout(1100); tile(pg,'支线探索'); pg.wait_for_timeout(450); ok(rv(pg,'精力')=='6' and rv(pg,'开心')=='3','skipped stretch: carry from the last stretch that has levels',[rv(pg,'精力'),rv(pg,'开心')])
    pg.click('#checkin .btn.primary'); pg.wait_for_timeout(350)
    e=entries(pg); ok(e[2].get('en0')==6 and e[2].get('en')==6 and e[2].get('hp0')==3 and e[2].get('hp')==3,'untouched carried levels save as no change',e[2])
    ok(pg.evaluate("localStorage.getItem('tt.sync')") is None or json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['url']=='','no sync without an address')
    # log shows spans
    pg.click('.tabs button:nth-child(2)'); t=pg.locator('.row.entry').first.inner_text()
    ok('精力 4→6' in t and '开心 9→3' in t,'log text',t)
    # edit sheet keeps the span and shows it
    pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450); ok(rv(pg,'精力')=='4→6' and rv(pg,'开心')=='9→3','edit sheet shows span')
    # end before start is refused, typed content stays
    st=pg.input_value('#f-start'); pg.fill('#f-end','2020-01-01T00:00'); pg.fill('#f-note','改过'); pg.click('#overlay .btn.primary')
    ok(pg.locator('#f-err').inner_text()!='' and pg.input_value('#f-note')=='改过','end before start refused')
    pg.click('#overlay .btn:not(.primary):not(.danger)'); pg.wait_for_timeout(350)
    # 1.45: tap the chosen point again = not chosen; only study shows 精力/开心; switching the item redraws
    pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    x,y=xy(pg,'精力',6); pg.mouse.click(x,y); ok(rv(pg,'精力')=='4→6','tap on the end of a span keeps it',rv(pg,'精力'))
    drag(pg,'精力',6,4); ok(rv(pg,'精力')=='4','end back on start',rv(pg,'精力'))
    x,y=xy(pg,'精力',4); pg.mouse.click(x,y); ok(rv(pg,'精力')=='–','tap the chosen point again clears',rv(pg,'精力'))
    pg.locator('#overlay .rate:has(.sl[aria-label="开心"]) .rv').click(); ok(rv(pg,'开心')=='–','clear icon clears a span')
    x,y=xy(pg,'开心',3); pg.mouse.click(x,y); ok(rv(pg,'开心')=='3','tap sets',rv(pg,'开心')); pg.wait_for_timeout(50); pg.mouse.click(x,y); ok(rv(pg,'开心')=='–','happy tap twice: cleared',rv(pg,'开心'))
    ok(pg.locator('#overlay .rate .rv svg').count()==0,'no clear icon when nothing chosen')
    x,y=xy(pg,'开心',7); pg.mouse.click(x,y); ok(rv(pg,'开心')=='7' and pg.locator('#overlay .rate .rv svg').count()==1,'one tap sets, clear icon shows',rv(pg,'开心'))
    pg.locator('#overlay .rate:has(.sl[aria-label="开心"]) .rv').click(); ok(rv(pg,'开心')=='–','clear icon clears')
    pg.fill('#f-note','改项目前'); pg.select_option('#f-item','theory'); pg.wait_for_timeout(150)
    ok(pg.locator('#overlay .sl').count()==2 and pg.input_value('#f-note')=='改项目前','study item: both rows, note kept')
    other=pg.evaluate("window.__tt&&0||[...document.querySelectorAll('#f-item option')].map(o=>o.value).find(v=>!['course','kif','theory','side','sleep'].includes(v))")
    pg.select_option('#f-item',other); pg.wait_for_timeout(150)
    ok(pg.locator('#overlay .sl').count()==0 and pg.input_value('#f-note')=='改项目前','non-study item: no 精力/开心',other)
    pg.select_option('#f-item','sleep'); pg.wait_for_timeout(150)
    ok(pg.locator('#overlay .sl').count()==1 and pg.locator('#overlay .rate .rh span').first.inner_text()=='起床精力','sleep: one 起床精力 row')
    pg.select_option('#f-item','kif'); pg.wait_for_timeout(150); pg.fill('#f-start','2026-12-01T10:00'); pg.fill('#f-dur','30'); pg.dispatch_event('#f-dur','input'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    e=[o for o in entries(pg) if o.get('n')=='改项目前'][0]; ok(e['k']=='kif' and not any(k in e for k in ['en','en0','hp','hp0']),'cleared levels save as empty',e)
    ok(not pg._errs,'no errors (1)',pg._errs); ctx.close()

    # ---------- 2 touch drag through CDP ----------
    ctx,pg=fresh(br,has_touch=True,is_mobile=True); pg.goto(BASE)
    now=int(time.time()*1000)
    pg.evaluate("([n])=>localStorage.setItem('tt.v1',JSON.stringify({v:4,items:null,days:{'2026-12-04':{e:[{id:'a1',k:'course',s:n-7200000,e:n-3600000}],u:1}}}))",[now]); pg.goto(BASE)
    pg.click('.tabs button:nth-child(2)'); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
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
        'days':{'2026-12-04':{'u':1,'e':[{'id':'a','k':'course','s':base,'e':base+3600000,'en':4,'hp':5,'n':'旧'},{'id':'b','k':'x1','s':base+3600000,'e':base+5400000,'en':1},{'id':'c','k':'x1','s':base+5400000,'e':base+7200000}]}}}
    ctx,pg=fresh(br); pg.clock.install(time=(base+3*3600000)/1000); seed(pg,v3)  # pinned: the record page opens on today
    e=entries(pg); ok(e[0]['en']==8 and e[0]['hp']==10 and 'en0' not in e[0] and e[1]['en']==2 and 'hp' not in e[1] and 'en' not in e[2],'v3 → doubled, end level only',e)
    ok(raw(pg)['v']==4,'v3 rewritten as v4'); ok(json.loads(pg.evaluate("localStorage.getItem('tt.v1.v3')"))['v']==3,'v3 original kept')
    ok(len(pg.evaluate('window.__tt.items()'))==2,'edited items kept')
    pg.goto(BASE); e2=entries(pg); ok(e2[0]['en']==8,'not doubled twice',e2)
    pg.click('.tabs button:nth-child(2)'); t=pg.locator('.row.entry').first.inner_text(); ok('精力 8' in t and '精力 8→' not in t and '开心 10' in t,'old value shown as one number',t)
    pg.locator('.row.entry').first.click(); ok(rv(pg,'精力')=='8','old value in sheet',rv(pg,'精力'))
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
    gosetup(pg); ok('4 段' in pg.locator('#stored').inner_text(),'stored row',pg.locator('#stored').inner_text())
    ok(pg.locator('#run-mode').count()==0 and '浏览器' in pg.locator('#version').inner_text() and pg.locator('label.row',has_text='从备份恢复').count()==1,'settings rows')
    ok(pg.locator('main .row',has_text='CSV').count()==0 and pg.locator('#backup').count()==1,'settings: backup and restore only')
    pg.click('.tabs button:nth-child(3)'); pg.locator('.seg button',has_text='全部').first.click(); openx(pg)
    with pg.expect_download() as d: pg.locator('#export .btn',has_text='CSV 文件').click()
    pg.wait_for_timeout(300); gosetup(pg)
    csv=open(d.value.path(),encoding='utf-8').read().splitlines()
    ok(csv[0]=='date,start,end,minutes,item,group,energy_from,energy_to,energy_change,happy_from,happy_to,happy_change,note,running','csv header',csv[0])
    ok(csv[1].endswith('专业课,学习,7,4,-3,5,6,1,"含,逗号",') and csv[4].endswith('做饭吃饭,做饭吃饭,,6,,,,,,'),'csv rows',csv[1:])
    with pg.expect_download() as d: pg.click('#backup')
    jpath=os.path.join(TMP,'backup.json'); d.value.save_as(jpath); j=json.load(open(jpath,encoding='utf-8')); ok(j['v']==4 and j['entries'][0]['en0']==7,'json export v4'); pg.wait_for_timeout(200); ok(pg.locator('#last-backup').inner_text()=='今天','backup row shows when')
    ctx.close()
    ctx,pg=fresh(br); pg.goto(BASE); gosetup(pg); pg.set_input_files('#import-file',jpath); pg.locator('.btn.primary',has_text='合并导入').click()
    e=entries(pg); ok(len(e)==4 and e[0]['en0']==7 and e[0]['en']==4 and e[3]['en']==6,'v4 import not rescaled',e)
    old={'exportedAt':'x','items':None,'entries':[{'id':'o1','k':'fun','s':base-9000000,'e':base-8000000,'en':5,'hp':2}]}
    oldp=os.path.join(TMP,'old.json'); open(oldp,'w').write(json.dumps(old)); pg.set_input_files('#import-file',oldp); pg.locator('.btn.primary',has_text='合并导入').click()
    e=entries(pg); o=[x for x in e if x['id']=='o1'][0]; ok(o['en']==10 and o['hp']==4 and 'en0' not in o,'old export doubled on import',o)
    ok(not pg._errs,'no errors (4)',pg._errs); ctx.close()

    # ---------- 5 stats: effects, range, text, files ----------
    ctx,pg=fresh(br,accept_downloads=True); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    pg.click('.tabs button:nth-child(3)')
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
    # range mode
    pg.locator('.seg button',has_text='自选').first.click()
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
    # date picker on day mode and on the log
    pg.locator('.seg button',has_text='日').first.click(); pg.locator('.when input').fill('2026-12-02'); pg.wait_for_timeout(100)
    ok('12 月 2 日' in pg.locator('.nav strong').inner_text(),'stats date pick',pg.locator('.nav strong').inner_text())
    pg.click('.tabs button:nth-child(2)'); pg.locator('.when input').fill('2026-11-20'); pg.wait_for_timeout(100)
    ok('11 月 20 日' in pg.locator('.nav strong').inner_text(),'log date pick')
    ok(not pg._errs,'no errors (5)',pg._errs); ctx.close()

    # ---------- 6 carve: a stretch cut in two keeps the change once ----------
    ctx,pg=fresh(br); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    pg.click('.tabs button:nth-child(2)'); ok(pg.locator('main .btn').count()==0,'log page has no extra buttons'); pg.locator('.row.gap').first.click(); pg.wait_for_timeout(450)
    def lt(ms): return time.strftime('%Y-%m-%dT%H:%M',time.localtime(ms/1000))
    pg.fill('#f-start',lt(base+1800000)); pg.fill('#f-end',lt(base+3600000)); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
    ok(pg.locator('#f-err').inner_text().startswith('这样会'),'1.46: warning shown before a save cuts another stretch',pg.locator('#f-err').inner_text())
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(350)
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
    pg2.wait_for_timeout(1100); tile(pg2,'娱乐'); pg2.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(500)
    ok(len(entries(pg))==2 and pg.locator('.hero .name').inner_text()=='娱乐','first tab follows back',entries(pg)); ctx.close()

    # ---------- 9 small screen, dark, long history ----------
    big={'v':4,'items':None,'days':{}}; t0=base-400*86400000; ks=['course','kif','theory','side','sleep','gym','life','misc','fun']
    n=0
    for d in range(400):
        day=time.strftime('%Y-%m-%d',time.localtime((t0+d*86400000-5*3600000)/1000)); lst=[]
        for i in range(14):
            s=t0+d*86400000+i*5400000; lst.append({'id':'e%d'%n,'k':ks[n%9],'s':s,'e':s+5400000,'en0':1+n%10,'en':1+(n*7)%10,'hp0':1+(n*3)%10,'hp':1+(n*5)%10,'n':'备注备注备注'}); n+=1
        big['days'].setdefault(day,{'u':1,'e':[]})['e']+=lst
    ctx=br.new_context(viewport={'width':320,'height':568},device_scale_factor=2,locale='zh-CN',timezone_id='Europe/London',service_workers='block',color_scheme='dark'); ctx.add_init_script("try{localStorage.setItem('tt.wakeask','off')}catch(e){}"); pg=ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.clock.install(time=(base+13000000)/1000); seed(pg,big)
    t=time.time(); pg.goto(BASE); load=time.time()-t
    ok(len(entries(pg))==5600,'5600 entries load',len(entries(pg)))
    def overflow(): return pg.evaluate("()=>{const m=document.getElementById('main');return [m.scrollWidth-m.clientWidth,document.documentElement.scrollWidth-innerWidth]}")
    for i,name in enumerate(['now','log','stats','setup']):
        (gosetup(pg) if name=='setup' else pg.click(f'.tabs button:nth-child({i+1})')); pg.wait_for_timeout(120); ok(overflow()==[0,0],'no sideways overflow 320 '+name,overflow())
    pg.click('.tabs button:nth-child(3)')
    for m in ['周','月','自选','全部']:
        pg.locator('.seg button',has_text=m).first.click(); pg.wait_for_timeout(80); ok(overflow()==[0,0],'no overflow stats '+m,overflow())
    t=time.time(); pg.locator('.seg button',has_text='全部').first.click(); pg.wait_for_timeout(50); allr=time.time()-t
    openx(pg); sz=pg.locator('#text-size').inner_text(); ok('5,600 段' in sz,'all: size',sz)
    ok(pg.locator('#export .seg button[aria-pressed="true"]').inner_text()=='每天一行','long range starts brief'); ok(overflow()==[0,0],'no overflow with export sheet',overflow())
    pg.evaluate("navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}"); pg.locator('#export .btn',has_text='复制文字').click(); pg.wait_for_timeout(300); brief=pg.evaluate('window.__copied')
    openx(pg); pg.locator('#export .seg button',has_text='每一段').click(); pg.wait_for_timeout(80); pg.locator('#overlay .scrim').click(position={'x':5,'y':5}); pg.wait_for_timeout(300); pg.evaluate("navigator.clipboard.writeText=t=>{window.__copied=t;return Promise.resolve()}"); openx(pg); pg.locator('#export .btn',has_text='复制文字').click(); pg.wait_for_timeout(300); full=pg.evaluate('window.__copied')
    print('load %.2fs, all-range render %.2fs, stored chars %d, brief %d chars / %d lines, full %d chars / %d lines'%(load,allr,len(pg.evaluate("localStorage.getItem('tt.v1')")),len(brief),brief.count(chr(10))+1,len(full),full.count(chr(10))+1))
    pg.click('.tabs button:nth-child(2)'); pg.click('.nav .round[aria-label="往前"]'); pg.wait_for_timeout(200)
    g=pg.evaluate("(()=>{const m=document.getElementById('main'),l=m.querySelector('.group');return [l.getBoundingClientRect().height,l.scrollHeight,m.scrollHeight>m.clientHeight]})()")
    ok(abs(g[0]-g[1])<1 and g[2],'log list keeps its full height and the page scrolls',g)
    pg.evaluate("document.getElementById('main').scrollTop=1e6"); pg.wait_for_timeout(150)
    lb=pg.locator('.row.entry').last.bounding_box(); ok(lb['y']+lb['height']<=568-60,'last row reachable above the tab bar',lb)
    pg.evaluate("document.getElementById('main').scrollTop=0")
    pg.locator('.row.entry').first.click(); pg.wait_for_timeout(400); ok(overflow()==[0,0],'no overflow with sheet')
    sb=pg.locator('#overlay .sheet').bounding_box(); ok(sb['width']<=320,'sheet fits'); pg.select_option('#f-item','course'); pg.wait_for_timeout(150); slider(pg,'精力').scroll_into_view_if_needed(); pg.locator('#overlay .rate:has(.sl[aria-label="精力"]) .rv').click(); drag(pg,'精力',1,10); sl=pg.evaluate("document.querySelector('#f-item').selectedOptions[0].textContent").find('睡')>=0; ok(rv(pg,'精力')==('10' if sl else '1→10'),'320 drag full width (one number on 睡觉 since 1.44)',rv(pg,'精力'))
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
    gosetup(pg); ok(pg.locator('#sync-state').inner_text()=='关闭','sync off by default')
    pg.click('#sync-row'); pg.wait_for_timeout(450); pg.fill('#sync-url','http://x'); pg.click('#sync .btn.primary'); ok('https' in pg.locator('#sync-err').inner_text(),'non-https refused')
    pg.fill('#sync-url','https://relay.test/exec?k=abc'); pg.click('#sync .btn.primary'); pg.wait_for_timeout(1500)
    ok(len(sent)==1 and list(sent[0]['days'].keys())==['2026-12-04'] and len(sent[0]['days']['2026-12-04'])==4,'whole day sent once',sent)
    r0=sent[0]['days']['2026-12-04'][0] if sent else {}
    ok(r0.get('item')=='专业课' and r0.get('group')=='学习' and r0.get('en0')==7 and r0.get('en')==4 and r0.get('min')==90 and r0.get('start','').endswith('+00:00') and r0.get('note')=='含,逗号','row content',r0)
    ok(pg.locator('#sync-state').inner_text().startswith('已同步'),'state after success',pg.locator('#sync-state').inner_text())
    ok(json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['pending']=={},'queue empty after success')
    mode['ok']=False; pg.click('.tabs button:nth-child(1)'); tile(pg,'娱乐'); pg.wait_for_timeout(3600)
    ok(len(sent)==2 and len(sent[1]['days']['2026-12-04'])==5,'a change sends the day again',len(sent))
    st=json.loads(pg.evaluate("localStorage.getItem('tt.sync')")); ok('2026-12-04' in st['pending'] and st['err']=='no notion token','failure keeps the day queued',st)
    gosetup(pg); ok(pg.locator('#sync-state').inner_text()=='没连上','state after failure')
    mode['ok']=True; pg.click('#sync-row'); pg.wait_for_timeout(450); pg.locator('#sync .btn',has_text='立即同步').click(); pg.wait_for_timeout(1500)
    ok(len(sent)==3 and json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['pending']=={},'retry clears the queue',len(sent))
    pg.click('#sync-row'); pg.wait_for_timeout(450); pg.fill('#sync-url',''); pg.click('#sync .btn.primary'); pg.wait_for_timeout(600)
    ok(pg.locator('#sync-state').inner_text()=='关闭','turned off'); pg.click('.tabs button:nth-child(1)'); tile(pg,'杂事'); pg.wait_for_timeout(3600); ok(len(sent)==3,'nothing sent once off')
    ok(not pg._errs,'no errors (10)',pg._errs); ctx.close()
    # ---------- 11 feel: the knob follows the finger, settles on a level, sheets pull down to close ----------
    ctx,pg=fresh(br,has_touch=True,is_mobile=True); pg.goto(BASE)
    tile(pg,'专业课'); pg.wait_for_timeout(1100); tile(pg,'运动'); pg.wait_for_timeout(450)
    b=slider(pg,'精力').bounding_box(); y=b['y']+b['height']/2; X=lambda v:b['x']+b['width']*(v-1)/9
    pg.mouse.move(X(3),y); pg.mouse.down(); pg.mouse.move(X(5.4),y,steps=4)
    left=pg.evaluate("parseFloat(document.querySelector('#overlay .sl[aria-label=\"精力\"] b').style.left)")
    pg.wait_for_timeout(50)
    left=pg.evaluate("parseFloat(document.querySelector('#overlay .sl[aria-label=\"精力\"] b').style.left)")
    ok(abs(left-(4.4/9*100))<1.5,'knob follows the finger between levels',left)
    ok(rv(pg,'精力')=='3→5','label shows the nearest level while dragging',rv(pg,'精力'))
    pg.mouse.up(); pg.wait_for_timeout(50)
    left=pg.evaluate("parseFloat(document.querySelector('#overlay .sl[aria-label=\"精力\"] b').style.left)")
    ok(abs(left-(4/9*100))<0.01,'knob settles on the level on release',left)
    h=pg.evaluate("(()=>{const l=document.querySelector('.hapt');return l?[l.querySelector('input').hasAttribute('switch'),document.activeElement&&document.activeElement.closest&&!!document.activeElement.closest('.hapt')]:null})()")
    ok(h==[True,False],'haptic switch present and never keeps focus',h)
    g=pg.locator('#checkin .grab').bounding_box(); gx,gy=g['x']+g['width']/2,g['y']+2
    pg.mouse.move(gx,gy); pg.mouse.down()
    for k in range(1,7): pg.mouse.move(gx,gy+k*10); pg.wait_for_timeout(60)
    pg.wait_for_timeout(200); pg.mouse.up(); pg.wait_for_timeout(500)
    ok(pg.locator('#checkin').count()==1,'a short slow pull springs back')
    pg.mouse.move(gx,gy); pg.mouse.down(); pg.mouse.move(gx,gy+200,steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
    ok(pg.locator('#checkin').count()==1 and pg.locator('#checkin .shead .btn.tb:not(.primary)').inner_text()=='放弃更改','a long pull with changes springs back and asks')
    pg.click('#checkin .shead .btn.tb:not(.primary)'); pg.wait_for_timeout(500)
    ok(pg.locator('#checkin').count()==0 and 'en' not in entries(pg)[0],'放弃更改 closes it, like skipping',entries(pg))
    pg.wait_for_timeout(1100); tile(pg,'运动'); pg.wait_for_timeout(450)
    pg.mouse.move(gx,gy); pg.mouse.down(); pg.mouse.move(gx,gy+200,steps=6); pg.mouse.up(); pg.wait_for_timeout(500)
    ok(pg.locator('#checkin').count()==0,'a long pull with no changes closes at once')
    ok(abs(pg.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)")-17)<0.01,'root text size is the 17 px body size')
    ok(not pg._errs,'no errors (11)',pg._errs); ctx.close()
    # ---------- 12 settings: items in sheets, delete, snapshots, backup carries the sync address ----------
    ctx,pg=fresh(br,accept_downloads=True); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    gosetup(pg)
    ok(pg.locator('#items .row.item').count()==9 and pg.locator('main input').count()==1,'items listed as rows, no inline fields',pg.locator('main input').count())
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
    pg.click('.tabs button:nth-child(2)'); ok('专业课' in pg.locator('.row.entry').first.inner_text(),'old records keep the name')
    pg.click('.tabs button:nth-child(1)'); ok(pg.locator('.tile',has_text='专业课').count()==0,'deleted item off the timer page')
    gosetup(pg)
    pg.locator('#items .row.item',has_text='娱乐').click(); pg.wait_for_timeout(450); pg.click('#item-show'); pg.click('#item .btn.primary'); pg.wait_for_timeout(450)
    ok('已隐藏' in pg.locator('#items .row.item',has_text='娱乐').inner_text(),'hidden shown in list')
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    pg.route('https://relay.test/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"ok":true}'))
    with pg.expect_download() as d: pg.click('#backup')
    bp=os.path.join(TMP,'b2.json'); d.value.save_as(bp); bj=json.load(open(bp,encoding='utf-8')); ok(bj.get('sync')=='https://relay.test/x?k=1','backup carries the sync address')
    ctx.close()
    ctx,pg=fresh(br); pg.route('https://relay.test/**',lambda r:r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{"ok":true}'))
    pg.goto(BASE); gosetup(pg); pg.set_input_files('#import-file',bp); pg.locator('.btn.primary',has_text='合并导入').click(); pg.wait_for_timeout(400)
    ok(json.loads(pg.evaluate("localStorage.getItem('tt.sync')"))['url']=='https://relay.test/x?k=1' and pg.locator('#sync-state').inner_text()!='关闭','restoring a backup turns sync back on',pg.locator('#sync-state').inner_text())
    ok(any(x.get('gone') for x in pg.evaluate('window.__tt.items()')),'deleted flag survives a backup')
    pg.goto(BASE); gosetup(pg)
    if pg.locator('#snap-row').count():
        pg.click('#snap-row'); pg.wait_for_timeout(450); ok(pg.locator('#snaps .row').count()>=1,'snapshots open in a sheet')
        pg.locator('#snaps .row').first.click(); ok('再点一次' in pg.locator('#snaps .row').first.inner_text(),'snapshot asks once')
    ok(not pg._errs,'no errors (12)',pg._errs); ctx.close()
    # ---------- 13 undo: a deleted stretch comes back; selected tile and ribbon are readable ----------
    ctx,pg=fresh(br); pg.clock.install(time=(base+13000000)/1000); seed(pg,v4)
    n0=len(entries(pg)); pg.click('.tabs button:nth-child(2)'); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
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
    gosetup(pg); pg.locator('#items .row.item',has_text='专业课').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#item .swatches button.used').count()==1,'the other blue in use is marked',pg.locator('#item .swatches button.used').count())
    k=[13,17,2].index(m['kif']); order=sorted([1,13,17,2]); pg.locator('#item .swatches button').nth(order.index(m['kif'])).click(); ok('对调' in pg.locator('#item-color').inner_text(),'says it will swap')
    pg.click('#item .btn.primary'); pg.wait_for_timeout(450)
    m2={x['id']:x['color'] for x in pg.evaluate('window.__tt.items()')}
    ok(m2['course']==m['kif'] and m2['kif']==1,'picking a taken shade swaps the two',m2)
    ok(not pg._errs,'no errors (14)',pg._errs); ctx.close()
    # ---------- 15 overnight: a stretch across 05:00 is listed whole on the day it began, as 接前一天 (its tail) on the next, and its end can be moved past 05:00 ----------
    ctx,pg=fresh(br); n0=int(time.mktime((2026,12,5,11,47,0,0,0,0))*1000); pg.clock.install(time=n0/1000)
    s0=int(time.mktime((2026,12,5,2,34,0,0,0,0))*1000); e0=int(time.mktime((2026,12,5,9,40,0,0,0,0))*1000)
    seed(pg,{'v':4,'items':None,'days':{'2026-12-04':{'u':1,'e':[{'id':'z','k':'sleep','s':s0,'e':e0}]}}})
    pg.click('.tabs button:nth-child(2)'); pg.wait_for_timeout(300)
    row=pg.locator('.row.entry',has_text='睡觉').first.inner_text()
    ok('接前一天' in row and '前一天 02:34 开始，到 09:40' in row and '4:40' in row and '7:06' not in row,'overnight stretch is only its tail today, marked 接前一天',row)
    pg.locator('.nav .round').first.click(); pg.wait_for_timeout(300)
    row=pg.locator('.row.entry',has_text='睡觉').first.inner_text()
    ok('02:34–09:40' in row and '7:06' in row,'overnight stretch shows its real end on the day it began',row)
    pg.locator('.row.entry',has_text='睡觉').first.click(); pg.wait_for_timeout(450)
    pg.fill('#f-end','2026-12-05T09:55'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(450)
    ok(entries(pg)[0]['e']==e0+15*60000,'end moved past 05:00 is saved',entries(pg))
    ok('02:34–09:55' in pg.locator('.row.entry',has_text='睡觉').first.inner_text(),'and shown')
    # 1.33: saving joins two touching stretches of the same item into one
    s1=int(time.mktime((2026,12,5,9,55,0,0,0,0))*1000); e1=int(time.mktime((2026,12,5,11,0,0,0,0,0))*1000)
    seed(pg,{'v':4,'items':None,'days':{'2026-12-04':{'u':1,'e':[{'id':'z','k':'sleep','s':s0,'e':e0+15*60000}]},'2026-12-05':{'u':1,'e':[{'id':'y','k':'sleep','s':s1,'e':e1}]}}})
    pg.reload(); pg.wait_for_timeout(400); pg.click('.tabs button:nth-child(2)'); pg.wait_for_timeout(300)
    pg.locator('.nav .round').first.click(); pg.wait_for_timeout(300)
    pg.locator('.row.entry',has_text='睡觉').first.click(); pg.wait_for_timeout(450)
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(450)
    es=entries(pg); ok(len(es)==1 and es[0]['s']==s0 and es[0]['e']==e1,'two touching 睡觉 become one on save',es)
    ok(not pg._errs,'no errors (15)',pg._errs); ctx.close()
    # 16. today's plan (1.22): one page 今天 with the line 现在 and the list 安排; a row opens a panel; three tabs and a gear
    import datetime
    def iso(m): return (datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(minutes=m)).strftime('%Y-%m-%dT%H:%M:%S.000+00:00')
    ROWS=[{'id':'a'*32,'name':'晨间','plan':'起床','start':iso(-180),'end':iso(-120),'done':True},
          {'id':'b'*32,'name':'专业课 1','plan':'第一行\n第二行\n第三行\n第四行\n第五行','start':iso(-30),'end':iso(30),'done':False},
          {'id':'c'*32,'name':'晚饭','plan':'做饭','start':iso(30),'end':iso(90),'done':False}]
    psent=[]; pstate={'done':{},'mode':'plan'}
    HDR={'Access-Control-Allow-Origin':'*'}
    def prelay(route):
        b=json.loads(route.request.post_data or '{}'); psent.append(b)
        if pstate['mode']=='down': return route.abort()
        if 'plan' not in b or pstate['mode']=='old': return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
        q=b['plan']
        if q['op']=='ai' and q.get('audio'):
            pstate['stt']=q
            if pstate.get('sttdown'): return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':False,'why':'Gemini 402'}))
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'text':'晚饭推迟半小时'}))
        if q['op']=='ai':
            pstate['ai']=q
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'reply':'晚饭挪到 30 分钟后。','undo':True,'rows':[dict(r,start=iso(60),end=iso(120)) if r['name']=='晚饭' else r for r in ROWS]}))
        if q['op']=='shift':
            pstate.setdefault('shift',[]).append(q); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':0,'undo':True}))
        if q['op']=='wake':
            pstate['wake']=q
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'reply':'昨天：做完 2/2。\n档位正常。\n要你做的：无','undo':True,'rows':[dict(r,start=iso(60),end=iso(120)) if r['name']=='晚饭' else r for r in ROWS]}))
        if q['op']=='undo':
            pstate['undo']=pstate.get('undo',0)+1
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':ROWS}))
        if q['op']=='list': return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':[dict(r,done=pstate['done'].get(r['id'],r['done']),skip=pstate.setdefault('skip',{}).get(r['id'],False)) for r in ROWS]}))
        pstate['done'][q['id']]=q['done']; pstate.setdefault('skip',{})[q['id']]=q.get('skip',False); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'done':q['done'],'skip':q.get('skip',False)}))
    def psets(): return [b['plan'] for b in psent if 'plan' in b and b['plan']['op']=='set']
    def pstore(pg): return json.loads(pg.evaluate("localStorage.getItem('tt.plan')") or '{}')
    def prow(pg,name): return pg.locator('#plan-list .prow',has_text=name)
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay)
    pg.goto(BASE); pg.wait_for_timeout(1800)
    ok(pg.locator('#tabs button').count()==3 and pg.locator('#tabs').inner_text().split()==['今天','记录','统计'],'only three tabs: 今天 记录 统计',pg.locator('#tabs').inner_text())
    ok(not psent and pg.locator('#plan-list').count()==0 and pg.locator('#now-slot').count()==0,'no plan and no request without a sync address',len(psent))
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    pstate['mode']='old'; pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#plan-list').count()==0 and pg.locator('#now-slot').count()==0 and pg.locator('main button:not(.tile)').count()==0,'a relay that knows no plan: the page is as in 1.20')
    pstate['mode']='plan'; pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#tabs button').count()==3,'still three tabs with a plan')
    ok(pg.locator('#plan-count').inner_text()=='1/3' and pg.locator('#plan-list .prow').count()==1 and pg.locator('#plan-more').inner_text()=='全部 3 段','list (1.30): folded to what comes after the current card, 全部 3 段 opens the rest',pg.locator('#plan-list').inner_text())
    ok(pg.locator('#now-slot').evaluate('x=>x.classList.contains("lead")') and pg.locator('.tile').count()==0 and pg.locator('#ai-text').count()==1 and pg.locator('#ai-mic').count()==1 and pg.locator('#rec-row').count()==1 and pg.locator('.hero').count()==0,'(1.30/1.35) the plan leads: no big timer, item buttons folded away, recording on one line, the AI box ready with a microphone')
    pg.locator('#switch-toggle').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#pick .tile').count()>=9 and pg.locator('main .tile').count()==0,'(1.31) 切换 opens its own page with every item',pg.locator('#pick .tile').count())
    bb=pg.locator('#pick').bounding_box(); vp=pg.viewport_size; ok(bb['height']>=vp['height']-2,'that page fills the screen',bb)
    pg.locator('#pick .shead .btn').click(); pg.wait_for_timeout(450); ok(pg.locator('#pick').count()==0,'取消 closes it')
    n0=len(entries(pg)); pg.locator('#switch-toggle').click(); pg.wait_for_timeout(450); pg.locator('#pick .tile',has_text='娱乐').click(); pg.wait_for_timeout(600)
    ok(len(entries(pg))==n0+1 and entries(pg)[-1]['k']=='fun' and pg.locator('#pick').count()==0,'a tap starts that item and the page closes',entries(pg)[-1:])
    pg.locator('#plan-more').click(); pg.wait_for_timeout(200)
    ok(pg.locator('#plan-list .prow').count()==3,'全部 shows every stretch')
    ok(pg.locator('#plan-list .btn').count()==0,'list rows carry no big buttons')
    ok('专业课 1' in pg.locator('#now-slot').inner_text() and '当前' in pg.locator('#now-slot').inner_text(),'当前 line shows the first stretch not yet handled',pg.locator('#now-slot').inner_text())
    ok(prow(pg,'晨间').locator('.val').inner_text()=='已完成' and prow(pg,'晚饭').locator('.val').inner_text()=='','right side: 已完成 or blank')
    ok('当前' in prow(pg,'专业课 1').inner_text() and '当前' not in prow(pg,'晚饭').inner_text(),'only the current stretch says 当前')
    ok([b.get_attribute('aria-label') for b in pg.locator('#now-slot .btn').all()]==['完成','跳过'] and pg.locator('#now-slot .btn svg').count()==2,'(1.35) the current stretch has two icon buttons: 完成 and 跳过',[b.get_attribute('aria-label') for b in pg.locator('#now-slot .btn').all()])
    ys=pg.evaluate("[...document.querySelectorAll('#now-slot, .grid, #plan-list')].map(x=>x.getBoundingClientRect().top)")
    ok(ys==sorted(ys),'order: 现在 line, items, then 安排',ys)
    for b in pg.locator('#now-slot .btn').all():
        bb=b.bounding_box(); ok(bb['height']>=52 and bb['width']>=88,'both buttons on the 当前 line are large',bb)
    pg.locator('#now-slot .btn.do').click(); pg.wait_for_timeout(700)
    ok(psets()==[{'op':'set','id':'b'*32,'done':True,'skip':False}],'marking done is sent to the relay',psets())
    ok('晚饭' in pg.locator('#now-slot').inner_text() and '专业课 1' not in pg.locator('#now-slot').inner_text(),'then the next stretch becomes current, before its time',pg.locator('#now-slot').inner_text())
    ok(pg.locator('#toast button').count()==1 and pstore(pg)['pending']=={},'undo is offered and nothing is left waiting')
    ok(len(pstate.get('shift',[]))==1 and pstate['shift'][0]['id']=='b'*32 and pstate['shift'][0]['shift'],'(1.42) done half way through: the stretch ends now and the rest is asked to move up',pstate.get('shift'))
    tb=pg.locator('#toast button').bounding_box(); tt=pg.locator('#toast').bounding_box(); ok(tb['height']<=40 and tb['width']>=44 and tt['height']<=48,'the undo message stays on one line',(tb,tt))
    pg.locator('#toast button').click(); pg.wait_for_timeout(700)
    ok(pstate.get('undo')==1 and '专业课 1' in pg.locator('#now-slot').inner_text(),'(1.42) undo asks the relay to put times and the done mark back',(pstate.get('undo'),pg.locator('#now-slot').inner_text()))
    # 1.24 跳过: same as 完成 for moving on, but kept apart and shown as 已跳过
    pg.locator('#now-slot .btn.skip').click(); pg.wait_for_timeout(700)
    ok(psets()[-1]=={'op':'set','id':'b'*32,'done':False,'skip':True,'by':'手动'},'skip is sent to the relay',psets()[-1])
    ok('晚饭' in pg.locator('#now-slot').inner_text() and prow(pg,'专业课 1').locator('.val').inner_text()=='已跳过' and pg.locator('#plan-count').inner_text()=='2/3','skipped: next is current, the row says 已跳过, the count moves',pg.locator('#plan-list').inner_text())
    ok('已跳过' in pg.locator('#toast').inner_text(),'toast says 已跳过')
    pg.locator('#toast button').click(); pg.wait_for_timeout(700)
    ok(psets()[-1]=={'op':'set','id':'b'*32,'done':False,'skip':False} and '专业课 1' in pg.locator('#now-slot').inner_text(),'undo of a skip puts it back',psets()[-1])
    # one button style: every 做完 looks the same, the stretch on now included
    pg.locator('#now-slot .txt').click(); pg.wait_for_timeout(450)
    st=lambda sel: pg.evaluate("s=>{const c=getComputedStyle(document.querySelector(s));return [c.backgroundColor,c.color]}",sel)
    ok(st('#now-slot .btn.do')==st('#plan-sheet .pdo.do'),'done buttons share one style',[st('#now-slot .btn.do'),st('#plan-sheet .pdo.do')])
    pg.locator('#plan-sheet .shead .btn').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#plan-sheet').count()==0,'panel closes')
    # a row opens the panel: the whole plan, the minutes really recorded, one big button
    pg.evaluate("window.scrollTo(0,0)")
    prow(pg,'专业课 1').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#plan-sheet h3').inner_text()=='专业课 1','row opens its panel')
    how=pg.locator('#plan-how').inner_text(); ok(how.count('\n')>=4 and '第五行' in how,'panel holds the whole plan, not three lines',how)
    ok(pg.locator('#plan-sheet .frow').inner_text()=='没有记录','nothing recorded yet: says so',pg.locator('#plan-sheet .form').inner_text() if pg.locator('#plan-sheet .form').count() else '')
    bb=pg.locator('#plan-sheet .pdo.do').bounding_box(); ok(bb['height']>=58 and bb['width']>=300,'panel done button is 58 px tall and full width',bb)
    ok(pg.locator('#plan-sheet .pdo').all_inner_texts()==['完成','跳过'] and pg.locator('#plan-sheet .pdo svg').count()==2,'shows 完成 and 跳过 before it is handled',pg.locator('#plan-sheet .pdo').all_inner_texts())
    pg.locator('#plan-sheet .pdo.do').click(); pg.wait_for_timeout(800)
    ok(pg.locator('#plan-sheet').count()==0 and psets()[-1]=={'op':'set','id':'b'*32,'done':True,'skip':False},'done from the panel closes it and is sent',psets()[-1])
    ok(pg.locator('#plan-count').inner_text()=='2/3' and prow(pg,'专业课 1').locator('.val').inner_text()=='已完成','the list follows')
    prow(pg,'专业课 1').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#plan-sheet .pdo').all_inner_texts()==['撤销完成'],'a done stretch offers only 撤销完成')
    pg.locator('#plan-sheet .pdo').click(); pg.wait_for_timeout(800)
    ok(psets()[-1]=={'op':'set','id':'b'*32,'done':False,'skip':False} and pg.locator('#plan-count').inner_text()=='1/3','撤销 from the panel',psets()[-1])
    prow(pg,'晚饭').click(); pg.wait_for_timeout(450)
    ok(pg.locator('#plan-sheet .pdo').count()==0 and pg.locator('#plan-order').count()==1,'(1.30) linear: a later stretch cannot be done or skipped from the list')
    pg.locator('#plan-sheet .shead .btn').click(); pg.wait_for_timeout(450)
    # no jumping by the clock: an earlier stretch that was never tapped stays current, and says how late it is
    prow(pg,'晨间').click(); pg.wait_for_timeout(450); pg.locator('#plan-sheet .pdo').click(); pg.wait_for_timeout(800)
    ok('晨间' in pg.locator('#now-slot').inner_text() and '已超时 2 小时' in pg.locator('#now-slot').inner_text(),'a stretch long over but not tapped stays current',pg.locator('#now-slot').inner_text())
    pg.evaluate("window.dispatchEvent(new Event('focus'))"); pg.wait_for_timeout(300)
    ok('晨间' in pg.locator('#now-slot').inner_text(),'and stays after a refresh of the page')
    pg.locator('#ov-next').click(); pg.wait_for_timeout(700)
    ok('专业课 1' in pg.locator('#now-slot').inner_text(),'only a tap moves on')
    # actual minutes: records computed from this phone, clipped to the stretch (-30 .. +30 min around now)
    nowms=pg.evaluate('Date.now()'); M=60000
    rec=[{'id':'r1','k':'study','s':nowms-50*M,'e':nowms-20*M},       # only the last 10 minutes fall inside
         {'id':'r2','k':'sport','s':nowms-20*M,'e':nowms-8*M},         # 12 inside
         {'id':'r3','k':'study','s':nowms-8*M,'e':None}]               # running: 8 inside
    items=pg.evaluate('window.__tt.items().map(i=>i.id)'); kst=items[0]; ksp=items[1]
    for r in rec: r['k']=kst if r['k']=='study' else ksp
    days={}
    for r in rec: days.setdefault(pg.evaluate('t=>window.__tt.dkey(t)',r['s']),{'u':1,'e':[]})['e'].append(r)
    seed(pg,{'v':4,'items':None,'days':days})
    pg.wait_for_timeout(1900); pg.locator('#now-slot .txt').click(); pg.wait_for_timeout(450)
    got={r.locator('span').nth(0).inner_text():r.locator('.pv').inner_text() for r in pg.locator('#plan-actual .frow').all()}
    nm=lambda i: pg.evaluate('i=>window.__tt.items()[i].name',i)
    # the stretch was fixed when the test began; the running record may have gained a minute since (slow machines)
    ok(got.get(nm(1))=='12 分' and got.get(nm(0)) in ('18 分','19 分') and len(got)==2,'panel lists the minutes really recorded in the stretch',got)
    ok(pg.locator('#plan-actual .frow').first.inner_text().replace('\n','').startswith(nm(0)),'largest first')
    pg.locator('#plan-sheet .shead .btn').click(); pg.wait_for_timeout(450)
    ok(len(entries(pg))==3 and pstore(pg)['pending']=={},'the panel never changes the time records')
    # the gear: settings now lives on the statistics page, beside 导出
    pg.click('.tabs button:nth-child(3)'); pg.wait_for_timeout(200)
    ok(pg.locator('.ptop #export-open').count()==1 and pg.locator('.ptop #gear-open').count()==1,'gear sits with 导出 in the title row')
    bb=pg.locator('#gear-open').bounding_box(); ok(bb['height']>=34 and bb['width']>=34,'gear is a real target',bb)
    pg.click('#gear-open'); pg.wait_for_timeout(300)
    ok(pg.locator('h1').inner_text()=='设置' and pg.locator('#items').count()==1 and pg.locator('#version').count()==1,'gear opens the old settings page')
    pg.click('.tabs button:nth-child(1)'); pg.wait_for_timeout(200)
    ok(pg.locator('#now-slot.lead').count()==1,'tabs lead out of settings')
    pstate['mode']='down'; pg.locator('#now-slot .txt').click(); pg.wait_for_timeout(450); pg.locator('#plan-sheet .pdo.do').click(); pg.wait_for_timeout(700)
    st=pstore(pg); ok(list(st['pending'].keys())==['b'*32] and '晚饭' in pg.locator('#now-slot').inner_text(),'with the relay down the mark stays on the phone and waits',st.get('pending'))
    pstate['mode']='plan'; pg.goto(BASE); pg.wait_for_timeout(2400)
    ok(pstore(pg)['pending']=={} and pstate['done'].get('b'*32)==True,'and is sent once the relay answers again',pstate['done'])
    ok(pg.locator('#ai-go').is_visible()==False and pg.locator('#ai-mic').is_visible(),'(1.35) empty box: a microphone, no send button')
    pg.fill('#ai-text','x'); ok(pg.locator('#ai-go').is_visible() and not pg.locator('#ai-mic').is_visible(),'text in the box: ↑ instead of the microphone'); pg.fill('#ai-text','')
    # 1.23: one sentence to the AI behind the relay
    ok(pg.locator('#ai-bar input').count()==1 and pg.locator('#ai-go').count()==1,'a one-line box to ask the AI sits with 安排')
    bb=pg.locator('#ai-mic').bounding_box(); ok(bb['height']>=44 and bb['width']>=44,'its button is a real target',bb)
    ib=pg.locator('#ai-mic svg').bounding_box(); ok(abs((ib['y']+ib['height']/2)-(bb['y']+bb['height']/2))<=1 and abs((ib['x']+ib['width']/2)-(bb['x']+bb['width']/2))<=1,'(1.36) the microphone sits in the middle of its circle',(ib,bb))
    sp=pg.locator('#ai-bar .spark svg').bounding_box(); ok(sp and sp['width']>=20 and sp['height']>=20,'(1.36) the AI mark is a drawn spark, not a small glyph',sp)
    bad=pg.evaluate('''()=>[...document.querySelectorAll('.btn.ib')].filter(b=>b.offsetParent).map(b=>{var r=b.getBoundingClientRect(),i=b.querySelector('svg').getBoundingClientRect();return Math.abs((i.top+i.height/2)-(r.top+r.height/2))}).filter(d=>d>1)''')
    ok(bad==[],'(1.36) every icon button keeps its icon on the middle line',bad)
    pg.fill('#ai-text','我刚起床，后面往后挪'); pg.click('#ai-go'); pg.wait_for_timeout(900)
    ok(pstate.get('ai',{}).get('text')=='我刚起床，后面往后挪' and isinstance(pstate['ai'].get('now'),(int,float)),'the sentence is sent with the time',pstate.get('ai'))
    ok(pg.locator('#ai-go').get_attribute('aria-label')=='让 AI 调整安排' and pg.locator('#ai-go svg').count()==1,'the send button is ↑, named for screen readers')
    ok(pg.locator('#overlay .sheet').count()==0 and pg.locator('#ai-res').count()==1 and '晚饭挪到' in pg.locator('#ai-reply').inner_text(),'the answer shows on the page, no panel to close')
    chg=pg.locator('#ai-changes li').all_inner_texts(); ok(len(chg)==1 and chg[0].startswith('晚饭 ') and '→' in chg[0],'it lists which stretch moved, from and to',chg)
    ok('chg' in (prow(pg,'晚饭').get_attribute('class') or '') and (prow(pg,'专业课 1').count()==0 or 'chg' not in (prow(pg,'专业课 1').get_attribute('class') or '')),'the moved row is marked in the list')
    ok(pg.locator('#ai-undo').count()==1,'and can be undone')
    pg.locator('#ai-ok').click(); pg.wait_for_timeout(300)
    ok(pg.locator('#ai-res').count()==0 and pg.locator('#ai-text').input_value()=='','好 hides it and the box is empty again')
    pg.fill('#ai-text','再试一次'); pg.press('#ai-text','Enter'); pg.wait_for_timeout(900)
    ok(pg.locator('#ai-res').count()==1,'Enter sends too')
    pg.locator('#ai-undo').click(); pg.wait_for_timeout(900)
    ok(pstate.get('undo')==2 and pg.locator('#ai-res').count()==0,'撤销 asks the relay to undo',pstate.get('undo'))
    # 1.40: the sunrise button = 我起床了, the relay redoes the day by the Notion rules and answers with the morning summary
    pg.evaluate('window.__tt.wake(true)'); pg.wait_for_timeout(150)  # 1.41: the button is a morning thing; shown here whatever the hour
    wb=pg.locator('#ai-wake').bounding_box(); ok(wb and wb['height']>=44 and pg.locator('#ai-wake svg').count()==1,'(1.40) a sunrise button sits in the AI box',wb)
    pg.locator('#ai-wake').click(); pg.wait_for_timeout(900)
    ok(isinstance((pstate.get('wake') or {}).get('now'),(int,float)),'(1.40) it asks the relay to redo the day, with the time',pstate.get('wake'))
    rp=pg.locator('#ai-reply'); ok(rp.count()==1 and rp.evaluate("e=>getComputedStyle(e).whiteSpace")=='pre-line' and '档位正常' in rp.inner_text(),'(1.40) the morning summary shows line by line')
    ok(pg.locator('#ai-undo').count()==1,'(1.40) and the whole redo can be undone')
    pg.evaluate('window.__tt.wake(null)'); pg.wait_for_timeout(150)
    ok(pg.locator('#ai-wake').count()==0 and pg.evaluate("localStorage.getItem('tt.wake')===window.__tt.dkey(Date.now())"),'(1.41) once the day is redone the sunrise button is gone for the day')
    pg.locator('#ai-undo').click(); pg.wait_for_timeout(900)
    ok(pg.evaluate("localStorage.getItem('tt.wake')")is None,'(1.41) undoing the redo lets it come back')
    pg.evaluate("localStorage.setItem('tt.wake',window.__tt.dkey(Date.now()))"); pg.evaluate('window.__tt.wake(null)'); pg.wait_for_timeout(150)
    # 1.35: the microphone records, the relay turns it into words, the words land in the box (not sent)
    pg.evaluate('window.webkitSpeechRecognition=undefined;window.SpeechRecognition=undefined')  # the recording path, as on a phone without speech recognition
    pg.evaluate('''navigator.mediaDevices.getUserMedia=async()=>{const ac=new AudioContext(),o=ac.createOscillator(),g=ac.createGain(),d=ac.createMediaStreamDestination();g.gain.value=.3;o.connect(g);g.connect(d);o.start();return d.stream;}''')
    na=pstate.get('ai'); pg.locator('#ai-mic').click(); pg.wait_for_timeout(500)
    ok(pg.locator('#ai-stop').count()==1 and '正在听' in pg.locator('#ai-rect').inner_text(),'(1.35) the microphone shows 正在听 and a stop button')
    pg.wait_for_timeout(1300); pg.locator('#ai-stop').click(); pg.wait_for_timeout(2500)
    st=pstate.get('stt') or {}
    ok(st.get('mime')=='audio/wav' and len(st.get('audio',''))>20000,'it sends a WAV to the relay',{k:(v if k!='audio' else len(v)) for k,v in st.items()})
    ok(pg.locator('#ai-text').input_value()=='晚饭推迟半小时' and pstate.get('ai') is na,'the words land in the box and nothing is sent until ↑',pg.locator('#ai-text').input_value())
    pg.fill('#ai-text','')
    # 1.49: a relay that cannot transcribe leaves the box for the keyboard's own microphone
    pstate['sttdown']=True; pg.locator('#ai-mic').click(); pg.wait_for_timeout(900); pg.locator('#ai-stop').click(); pg.wait_for_timeout(2500); pstate['sttdown']=False
    ok(pg.locator('#ai-stop').count()==0 and not pg.locator('#ai-text').is_disabled() and pg.locator('#ai-text').input_value()=='' and '键盘上的' in pg.content(),'(1.49) transcription down: the box is free again and the toast points to the keyboard microphone')
    # 1.49: the phone's own speech recognition comes first, and nothing goes to the relay
    pg.evaluate('''window.webkitSpeechRecognition=function(){var r=this;r.start=function(){setTimeout(function(){var a=[{transcript:'午饭提前十分钟'}];a.isFinal=true;r.onresult({results:[a]});},200);setTimeout(function(){r.onend();},450);};r.stop=function(){};}''')
    ns=len(psent); pg.wait_for_timeout(3000); ns=len(psent); na=pstate.get('ai'); pg.locator('#ai-mic').click(); pg.wait_for_timeout(100)
    ok(pg.locator('#ai-stop').count()==1,'(1.49) speech recognition shows the stop button while it listens')
    pg.wait_for_timeout(900)
    ok(pg.locator('#ai-text').input_value()=='午饭提前十分钟' and not [b for b in psent[ns:] if b.get('plan',{}).get('audio')] and pstate.get('ai') is na,'(1.49) the phone recognises the words itself; they land in the box, nothing sent',pg.locator('#ai-text').input_value())
    pg.fill('#ai-text','')
    pg.evaluate('''window.webkitSpeechRecognition=function(){var r=this;r.start=function(){setTimeout(function(){r.onerror({error:'service-not-allowed'});r.onend();},200);};r.stop=function(){};}''')
    pg.locator('#ai-mic').click(); pg.wait_for_timeout(700)
    ok(pg.locator('#ai-stop').count()==0 and pg.locator('#ai-text').input_value()=='','(1.49) recognition refused: back to the box with a pointer to the keyboard microphone')
    pg.evaluate('window.webkitSpeechRecognition=undefined')
    ok(len(entries(pg))==3,'asking the AI never changes the time records')
    pg.set_viewport_size({'width':320,'height':640}); pg.wait_for_timeout(200)
    ok(pg.evaluate('document.documentElement.scrollWidth<=320'),'today page with the list fits 320 px')
    prow(pg,'晚饭').click(); pg.wait_for_timeout(450)
    ok(pg.evaluate('document.documentElement.scrollWidth<=320 && document.querySelector("#plan-sheet").scrollWidth<=document.querySelector("#plan-sheet").clientWidth'),'panel fits 320 px')
    ok(not [e for e in pg._errs if 'ERR_FAILED' not in e and 'Failed to load resource' not in e],'no errors (16)',pg._errs); ctx.close()
    # 16a. (1.41) the sunrise button shows in the morning only: 05:00-12:00, or on a late morning around the end of the night's sleep
    def wk(hh,mm,sleep=None,done=False):
        ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay); pstate['mode']='plan'
        lt=time.localtime(); t=time.mktime((lt[0],lt[1],lt[2],hh,mm,0,0,0,-1)); pg.clock.install(time=t)
        pg.goto(BASE); pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
        if sleep: pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.v1',json.dumps({'v':4,'items':None,'days':{'d':{'u':1,'e':[{'id':'sl1','k':'sleep','s':int((t+sleep[0]*60)*1000),'e':None if sleep[1] is None else int((t+sleep[1]*60)*1000)}]}}})])
        if done: pg.evaluate("localStorage.setItem('tt.wake',window.__tt.dkey(Date.now()))")
        pg.goto(BASE); pg.wait_for_timeout(1900)
        r=(pg.locator('#ai-text').count(),pg.locator('#ai-wake').count(),pg.locator('#ai-mic').count()); ctx.close(); return r
    ok(wk(9,0)==(1,1,1),'(1.41) 09:00: the sunrise button is there',wk(9,0))
    ok(wk(13,0)==(1,0,1),'(1.41) 13:00: it is gone, the box and the microphone stay',wk(13,0))
    ok(wk(4,0)==(1,0,1),'(1.41) 04:00, before the day starts: gone')
    ok(wk(13,0,(-520,-40))==(1,1,1),'(1.41) 13:00 on a late morning (a long sleep ended 40 minutes ago): there')
    ok(wk(13,0,(-520,None))==(1,1,1),'(1.41) 13:00 with the night\'s sleep still running: there')
    ok(wk(15,0,(-700,-240))==(1,0,1),'(1.41) 15:00, sleep ended four hours ago: gone')
    ok(wk(13,0,(-60,-40))==(1,0,1),'(1.41) a short nap does not bring it back')
    ok(wk(9,0,None,True)==(1,0,1),'(1.41) 09:00 but the day was already redone: gone')
    # 16a2. (1.41) the backup reminder keeps quiet while the records reach Notion
    def bk(days):
        ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay); pstate['mode']='old'
        now=int(time.time()*1000); pg.goto(BASE)
        pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.v1',json.dumps({'v':4,'items':None,'days':{'d':{'u':1,'e':[{'id':'bk1','k':'course','s':now-9*86400000,'e':now-9*86400000+3600000}]}}})])
        if days is not None: pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.sync',json.dumps({'url':'https://relay.test/x?k=1','pending':{},'last':now-days*86400000,'err':''})])
        pg.goto(BASE); pg.wait_for_timeout(900)
        n=pg.locator('#backup-due').count(); ctx.close(); pstate['mode']='plan'; return n
    ok(bk(None)==1,'(1.41) no sync and no backup for over a week: the reminder shows')
    ok(bk(0)==0,'(1.41) synced to Notion today: no reminder')
    ok(bk(8)==1,'(1.41) the last sync was 8 days ago: the reminder is back')
    # 16b. (1.26) a stretch 15+ minutes past its end asks once, three ways, with no AI; a long record inside the plan is not warned about
    ROWS2=[{'id':'d'*32,'name':'RNA会议','plan':'','start':iso(-540),'end':iso(-20),'done':False,'level':'固定'},
           {'id':'e'*32,'name':'交流酒会','plan':'','start':iso(10),'end':iso(70),'done':False}]
    sh=[]
    def prelay2(route):
        b=json.loads(route.request.post_data or '{}')
        if 'plan' not in b: return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
        q=b['plan']
        if q['op']=='shift':
            sh.append(q); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':1,'rows':[dict(ROWS2[0],end=datetime.datetime.fromtimestamp(q['end']/1000,datetime.timezone.utc).isoformat(),done=q['done']),ROWS2[1]]}))
        if q['op']=='set': return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'done':q['done']}))
        if q['op']=='pull':
            sh.append(q); r1=dict(ROWS2[1],start=datetime.datetime.fromtimestamp(q['start']/1000,datetime.timezone.utc).isoformat())
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':1,'dropped':0,'undo':True,'rows':[dict(ROWS2[0],done=True),r1]}))
        if q['op']=='undo':
            sh.append(q); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':[dict(ROWS2[0],done=True),ROWS2[1]]}))
        return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':ROWS2}))
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay2); pg.goto(BASE); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    nowms=pg.evaluate('Date.now()'); M=60000; items=pg.evaluate('window.__tt.items().map(i=>i.id)')
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-530*M):{'u':1,'e':[{'id':'q1','k':items[1],'s':nowms-530*M,'e':None}]}}})
    pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#long-hint').count()==0,'9 hours on a record that began with the current stretch: no 已经连续 warning')
    ok([b.get_attribute('aria-label') for b in pg.locator('#now-slot .btn').all()][1:]==['已结束于…','切到下一段'] and pg.locator('#ov-end').get_attribute('aria-label')=='现在结束' and pg.locator('#ov-more').count()==0,'20 minutes past its end: ■ 结束 first, no 延时 (1.39)',[b.get_attribute('aria-label') for b in pg.locator('#now-slot .btn').all()])
    ok(('已超时 20 分' in pg.locator('#now-slot .ovq').inner_text() or '已超时 21 分' in pg.locator('#now-slot .ovq').inner_text()) and pg.locator('#now-slot .ptime').inner_text().count('超时')==0,'says how late only in the small grey line above the buttons',pg.locator('#now-slot').inner_text())
    c=pg.evaluate("getComputedStyle(document.querySelector('#now-slot .ovq')).color"); m=pg.evaluate("getComputedStyle(document.querySelector('#now-slot .what')).color"); ok(c!=m,'that line is muted, not red or bold',c)
    pg.locator('#ov-end').click(); pg.wait_for_timeout(700)
    ok(len(sh)==1 and sh[0]['id']=='d'*32 and sh[0]['done']==True and sh[0]['shift']==True and abs(sh[0]['end']-nowms)<2*M and sh[0]['end']%M==0,'■ 结束 records it as ended now (to the minute), done, and pushes the rest',sh)
    ok(pg.locator('#ov-end').count()==0 and '交流酒会' in pg.locator('#now-slot').inner_text(),'after ending, the card moves on to the next stretch')
    ok('顺延' in pg.locator('#toast').inner_text(),'toast says the rest moved',pg.locator('#toast').inner_text())
    pg.goto(BASE); pg.wait_for_timeout(1900)
    pg.locator('#ov-ended').click(); pg.wait_for_timeout(200)
    ok(pg.locator('#ov-time').count()==1,'已结束于… asks for the time')
    t=pg.evaluate("(()=>{const d=new Date(Date.now()-10*60000);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})()")
    pg.fill('#ov-time',t); pg.locator('#ov-ok').click(); pg.wait_for_timeout(700)
    ok(len(sh)==2 and sh[1]['done']==True and sh[1]['shift']==True and abs(sh[1]['end']-(nowms-10*M))<2*M,'and records that end, done, pushing the rest',sh[-1])
    pg.goto(BASE); pg.wait_for_timeout(1900)
    pg.locator('#ov-next').click(); pg.wait_for_timeout(700)
    ok(len(sh)==2 and '交流酒会' in pg.locator('#now-slot').inner_text(),'切到下一段 marks it done and moves on without touching times')
    # 1.28: the next stretch is still 10 minutes away -> 下一段 + 现在开始 pulls it to now
    ok('下一段' in pg.locator('#now-slot .ptime').inner_text() and pg.locator('#pl-now').get_attribute('aria-label')=='现在开始交流酒会，计时切到杂事' and pg.locator('#pl-now .ibt').inner_text()=='开始交流酒会','(1.42) a stretch that has not started yet says 下一段 and offers ▶ 开始交流酒会 (its own name, not the item)',pg.locator('#now-slot').inner_text())
    pg.locator('#pl-now').click(); pg.wait_for_timeout(700)
    run=[x for x in entries(pg) if x['e'] is None]; ok(len(run)==1 and run[0]['k']=='misc' and abs(run[0]['s']-nowms)<2*M,'▶ also starts timing 杂事 now (1.38)',run)
    if pg.locator('#checkin').count(): pg.locator('#checkin .tb').first.click(); pg.wait_for_timeout(450)
    ok(len(sh)==3 and sh[2]['op']=='pull' and sh[2]['id']=='e'*32 and abs(sh[2]['start']-nowms)<2*M,'现在开始 asks to pull it to now',sh[-1])
    ok(pg.locator('#pl-now').count()==0 and pg.locator('#now-slot .btn.do').get_attribute('aria-label')=='完成' and '当前' in pg.locator('#now-slot .ptime').inner_text(),'then it is the current stretch with 完成 / 跳过',pg.locator('#now-slot').inner_text())
    ok(pg.locator('#toast button').count()==1 and pg.locator('#toast button').inner_text()=='撤销','the toast offers 撤销 (1.38)',pg.locator('#toast').inner_text() if pg.locator('#toast').count() else '')
    if pg.locator('#toast button').count(): pg.locator('#toast button').click(); pg.wait_for_timeout(700)
    ok(sh[-1]['op']=='undo','撤销 asks the server to put the plan back',sh[-1])
    ROWS2[0]['done']=False
    pg.set_viewport_size({'width':320,'height':640}); pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.evaluate('document.documentElement.scrollWidth<=320'),'the three-way card fits 320 px')
    ok(not [e for e in pg._errs if 'ERR_FAILED' not in e and 'Failed to load resource' not in e],'no errors (16b)',pg._errs)
    ctx.close()
    # 16b2. (1.42) ✓ before the planned end: it ends now, the rest moves up; the timer was on 杂事 during 实验室 -> offer to put it right
    ROWS3=[{'id':'f'*32,'name':'实验室演讲','plan':'','start':iso(-80),'end':iso(100),'done':False,'level':'固定'},
           {'id':'a1'*16,'name':'回程','plan':'','start':iso(100),'end':iso(115),'done':False}]
    sh3=[]
    def prelay3(route):
        b=json.loads(route.request.post_data or '{}')
        if 'plan' not in b: return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
        q=b['plan']
        if q['op']=='shift':
            sh3.append(q); e=datetime.datetime.fromtimestamp(q['end']/1000,datetime.timezone.utc).isoformat()
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':1,'undo':True,'rows':[dict(ROWS3[0],end=e,done=True),dict(ROWS3[1],start=e,end=iso(15))]}))
        if q['op']=='set': sh3.append(q); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'done':q['done']}))
        return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':ROWS3}))
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay3); pg.goto(BASE); pg.wait_for_timeout(300)
    t0=int(time.time()*1000)
    pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.v1',json.dumps({'v':4,'items':None,'days':{'d':{'u':1,'e':[{'id':'r130','k':'misc','s':t0-130*60000,'e':None}]}}})])
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#pl-done').count()==1 and '实验室演讲' in pg.locator('#now-slot').inner_text(),'(1.42) 实验室演讲 is current with ✓')
    pg.locator('#pl-done').click(); pg.wait_for_timeout(900)
    s3=[q for q in sh3 if q['op']=='shift']
    ok(len(s3)==1 and s3[0]['done'] and s3[0]['shift'] and abs(s3[0]['end']-t0)<2*60000,'(1.42) ✓ 80 minutes into a 3-hour stretch ends it now and moves the rest up',sh3)
    ok('回程' in pg.locator('#now-slot').inner_text() and '当前' in pg.locator('#now-slot .ptime').inner_text(),'(1.42) the next stretch shows from now, not at its old time',pg.locator('#now-slot').inner_text())
    tb=pg.locator('#toast button'); ok(tb.count()==1 and tb.inner_text()=='改成实验室项目' and '杂事' in pg.locator('#toast').inner_text(),'(1.42) the timer was on 杂事: the toast offers 改成实验室项目',pg.locator('#toast').inner_text() if pg.locator('#toast').count() else '')
    if tb.count(): tb.click(); pg.wait_for_timeout(500)
    es=sorted(entries(pg),key=lambda x:x['s']); lab=[x for x in es if x['k']=='kif']
    ok(len(es)==3 and es[0]['k']=='misc' and abs(es[0]['e']-(t0-80*60000))<2*60000 and len(lab)==1 and abs(lab[0]['s']-(t0-80*60000))<2*60000 and abs(lab[0]['e']-t0)<2*60000 and es[2]['e'] is None,'(1.42) 杂事 keeps the part before the stretch, the rest becomes 实验室项目, timing goes on',es)
    ok(not [e for e in pg._errs if 'ERR_FAILED' not in e and 'Failed to load resource' not in e],'no errors (16b2)',pg._errs); ctx.close()
    # 16b3. (1.43) ✓ moves the timer to the next stretch's item; ✓ on 上床 starts 睡觉
    def run4(rows,run_k,run_min):
        box={'rows':rows}
        def prelay4(route):
            b=json.loads(route.request.post_data or '{}')
            if 'plan' not in b: return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
            q=b['plan']
            if q['op']=='shift':
                e=datetime.datetime.fromtimestamp(q['end']/1000,datetime.timezone.utc).isoformat()
                box['rows']=[dict(r,end=e,done=True) if r['id']==q['id'] else r for r in box['rows']]
                return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':0,'undo':True,'rows':box['rows']}))
            if q['op']=='set': return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'done':q['done']}))
            return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':box['rows']}))
        ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay4); pg.goto(BASE); pg.wait_for_timeout(300)
        t0=int(time.time()*1000)
        pg.evaluate('([k,v])=>localStorage.setItem(k,v)',['tt.v1',json.dumps({'v':4,'items':None,'days':{'d':{'u':1,'e':[{'id':'rr','k':run_k,'s':t0-run_min*60000,'e':None}]}}})])
        pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
        pg.goto(BASE); pg.wait_for_timeout(1900)
        pg.locator('#pl-done').click(); pg.wait_for_timeout(900)
        return ctx,pg,t0
    ctx,pg,t0=run4([{'id':'f'*32,'name':'实验室演讲','plan':'','start':iso(-180),'end':iso(-1),'done':False,'level':'固定'},
                    {'id':'a1'*16,'name':'晚饭','plan':'','start':iso(0),'end':iso(60),'done':False}],'misc',200)
    es=sorted(entries(pg),key=lambda x:x['s'])
    ok(len(es)==2 and es[0]['k']=='misc' and es[0]['e'] is not None and es[1]['k']=='life' and es[1]['e'] is None,'(1.43) ✓ on time: the timer moves to 做饭吃饭 for 晚饭',es)
    tb=pg.locator('#toast button'); ok(tb.count()==1 and tb.inner_text()=='改成实验室项目','(1.43) and offers to fix the wrong 杂事 part')
    if tb.count(): tb.click(); pg.wait_for_timeout(500)
    es=sorted(entries(pg),key=lambda x:x['s'])
    ok([x['k'] for x in es]==['misc','kif','life'] and abs(es[1]['s']-(t0-180*60000))<2*60000 and es[2]['e'] is None,'(1.43) fixed: 杂事 before, 实验室 during, 做饭吃饭 running',es)
    ok(not [e for e in pg._errs if 'ERR_FAILED' not in e and 'Failed to load resource' not in e],'no errors (16b3)',pg._errs); ctx.close()
    ctx,pg,t0=run4([{'id':'c'*32,'name':'收尾上床','plan':'','start':iso(-30),'end':iso(30),'done':False}],'misc',40)
    es=sorted(entries(pg),key=lambda x:x['s'])
    ok(len(es)==2 and es[1]['k']=='sleep' and es[1]['e'] is None,'(1.43) ✓ on 收尾上床 starts 睡觉',es)
    ctx.close()
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay2); pg.goto(BASE); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    # 1.27: within 15 minutes after its end nothing says late
    ROWS2[0]['end']=iso(-5); pg.goto(BASE); pg.wait_for_timeout(1900)
    ok('超时' not in pg.locator('#now-slot').inner_text() and pg.locator('#ov-more').count()==0 and pg.locator('#now-slot .btn.do').get_attribute('aria-label')=='完成','5 minutes past its end: no 超时 anywhere, just 完成 / 跳过',pg.locator('#now-slot').inner_text())
    ctx.close()
    # 16c. (1.30) 精力 / 开心 are asked only when a study stretch (学习, incl. 支线探索) ends; the 1.29 one-tap row is gone
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    nowms=pg.evaluate('Date.now()'); M=60000
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-40*M):{'u':1,'e':[{'id':'l1','k':'gym','s':nowms-40*M,'e':None}]}}})
    pg.wait_for_timeout(300); tile(pg,'支线探索'); pg.wait_for_timeout(450)
    ok(pg.locator('#checkin h3').inner_text()=='运动 结束了' and pg.locator('#checkin .sl').count()==0 and pg.locator('#c-back').count()==1,'1.46: 运动 ending shows only its end time, no 精力 / 开心')
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(350)
    pg.wait_for_timeout(1100); tile(pg,'娱乐'); pg.wait_for_timeout(450)
    ok(pg.locator('#checkin h3').inner_text()=='支线探索 结束了' and pg.locator('#checkin .sl').count()==2 and pg.locator('#c-lv').count()==0,'支线探索 ending asks 精力 and 开心 in one sheet, no 1/2/3 row')
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(350)
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-90*M):{'u':1,'e':[{'id':'l2','k':'course','s':nowms-90*M,'e':nowms-60*M,'lv':2}]}}})
    pg.reload(); pg.wait_for_timeout(400)
    ok({e['id']:e for e in entries(pg)}['l2'].get('lv')==2,'a 1.29 精力档 value on an old record is kept')
    ok(not [e for e in pg._errs if 'ERR_FAILED' not in e and 'Failed to load resource' not in e],'no errors (16c)',pg._errs); ctx.close()
    # 16d. (1.30) a study stretch 10+ minutes in while the timer is on something else: one reminder with a 5-minute start
    ROWS3=[{'id':'f'*32,'name':'专业课 W12','plan':'1. 打开讲义第 3 页\n2. 做题','start':iso(-15),'end':iso(45),'done':False}]
    def prelay3(route):
        b=json.loads(route.request.post_data or '{}')
        if 'plan' in b and b['plan']['op']=='list': return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':ROWS3}))
        return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay3); pg.goto(BASE); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    nowms=pg.evaluate('Date.now()')
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-30*M):{'u':1,'e':[{'id':'n1','k':'fun','s':nowms-30*M,'e':None}]}}})
    pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#nudge').count()==1 and '先做 5 分钟：打开讲义第 3 页' in pg.locator('#nudge').inner_text() and pg.locator('#nudge-go').get_attribute('aria-label')=='开始专业课','15 minutes into 专业课 while on 娱乐: one reminder with the first step',pg.locator('#nudge').inner_text() if pg.locator('#nudge').count() else '')
    pg.locator('#nudge-ok').click(); pg.wait_for_timeout(200); pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#nudge').count()==0,'知道了: not again for this stretch')
    pg.evaluate("localStorage.removeItem('tt.nudge')"); pg.goto(BASE); pg.wait_for_timeout(1900)
    pg.locator('#nudge-go').click(); pg.wait_for_timeout(300)
    ok(entries(pg)[-1]['k']=='course' and pg.locator('#nudge').count()==0,'开始专业课 switches the timer and the reminder goes')
    ctx.close()
    # 16e. (1.32) the night's sleep ending asks once for 起床精力 (the day's baseline); naps do not
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    nowms=pg.evaluate('Date.now()')
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-8*60*M):{'u':1,'e':[{'id':'w1','k':'sleep','s':nowms-8*60*M,'e':None}]}}})
    pg.goto(BASE); pg.wait_for_timeout(400); tile(pg,'杂事'); pg.wait_for_timeout(450)
    ok(pg.locator('#checkin h3').inner_text()=='起床了' and pg.locator('#wake-q').count()==1 and pg.locator('#checkin .sl').count()==1,'8 hours of sleep ending: 起床了, one 精力 slider, says it is the baseline')
    x,y=xy(pg,'精力',4); pg.mouse.click(x,y); pg.wait_for_timeout(100)
    x,y=xy(pg,'精力',7); pg.mouse.click(x,y); pg.wait_for_timeout(100)
    ok(pg.locator('#checkin .rv').inner_text().strip()=='7' and pg.locator('#checkin .sl .from').count()==0,'(1.44) 起床精力 is one number: a second tap moves it, no start marker',pg.locator('#checkin .rv').inner_text())
    x0,y0=xy(pg,'精力',7); x1,_=xy(pg,'精力',3); pg.mouse.move(x0,y0); pg.mouse.down(); pg.mouse.move((x0+x1)/2,y0,steps=4); pg.mouse.move(x1,y0,steps=4); pg.mouse.up(); pg.wait_for_timeout(100)
    ok(pg.locator('#checkin .rv').inner_text().strip()=='3','(1.44) dragging moves the one number',pg.locator('#checkin .rv').inner_text())
    x,y=xy(pg,'精力',7); pg.mouse.click(x,y); pg.click('#checkin .btn.primary'); pg.wait_for_timeout(400)
    ok('en0' not in {e['id']:e for e in entries(pg)}['w1'],'(1.44) no start level saved for 起床精力',entries(pg))
    ok({e['id']:e for e in entries(pg)}['w1'].get('en')==7,'saved as the sleep stretch 精力 (syncs to 精力止)',entries(pg))
    ok('起床精力 7' in pg.locator('#day-head').inner_text(),'the date line shows 起床精力 7',pg.locator('#day-head').inner_text())
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-60*M):{'u':1,'e':[{'id':'w2','k':'sleep','s':nowms-60*M,'e':None}]}}})
    pg.goto(BASE); pg.wait_for_timeout(400); tile(pg,'杂事'); pg.wait_for_timeout(450)
    ok(pg.locator('#checkin .sl').count()==0 and pg.locator('#checkin h3').inner_text()=='睡觉 结束了' and pg.locator('#odd').count()==0,'a 1-hour nap: no 起床精力, only its end time')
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
    pg.wait_for_timeout(1100); tile(pg,'杂事'); pg.wait_for_timeout(450)
    ok(pg.locator('#odd').count()==0 and '结束于' in pg.locator('#checkin .cback h2').inner_text(),'short stretch: plain 结束于 row',pg.locator('#checkin').inner_text())
    # c. a save that would wipe other stretches asks first, and can be undone
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(350)
    n0=len(entries(pg)); pg.click('.tabs button:nth-child(2)'); pg.wait_for_timeout(300)
    pg.locator('.row.entry').last.click(); pg.wait_for_timeout(450)
    pg.fill('#f-start','2026-12-17T20:00'); pg.click('#overlay .btn.primary'); pg.wait_for_timeout(300)
    ok(pg.locator('#f-err').inner_text().startswith('这样会删掉') and len(entries(pg))==n0,'wipe guarded: warning, nothing changed yet',[pg.locator('#f-err').inner_text(),entries(pg)])
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(400)
    ok(len(entries(pg))<n0,'second tap saves',entries(pg))
    pg.locator('#toast button',has_text='撤销').click(); pg.wait_for_timeout(300)
    ok(len(entries(pg))==n0,'撤销 brings them back',entries(pg))
    ok(not [e for e in pg._errs if 'Failed to load resource' not in e],'no errors (1.46)',pg._errs)
    ctx.close()
    # 17. (1.23) 开始于: the new stretch can start 5/15/30 minutes or any minute earlier; 时长 in the edit panel
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    nowms=pg.evaluate('Date.now()'); M=60000
    items=pg.evaluate('window.__tt.items().map(i=>i.id)'); names=pg.evaluate('window.__tt.items().map(i=>i.name)')
    seed(pg,{'v':4,'items':None,'days':{pg.evaluate('t=>window.__tt.dkey(t)',nowms-60*M):{'u':1,'e':[{'id':'p1','k':items[0],'s':nowms-60*M,'e':None}]}}})
    pg.wait_for_timeout(300); tile(pg,names[1]); pg.wait_for_timeout(450)
    ok(pg.locator('#c-back button').count()==4,'check-in offers 现在 / 5 / 15 / 30 分前')
    t0=entries(pg)[0]['e']
    pg.locator('#c-back button',has_text='15 分前').click(); pg.wait_for_timeout(300)
    es=sorted(entries(pg),key=lambda e:e['s'])
    ok(es[0]['e']==t0-15*M and es[1]['s']==t0-15*M,'15 分前 moves the shared edge back 15 minutes',es)
    ok(pg.locator('#c-back button[aria-pressed="true"]').inner_text()=='15 分前','and stays marked')
    at=pg.evaluate('t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}',t0-7*M)
    pg.fill('#c-at',at); pg.dispatch_event('#c-at','change'); pg.wait_for_timeout(300)
    es=sorted(entries(pg),key=lambda e:e['s'])
    ok(abs(es[1]['s']-(t0-7*M))<M and es[0]['e']==es[1]['s'],'any minute from the 钟点 field',(es,at))
    early=pg.evaluate('t=>{const d=new Date(t);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}',nowms-90*M)
    pg.fill('#c-at',early); pg.dispatch_event('#c-at','change'); pg.wait_for_timeout(300)
    ok('不能早于' in pg.locator('#c-err').inner_text() and sorted(entries(pg),key=lambda e:e['s'])[1]['s']==es[1]['s'],'earlier than the start of the stretch before: refused, nothing changes')
    pg.click('#checkin .btn:not(.primary)'); pg.wait_for_timeout(400)
    ok(len(entries(pg))==2,'still two stretches, end to end')
    # 时长
    pg.click('.tabs button:nth-child(2)'); pg.wait_for_timeout(300)
    pg.locator('.row.entry',has_text=names[0]).first.click(); pg.wait_for_timeout(450)
    ok(pg.locator('#f-dur').count()==1,'edit panel has 时长')
    s0=pg.input_value('#f-start'); d0=int(pg.input_value('#f-dur'))
    e0=pg.input_value('#f-end')
    ok(pg.evaluate('([a,b,m])=>new Date(b)-new Date(a)===m*60000',[s0,e0,d0]),'时长 matches start and end',(s0,e0,d0))
    pg.fill('#f-dur','20'); pg.dispatch_event('#f-dur','input'); pg.wait_for_timeout(100)
    e1=pg.input_value('#f-end'); ok(pg.evaluate('([a,b])=>new Date(b)-new Date(a)===20*60000',[s0,e1]),'typing 时长 moves the end',e1)
    pg.fill('#f-end',pg.evaluate('([a])=>{const d=new Date(new Date(a).getTime()+33*60000);const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())}',[s0]))
    pg.dispatch_event('#f-end','input'); pg.wait_for_timeout(100)
    ok(pg.input_value('#f-dur')=='33','moving the end changes 时长',pg.input_value('#f-dur'))
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(400)
    e=[x for x in entries(pg) if x['k']==items[0]][0]; ok(e['e']-e['s']==33*M,'saved with that length',e)
    pg.set_viewport_size({'width':320,'height':640}); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    ok(pg.evaluate('document.documentElement.scrollWidth<=320'),'edit panel with 时长 fits 320 px')
    ok(not pg._errs,'no errors (17)',pg._errs); ctx.close()
    # ---------- 18 (1.38) a running stretch can be ended from its edit panel, at a chosen minute ----------
    ctx,pg=fresh(br); pg.goto(BASE); tile(pg,'专业课'); pg.wait_for_timeout(200)
    pg.click('.tabs button:nth-child(2)'); pg.locator('.row.entry').first.click(); pg.wait_for_timeout(450)
    pg.fill('#f-start',pg.evaluate("(()=>{const d=new Date(Date.now()-100*60000);const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())})()"))
    ok(pg.locator('#f-endnow svg').count()==1 and pg.locator('#f-endnow').get_attribute('aria-label')=='结束这一段','running stretch: ■ end button')
    bb=pg.evaluate("(()=>{const b=document.querySelector('#f-endnow').getBoundingClientRect(),s=document.querySelector('#f-endnow svg').getBoundingClientRect();return [Math.abs((b.left+b.right)/2-(s.left+s.right)/2),Math.abs((b.top+b.bottom)/2-(s.top+s.bottom)/2)]})()")
    ok(bb[0]<1.5 and bb[1]<1.5,'end icon centred',bb)
    pg.fill('#f-note','改了备注'); pg.click('#f-endnow'); pg.wait_for_timeout(200)
    ok(pg.locator('#f-end').count()==1 and pg.locator('#f-dur').count()==1 and pg.input_value('#f-note')=='改了备注','■ shows 结束 and 时长, keeps typed note')
    pg.fill('#f-dur','90'); pg.dispatch_event('#f-dur','input'); pg.wait_for_timeout(100)
    pg.click('#overlay .btn.primary'); pg.wait_for_timeout(450)
    e=entries(pg); ok(len(e)==1 and e[0]['e'] is not None and e[0]['e']-e[0]['s']==90*60000 and e[0].get('n')=='改了备注','running stretch ended at start+90 min',e)
    ok(not pg._errs,'no errors (18)',pg._errs); ctx.close()
    # ---------- 19 (1.43) one-time repair of 12-15 night and 12-16 ----------
    ctx,pg=fresh(br); pg.goto(BASE)
    T=pg.evaluate('()=>{const f=(d,h,m)=>new Date(2026,11,d,h,m).getTime();return {c0:f(15,19,30),z:f(16,10,16),a0:f(16,14,7),a1:f(16,17,11),b1:f(16,20,27)}}')
    seedE=[{'id':'mxp3k4lqncayb','k':'life','s':T['c0'],'e':T['z']},{'id':'mxpz6i9d330nz','k':'sleep','s':T['z'],'e':T['z']},
           {'id':'mxq7gc3tmaqyp','k':'misc','s':T['a0'],'e':T['a1']},{'id':'mxqe09yjqiw58','k':'life','s':T['a1'],'e':T['b1']}]
    pg.evaluate("([e])=>{localStorage.removeItem('tt.fix1216');localStorage.setItem('tt.v1',JSON.stringify({v:4,items:null,days:{'2026-12-15':{e:e,u:1}}}))}",[seedE])
    pg.goto(BASE); pg.wait_for_timeout(600)
    hmk=pg.evaluate("()=>window.__tt.entries().sort((a,b)=>a.s-b.s).map(x=>{const f=t=>{const d=new Date(t);return d.getDate()+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};return x.k+' '+f(x.s)+'-'+f(x.e)})")
    want=['life 15 19:30-15 22:06','side 15 22:06-15 23:07','misc 15 23:07-16 01:26','sleep 16 01:26-16 10:03','misc 16 10:03-16 10:16',
          'misc 16 14:07-16 15:00','kif 16 15:00-16 16:19','misc 16 16:19-16 17:11','life 16 17:11-16 18:30','side 16 18:30-16 20:16','misc 16 20:16-16 20:27']
    ok(hmk==want,'(1.43) 12-15 night and 12-16 records are put right',hmk)
    ok(pg.evaluate("localStorage.getItem('tt.fix1216')")=='1215,1216','repair runs once')
    pg.reload(); pg.wait_for_timeout(400); ok(len(entries(pg))==11,'and not again on reload',len(entries(pg)))
    ctx.close()
    ctx,pg=fresh(br); pg.goto(BASE); pg.wait_for_timeout(300)
    ok(pg.evaluate("localStorage.getItem('tt.fix1216')")=='skip','repair does nothing when the records are not there'); ctx.close()
    # ---------- 20 (1.43) 起床精力: asked on the first open after 05:00 ----------
    ctx,pg=fresh(br,wake=True); pg.clock.install(time=datetime.datetime(2026,12,17,9,30,tzinfo=datetime.timezone.utc))
    pg.goto(BASE); n0=pg.evaluate('Date.now()')
    pg.evaluate("([n])=>{localStorage.setItem('tt.v1',JSON.stringify({v:4,items:null,days:{'2026-12-16':{e:[{id:'sl',k:'sleep',s:n-8*3600000,e:null}],u:1}}}))}",[n0])
    pg.goto(BASE); pg.clock.run_for(1500); pg.wait_for_timeout(300)
    ok(pg.locator('#wake-q').count()==1,'(1.43) sleep still running at 09:30: 起床了 asks 精力')
    pg.mouse.click(*xy(pg,'精力',7)); pg.wait_for_timeout(100); pg.locator('#overlay button:has-text("记下")').first.click(); pg.clock.run_for(800); pg.wait_for_timeout(300)
    e=entries(pg); ok(len(e)==1 and e[0]['e'] is not None and e[0].get('en'),'(1.43) 记下 ends the sleep now and keeps 精力',e)
    pg.reload(); pg.clock.run_for(1500); pg.wait_for_timeout(300); ok(pg.locator('#wake-q').count()==0,'(1.43) only once a day')
    ok(not pg._errs,'no errors (20)',pg._errs); ctx.close()
    # ---------- 21 (1.47) two skips in a row: offer 重排; 跳过 by hand vs by the server kept apart ----------
    R21=[{'id':'1'*32,'name':'驾照 W3','plan':'','start':iso(-100),'end':iso(-60),'done':False,'skip':True},
         {'id':'2'*32,'name':'商量方案','plan':'','start':iso(-60),'end':iso(5),'done':False,'skip':False},
         {'id':'3'*32,'name':'午饭','plan':'','start':iso(5),'end':iso(30),'done':False,'skip':False},
         {'id':'4'*32,'name':'专业课 2','plan':'','start':iso(30),'end':iso(80),'done':False,'skip':False}]
    q21={'sets':[],'ai':None}
    def prelay21(route):
        b=json.loads(route.request.post_data or '{}');q=b.get('plan')
        if not q: return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
        if q['op']=='list': return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':R21}))
        if q['op']=='set': q21['sets'].append(q); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True}))
        if q['op']=='ai': q21['ai']=q; return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'reply':'已重排','undo':True,'rows':R21}))
        if q['op']=='shift': return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':0}))
        return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay21); pg.goto(BASE)
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:Date.now(),err:''}))")
    pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#replan').count()==0 and '商量方案' in pg.locator('#now-slot').inner_text(),'(1.47) one skip (by the server) is no reason to offer 重排')
    pg.locator('#now-slot .btn[aria-label="跳过"]').click(); pg.wait_for_timeout(500)
    ok(q21['sets'] and q21['sets'][-1].get('by')=='手动' and q21['sets'][-1]['skip'],'(1.47) a 跳过 tapped here goes out as 手动',q21['sets'])
    ok(pg.locator('#replan').count()==1 and '手动 1、自动 1' in pg.locator('#replan').inner_text(),'(1.47) two skips in a row: 重排 is offered, hand and server skips counted apart',pg.locator('#replan').inner_text() if pg.locator('#replan').count() else '')
    pg.locator('#plan-more').click() if pg.locator('#plan-more').count() else None; pg.wait_for_timeout(200)
    ok('已跳过' in pg.locator('#plan-list').inner_text() and '自动跳过' in pg.locator('#plan-list').inner_text(),'(1.47) the list says which skips were by hand',pg.locator('#plan-list').inner_text())
    pg.locator('#replan-go').click(); pg.wait_for_timeout(600)
    ok(q21['ai'] and '驾照 W3' in q21['ai']['text'] and '商量方案' in q21['ai']['text'] and '出门' in q21['ai']['text'],'(1.47) 重排 asks the AI to redo the rest from now, naming the skipped stretches',q21['ai'])
    ok(pg.locator('#replan').count()==0,'(1.47) and the offer goes away')
    pg.reload(); pg.wait_for_timeout(1900); ok(pg.locator('#replan').count()==0,'(1.47) not offered again for the same current stretch')
    ok(not [e for e in pg._errs if 'favicon' not in e],'no errors (21)',pg._errs); ctx.close()
    # 22. (1.48) nothing waits on the server: ■ on an overrun stretch moves on at once, a second tap is queued behind the first
    R22=[{'id':'1'*32,'name':'起床晨间','plan':'','start':iso(-180),'end':iso(-135),'done':False},
         {'id':'2'*32,'name':'周末杂事','plan':'','start':iso(-135),'end':iso(-90),'done':False},
         {'id':'3'*32,'name':'散步采购','plan':'','start':iso(-90),'end':iso(-30),'done':False},
         {'id':'4'*32,'name':'上床','plan':'','start':iso(400),'end':iso(410),'done':False}]
    held=[]; got22=[]
    def prelay22(route):
        b=json.loads(route.request.post_data or '{}')
        if 'plan' not in b: return route.fulfill(status=200,content_type='application/json',headers=HDR,body='{"ok":true}')
        q=b['plan']
        if q['op'] in ('shift','pull'): got22.append(q); held.append(route); return
        if q['op']=='set': got22.append(q); return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True}))
        return route.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'rows':R22}))
    ctx,pg=fresh(br); pg.route('https://relay.test/**',prelay22); pg.goto(BASE); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('tt.sync',JSON.stringify({url:'https://relay.test/x?k=1',pending:{},last:0,err:''}))")
    pg.goto(BASE); pg.wait_for_timeout(1900)
    ok(pg.locator('#ov-end').count()==1 and '起床晨间' in pg.locator('#now-slot').inner_text(),'(1.48) an overrun stretch offers ■')
    pg.locator('#ov-end').click(); pg.wait_for_timeout(300)
    txt=pg.locator('#now-slot').inner_text()
    ok('正在改安排' not in pg.content() and '周末杂事' in txt and pg.locator('#now-slot button[disabled]').count()==0,'(1.48) server still busy, yet the card has moved on to the next stretch with live buttons',txt)
    ok(pg.locator('#ov-end').count()==0,'(1.48) the next stretch is pushed to now on this phone, so it is not shown as overrun',txt)
    pg.locator('#pl-done').click(); pg.wait_for_timeout(300)
    sh22=[q for q in got22 if q['op']=='shift']
    ok(len(sh22)==1 and sh22[0]['id']=='1'*32 and '散步采购' in pg.locator('#now-slot').inner_text(),'(1.48) a second tap goes through at once; its server call waits behind the first',(sh22,pg.locator('#now-slot').inner_text()))
    e=datetime.datetime.fromtimestamp(sh22[0]['end']/1000,datetime.timezone.utc).isoformat()
    held.pop(0).fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':True,'moved':2,'undo':True,'rows':[dict(R22[0],end=e,done=True),dict(R22[1],start=e,end=iso(45)),dict(R22[2],start=iso(45),end=iso(105)),R22[3]]}))
    pg.wait_for_timeout(600)
    sh22=[q for q in got22 if q['op']=='shift']
    ok('散步采购' in pg.locator('#now-slot').inner_text(),'(1.48) the first answer (made before the second tap) does not bring back the stretch ticked since',pg.locator('#now-slot').inner_text())
    for r in held: r.fulfill(status=200,content_type='application/json',headers=HDR,body=json.dumps({'ok':False,'why':'test'}))
    pg.wait_for_timeout(300)
    ok(not [e for e in pg._errs if 'favicon' not in e],'no errors (22)',pg._errs); ctx.close()
    br.close()
print('passed',passed,'failed',len(fails)); [print(' -',f) for f in fails]
sys.exit(1 if fails else 0)
