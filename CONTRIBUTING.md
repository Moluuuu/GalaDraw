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

## 模块边界

- [app](src/app/) 放置本地大屏、管理后台和静态 Demo 的入口及舞台调度。HTML 只指定入口，构建时由 [demoPage](scripts/demo.ts) 注入体验页外框和独立入口。
- [services](src/services/) 包含本地存储、名单导入、备份、声音和同源控制通道。静态体验包禁止引入这些模块、Vue 后台和本地主入口。
- [shared](src/shared/) 放置本地版和体验版共用的虚构示例、素材地址和导出函数。抽奖规则仍在 [core](src/core/)，动画引擎和场景分别位于 [engine](src/engine/) 和 [scenes](src/scenes/)。

## 浏览器验收

后台验收先运行 `pnpm build`，再运行 `pnpm test:admin` 或 `pnpm test:admin msedge`。脚本自行启动临时本机服务，在全新浏览器上下文中验证活动编辑、名单导入、奖品编排、双屏控制、导出和恢复。默认使用 Chrome，按步骤输出结果，失败返回非零状态。

集成验收先运行 `pnpm build` 和 `pnpm build:demo`，再运行 `pnpm test:integration chrome` 或 `pnpm test:integration msedge`。使用独立端口模拟旧库、旧备份和 Pages 子路径，核对逐人导出与 Demo 隔离。Node 24 的 CI 步骤在上传 Pages 产物前运行后台和集成验收。

在空闲机器上可追加 `--perf`。同一 1920×1080 舞台滚动时先后关闭、开启后台预览，分别预热 750 毫秒并采样 3.6 秒。输出渲染器、画布宽度、帧间隔样本数及 P95 毫秒数。开启后若渲染器改变、分辨率下降或 P95 同时超过 34 毫秒和对照值的 1.5 倍，测试失败。这是局部回归检查，现场仍需连接真实投影设备彩排。

舞台验收使用本机 Chrome 或 Edge。端口 0 自动启动临时 Vite 服务，关闭文件监听与热更新，结束后释放端口。指定非零端口时需对应已启动的 Vite 开发服务，静态预览端口不提供测试所需源码。

```sh
pnpm test:browser 0 chrome
pnpm test:browser 0 msedge --software
pnpm test:browser 0 msedge --crash
```

验收使用独立浏览器和虚构名单，输出渲染方式、分辨率检查、异常恢复情况。默认还会执行三种名单规模的连续开奖，输出毫秒数，`drawMs` 依次为单批写入并计算展示数据的中位数、P95 和最大值。`--software` 关闭本次测试浏览器的 GPU 与 WebGL，跳过大名单耗时测试。`--crash` 在最后一批揭晓时强制终止本次专用浏览器并使用同一临时目录重开，核对记录与进度。验收失败以非零状态退出。不会附加到已运行的个人浏览器。

For code changes, run `pnpm check`, `pnpm build` and `pnpm build:demo`. Include reproduction steps and use fictional data in all reports, fixtures and screenshots.
