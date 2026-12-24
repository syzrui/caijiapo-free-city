# 蔡家坡自由城 · 数据与授权

资料获取日期为 2026 年 12 月 22 日。本项目对地理资料做了裁剪、局部坐标转换、重采样、简化及游戏化处理。

- 地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。来源为 [Geofabrik 陕西提取数据](https://download.geofabrik.de/asia/china/shaanxi/)，文件 shaanxi-261221.osm.pbf。镇界、铁路、道路、河流中心线、水库岸线、居民点和部分建筑源自该资料。项目提供衍生数据 world/town.json、world/details.json、world/cover.png、world/places.csv 及预处理程序，衍生数据库按 ODbL 1.0 提供。参考镇界不作勘界依据。
- Contains modified Copernicus Sentinel data (2026). [Sentinel-2 Cloud-Optimized GeoTIFFs](https://registry.opendata.aws/sentinel-2-l2a-cogs/)，L2A TCI，产品 [S2C_48SYC_20261203_0_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_48SYC_20261203_0_L2A) 和 [S2C_48SYD_20261203_0_L2A](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_48SYD_20261203_0_L2A)。拼接、裁剪至 10 米网格并压缩为 JPEG。拍摄日为 2026 年 12 月 3 日。
- [Copernicus DEM GLO-30](https://registry.opendata.aws/copernicus-dem/)，N34 E107，2021 release。© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. 预处理对地表做了平滑、插值和河槽适配。
- [A first high-quality vector data of buildings in East Asian countries based on a comprehensive large-scale mapping framework](https://doi.org/10.5281/zenodo.8174931)，Qian Shi、Jiajun Zhu、Zhengyu Liu、Haonan Guo、Mengxi Liu、Zihong Liu、Xiaoping Liu，2023，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。使用宝鸡分区，在街区内简化轮廓、筛选和估算层高。
- [CMAB](https://doi.org/10.6084/m9.figshare.27992417.v2)，Yecheng Zhang、Huimin Zhao、Ying Long，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。使用[镜像](https://huggingface.co/datasets/DannHiroaki/China-Building-Footprints-CMAB-Mirror)中陕西 processed_275_20210907_all 分片，提取轮廓、估计高度及用途，去重、简化和避让道路。[研究说明](https://www.nature.com/articles/s41597-025-04730-5)。
- 地理核对参考[蔡家坡经开区地理区位](https://cjp.baoji.gov.cn/col3866/col3881/201912/t20191223_710033.html)、[宝鸡市石头河资料](https://www.baoji.gov.cn/col9816/col9817/col9839/202208/t20220826_570045.html)和[石头河水库报道](https://www.chinawater.com.cn/newscenter/df/shx/201904/t20190426_732483.html)。
- 本次更新的景观依据和资料类型见 [REFERENCES.md](REFERENCES.md)，历史全景与网络照片仅供辨识建筑外观。
- 渲染库 [Three.js r170](https://threejs.org/) 随项目提供，MIT 许可见 vendor/LICENSE。建筑立面、站房、交通工具、人物、招牌和声音为程序生成。
