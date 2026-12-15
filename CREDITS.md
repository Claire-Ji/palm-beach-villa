# 素材与使用依据

## Poly Haven

[授权条款](https://polyhaven.com/license) 将站内 HDRI、纹理和三维模型以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 提供。仅使用资产本身。下载自 dl.polyhaven.org，脚本按 MD5 检查。

|资产|作者|用途|
|---|---|---|
|[Rough Linen](https://polyhaven.com/a/rough_linen)|colormass、Rico Cilliers|亚麻底纹，2K|
|[White Oak Veneer](https://polyhaven.com/a/white_oak_veneer)|Jenelle van Heerden|浅橡木和染深木饰面，2K|
|[Marble 01](https://polyhaven.com/a/marble_01)|Rob Tuytel|浅石地板、壁炉和桌面，2K|
|[White Plaster 02](https://polyhaven.com/a/white_plaster_02)|Rob Tuytel|灰泥，2K|
|[Coast Sand 01](https://polyhaven.com/a/coast_sand_01)|Rob Tuytel|近岸沙地，2K|
|[Kloofendal 48d Partly Cloudy PureSky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)|Greg Zaal、Jarod Guest|实拍 2K HDR 天空|
|[Lambis Shell](https://polyhaven.com/a/lambis_shell)|Kuutti Siitonen|桌面贝壳扫描模型，1K|

## Cleveland Museum of Art

[开放获取说明](https://www.clevelandart.org/open-access)。逐件核对 API 字段 share_license_status 为 CC0，使用 print 图像及原始馆藏号。脚本验证像素尺寸和完整解码，CDN 文件大小与馆藏元数据略有出入。首次取样对比未被采用的候选图未收入项目。

- [1946.293 · The Patio](https://clevelandart.org/art/1946.293) · 1908 · In memory of Ralph King, gift of Mrs. Ralph King; Ralph T. Woods, Charles G. King; and Frances King Schafer

- [1916.1044 · Gardener's House at Antibes](https://clevelandart.org/art/1916.1044) · 1888 · Gift of Mr. and Mrs. J. H. Wade

- [2015.61 · Classical Turkish Carpet with the Lotto Pattern](https://clevelandart.org/art/2015.61) · 1600–1650 · Purchase from the J. H. Wade Fund

- [2019.67 · Flower Embroidery Design for Silk Manufactory of Lyon](https://clevelandart.org/art/2019.67) · c. 1790 · Bequest of Muriel Butkin

- [1993.253 · Textile with Palmettes](https://clevelandart.org/art/1993.253) · 1200s–1300s · John L. Severance Fund

- [2003.96 · Floral striped silk on a golden ground](https://clevelandart.org/art/2003.96) · 1600–1650 · John L. Severance Fund

- [1954.321 · Textile with Flora](https://clevelandart.org/art/1954.321) · c. 1500s · Purchase from the J. H. Wade Fund

1946.293 和 1916.1044 用作墙面挂画。2015.61 用于地毯，1993.253 用于单椅，2003.96、1954.321 与 2019.67 用于靠枕和台灯。部分纹样在材质节点中取局部、调色、缩放，与原作比例或颜色有差异。这些应用是布置设计，并不代表复原馆藏实物或获得馆方背书。

## 自制及软件

建筑、家具、帘布、灯具、植物、帆船和除上表以外的器物由本项目脚本生成。未获取符合尺寸与风格的整套扫描家具和棕榈树，本轮用自建连续曲面、分件软包和逐片叶片。外部采购或实物扫描可提高细节。海浪音由 Web Audio 实时合成。街景照片链接仅作观察参考，详见场地文档。所有交付效果图均由 Blender 或浏览器实际生成。

网页依赖 Three.js 0.180.0（MIT）、meshoptimizer 解码器（Arseny Kapoulkine，MIT）和 Noto Sans SC（SIL OFL 1.1）。归档保留软件许可证。构建依赖由 web/package-lock.json 锁定。

## 整宅新增馆藏

以下作品由 Cleveland Museum of Art 提供，依馆方 API 核实为 CC0。原始 print 图像及出处随项目保存。

- [The Beach at Deauville](https://clevelandart.org/art/1946.71) · 1946.71 · Eugène Boudin (French, 1824–1898) · 1864
- [View of Bordeaux, from the Quai des Chartrons](https://clevelandart.org/art/1986.73) · 1986.73 · Eugène Boudin (French, 1824–1898) · 1874
- [The Coast at Trouville](https://clevelandart.org/art/1966.208) · 1966.208 · Eugène Boudin (French, 1824–1898) · c. 1865–1900
- [Spring Flowers](https://clevelandart.org/art/1953.155) · 1953.155 · Claude Monet (French, 1840–1926) · 1864
- [Low Tide at Pourville, near Dieppe, 1882](https://clevelandart.org/art/1947.196) · 1947.196 · Claude Monet (French, 1840–1926) · 1882
- [In Austrian Tyrol](https://clevelandart.org/art/1921.1734) · 1921.1734 · John Singer Sargent (American, born Italy, 1856–1925) · 1911
- [Early Morning After a Storm at Sea](https://clevelandart.org/art/1924.195) · 1924.195 · Winslow Homer (American, 1836–1910) · 1900–1903
- [Mink Lake, Adirondacks](https://clevelandart.org/art/1954.833) · 1954.833 · Winslow Homer (American, 1836–1910) · 1892

## 实时工程补充

- KTX2 压缩使用 [Basis Universal](https://github.com/BinomialLLC/basis_universal)，Apache 2.0。构建工具为 @gpu-tex-enc/basis 1.16.4。解码器随 Three.js 0.180 提供，授权原文随网页运行库打包。KTX-Parse 与 zstddec 在各自模块内保留原有标注。
- 新增建筑、木作、家具、花草、近岸造型、街区、环境声和短音乐动机为本项目制作。音源由 Web Audio 合成，未引入商业采样或复制现成音乐。实际街景仅供构图参考，未作为场景背景或打包内容。

## Bayshore 版

随包音轨《Porcelain & Salt》由本项目脚本编曲并合成，无外部采样。两版 Suno 试听曲未纳入本地发行文件。全景与短片使用本项目的 Blender 渲染。

## Atlantic 阵雨版

阴天环境光来自 Poly Haven 的 [Kloofendal Overcast Pure Sky](https://polyhaven.com/a/kloofendal_overcast_puresky)，CC0。2K HDR 原始文件 MD5 为 `26462123fc5ce757a331553d05e4db37`。网页内使用降采样版本。雨声、水珠、涟漪与深度遮挡由本项目生成。

## 浴室材质

- 美国胡桃木来自 Poly Haven 的 [American Walnut Veneer](https://polyhaven.com/a/american_walnut_veneer)，作者 Jenelle van Heerden。按柜门方向铺设并染深。
- 毛巾使用 Poly Haven 的 [Waffle Pique Cotton](https://polyhaven.com/a/waffle_pique_cotton)，colormass 摄影，Rico Cilliers 处理。保留原始织纹，按约 28 厘米的采集幅宽映射，材质着色时去色后重染。
- 台面与地面使用 ambientCG 的 [Marble012](https://ambientcg.com/view?id=Marble012)，黑色嵌条、角花和置物盘使用 [Marble006](https://ambientcg.com/view?id=Marble006)。两套均为 [CC0 1.0](https://docs.ambientcg.com/license/)。工程打包了石材原始 2K 色彩、OpenGL 法线与粗糙度图。
- 主卫干区水彩《The Beach at Deauville》使用克利夫兰艺术博物馆藏 1946.71 的开放图像。家具和洁具按本项目的尺寸重新建模。

## 展厅

旧版展厅拉丁字母使用 Cormorant Garamond Medium（The Cormorant Project Authors）。字体取自 @fontsource/cormorant-garamond 5.3.1，按 SIL Open Font License 1.1 使用，许可全文见 Cormorant-LICENSE.txt。六张家具单品图使用项目内的 Blender 家具模型重新布光渲染。

海岸版界面的标题和手写体分别使用 @fontsource/anton 5.3.1 与 @fontsource/yellowtail 5.3.1 的拉丁字符子集。Anton 按 SIL Open Font License 1.1 发布，Yellowtail 按 Apache License 2.0 发布。许可全文见 anton-LICENSE.txt 和 yellowtail-LICENSE.txt。棕榈图标和界面为本项目原创，小地图依据住宅平面和碰撞数据绘制。
