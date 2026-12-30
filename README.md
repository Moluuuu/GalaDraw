<h1 align="center">GalaDraw · 年会抽奖系统</h1>
<p align="center"><strong>用一个空格键，掌控一整场年会抽奖。</strong><br>红绸飞签 · 多奖同开 · 双屏控场 · 离线运行</p>
<p align="center"><a href="https://moluuuu.github.io/GalaDraw/"><strong>▶ 体验抽奖</strong></a>　 ·　 <a href="docs/guide.md">现场手册</a>　 ·　 <a href="participants.xlsx">下载名单模板</a>　 ·　 <a href="README.en.md">English</a></p>

[![流金之夜实录，飞签滚动、多奖合开、翻页和单人大奖](docs/media/galadraw.webp)](https://moluuuu.github.io/GalaDraw/)

<p align="center"><sub>舞台美术和示例头像由 AI 生成，演示名单为虚构数据。</sub></p>

## 先试一把

打开 [在线 Demo](https://moluuuu.github.io/GalaDraw/)，按一次 **空格** 让飞签转起来，等主持人喊停，再按一次。结果会一直留在屏幕上，等你翻页。手机上可以直接点舞台。

| 多奖同开 · 6 人 | 单人大奖 · 1 人 |
| --- | --- |
| [![多人同屏，每人对应实际奖品](docs/media/group.jpg)](docs/media/group.jpg) | [![金签展开成方形获奖照，奖品从礼盒升起](docs/media/solo.jpg)](docs/media/solo.jpg) |
| 背包、保温杯和音箱一次揭晓。导出时每个人仍对应具体奖品。 | 一张金签落在红绸上，翻出中奖人。换奖品只需上传图片。 |

中间还有一次 **20 人** 的开奖。前 16 人同屏，按空格再看剩下 4 人。三次喊停共送出 27 份礼物，右上角可以下载 CSV 和海报。体验版使用虚构名单，刷新重来。

## 办自己的抽奖

下载源码并解压，在项目目录中运行下面的命令。开发分支使用 **Node.js 24 LTS** 和 **pnpm 11.25.0**。详见[开发指南](CONTRIBUTING.md)和[1.0 路线图](docs/ROADMAP.md)。

```sh
pnpm install --frozen-lockfile
pnpm start
```

打开 [本机管理后台](http://127.0.0.1:18236/admin.html)，新建活动，导入 XLSX 或 CSV，添加奖品，在开奖编排中选中多个奖品合并。先排练一遍，用「重置为新场次」保留配置，重新开始。

[![管理后台，活动预览、奖品编排和开奖次数](docs/media/desk.jpg)](docs/media/desk.jpg)

- **一台电脑就够**。可直接在大屏按键，也可把大屏移到扩展屏，笔记本留给工作人员查看名单、控制进度。
- **喊停时才抽取**。默认同场只中一次，重名按编号区分。整批结果保存后才播放动画，刷新可恢复，按 R 可重播。
- **现场可以断外网**。保留本机服务，使用同一个浏览器和地址。WebGL 2 不可用时切换到 Canvas 2D。音乐可自行添加，默认静音。

活动保存在浏览器中。换电脑、变更端口或清理网站数据前，请先导出 `.gala` 备份。备份包含个人资料和素材，请妥善保管。

## 深入了解

[Demo 与本机预览](docs/demo.md) · [现场手册](docs/guide.md) · [舞台开发](docs/scenes.md) · [性能与兼容性记录](ACCEPTANCE.md) · [贡献指南](CONTRIBUTING.md) · [数据安全](SECURITY.md)

代码、文档及项目有权许可的配套美术采用 [MIT](LICENSE)。感谢 [geeknull/lottery-3d](https://github.com/geeknull/lottery-3d)。[上游许可](UPSTREAM-LICENSE) 和 [美术来源与使用范围](THIRD_PARTY_NOTICES.md) 单独列明。
