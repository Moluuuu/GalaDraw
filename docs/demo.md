# 体验流金之夜 · Play the demo

点击下方链接进入在线体验。舞台美术和头像由 AI 生成。页面只使用虚构名单，刷新或切换起点会重开。

Choose a starting point below. The demo runs in your browser with fictional data. Each visit starts fresh.

**[从头体验](https://moluuuu.github.io/GalaDraw/)**　·　[直接看翻页](https://moluuuu.github.io/GalaDraw/?scene=pages)　·　[直接看大奖](https://moluuuu.github.io/GalaDraw/?scene=solo)

[![多人揭晓实录](media/group.jpg)](https://moluuuu.github.io/GalaDraw/)

1. 按空格或点舞台开始，第二次操作喊停。动画结束后再按一次，翻页或进入下一批。
2. 右上角奖杯可查看已经抽出的奖品，下载 CSV 或 PNG。一次喊停即确定整批结果，翻页不再抽取。
3. 右上角重来按钮回到当前起点。想使用自己的名单，请进入[本地版](guide.md)。

## 本机预览 · Local preview

在项目目录运行 `npm run preview`，然后打开[本机体验版](http://127.0.0.1:18237/)。需要 Node.js 22+，无需安装依赖。

Run `npm run preview` in the project directory with Node.js 22+, then open [the local demo](http://127.0.0.1:18237/).

## 静态包

```sh
npm run build:demo
```

输出在 `dist/demo/`。构建只复制清单中的模块、美术及许可文件，并校验素材摘要。发现额外文件、缺少模块或美术摘要不一致时会失败。请先检查报错文件来源。不要直接双击 HTML，使用 HTTP 静态服务。默认端口占用时用 `npm run preview -- 18238`。

[根路径](http://127.0.0.1:18237/) 和 [项目子路径](http://127.0.0.1:18237/GalaDraw/) 使用相同静态文件。路径应以斜杠结尾。检查 6 人合开、20 人两页、单人翻签、结果下载和刷新重置。加 `?render=2d` 复核低配模式。页面不提供管理员入口、导入或活动存储，使用本地虚构数据，不发起外部请求。

## GitHub Pages

[发布工作流](../.github/workflows/ci.yml) 在 Node.js 22 和 24 上运行测试并构建静态包。合并到 main 后，两项检查均通过才发布 `dist/demo/`。拉取请求只运行检查。也可以从 main 手动触发工作流。

自行托管时，在仓库 Settings → Pages 中选择 GitHub Actions 作为来源。保留相对路径、[来源说明](../THIRD_PARTY_NOTICES.md)和许可文件。更换站点时请同步更新两个 README 和本页的体验链接。

[中文首页](../README.md) · [English](../README.en.md)
