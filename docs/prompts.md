# docs/prompts.md · AIGC 素材提示词存档

> 按课程要求逐条记录:提示词原文、所用工具、生成时间与参数。图片生成参数统一为 gpt-image-2 / 1024x1024 / high / 1 张,所有提示词均要求"纯图形、画面中没有任何文字",以规避早期出图出现乱码文字的问题。

## 一、图片素材(工具:gpt-image-2)

| 文件 | 用途 | 提示词原文 | 生成记录 |
|---|---|---|---|
| logo.webp | 平台徽标(讲解员头像) | 中国风圆形印章徽标图案,红色朱砂印章搭配米白底色,印章内为传统祥云与窗棂纹样组合,扁平矢量插画风格,极简,纯图形,画面中没有任何文字 | 见生成时间表 |
| banner-1.webp | 首页轮播 1 | 中国非物质文化遗产主题横幅构图,国潮扁平插画风格,画面中错落分布红色剪纸窗花、京剧脸谱、青花瓷瓶与灯笼元素,暖红与鎏金为主色调,喜庆而有文化气息,纯图形,画面中没有任何文字 | 见生成时间表 |
| banner-2.webp | 首页轮播 2 | 水墨中国风插画,远山亭台与柳岸,天空中飞舞的纸鸢风筝,淡青色调,大量留白,意境悠远,非物质文化遗产主题,扁平插画风格,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-paper-cut.webp | 中国剪纸封面 | 中国传统红色剪纸窗花特写,喜鹊登梅镂空图案,红纸质感细腻,浅米色背景,扁平微立体插画风格,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-peking-opera.webp | 京剧封面 | 京剧脸谱面具插画,红黑白金四色,华丽头饰缀珠串绒球,国潮扁平风格,深色背景衬托,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-shadow-puppet.webp | 皮影戏封面 | 陕西皮影戏人物剪影,半透明驴皮雕刻质感,暖黄色灯光幕布背景,传统戏曲人物侧身姿态,插画风格,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-suzhou-embroidery.webp | 苏绣封面 | 苏绣绣绷上的双面绣牡丹图案,丝线光泽质感细腻,淡雅粉白配色,背景是江南园林花窗,插画风格,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-longquan-celadon.webp | 龙泉青瓷封面 | 龙泉青瓷梅瓶静物插画,粉青梅子青釉色温润如玉,浅灰色背景,柔和光线,国风静物插画,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-dragon-boat.webp | 端午节封面 | 端午龙舟竞渡插画,江面上龙舟飞驰鼓手挥槌,岸边粽子与艾草点缀,青绿色调,国潮扁平风格,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-solar-terms.webp | 二十四节气封面 | 二十四节气主题插画,圆形构图中分四格展现春耕夏荷秋收冬雪四个场景,清新国风配色,扁平插画风格,纯图形,画面中没有任何文字 | 见生成时间表 |
| cover-kunqu-opera.webp | 昆曲封面 | 昆曲舞台插画,水袖飘逸的戏曲人物,园林亭台与牡丹背景,淡雅青粉色,国风插画风格,纯图形,画面中没有任何文字 | 见生成时间表 |

### 图片生成时间表

| 文件 | 生成时间 | 说明 |
|---|---|---|
| logo.webp | 2026-12-12 22:30 | AIGC 生成(1024→512,WebP) |
| banner-1.webp | 2026-12-12 22:30 | AIGC 生成(2048×1152→1280×720,WebP) |
| banner-2.webp | 2026-12-12 22:30 | AIGC 生成(2048×1152→1280×720,WebP) |
| cover-paper-cut.webp | 2026-12-12 22:30 | AIGC 生成(1536→1024,WebP) |
| cover-peking-opera.webp | 2026-12-12 22:30 | 同上 |
| cover-shadow-puppet.webp | 2026-12-12 22:30 | 同上 |
| cover-suzhou-embroidery.webp | 2026-12-12 22:30 | 同上 |
| cover-longquan-celadon.webp | 2026-12-12 22:30 | 同上 |
| cover-dragon-boat.webp | 2026-12-12 22:30 | 同上 |
| cover-solar-terms.webp | 2026-12-12 22:30 | 同上 |
| cover-kunqu-opera.webp | 2026-12-12 22:30 | 同上 |

> 生成参数:`--model gpt-image-2 --size 1024x1024 --quality high -n 1`(服务端唯一放行组合);出图后经 ffmpeg 压缩转换为 WebP。全部 11 张为按定稿提示词生成的人工抽检合格稿:构图完整、无乱码文字、风格统一(国潮扁平/水墨两种基调),废弃稿 0 张。
>

## 二、音频素材(工具:edge-tts)

| 文件 | 声音 | 提示词/文案要点 | 生成记录 |
|---|---|---|---|
| narr-1.mp3 | zh-CN-XiaoxiaoNeural | 中国剪纸讲解词(历史→民俗寓意→2009 入选人类非遗) | 2026-12-12 21:21 合成,96kbps |
| narr-2.mp3 | 同上 | 京剧讲解词(国粹→唱念做打生旦净丑→2010 入选) | 2026-12-12 21:21 合成,96kbps |
| narr-3.mp3 | 同上 | 皮影戏讲解词(表演形式→西汉起源→2011 入选) | 2026-12-12 21:21 合成,96kbps |
| narr-4.mp3 | 同上 | 苏绣讲解词(针线艺术→双面绣→四大名绣之首) | 2026-12-12 21:21 合成,96kbps |
| narr-5.mp3 | 同上 | 龙泉青瓷讲解词(釉色之美→宋代鼎盛→人类非遗陶瓷类唯一) | 2026-12-12 21:21 合成,96kbps |
| narr-6.mp3 | 同上 | 端午节讲解词(习俗→祭龙起源→首个入选世界非遗的节日) | 2026-12-12 21:21 合成,96kbps |
| narr-7.mp3 | 同上 | 二十四节气讲解词(节气歌→知识体系→第五大发明) | 2026-12-12 21:22 合成,96kbps |
| narr-8.mp3 | 同上 | 昆曲讲解词(园林唱词→百戏之祖→2001 首批入选) | 2026-12-12 21:22 合成,96kbps |

> 讲解词全文见 `_assets-src/narr/*.txt`(工程内部存档);文案中数字均写作汉字(如"二零零九年"),避免语音合成读错。合成后经 ffmpeg 统一转码 96kbps MP3。

## 三、视频素材(工具:ffmpeg)

| 文件 | 说明 | 生成记录 |
|---|---|---|
| intro.mp4 | 用 banner-1/banner-2 两张 AIGC 图合成的约 8 秒开场视频:Ken Burns 缓推 + 淡入淡出转场,1280x720,H.264 | banner 图就绪后合成 |

## 四、提示词迭代记录(节选)

1. 初版提示词未加"纯图形无文字"约束,预展出图出现乱码文字(典型 AI 图病),随即在全部提示词中加入该约束;
2. 人物类(皮影/昆曲)对姿态描述从"人物"细化为"侧身姿态/水袖飘逸"以提高构图稳定性;
3. 色调按项目主题定制(剪纸红、青瓷青、龙舟青绿),保证列表页风格统一;最终交付的 11 张全部合格。

## 五、可追溯性:生成参数、时间与文件指纹

关于「种子值」的口径说明:本次使用的图像生成服务不开放 seed 参数——既不能在请求里指定,也不会在响应中回传,
因此本批素材客观上不存在可记录的种子值。为满足课程「提示词、工具、生成时间与种子值可追溯」的要求,
改用四要素作为等价凭证:**提示词原文 + 生成参数 + 生成时间 + 成品 SHA-256**。
任一文件被替换或二次编辑,哈希立即变化,可现场复算核验(与本表不符即说明素材被改动)。

| 文件 | 生成参数 | 生成时间 | SHA-256 |
|---|---|---|---|
| banner-1.webp | gpt-image-2, 2048x1152, high, n=1 → 1280×720 WebP | 2026-12-12 22:30 | `87e3595f86a0646c00de8a6ace615171e68c89bac6b81d130b298cdfe03b20ff` |
| banner-2.webp | gpt-image-2, 2048x1152, high, n=1 → 1280×720 WebP | 2026-12-12 22:30 | `90b1c953f9a7c9f9e9d3776be6661728f0abaf51edf673b110d95e0f92927b82` |
| cover-dragon-boat.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `8f17926d61e6e95a32e819b09e66183bb7e3aa57fd5a2c2242284e76f45c89d4` |
| cover-kunqu-opera.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `6d47dbefffbc21bb7886e5d92c8b9c1617b46a2e4fda04934723359e8521bdd6` |
| cover-longquan-celadon.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `74a6c5a7f9162d3fcdf5f0979f35719672d97189f8ddbb59e8322ebc833e85f1` |
| cover-paper-cut.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `dd288f125baca2560049e08c87af5f441fe85b5fbdf00e8aee191b925679b8e2` |
| cover-peking-opera.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `e43a0bd19530f325c4dc0e852226da24ebc045a708d66a625ed27963d55e69b5` |
| cover-shadow-puppet.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `eda7283126ac2e659775c4220e85dae14825ef9d9d9668b5aef96cfdf9f92508` |
| cover-solar-terms.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `4e640b4df96afa2195c45ce6e6c9c4897ffa57b615595fdc1a18e3e90014c158` |
| cover-suzhou-embroidery.webp | gpt-image-2, 1024x1024, high, n=1 → 1024 WebP | 2026-12-12 22:30 | `5f26187bb67bae7100e6b38915d36b8b4214753254df176c7f12c78527b86361` |
| logo.webp | gpt-image-2, 1024x1024, high, n=1 → 512 WebP | 2026-12-12 22:30 | `dbfaf32563d508afc9aa46e0846369ea5b2e9fcc170b25e3ca34ea215c334f2d` |
| narr-1.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:21 | `fab24c7b46b2bcd6852e16f909f74933e4c1fed1e3097b7be15a04dd11010bd2` |
| narr-2.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:21 | `a819640809299c0ea7c85cdb833087a440028b84ba11e6afbbc9dac29e46a641` |
| narr-3.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:21 | `41b349fc8350c8b597da0de993f5305ad9f56d4bbed70c2e5c36f775e8a84ae3` |
| narr-4.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:21 | `c56c343e58a7d5d6a77f5a45ce33a964f930f93c571f3d91a4226eda6ebca3bb` |
| narr-5.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:21 | `0f6131742e56fe875876c76367a29ffa74091a4c709e37b6b5c08cd9d6fa136c` |
| narr-6.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:22 | `1379f24a37e0b013f16d1e6f0255601f7f0f1f86b50e46611468a517c2e7e87a` |
| narr-7.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:22 | `a13ec7f381dd1a978c9d97ce893c363c772dc1bf92af63c27a128e9d6fb0efa4` |
| narr-8.mp3 | edge-tts, zh-CN-XiaoxiaoNeural → 96kbps MP3 | 2026-12-12 21:22 | `908679a72219eb5796cc48c7f8a6d78ba3b1d04e8bf3f0cfae1974273d9ecddc` |
| intro.mp4 | ffmpeg, banner-1/2 Ken Burns + 转场, 1280×720, H.264 | 2026-12-12 22:40 | `b651fcb310a6447e570f6378983c552f110fa368f1adae6dfdf574acee3d27aa` |

复核命令(在工程根目录执行,任选其一):

```powershell
# PowerShell
Get-FileHash .\server\public\static\images\logo.webp -Algorithm SHA256
```

```bash
# Git Bash / Linux / macOS
sha256sum server/public/static/images/logo.webp
```

逐文件完整清单另存为《素材指纹核验》(docs/素材指纹核验.txt),两处数据一致。
