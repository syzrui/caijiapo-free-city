"""Preprocess the local Geofabrik Shaanxi PBF into metric vectors."""
import osmium, json, collections
from pathlib import Path

def xy(lon,lat):
    return [round((lon-107.635)*92100,1),round((34.30-lat)*110930,1)]
def inside(x,z):
    return -13600<x<13600 and -9600<z<28800
ways,points,rel=[],[],[]
class Town(osmium.SimpleHandler):
    def node(self,n):
        if len(n.tags) and inside(*xy(n.location.lon,n.location.lat)):
            points.append([dict(n.tags),xy(n.location.lon,n.location.lat)])
    def way(self,w):
        if not len(w.nodes) or not len(w.tags):return
        if any(107.48<n.lon<107.79 and 34.03<n.lat<34.395 for n in w.nodes):
            ways.append([w.id,dict(w.tags),[xy(n.lon,n.lat) for n in w.nodes]])
    def relation(self,r):
        if '蔡家坡' in r.tags.get('name','') or r.tags.get('name') in ('岐山县','石头河水库','渭河','石头河'):
            rel.append([dict(r.tags),[[m.ref,m.role] for m in r.members]])
if __name__=='__main__':
    Town().apply_file('.cache/roads.osm.pbf',locations=True)
    print(len(ways),len(points),len(rel))
    print(collections.Counter(t.get('highway') for i,t,p in ways))
    print(collections.Counter(k for i,t,p in ways for k in t).most_common(35))
    print([t for t,p in rel][:12])
    print([(t.get('name'),p) for t,p in points if t.get('railway')=='station' or t.get('barrier')=='toll_booth' or t.get('place')=='town'])
    Path('.cache/osm.json').write_text(json.dumps([ways,points,rel],ensure_ascii=False),encoding='utf8')
    
    
