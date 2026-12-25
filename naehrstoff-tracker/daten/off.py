import sys,json,re,collections,html
h=open('off/h.tsv',encoding='utf8').read().rstrip('\n').split('\t');I={n:i for i,n in enumerate(h)}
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
def ok(c):
    return len(c)>=7 and sum(int(d)*(3 if i%2 else 1) for i,d in enumerate(reversed(c)))%10==0
NRV=[800,5,12,75,80,1.1,1.4,16,6,1.4,50,200,2.5,2000,800,375,700,14,10,150,1]
S=80;sh=[{} for _ in range(S)];st=collections.Counter();pop=[]
for l in open('off/dach.tsv',encoding='utf8',errors='replace'):
    st['zeilen']+=1;r=l.rstrip('\n').split('\t')
    if len(r)!=len(h): st['spalten']+=1;continue
    k=r[I['code']].lstrip('0')
    if not k.isdigit() or len(k)>14 or not ok(k): st['code']+=1;continue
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
    row=[k,name,brand,ml,n(pq) or 0,n(sv) or 0,[n(x) for x in m]]
    if mi: row.append(mi);st['mit mikro']+=1
    if any(x is None for x in (m[1],m[2],m[4])): st['makros lückenhaft']+=1
    sh[int(k)%S][k]=row;st['ok']+=1
    u=f(r,'unique_scans_n') or 0
    if u and name and 'en:germany' in r[I['countries_tags']]: pop.append((u*(8 if len(k)<=8 or re.match(r'(4[0-4]\d|9[01]\d|76\d)\d{10}$',k) else 1),k,name,brand))
for i,d in enumerate(sh): open(f'app/data/p{i}.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in d.values())+'\n]')
pop.sort(key=lambda x:-x[0]);print(len(pop),'mit scans; #20000:',pop[min(19999,len(pop)-1)][0]);seen=set();P=[]
for u,k,a,b in pop:
    if k in seen: continue
    seen.add(k);P.append([k,a,b])
    if len(P)==20000: break
open('app/data/top.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in P)+'\n]')
print(dict(st))
