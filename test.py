import glob,json,re,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory='public'); H.log_message=lambda *a:0
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory='public',**k)
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
def mock(r):
    u=__import__('urllib.parse',fromlist=['x']).unquote(r.request.url)
    if '/shape/Berakhot' in u: b=[{'title':'Berakhot','heTitle':'ברכות','chapters':[0,0]+[5]*125}]
    elif '/shape/Mesillat' in u: b=[{'title':'Mesillat Yesharim','heTitle':'מסילת ישרים','chapters':[3]*26+[0]}]
    elif '/shape/' in u: return r.fulfill(status=404)
    elif '/name/' in u:
        if 'ברכות' in u: b={'completion_objects':[{'title':'ברכות','key':'Berakhot','type':'ref'},{'title':'משנה ברכות','key':'Mishnah Berakhot','type':'ref'}]}
        elif 'Berakhot' in u: b={'sectionNames':['Daf','Line'],'heSectionNames':['דף','שורה']}
        elif 'Mesillat' in u: b={'sectionNames':['Chapter','Verse'],'heSectionNames':['פרק','פסוק']}
        else: b={'completion_objects':[{'title':'מסילת ישרים','key':'Mesillat Yesharim','type':'ref'}]}
    elif '/v3/texts/' in u:
        m=re.search(r'\.(\d+)\.(\d+)-(\d+)\.(\d+)',u)
        if m:
            c,v,c2,v2=map(int,m.groups()); one=lambda n:['<b>וַיְהִ֥י</b> בַּיּ֖וֹם&nbsp;הַה֑וּא דָּבָ֥ר טֽוֹב׃ {פ}']*n
            t=one(v2-v+1) if c==c2 else [one(6)]+[one(v2)]
            if 'Rashi' in u: t=[['פירוש קצר לפסוק']for _ in t] if c==c2 else [[['פירוש']for _ in x]for x in t]
            b={'versions':[{'text':t,'versionTitleInHebrew':'x','license':'PD'}],'sections':[str(c),str(v)],'textDepth':2,'isSpanning':c!=c2}
        elif re.search(r'\d+a-\d+b',u): b={'versions':[{'text':[['שורה ראשונה של הדף','שורה שנייה'],['עמוד ב שורה']],'versionTitleInHebrew':'וילנא','license':'PD'}],'sections':['5a'],'textDepth':2,'addressTypes':['Talmud','Integer']}
        else: b={'versions':[{'text':['פסקה אחת','פסקה שתיים'],'license':'PD','versionTitleInHebrew':'x'}],'sections':['1'],'textDepth':2,'addressTypes':['Integer','Integer']}
    r.fulfill(json=b,headers={'access-control-allow-origin':'*'})
err=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0])
    x=b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Jerusalem',locale='he-IL',color_scheme=(sys.argv[1] if len(sys.argv)>1 else 'light'),service_workers='block'); x.add_init_script("try{localStorage.setItem('sl-ob','1');localStorage.setItem('sl-news','999')}catch{}"); g=x.new_page()
    g.on('pageerror',lambda e:err.append(str(e))); g.on('console',lambda m:err.append(m.text) if m.type=='error' and 'net::' not in m.text and '404' not in m.text else 0)
    g.route('**/www.sefaria.org/**',mock); g.route('**/fonts.g*/**',lambda r:r.abort())
    g.goto('http://127.0.0.1:8123/'); n=[0]
    def s(name): g.wait_for_timeout(150); w=g.evaluate('document.documentElement.scrollWidth'); print(name,'W',w) if w>390 else 0; g.screenshot(path=f'shots/{name}.png')
    s('today0')
    g.click('#fab')
    def say(t): g.fill('#ci',t); g.press('#ci','Enter'); g.wait_for_timeout(350); print(t,'=>',g.locator('.chat .bot').last.inner_text().replace('\n',' | '))
    say('תוסיף ספר מסילת ישרים')
    say('למדתי ברכות דף ה עד ח ארבעים דקות')
    for t in ['למדתי מסילת ישרים פרק שלוש חצי שעה','סיימתי עלייה ראשונה','מתי השקיעה','מה הדף היומי','כמה למדתי השבוע','שים סימנייה בברכות דף ט','למדתי ברכות דף תת','בלה בלה בלה משהו לא ברור לגמרי כאן']: say(t)
    s('chat'); g.click('.shut')
    g.locator('section [data-a=par]').first.click(); g.click('.sh [data-a=pt][data-k="0"][data-i="2"]'); g.click('.shut'); g.click('[data-a=daily]')
    g.click('text=רישום לימוד'); s('quick'); g.fill('#qt','חברותא'); g.click('.chips [data-m="45"]'); g.click('.sh button.pri'); s('today1')
    g.screenshot(path='shots/today_full.png',full_page=True)
    g.click('#nav [data-t=books]'); s('books'); g.locator('.vol').first.click(); s('book'); g.locator('.gr button').nth(10).click()
    g.click('[data-a=bread]'); g.wait_for_timeout(200); s('read'); print(g.locator('.tx').inner_text()[:150]); g.locator('[data-a=mk]').first.click(); g.fill('#mt','לעיין'); g.click('.sh .pri'); g.click('[data-a=udone]'); g.wait_for_timeout(200)
    g.click('#nav [data-t=smt]'); s('smt'); g.locator('[data-a=smtread]').first.click(); g.wait_for_timeout(300); s('smtread'); g.click('[data-k=rashi]'); g.wait_for_timeout(300); print(g.locator('.tx article').count(),g.locator('.tx .rs').count(), g.locator('.tx article').first.inner_text())
    for _ in range(6): g.click('[data-a=smtdone]'); g.wait_for_timeout(200)
    print('toast',g.inner_text('#toast')); g.click('[data-a=bulk]'); g.click('.sh .pri'); g.wait_for_timeout(100); print('late',g.locator('.late').count()); g.click('[data-a=undo]'); print('late',g.locator('.late').count())
    g.click('#nav [data-t=cal]'); s('cal'); g.screenshot(path='shots/cal_full.png',full_page=True); g.locator('.cal td[data-a]').nth(18).click(); s('day'); g.click('.shut')
    g.click('[data-a=rem]')
    with g.expect_download() as d: g.click('[data-a=ics]')
    d.value.save_as('t.ics'); g.click('.shut')
    g.evaluate("window.print=()=>{window.P=1}"); g.click('[data-a=pry]'); g.wait_for_timeout(1500); g.emulate_media(media='print'); g.pdf(path='year.pdf',prefer_css_page_size=True,print_background=True); g.emulate_media(media='screen')
    g.click('#nav [data-t=sum]'); s('sum'); g.click('[data-r=year]'); s('year'); g.screenshot(path='shots/year_full.png',full_page=True)
    g.click('[data-a=go][data-t=today]'); g.click('[data-a=settings]'); s('set'); g.click('.shut'); g.click('[data-a=sedEdit]'); g.click('.sh .pri'); g.click('.shut'); s('today2')
    g.reload(); g.wait_for_timeout(200); g.click('#nav [data-t=books]'); print('vols',g.locator('.vol').count(),g.locator('.rib').count())
    b2=g.evaluate("localStorage.getItem('sidrei-limud-v1').length"); print('store',b2)
    # תצוגת ראש השנה
    y=b.new_context(viewport={'width':390,'height':844},timezone_id='Asia/Jerusalem',service_workers='block').new_page(); y.route('**/fonts.g*/**',lambda r:r.abort()); y.add_init_script("try{localStorage.setItem('sl-ob','1');localStorage.setItem('sl-news','999')}catch{}"); y.clock.set_fixed_time('2027-10-04T10:00:00Z'); y.goto('http://127.0.0.1:8123/'); print('RH',y.locator('.rh').inner_text().replace('\n',' '), '|', y.inner_text('.hero h1')); y.click('.rh button'); print(y.inner_text('#rep h2'))
print('ERR',err)
