"""Reproject the Copernicus surface and December Sentinel-2 mosaic to the same local coordinate frame."""
import numpy as np, rasterio as rio
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter
from PIL import Image
from pathlib import Path
def sample(name,w,h,step,bands):
    sheet=Path('.cache/'+name+'.tif')
    with rio.open(sheet) as src:
        target=np.zeros((bands,h,w),'float32' if bands==1 else 'uint8')
        d=step/2 if bands==1 else 0
        dst=from_origin(107.635-(13600+d)/92100,34.30+(9600+d)/110930,step/92100,step/110930)
        reproject(rio.band(src,list(range(1,bands+1))),target,dst_transform=dst,dst_crs='EPSG:4326',resampling=Resampling.bilinear,num_threads=4)
        return target
dem=sample('dem',1361,1921,20,1)[0]
# Suppress roof spikes over the built-up floor of the valley.
yy,xx=np.indices(dem.shape)
weight=np.clip((dem-590)/90,0,1)
ground=gaussian_filter(dem,.72)*weight+gaussian_filter(dem,2.55)*(1-weight)
np.save('.cache/ground.npy',ground)
print(ground.min(),ground.max())
north=sample('YD',2720,3840,10,3)
south=sample('YC',2720,3840,10,3)
blend=np.clip((np.arange(3840)-1040)/440.,0,1)[None,:,None]
merged=np.where(north==0,south,np.where(south==0,north,north*(1-blend)+south*blend)).astype('uint8')
print('missing pixels',np.sum(merged.sum(axis=0)==0))
im=Image.fromarray(merged.transpose(1,2,0))
im.save('world/sentinel.jpg',quality=94,subsampling=0)
im.resize((850,1200)).save('.cache/all.jpg',quality=92)
im.crop((660,480,2020,1350)).save('.cache/city.jpg',quality=95)
