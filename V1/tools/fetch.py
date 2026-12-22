"""Optional source download. The game runs offline without this step."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib, time
import requests

cache = Path('.cache')
cache.mkdir(exist_ok=True)
s2 = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/S/{}/2026/12/S2C_48S{}_20261203_0_L2A/TCI.tif'
cmab = 'https://huggingface.co/datasets/DannHiroaki/China-Building-Footprints-CMAB-Mirror/resolve/54a422e56d7a41fad2b9028710b58d717bead9cd/shaanxi/processed_275_20210907_all.'
sources = {
    'YC.tif': (s2.format('YC','YC'),314139844,'100bba5aa29f82b0aa9e948c766c09cd9ff54a3f6afea69aa7fb77f86bbf8aaf'),
    'YD.tif': (s2.format('YD','YD'),336566506,'93430cf89eaac861f14d5dc5d8db7c20e75820432b6e933e2ac02a00a79b0ff6'),
    'dem.tif': ('https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N34_00_E107_00_DEM/Copernicus_DSM_COG_10_N34_00_E107_00_DEM.tif',42219890,'68937b26d173411cd221f96f88e54ee85d4d6f46b2f2f573c30e7330bf5b26af'),
    'roads.osm.pbf': ('https://download.geofabrik.de/asia/china/shaanxi/shaanxi-261221.osm.pbf',122765575,'33bb3c2d748751faaf698c269614fe01b3cb66f4e72baf9ec9759a10e4ec7c94'),
    'center.shp': (cmab+'shp',2787384,'ca2c6a161a3532d8631a36f124a141214c86428d7fb97051647bf9e10a08432a'),
    'center.dbf': (cmab+'dbf',900877,'6ba9025548c465c771d93060c883ea431cbcb703719063da513fc83beb5ed0bc')
}
def download(name):
    url,size,digest=sources[name]
    out=cache/name
    if out.exists() and hashlib.sha256(out.read_bytes()).hexdigest()==digest:
        return
    def chunk(start):
        end=min(start+7999999,size-1)
        for i in range(4):
            try:
                r=requests.get(url,headers={'Range':f'bytes={start}-{end}'},timeout=60)
                r.raise_for_status()
                if len(r.content)!=end-start+1:
                    raise ValueError('Unexpected response length')
                return r.content
            except (requests.RequestException,ValueError):
                if i==3:raise
                time.sleep(1+i)
    tmp=cache/(name+'.part')
    with tmp.open('wb') as f,ThreadPoolExecutor(4) as pool:
        for data in pool.map(chunk,range(0,size,8000000)): f.write(data)
    if hashlib.sha256(tmp.read_bytes()).hexdigest()!=digest:
        raise ValueError('Unexpected source version for '+name)
    tmp.replace(out)
    print(name,'ready')
if __name__=='__main__':
    for name in sources:
        download(name)
    if not (cache/'Baoji.shp').is_file():
        import east

