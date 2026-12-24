"""Read SHP exterior rings and CMAB height estimates (EPSG:3857)."""
import struct,math
def footprints():
    with open('.cache/center.shp','rb') as s,open('.cache/center.dbf','rb') as f:
        f.seek(257)
        s.seek(100)
        while header:=s.read(8):
            idx,l=struct.unpack('>ii',header)
            row=f.read(443)
            height=float(row[19:43])
            block=s.read(l*2)
            parts,n=struct.unpack_from('<ii',block,36)
            count=n if parts==1 else struct.unpack_from('<i',block,48)[0]
            poly=[]
            for j in range(count):
                x,y=struct.unpack_from('<dd',block,44+4*parts+16*j)
                poly.append([round((math.degrees(x/6378137)-107.635)*92100,1),round((34.3-math.degrees(math.atan(math.sinh(y/6378137))))*110930,1)])
            yield [poly,round(height,1),row[43:123].strip().decode(errors='ignore')]
if __name__=='__main__':
    from collections import Counter
    import numpy as np
    data=list(footprints())
    print(len(data),Counter(c for p,h,c in data),np.percentile([h for p,h,c in data],[1,25,50,75,95,99,100]))
    print(data[0][0][:4])
