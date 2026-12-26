# Produkte, für die nur Werte der zubereiteten Form vorliegen (aus hf.db, siehe hf2.py) -> off/zub.json
import duckdb,json
c=duckdb.connect('hf.db',read_only=True);O=[]
for code,pn,br,sq,ct,nu in c.execute("select code,product_name,brands,serving_quantity,countries_tags,nu from x").fetchall():
    n={x['name']:x['prepared_100g'] for x in nu if x['prepared_100g'] is not None}
    e=n.get('energy-kcal') or (n.get('energy-kj') or n.get('energy') or 0)/4.184
    m=[e]+[n.get(k) for k in('proteins','fat','saturated-fat','carbohydrates','sugars','fiber','salt')]
    if not e or None in(m[1],m[2],m[4]) or e>300 or abs(4*m[1]+9*m[2]+4*m[4]-e)>.25*e+10: continue
    t={x['lang']:x['text'] for x in pn or []};name=t.get('de') or t.get('main') or next(iter(t.values()),'')
    if name: O.append([code,name,(br or '').split(',')[0],float(sq or 0) if str(sq or 0).replace('.','').isdigit() else 0,m,ct or []])
json.dump(O,open('off/zub.json','w'),ensure_ascii=False);print(len(O))
