# 参与开发

先读[1.0 路线图](docs/ROADMAP.md)。使用 Node.js 24 LTS 和项目指定的 pnpm 11.25.0。首次运行 `pnpm install --frozen-lockfile`。本地后台将 Vue 3 和 Pinia 打入应用包，现场无需联网加载框架。页面分工和视觉改动入口见[后台开发指南](docs/admin.md)。

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | Vite 开发服务，127.0.0.1:18336，大屏在根路径，后台在 /admin.html |
| `pnpm check` | 严格类型检查、ESLint、格式检查和 Vitest 单元测试 |
| `pnpm format` | 格式化 TypeScript、Vue 单文件组件、后台样式和工程配置 |
| `pnpm build` / `pnpm start` | 输出 dist/v1/app，后者同时在 18236 启动本地版 |
| `pnpm build:demo` / `pnpm preview` | 输出 dist/v1/demo，后者同时在 18237 预览含 /GalaDraw/ 子路径的体验版 |

单测放在 `tests/unit/`，可运行 `pnpm exec vitest run tests/unit/core.test.js`。提交前运行检查和两种构建。新增场景遵循[舞台开发](docs/scenes.md)，素材须注明[来源](THIRD_PARTY_NOTICES.md)。请仅用虚构数据复现，避免提交活动备份、个人资料或密钥。

## 可选浏览器验收

后台验收先运行 `pnpm build`，再运行 `pnpm test:admin` 或 `pnpm test:admin msedge`。脚本自行启动临时本机服务，在全新浏览器上下文中验证活动编辑、名单导入、奖品编排、双屏控制、导出和恢复。默认使用 Chrome，按步骤输出结果，失败返回非零状态。

舞台验收先运行 `pnpm dev`，再在另一个终端运行下列命令。验收依赖开发服务器提供源码模块，生产构建由打包后的页面单独验证。需要本机 Chrome 或 Edge。

```sh
pnpm test:browser 18336 chrome
pnpm test:browser 18336 msedge --software
pnpm test:browser 18336 msedge --crash
```

验收使用独立浏览器和虚构名单，输出渲染方式、分辨率检查、异常恢复情况。默认还会执行三种名单规模的连续开奖，输出毫秒数，`drawMs` 依次为单批写入并计算展示数据的中位数、P95 和最大值。`--software` 关闭本次测试浏览器的 GPU 与 WebGL，跳过大名单耗时测试。`--crash` 在最后一批揭晓时强制终止本次专用浏览器并使用同一临时目录重开，核对记录与进度。验收失败以非零状态退出。不会附加到已运行的个人浏览器。

For code changes, run `pnpm check`, `pnpm build` and `pnpm build:demo`. Include reproduction steps and use fictional data in all reports, fixtures and screenshots.
