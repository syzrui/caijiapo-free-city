import osmium,json
from extract import xy
w,n,r=json.load(open('.cache/osm.json',encoding='utf8'))
ids={i for t,m in r if t['name'] in ('蔡家坡镇','石头河水库','渭河') for i,role in m if role=='outer'}-{i for i,t,p in w}
for obj in osmium.FileProcessor('.cache/roads.osm.pbf').with_locations().with_filter(osmium.filter.IdFilter(ids)):
    if obj.is_way():w.append([obj.id,dict(obj.tags),[xy(v.lon,v.lat) for v in obj.nodes]])
print(len(ids),len(w))
json.dump([w,n,r],open('.cache/filled.json','w',encoding='utf8'),ensure_ascii=False)
