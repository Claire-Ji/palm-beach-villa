# Palm Beach Residence

佛罗里达海岸住宅展示。可浏览家具、材质和 17 张空间照片，进入全景看房或自由漫游。场景为原创设计，地点、街景与天气为艺术设定。

在 GitHub Pages 站点首页使用下列参数可直达不同视图。

| 视图 | 网址末尾添加 |
| --- | --- |
| 自由漫游 | `?walk=1` |
| 黄昏露台全景 | `?pano=1&view=sunset` |
| 阵雨漫游 | `?walk=1&view=rain` |

漫游需要 WebGL 2。用 WASD 移动，Shift 加速，M 打开平面图，H 隐藏界面。手机左侧滑动移动，右侧滑动环顾。全景看房支持在没有 WebGL 的环境下查看。

## 部署

页面由 GitHub Actions 发布至 GitHub Pages。网页代码位于仓库根目录。图片、声音、3D 模型和前端依赖分在九个独立 ZIP 文件内。发布时先验证 assets.sha256，再将所有 ZIP 解压至同一个网站目录。部署仅包含展示所需文件及授权说明。

本地预览可将全部 ZIP 解压至仓库根目录，在此目录执行 `python -m http.server 3000`，再用浏览器访问本地服务。

[素材和授权来源](CREDITS.md)
