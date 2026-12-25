# Schweizer Nährwertdatenbank -> data/ch.json (gleiche Zeilenform und Nährstoffreihenfolge wie bls.json)
import openpyxl,json,sys,re
C=['Energie, Kilokalorien (kcal)','Protein (g)','Fett, total (g)','Fettsäuren, gesättigt (g)','Kohlenhydrate, verfügbar (g)','Zucker (g)','Nahrungsfasern (g)','Salz (NaCl) (g)',
'Vitamin A-Aktivität, RAE','Vitamin D','Vitamin E','Vitamin K','Vitamin C','Vitamin B1','Vitamin B2','Niacin',None,'Vitamin B6',None,'Folat',"Vitamin B12",'Kalium','Calcium','Magnesium','Phosphor','Eisen','Zink','Jod',None]
R=[]
wb=openpyxl.load_workbook(sys.argv[1],read_only=True)
for sheet in wb.worksheets[:2]:
    it=list(sheet.iter_rows(values_only=True));h=next(r for r in it if r[0]=='ID');n=it.index(h);ix=[]
    for c in C:
        j=[i for i,x in enumerate(h) if x and c and str(x).startswith(c)];ix.append(j[0] if j else None)
    if not R: print([(c,h[i] if i is not None else None) for c,i in zip(C[8:],ix[8:])]);print([x for x in h if x and '(' in str(x)][40:])
    ku=h.index('Kategorie');be=h.index('Bezugseinheit');sy=h.index('Synonyme')
    for r in it[n+1:]:
        if not r[0] or not r[3]: continue
        v=[]
        for i in ix:
            x=r[i] if i is not None else None
            if isinstance(x,str): x=x.strip().replace("'",''); x=0 if x.startswith(('<','Sp')) else (float(x) if re.fullmatch(r'[\d.]+',x) else None)
            x=float('%.3g'%x) if x is not None else None
            v.append(int(x) if x is not None and x==int(x) else x)
        if v[0] is None: continue
        R.append(['ch'+str(r[0]),str(r[3]).strip(),v,(str(r[sy]) if r[sy] else '').replace(';',',')[:120],1 if '100ml' in str(r[be]).replace(' ','') else 0])
open(sys.argv[2],'w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in R)+'\n]');print(len(R),sum(r[4] for r in R));print(*R[3:6],sep='\n')
