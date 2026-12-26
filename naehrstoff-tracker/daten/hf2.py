import duckdb,time
t=time.time();c=duckdb.connect('hf.db');c.execute("load httpfs;set threads=8;set lambda_syntax='ENABLE_SINGLE_ARROW'")
u='https://huggingface.co/datasets/openfoodfacts/product-database/resolve/main/food.parquet'
c.execute(f"""create or replace table x as select code,product_name,brands,quantity,product_quantity,serving_quantity,serving_size,countries_tags,unique_scans_n,nutrition_data_per,
 list_filter(nutriments,n->n.name in ('energy-kcal','energy-kj','energy','proteins','fat','saturated-fat','carbohydrates','sugars','fiber','salt') ) nu
 from '{u}' where nutriments is not null and len(list_filter(nutriments,n->n.name in('energy-kcal','energy-kj','energy') and n."100g" is not null))=0
 and len(list_filter(nutriments,n->n.name in('energy-kcal','energy-kj','energy') and (n.prepared_100g is not null or n.serving is not null or n.value is not null or n.prepared_value is not null)))>0""")
print(c.execute("select count(*) from x").fetchall(),time.time()-t)
