"""Rebuild the supplementary atlas from the local OSM extract produced by the base build."""
import json,math
from collections import Counter
from pathlib import Path
from shapely.geometry import Polygon,LineString,Point
from PIL import Image, ImageDraw

ways,pts,rels=json.loads(Path('.cache/filled.json').read_text(encoding='utf8'))
world=json.loads(Path('world/town.json').read_text(encoding='utf8'))
border=Polygon(world['border']).buffer(0).buffer(180)
tags={i:t for i,t,p in ways}
lanes={}
routes={}
roads={}
for k,n,o,b,d,p,i in world['roads']:
    t=tags.get(i,{})
    if t.get('lanes','').isdigit(): lanes[i]=int(t['lanes'])
    roads[i]=LineString(p)
    if k>=2 and k<=5 and not b: routes[i]=roads[i]

# Single-channel texture in the same metre grid as Sentinel, categorical, no RGB interpolation.
mask=Image.new('L',(3400,4800))
draw=ImageDraw.Draw(mask)
polys=[]
sites=[]
for i,t,p in ways:
    if len(p)<4 or p[0]!=p[-1]:continue
    poly=Polygon(p).buffer(0)
    if poly.is_empty:continue
    n=t.get('name','')
    category=t.get('landuse') or t.get('leisure') or t.get('amenity') or t.get('natural')
    zone={'farmland':1,'farmyard':1,'orchard':2,'forest':3,'wood':3,'grass':4,'park':4,'garden':4,'residential':5,
          'industrial':6,'commercial':7,'retail':7,'hospital':7,'school':7,'bus_station':7,'parking':7,
          'square':7,'construction':8,'quarry':8,'brownfield':8,'bare_rock':8,'sports_centre':4}.get(category,0)
    if zone:polys.append((poly.area,zone,p))
    if not n or 'highway' in t or 'waterway' in t or 'boundary' in t or 'railway' in t:continue
    x,z=poly.centroid.coords[0]
    if not border.contains(Point(x,z)) or i in (1208703159,1241295771): continue
    cat='小区' if category=='residential' else '园区' if category=='industrial' else '公共'
    if any(a in n for a in ['水城','王国','公园','平台','寺','文体']):cat='游览'
    elif any(a in n for a in ['市场','天街']):cat='商业'
    elif any(a in n for a in ['站','公交车场']):cat='交通'
    elif '村' in n or n=='独殿头新庄':cat='村落'
    # For large compounds use a boundary point near the street as the walk-in destination.
    rid=min(routes,key=lambda j:routes[j].distance(poly.centroid)+min(routes[j].distance(poly),150))
    line=routes[rid]
    s=line.project(poly.centroid)
    q=line.interpolate(s)
    v=line.interpolate(min(line.length,s+2));u=line.interpolate(max(0,s-2))
    ang=math.atan2(v.y-u.y,v.x-u.x)
    if (x-q.x)*-math.sin(ang)+(z-q.y)*math.cos(ang)>0:ang+=math.pi
    edge=poly.boundary.interpolate(poly.boundary.project(q))
    sites.append(dict(id=i,n=n,x=round(x,1),z=round(z,1),cat=cat,edge=[round(edge.x,1),round(edge.y,1),round(ang,4)],foot=poly.simplify(2).exterior.coords[:] if poly.geom_type=='Polygon' else p))
for area,zone,p in sorted(polys,reverse=True):
    draw.polygon([(round((x+13600)/8),round((z+9600)/8)) for x,z in p],fill=zone*28)
mask.save('world/cover.png',optimize=True)
# Retain directional, road surface and service tags for the in-game lane audit.
keys=('highway','oneway','lanes:forward','lanes:backward','turn:lanes','turn:lanes:forward','turn:lanes:backward','service','surface','width')
attrs={i:{k:tags[i][k] for k in keys if k in tags[i]} for i in roads}
data=dict(lanes=lanes,sites=sites,attrs=attrs)
Path('world/details.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print(len(polys),'polygons',len(lanes),'lane attributes',len(sites),Counter(s['cat'] for s in sites))
print(' '.join(s['n'] for s in sites if s['cat'] not in ('小区','园区')))

