import openpyxl,json,sys,re
# (Code, Faktor)  Reihenfolge = N in app.js
C=[('ENERCC',1),('PROT625',1),('FAT',1),('FASAT',1),('CHO',1),('SUGAR',1),('FIBT',1),('NACL',1),
('VITAA',1),('VITD',1),('VITE',1),('VITK',1),('VITC',1),('THIA',1),('RIBF',1),('NIAEQ',1),('PANTAC',1),('VITB6',.001),('BIOT',1),('FOL',1),('VITB12',1),
('K',1),('CA',1),('MG',1),('P',1),('FE',1),('ZN',1),('ID',1),('FAPUN3',1)]
ws=openpyxl.load_workbook(sys.argv[1],read_only=True).worksheets[0]
it=ws.iter_rows(values_only=True);h=next(it);ix={}
for i,x in enumerate(h):
    if x and '[' in x: ix[x.split(' ')[0]]=i
for c,_ in C: print(h[ix[c]],end=' | ')
rows=[];odd={};null=[0]*len(C)
for r in it:
    if not r[0]: continue
    v=[]
    for j,(c,f) in enumerate(C):
        x=r[ix[c]]
        if isinstance(x,(int,float)): v.append(float('%.3g'%(x*f)) if x*f<100 else round(x*f))
        elif x is not None and str(x).startswith(('<','TR')): v.append(0)
        else: odd[str(x)]=odd.get(str(x),0)+1;null[j]+=1;v.append(None)
    v=[int(x) if x is not None and x==int(x) else x for x in v]
    rows.append([r[0],r[1].strip(),v])
open(sys.argv[2],'w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]')
print();print(len(rows),odd,null)
