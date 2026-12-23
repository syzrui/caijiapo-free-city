"""Get only the Baoji footprints from the public 23GB Zenodo archive."""
import subprocess,struct,zlib,concurrent.futures,os
url='https://zenodo.org/records/8174931/files/East_Asian_buildings.zip'
def chunk(bounds):
    start,end=bounds
    body=subprocess.check_output(['curl.exe','-fsSL','--retry','3','--max-time','100','--max-filesize','10000000','-r',str(start)+'-'+str(end),url])
    assert len(body)==end-start+1
    return body
tail=chunk((23107815351,23108515350)) if not os.path.isfile('.cache/end.bin') else open('.cache/end.bin','rb').read()
row=next(x for x in tail.split(b'PK\x01\x02') if b'Baoji.shp\x01' in x)
offset=struct.unpack_from('<Q',row,42+23+4)[0]
crc,n=struct.unpack_from('<II',row,12)
end=offset+n+200
with concurrent.futures.ThreadPoolExecutor(4) as ex:
    blob=b''.join(ex.map(chunk,[(i,min(end,i+7999999)) for i in range(offset,end,8000000)]))
start=30+sum(struct.unpack_from('<HH',blob,26))
shp=zlib.decompress(blob[start:start+n],-15)
assert zlib.crc32(shp)==crc
print(len(shp),struct.unpack_from('<4d',shp,36))
open('.cache/Baoji.shp','wb').write(shp)
