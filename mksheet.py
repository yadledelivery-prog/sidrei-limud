from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as L
w=Workbook();F=PatternFill('solid',fgColor='6B1A2C')
def sh(n,h,wd,fm={}):
    s=w.create_sheet(n);s.sheet_view.rightToLeft=True;s.append(h);s.freeze_panes='A2'
    for i,x in enumerate(wd,1):
        s.column_dimensions[L(i)].width=x;c=s.cell(1,i);c.font=Font(bold=True,color='FFFFFF');c.fill=F
        if i in fm:
            for r in range(2,1001): s.cell(r,i).number_format=fm[i]
    return s
s=w.active;s.title='סיכום';s.sheet_view.rightToLeft=True
s['A1']='סיכום סדרי לימוד';s['A1'].font=Font(bold=True,size=18,color='6B1A2C')
Y="'יומן לימוד'!"
R=[('היום','TODAY()'),('השבוע','TODAY()-WEEKDAY(TODAY())+1'),('30 הימים האחרונים','TODAY()-29')]
s.append([]);s.append(['תקופה','דקות','שעות','ימי לימוד'])
for i,(n,f) in enumerate(R,4): s.append([n,f'=SUMIFS({Y}E:E,{Y}A:A,">="&{f},{Y}A:A,"<"&TODAY()+1)',f'=B{i}/60',f'=SUMPRODUCT(({Y}A2:A2000>={f})*({Y}A2:A2000<TODAY()+1)*({Y}A2:A2000<>"")/COUNTIFS({Y}A2:A2000,{Y}A2:A2000&""))'])
s.append(['סך הכול',f'=SUM({Y}E:E)','=B7/60',f'=SUMPRODUCT(({Y}A2:A2000<>"")/COUNTIF({Y}A2:A2000,{Y}A2:A2000&""))'])
s.append([]);s.append(['פרשיות שמו״ת שהושלמו',"=COUNTIF('שניים מקרא'!D:D,\"הושלם\")"]);s.append(['ספרים שהושלמו',"=COUNT('ספרים'!G2:G1000)"]);s.append(['ספרים במדף',"=COUNTA('ספרים'!A2:A1000)"])
for c in 'ABCD': s[c+'3'].font=Font(bold=True,color='FFFFFF');s[c+'3'].fill=F;s.column_dimensions[c].width=26 if c=='A' else 14
for r in range(4,8): s[f'C{r}'].number_format='0.0';s[f'D{r}'].number_format='0'
D='dd/mm/yyyy'
sh('ספרים',['ספר','יחידה','נלמדו','סך הכול','התקדמות','נוסף','הושלם'],[28,12,10,12,12,14,14],{5:'0%',6:D,7:D})
sh('יומן לימוד',['תאריך','מה נלמד','סוג','יחידות','דקות','הערה'],[14,40,18,10,10,30],{1:D})
sh('שניים מקרא',['מחזור','פרשה','עליות','מצב','הושלם בתאריך'],[12,20,10,14,16],{5:D})
sh('סימניות',['מקום','הערה','מראה מקום','נוסף'],[34,34,34,14],{4:D})
s=sh('הגדרות',['הגדרה','ערך'],[24,60]);s.append(['קוד החיבור לאפליקציה','']);s.append(['כתובת הסנכרון','']);s.append(['הסבר','הקוד נוצר בהרצת הפונקציה "התקנה". לא לשתף את הגיליון עם אחרים, כי הקוד פותח את הנתונים.'])
w.save('sheet.xlsx')
