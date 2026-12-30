# 参与开发

需要 Node.js 22 或更新版本。使用 `npm start` 启动本地管理端和舞台，`npm run preview` 预览独立示例。提交修改时说明复现步骤和验证结果。涉及画面时请附虚构活动截图，标注浏览器、视口和渲染方式。

- 用 `npm test` 验证抽取、恢复、合并、导出和动画几何。用 `npm run build:demo` 检查静态包与美术摘要。
- 场景改动遵循[舞台开发](docs/scenes.md)。新增素材须在[来源记录](THIRD_PARTY_NOTICES.md)注明使用和分发范围。
- 请勿提交活动备份、实际名单、头像、授权音频、密钥或本机配置。问题复现请使用虚构数据。

## 可选浏览器验收

产品本身没有 npm 运行时依赖。验收需安装对应的本机浏览器，开发环境另装 `@playwright/test`。先启动本地服务，再运行以下命令。首个参数是端口，第二个参数是浏览器通道。

```sh
npm install --no-save --package-lock=false @playwright/test
node acceptance.mjs 18236 chrome
node acceptance.mjs 18236 msedge --software
node acceptance.mjs 18236 msedge --crash
```

验收使用独立浏览器和虚构名单，输出渲染方式、分辨率检查、异常恢复情况。默认还会执行三种名单规模的连续开奖，输出毫秒数，`drawMs` 依次为单批写入并计算展示数据的中位数、P95 和最大值。`--software` 关闭本次测试浏览器的 GPU 与 WebGL，跳过大名单耗时测试。`--crash` 在最后一批揭晓时强制终止本次专用浏览器并使用同一临时目录重开，核对记录与进度。验收失败以非零状态退出。不会附加到已运行的个人浏览器。

For code changes, run `npm test` and `npm run build:demo`. Include reproduction steps and use fictional data in all reports, fixtures and screenshots.
