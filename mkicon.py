import glob
from playwright.sync_api import sync_playwright
s=open('icon.svg').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=glob.glob('/opt/pw-browsers/chromium-*/chrome-linux*/chrome')[0])
    for n in (512,192):
        g=b.new_page(viewport={'width':n,'height':n});g.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{n}px}}</style>'+s);g.screenshot(path=f'public/icon-{n}.png')
    g=b.new_page(viewport={'width':1200,'height':630});g.set_content('<style>body{margin:0;background:#6b1a2c;color:#fff;font-family:"Frank Ruhl Libre","Noto Serif Hebrew","David CLM",serif;direction:rtl;height:630px;display:flex;align-items:center;justify-content:center;gap:60px}svg{width:380px;border-radius:70px}h1{font-size:112px;margin:0;line-height:1}p{font-size:42px;margin:22px 0 0;color:#f3d9d4}</style>'+s+'<div><h1>סדרי לימוד</h1><p>ספרים, שניים מקרא וזמני היום</p></div>');g.screenshot(path='public/share.png')
