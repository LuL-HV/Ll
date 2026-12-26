import sys,json,re,collections,html,unicodedata
COLS=[1,11,13,14,19,23,41,51,52,73,76,84,85,86,87,88,89,90,91,92,93,94,113,130,131,147,151,155,157,159,*range(161,174),176,178,179,180,181,182,189]
h=open('off/h.tsv',encoding='utf8').read().rstrip('\n').split('\t');h=[h[c-1] for c in COLS];I={n:i for i,n in enumerate(h)}
MAC=['energy-kcal_100g','proteins_100g','fat_100g','saturated-fat_100g','carbohydrates_100g','sugars_100g','fiber_100g','salt_100g']
# Spalten in g -> Einheit wie BLS; Obergrenze je 100 g (in Zieleinheit) gegen Einheitenfehler
MIC=[('vitamin-a_100g',1e6,30000),('vitamin-d_100g',1e6,300),('vitamin-e_100g',1e3,300),('vitamin-k_100g',1e6,3000),('vitamin-c_100g',1e3,3000),('vitamin-b1_100g',1e3,50),('vitamin-b2_100g',1e3,50),('vitamin-pp_100g',1e3,300),('pantothenic-acid_100g',1e3,150),('vitamin-b6_100g',1e3,50),('biotin_100g',1e6,2000),('vitamin-b9_100g',1e6,6000),('vitamin-b12_100g',1e6,500),('potassium_100g',1e3,15000),('calcium_100g',1e3,15000),('magnesium_100g',1e3,8000),('phosphorus_100g',1e3,8000),('iron_100g',1e3,200),('zinc_100g',1e3,200),('iodine_100g',1e6,3000),('omega-3-fat_100g',1,100)]
def f(r,c):
    try:
        x=float(r[I[c]]); return x if 0<=x<1e6 else None
    except: return None
def n(x): 
    if x is None: return None
    x=float('%.3g'%x); return int(x) if x==int(x) else x
# Heimat: DE/AT/CH. Nachbarn, Urlaubs- und Importländer reichen schon mit einem Scan, der Rest ab zwei.
DT=re.compile(r'en:(germany|austria|switzerland)');DC=re.compile(r'(4[0-4]\d|9[01]\d|76\d)\d{10}$')
NB=re.compile(r'en:(netherlands|belgium|luxembourg|denmark|poland|czech-republic|italy|turkey|greece|croatia|portugal|sweden|hungary|romania|slovenia|slovakia|bulgaria|united-kingdom)')
EU=re.compile(r'en:(france|spain|italy|united-kingdom|ireland|belgium|netherlands|luxembourg|sweden|norway|denmark|finland|iceland|poland|portugal|romania|czech-republic|slovakia|slovenia|hungary|bulgaria|greece|croatia|serbia|bosnia|montenegro|albania|macedonia|turkey|lithuania|latvia|estonia|malta|cyprus|ukraine|russia|liechtenstein|european-union|world|thailand|egypt|tunisia|morocco|united-arab)')
def norm(s): return re.sub(r'[^a-z0-9]+',' ',''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c)).replace('ß','ss')).strip()
def ok(c):
    return len(c)>=7 and sum(int(d)*(3 if i%2 else 1) for i,d in enumerate(reversed(c)))%10==0
NRV=[800,5,12,75,80,1.1,1.4,16,6,1.4,50,200,2.5,2000,800,375,700,14,10,150,1]
S=100;Q=70;rare=[{} for _ in range(Q)];sh=[{} for _ in range(S)];st=collections.Counter();pop=[]
for l in open('off/all.tsv',encoding='utf8',errors='replace'):
    st['zeilen']+=1;r=l.rstrip('\n').split('\t')
    if len(r)!=len(h): st['spalten']+=1;continue
    k=r[I['code']].lstrip('0')
    if not k.isdigit() or len(k)>14 or not ok(k): st['code']+=1;continue
    t=r[I['countries_tags']];home=bool(DT.search(t) or DC.match(k));u=f(r,'unique_scans_n') or 0
    selten=not home and not(u>=2 or u>=1 and NB.search(t))
    if selten and not(EU.search(t) or u): st['weggelassen (Übersee, nie gescannt)']+=1;continue
    m=[f(r,c) for c in MAC]
    if m[0] is None:
        j=f(r,'energy-kj_100g') or f(r,'energy_100g')
        if j is not None: m[0]=j/4.184
    name=html.unescape(r[I['product_name']] or r[I['generic_name']]).strip()[:90];brand=html.unescape(r[I['brands']].split(',')[0]).strip()[:40]
    if m[0] is None: st['ohne kcal']+=1;continue
    if not name and not brand: st['ohne name']+=1;continue
    if m[0]>930 or any(x is not None and x>100.5 for x in m[1:]) or sum(x or 0 for x in (m[1],m[2],m[4]))>108: st['unmöglich']+=1;continue
    q=r[I['quantity']].lower();ml=1 if re.search(r'\d\s*(ml|cl|dl|l|liter|litre)\b',q) else 0
    pq=f(r,'product_quantity');sv=f(r,'serving_quantity')
    if pq and not 1<=pq<=10000: pq=None
    if sv and not 1<=sv<=1000: sv=None
    mi={}
    for i,(c,fa,mx) in enumerate(MIC):
        x=f(r,c)
        if x is None and c=='vitamin-b9_100g': x=f(r,'folates_100g')
        if x is not None and NRV[i]*.0005<x*fa<=mx: mi[i+8]=n(x*fa)
    if not home and any(x is None for x in (m[1],m[2],m[4])): st['fremd lückenhaft']+=1;continue
    if selten and 4*m[1]+9*m[2]+4*m[4]>1.25*m[0]+30: st['selten widersprüchlich']+=1;continue
    st['heimat' if home else 'selten' if selten else 'fremd']+=1
    row=[k,name,brand,ml,n(pq) or 0,n(sv) or 0,[n(x) for x in m]]
    if mi: row.append(mi);st['mit mikro']+=1
    if any(x is None for x in (m[1],m[2],m[4])): st['makros lückenhaft']+=1
    if selten: rare[int(k)%Q][k]=row[:7]+[0 if u else 1 if NB.search(t) else 2];continue
    sh[int(k)%S][k]=row;st['ok']+=1
    if u and name and home: pop.append((u*(8 if len(k)<=8 or re.match(r'(4[0-4]\d|9[01]\d|76\d)\d{10}$',k) else 1),k,name,brand,row[6][0]))
Z=[]
for k,name,brand,sv,m,t in json.load(open('off/zub.json')):
    k=k.lstrip('0')
    if not k.isdigit() or not ok(k): continue
    alt=sh[int(k)%S].get(k) or rare[int(k)%Q].get(k)
    if alt: # der CSV-Export schreibt Werte der zubereiteten Form ohne Kennzeichnung in dieselben Spalten
        gl=abs(alt[6][0]-m[0])<=1; st['schon da, gleich' if gl else 'schon da, anders']+=1
        if gl: Z.append(k)
        continue
    name=name.strip()[:76]+', zubereitet';home='en:germany' in t or 'en:austria' in t or 'en:switzerland' in t
    rare[int(k)%Q][k]=[k,name,brand.strip()[:40],0,0,n(sv) if 1<=sv<=1000 else 0,[n(x) for x in m],0];st['zubereitet']+=1
json.dump(Z,open('app/data/zub.json','w'),separators=(',',':'))
# Seltene Produkte: e0..e69.csv, Felder mit | getrennt: Barcode, Name, Marke, 1 = ml, Portion, dann die 8 Hauptnährwerte.
# Eine Seitenversion darf 256 MiB groß sein, darum Platzgrenze: erst gescannte, dann Nachbar-/Urlaubsländer, dann der Rest.
def g(i,x): return '' if x is None else '%g'%(round(x) if i==0 else round(x,1) if x>=10 else round(x,2))
E=[[] for _ in range(Q)];room=77_500_000
for p in range(3):
    for d in rare:
        for r in d.values():
            if r[7]!=p: continue
            l='|'.join([r[0],r[1].replace('|','/').replace('\n',' ')[:60],r[2].replace('|','/')[:24],str(r[3] or ''),str(r[5] or '')]+[g(i,x) for i,x in enumerate(r[6])])
            b=len(l.encode())+1
            if b>room: st['kein Platz']+=1;continue
            room-=b;E[int(r[0])%Q].append(l);st['selten drin']+=1
for i,L in enumerate(E): open(f'app/data/e{i}.csv','w').write('\n'.join(L)+'\n')
for i,d in enumerate(sh): open(f'app/data/q{i}.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in d.values())+'\n]')
# Namenssuche: top.json (beliebteste 12.000, sofort geladen) und w0..w55 (alle, nach Wortanfang aufgeteilt).
# w-Zeile: [ersteVierBuchstaben, [[Barcode, Name, Marke, kcal], ...]] nach Beliebtheit; gleiche Name+Marke nur einmal.
pop.sort(key=lambda x:-x[0]);seen=set();P=[]
for u,k,a,b,c in pop:
    q=(norm(a),norm(b))
    if k in seen or q in seen or not q[0]: continue
    seen.add(k);seen.add(q);P.append([k,a,b,c])
open('app/data/top.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in P[:12000])+'\n]')
W=collections.defaultdict(list)
for x in P:
    for t in {t[:4] for t in (norm(x[1])+' '+norm(x[2])).split() if len(t)>2 and t not in ('mit','und','der','die','das','von','the','aus','bio')}: W[t].append(x)
def bucket(t):
    n=0
    for c in t: n=(n*31+ord(c))%1000003
    return n%56
B=[[] for _ in range(56)]
for t,x in sorted(W.items()): B[bucket(t)].append([t,x])
for i,b in enumerate(B): open(f'app/data/w{i}.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in b)+'\n]')
print(len(P),'im Suchindex',sum(map(len,W.values())),'Verweise');print(dict(st))
