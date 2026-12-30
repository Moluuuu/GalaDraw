<h1 align="center">GalaDraw · 年会抽奖系统</h1>
<p align="center"><strong>一台笔记本，一个空格键，跟着主持人的节奏开奖。</strong></p>
<p align="center"><a href="https://moluuuu.github.io/GalaDraw/"><strong>▶ 在线体验</strong></a> · <a href="docs/guide.md">现场手册</a> · <a href="templates/participants.xlsx">名单模板</a> · <a href="CHANGELOG.md">变更记录</a> · <a href="README.en.md">English</a></p>

[![流金之夜舞台实录，红绸飞签、单人大奖、多奖同开和多人翻页](docs/media/galadraw.webp)](https://moluuuu.github.io/GalaDraw/)

GalaDraw 适合年会、晚会和线下活动。台上只看抽奖画面，工作人员在本机编排奖品、控制进度、导出中奖名单。构建好后可以断开外网使用。

## 先看一场抽奖

打开[在线 Demo](https://moluuuu.github.io/GalaDraw/)，第一份奖品就是微单相机。按 **空格** 或点击舞台开始，主持人喊停时再按一次。金签翻出中奖人的头像或姓氏，相机从礼盒升起。结果会一直保留到下一次操作。

| [01 · 单人大奖](https://moluuuu.github.io/GalaDraw/?scene=solo) | [02 · 多奖同开](https://moluuuu.github.io/GalaDraw/?scene=merge) |
| --- | --- |
| [![金签翻出锦鲤头像，相机从礼盒升起](docs/media/solo.jpg)](docs/media/solo.jpg) | [![六位中奖人各自对应背包、保温杯或音箱](docs/media/group.jpg)](docs/media/group.jpg) |
| 一人独享开场，换奖品只需上传图片。 | 三种奖品一起开，每人卡片和导出名单都标出具体奖品。 |

最后是 [03 · 多人翻页](https://moluuuu.github.io/GalaDraw/?scene=pages)。一次抽出 20 人，先显示 16 人，按空格再看 4 人。三次喊停共送出 27 份礼物。右上角奖杯可以下载 CSV 和 PNG 海报。

舞台打开就会铺满窗口，首次开始时自动请求全屏。按 **Esc** 退出，按 **F** 再次切换。浏览器不允许全屏时可以直接在窗口内抽奖。

**在线 Demo 只使用虚构名单，刷新重来。** 使用自己的名单请在本机运行。

## 在本机办活动

**现场使用**　从 [v1.0.0 发布页](https://github.com/Moluuuu/GalaDraw/releases/tag/v1.0.0) 下载 `GalaDraw-offline.tar.gz` 和配套的 `.sha256` 文件。准备 Node.js 24，按[离线说明](docs/OFFLINE.md)校验并解压，在解压目录运行 `node scripts/preview.mjs app`。

**从源码运行**　准备 Node.js 24 和 pnpm 11.25.0，在源码目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm start
```

打开 [管理后台](http://127.0.0.1:18236/admin.html)。首次可以直接用「星光年会」排练。

1. **准备名单**　在「活动概览」新建活动。下载 [Excel 模板](templates/participants.xlsx)，替换两行示例后导入 XLSX 或 CSV。编号按文本保存，重名用编号区分。
2. **编排奖品**　设置总量和每次抽取人数，拖动奖品图调整位置。按上台顺序排列票券，多种小奖可以合并为一次喊停。
3. **进入大屏**　单屏按 **F** 全屏，双屏把舞台窗口移到投影仪，后台留在笔记本。按 **R** 重播当前页。排练后用「重置为新场次」复制配置和名单，原记录保留。
4. **发放奖品**　在「中奖名单」按实际奖品筛选，导出带编号的 CSV 或隐藏编号的分组海报。导出全场结果前先清除筛选。

| 奖品管理 · 拖动预览 | 开奖编排 · 拖动排序与合并 |
| --- | --- |
| [![奖品列表与礼盒实物预览](docs/media/prizes.jpg)](docs/media/prizes.jpg) | [![按开奖顺序排列的奖品票券](docs/media/plan.jpg)](docs/media/plan.jpg) |

[![工作人员的现场控制台，左侧大屏预览，右侧当前奖项和进度](docs/media/desk.jpg)](docs/media/desk.jpg)

## 现场须知

- **结果何时确定？** 喊停时大屏用 Web Crypto 抽出整批，写入成功后才揭晓。默认同场每人限中一次。翻页、刷新恢复和重播沿用已保存的结果。
- **网络或显卡出问题怎么办？** 保持本机服务运行，WebGL 2 不可用时自动切换 Canvas 2D。音乐默认静音，可自行添加。建议用现场设备完整彩排。
- **换电脑如何继续？** 活动保存在当前浏览器配置和站点的 IndexedDB 中。换电脑、更换端口或清理网站数据前，先导出未加密的 `.gala` 备份并妥善保管。详见[恢复步骤](docs/guide.md#活动与恢复)。

## 项目文档

| 现场使用 | 开发与维护 |
| --- | --- |
| [现场手册](docs/guide.md) · [体验版与托管](docs/demo.md) · [数据安全](SECURITY.md) | [贡献指南](CONTRIBUTING.md) · [后台](docs/admin.md) · [舞台](docs/scenes.md) |
| [离线启动](docs/OFFLINE.md) · [兼容性记录](docs/ACCEPTANCE.md) | [1.0 路线图](docs/ROADMAP.md) · [变更记录](CHANGELOG.md) · [发布流程](docs/RELEASING.md) |

欢迎使用虚构数据[反馈问题或建议](https://github.com/Moluuuu/GalaDraw/issues/new/choose)。安全问题请[私下报告](SECURITY.md)。

## 许可与致谢

代码、文档及有权许可的配套美术采用 [MIT](LICENSE)。感谢 [geeknull/lottery-3d](https://github.com/geeknull/lottery-3d)。舞台美术和示例人像由 AI 生成，在线 Demo 的插画头像由[项目代码](src/demo/portraits.ts)绘制。再分发请保留[上游许可](licenses/UPSTREAM-LICENSE)并查阅[素材来源和第三方声明](licenses/THIRD_PARTY_NOTICES.md)。

**社区友链** · [LINUX DO](https://linux.do/)
