"""Build the driveable world. Units are metres. North is -Z."""
from shapely import LineString,Polygon,MultiLineString,line_merge,box,Point,STRtree
from shapely.geometry.polygon import orient
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d, distance_transform_edt, map_coordinates
from rasterio.features import rasterize
from rasterio.transform import Affine
from footprints import footprints
import json,numpy as np,math,random,os,struct
random.seed(611)
rng=random.Random(22)
ways,pts,rels=json.load(open('.cache/filled.json',encoding='utf8'))
d={i:p for i,t,p in ways}
W=13600;N=9600;S=28800
bounds=box(-W+12,-N+12,W-12,S-12)
def coord(line,tol=1):
    return np.round(np.asarray(line.simplify(tol).coords),1).tolist()
def outline(name):
    m=next(m for t,m in rels if t['name']==name)
    shape=line_merge(MultiLineString([d[i] for i,r in m if r=='outer']))
    assert shape.is_ring
    return Polygon(shape)
border=outline('蔡家坡镇')
lake=outline('石头河水库')
print('Town km2:',border.area/1e6,border.bounds)
def track(ids):
    g=sorted(sum([d[i] for i in ids],[]))
    return LineString(sorted(set(tuple(p) for p in g))).intersection(bounds)
rails=[track([553470345,1371799449,1371799448]),track([1208770117,1564613498,1564613499,1208703161,1208703163,540926468,1143928053])]
print('rail',[(l.length,l.bounds)for l in rails])
elev=np.load('.cache/ground.npy')
gridz,gridx=np.indices(elev.shape)
X=gridx*20-W
Z=gridz*20-N
def height(x,z):
    return map_coordinates(elev,[(np.asarray(z)+N)/20,(np.asarray(x)+W)/20],order=1,mode='nearest')
def mask(shape):
    return rasterize([(shape,1)],out_shape=elev.shape,transform=Affine(20,0,-W-10,0,20,-N-10)).astype(bool)
lakeMask=mask(lake)
lakeDist=distance_transform_edt(~lakeMask)*20
elev=np.where(lakeMask,770,elev)
elev=np.where((lakeDist>0)&(lakeDist<40),np.maximum(776,elev),elev)
del lakeDist
rivers=[]
paths=[LineString(d[228184779]+d[228184780][1:]).intersection(bounds),LineString(d[763096820][::-1]+d[453709567][::-1][1:]),LineString(d[550167194][::-1])]
for idx,(path,width) in enumerate(zip(paths,[166,82,26])):
    # Water profiles follow the local river bed without jumping at tributaries.
    dist=np.linspace(0,path.length,int(path.length/16)+1)
    x,z=np.asarray([path.interpolate(l).coords[0] for l in dist]).T
    x,z=[gaussian_filter1d(a,2.0) for a in (x,z)]
    w=width*(1+.13*np.sin(dist/214)+.08*np.cos(dist/118))
    y=gaussian_filter1d(height(x,z),15)-1.9
    if not idx:y=np.minimum.accumulate(y)
    else:
        h=rivers[0][np.argmin([(a-x[0])**2+(b-z[0])**2 for a,b,*_ in rivers[0]])][2]+480
        y=y+(h-y[0])*np.clip(1-dist/520,0,1)
        y=np.maximum.accumulate(y)
    section=(X>x.min()-250)&(X<x.max()+250)&(Z>z.min()-250)&(Z<z.max()+250)
    dd,j=cKDTree(np.stack([x,z],1)).query(np.stack([X[section],Z[section]],1))
    taper=np.clip((dd-w[j]/2+6)/33,0,1)
    elev[section]=np.minimum(elev[section],y[j]-3.2+9*taper+np.maximum(0,dd-w[j]/2-23)*2)
    bank=(dd>w[j]/2+6)&(dd<w[j]/2+28)
    elev[section]=np.where(bank,np.maximum(elev[section],y[j]+.7),elev[section])
    rivers.append(np.round(np.stack([x,z,y-480,w],1),2).tolist())
# Heights for the two distinct rail alignments. HSR uses viaducts.
lines=[]
for i,rail in enumerate(rails):
    x,z=np.asarray([rail.interpolate(l).coords[0] for l in np.arange(0,rail.length,25)]).T
    y=gaussian_filter1d(height(x,z),10 if i else 4)+(12 if i else 1.1)
    y=np.maximum(y,height(x,z)+(.6 if not i else 4))
    lines.append(np.round(np.stack([x,z,y-480],1),2).tolist())
roads=[];exclusions=[];polys=[]
types={'motorway':0,'motorway_link':1,'trunk':2,'primary':2,'secondary':3,'tertiary':4,'unclassified':5,'residential':5,'service':6,'living_street':6,'track':7,'pedestrian':7,'path':7,'footway':7,'cycleway':7,'steps':7}
for i,t,p in ways:
    if len(p)<2:continue
    k=t.get('highway','').replace('primary_link','tertiary').replace('secondary_link','tertiary').replace('trunk_link','tertiary').replace('tertiary_link','unclassified')
    if k in types and t.get('area')!='yes':
        kind=types[k];one=bool(t.get('oneway')=='yes' or kind<2)
        street=LineString(p).intersection(bounds)
        for line in getattr(street,'geoms',[street]):
            if line.length<2:continue
            name=t.get('name',t.get('ref',''))
            if kind==1 and abs(p[0][0]+1500)<1000:name='蔡家坡互通'
            if kind==0 and name=='连霍高速':name='G30 连霍高速'
            width=([14,7,10.6,9.6,8,6,4.5,2.4] if one else [14,7,18,15,10,6.5,4.8,2.6])[kind]
            raw=coord(line,.65)
            roads.append([kind,name,int(one),int('bridge'in t),width,raw,i])
            exclusions.append(line.buffer(width/2+(.8 if kind>4 else 2.8)))
    if len(p)>3 and ('building'in t or t.get('landuse') in ('residential','industrial','retail','commercial')):
        g=Polygon(p).buffer(0)
        if g.geom_type=='Polygon' and g.intersects(bounds):polys.append([g,t])
exclusions+=([rail.buffer(9) for rail in rails]+[g.buffer(r) for g,r in zip(paths,[102,55,20])]+[lake])
for (x,z),a in zip([(-3810,-2474),(-2456,2750)],[-.287,.226]):
    from shapely.affinity import rotate
    exclusions.append(rotate(box(x-115,z-96,x+115,z+18),a,use_radians=True))
for x,z in [(-1610,-855)]:exclusions.append(Point(x,z).buffer(38))
reject=STRtree(exclusions)
buildings=[];taken=[];sources={}
def add(g,h,typ,src):
    if g.area<23 or not g.is_valid:return
    x,z=g.centroid.coords[0]
    if not (-W+120<x<W-120 and -8900<z<26000):return
    corners=g.minimum_rotated_rectangle
    a,b,c,*_=corners.exterior.coords
    w,l=math.dist(a,b),math.dist(b,c)
    if w<l:w,l=l,w;a,b=b,c
    if w>310 or l>175 or l<3 or w<4:return
    angle=math.atan2(b[1]-a[1],b[0]-a[0])%math.pi
    x,z=corners.centroid.coords[0]
    rect=corners
    if len(reject.query(rect,predicate='intersects')):
        from shapely.affinity import scale
        rect=scale(rect,.83,.78)
        if len(reject.query(rect,predicate='intersects')):return
        w*=.83;l*=.78
    if typ!=2 and l>27 and w>54 and h<16:typ=2
    buildings.append([round(x,1),round(z,1),round(w,1),round(l,1),round(angle,4),round(h,1),typ])
    taken.append(rect)
    sources[src]=sources.get(src,0)+1
for g,t in polys:
    if 'building' in t:
        h=float(t.get('building:levels',rng.choice([2,3,4,5])))*3.15
        add(g,h,2 if t.get('building') in ('factory','industrial','warehouse') else 0,'osm')
q=STRtree(taken)
for p,h,t in footprints():
    g=Polygon(p).buffer(0).simplify(1.2)
    if g.is_empty or g.geom_type!='Polygon' or len(q.query(g,predicate='intersects')):continue
    add(g,h,1 if t=='Office' else 0,'cmab')
def east():
    from rasterio.warp import transform
    pending=[]
    with open('.cache/Baoji.shp','rb') as f:
        f.seek(100)
        while hdr:=f.read(8):
            rec=f.read(struct.unpack('>ii',hdr)[1]*2)
            if len(rec)<44:continue
            x,y,_,_,k,n=struct.unpack_from('<4dii',rec,4)
            if not (172000<x<207000 and 3770000<y<3815000):continue
            count=n if k==1 else struct.unpack_from('<i',rec,48)[0]
            if count<4:continue
            v=np.frombuffer(rec,'<f8',count*2,44+4*k).reshape(-1,2)
            pending.append(v)
    for i in range(0,len(pending),5000):
        rows=pending[i:i+5000]
        v=np.asarray(transform('EPSG:32649','EPSG:4326',*np.vstack(rows).T)).T
        local=(v-[107.635,34.30])*[92100,-110930]
        for p in np.split(local,np.cumsum([len(p)for p in rows[:-1]])):
            yield Polygon(p)
q=STRtree(taken)
if os.path.isfile('.cache/Baoji.shp'):
    for g in east():
        if g.area<30 or len(q.query(g,predicate='intersects')):continue
        x,z=g.centroid.coords[0]
        if abs(x+2450)>7800 or z>15000 or z< -5200:
            if rng.random()>.16:continue
        core=-4750<x<550 and -2850<z<-900
        add(g, rng.choice([11,16,20,24]) if core and g.area>320 else rng.choice([4.8,6,7.6,9]),0,'east')
print('observed',sources)
q=STRtree(taken)
# Gaps inside mapped land use. Long building axes follow the plot.
from shapely.affinity import rotate
for g,t in polys:
    if 'building'in t or g.area<950:continue
    x,z=g.centroid.coords[0]
    factory=t['landuse']=='industrial'
    if abs(x+2000)>8500 or z>21000 or z< -6600:continue
    urban=-4750<x<650 and -2750<z<-880
    a,b,c,*_=g.minimum_rotated_rectangle.exterior.coords
    ang=(math.atan2(b[1]-a[1],b[0]-a[0])+math.pi/4)%(math.pi/2)-math.pi/4
    step=88 if factory else (59 if urban else 34)
    skip=.03 if urban or factory else .18
    for px in np.arange(g.bounds[0]+step*.39,g.bounds[2],step):
        for pz in np.arange(g.bounds[1]+step*.28,g.bounds[3],step*.70):
            if rng.random()<skip:continue
            w,l=(70,43) if factory else ((42,16) if urban else (22,13))
            unit=rotate(box(px-w/2,pz-l/2,px+w/2,pz+l/2),ang,use_radians=True)
            if not g.contains(unit) or len(q.query(unit,predicate='intersects')):continue
            add(unit,11 if factory else (rng.choice([18,22,33,42,55]) if urban else rng.choice([4,6.4,7.3,9])),2 if factory else 0,'plots')
# Restrict the output to a practical amount of detail in remote villages.
print(len(roads),len(buildings),sources)
villages=[[t['name'],*p] for t,p in pts if t.get('place') in ('town','village','hamlet') and 'name'in t and border.contains(Point(p))]
np.rint((elev-480)*10).astype('<i2').tofile('world/dem.bin')
data=dict(roads=roads,rails=lines,rivers=rivers,lake=coord(lake.exterior,4),border=coord(border.exterior,4),buildings=buildings,sources=sources,places=villages)
json.dump(data,open('world/town.json','w',encoding='utf8'),separators=(',',':'),ensure_ascii=False)

