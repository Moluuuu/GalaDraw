# 参与 GalaDraw 开发

[English](#contributing) · [路线图](docs/ROADMAP.md) · [发布流程](docs/RELEASING.md)

## 从问题开始

- 缺陷请附版本或提交号、使用入口、系统和浏览器、最短复现步骤、期望与实际结果。画面问题请注明分辨率、缩放、显卡加速和屏幕数量。
- 建议请先说明现场角色和操作中的困难。涉及抽取规则、持久化格式、运行依赖或新场景接口时，先在 Issue 讨论兼容性与取舍。
- 只用虚构名单和有权分享的素材。公开报告、提交和截图请移除姓名、编号、照片、活动备份、密钥及内部地址。漏洞请走[私密报告](SECURITY.md)。

## 本地开发

从目标分支创建主题分支。使用 Node.js 24 和 pnpm 11.25.0。安装后可用 `pnpm dev` 打开 [后台](http://127.0.0.1:18336/admin.html)，点击「进入大屏」启动同一活动。开发端口与现场端口各自保存数据。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | Vite 开发服务，127.0.0.1:18336，大屏在根路径，后台在 /admin.html |
| `pnpm check` | 严格类型检查、ESLint、格式检查和 Vitest 单元测试 |
| `pnpm format` | 格式化 TypeScript、Vue 单文件组件、后台样式和工程配置 |
| `pnpm build` / `pnpm start` | 输出 dist/v1/app，后者同时在 18236 启动本地版 |
| `pnpm build:demo` / `pnpm preview` | 输出 dist/v1/demo，后者同时在 18237 预览含 /GalaDraw/ 子路径的体验版 |

单测放在 `tests/unit/`，可运行 `pnpm exec vitest run --config config/vite.config.ts tests/unit/core.test.js`。提交前运行检查和两种构建。新增场景遵循[舞台开发](docs/scenes.md)，素材须注明[来源](licenses/THIRD_PARTY_NOTICES.md)。请仅用虚构数据复现，避免提交活动备份、个人资料或密钥。

## 仓库目录

| 目录 | 内容 |
| --- | --- |
| [config](config/) | Vite、ESLint、Prettier 和 Demo 构建插件。优先使用上面的 pnpm 命令加载配置。 |
| [src](src/) · [assets](assets/) | 应用源码、[体验页外框](src/demo/)和舞台素材。根目录两个 HTML 保留大屏与后台入口。 |
| [templates](templates/) | [名单模板](templates/participants.xlsx)。后台继续从站点根路径下载同名文件。 |
| [licenses](licenses/) | [上游许可](licenses/UPSTREAM-LICENSE)与素材声明，构建时和项目 LICENSE 一起输出到应用或 Demo 根目录。 |
| [scripts](scripts/) · [tests](tests/) | 离线打包、静态服务、单测和浏览器验收。 |

直接调用工具时，Vite 和 Vitest 使用 `--config config/vite.config.ts`，ESLint 使用 `--config config/eslint.config.js`。编辑器可通过 package.json 定位 Prettier 配置，TypeScript 沿用根目录 tsconfig.json。

## 模块边界

后台的组件和样式入口见[后台开发指南](docs/admin.md)，界面改动请遵循[产品设计基线](docs/PRODUCT.md)。

- [app](src/app/) 放置本地大屏、管理后台和静态 Demo 的入口及舞台调度。HTML 只指定入口，构建时由 [demoPage](config/demo.ts) 注入体验页外框和独立入口。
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

## 提交改动

1. 一个 PR 解决一个问题，目标分支与提议一致。说明原因、复现步骤和验证环境。界面改动附前后截图，存储变更附旧活动和备份的验证结果。
2. 新行为或修复补一条能复现的回归测试。检查喊停整批提交、逐人奖品映射和翻页重播。涉及素材时更新来源与 SHA-256，涉及依赖时复核运行许可与锁文件。
3. 提交前检查 `git diff --check`。代码改动运行 `pnpm check`、`pnpm build` 和 `pnpm build:demo`，再按影响面选择上面的浏览器验收。发布包改动运行 `pnpm pack:offline`，见[发布流程](docs/RELEASING.md)。
4. 对用户可见的改动同步两份 README 和 [Unreleased](CHANGELOG.md#unreleased)。如有未测环境，请在 PR 里列出。只提交源码、必要文档和已核实的示例，保留[许可声明](licenses/THIRD_PARTY_NOTICES.md)。

## Contributing

Use fictional data throughout. For bugs, include the commit, entry point, browser, reproduction steps and expected versus actual results. For a feature, describe who needs it and what happens during the show. Discuss changes to draw rules, storage, dependencies or scene interfaces before implementation. [Report vulnerabilities privately](SECURITY.md).

Build settings live in [config](config/). Use the pnpm commands below to load them. Edit the [roster template](templates/participants.xlsx) and [attribution notices](licenses/THIRD_PARTY_NOTICES.md) in their source directories. Published bundles keep their original filenames and paths.

1. Branch from the intended target. Use Node.js 24 and pnpm 11.25.0. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Open [the dashboard](http://127.0.0.1:18336/admin.html) and launch the stage from there.
2. Keep draw rules in `src/core`, rendering in `src/engine` and `src/scenes`, and dashboard UI in `src/admin`. Keep storage, audio and control services out of the public demo. Preserve the mapping from each winner to their prize, including after recovery and replay.
3. Add a regression test for the behavior. Run `pnpm check`, `pnpm build` and `pnpm build:demo`. With Chrome installed, run `pnpm test:admin chrome` for the dashboard, `pnpm test:integration chrome` for compatibility and Pages, or `pnpm test:browser 0 chrome` for stage changes. Substitute `msedge` for Edge. Tests start isolated local servers. See the [release checklist](docs/RELEASING.md) for offline bundles.
4. Keep the PR focused. Include steps to reproduce, test results, gaps and screenshots for UI changes. Update both READMEs and [Unreleased](CHANGELOG.md#unreleased) for user-facing changes. Record asset rights and hashes in [the attribution file](licenses/THIRD_PARTY_NOTICES.md). Keep personal data, backups, secrets and build outputs out of commits.
