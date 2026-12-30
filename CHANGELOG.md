# GalaDraw 变更记录 · Changelog

[中文首页](README.md) · [English](README.en.md) · [发布流程 / Release process](docs/RELEASING.md)

## Unreleased

### 在线体验 / Live demo

- 开场先揭晓微单相机，再抽 6 位和 20 位。首次开始时请求全屏，支持随时退出。示例名单混用风景、人物、像素画和姓名首字，首页实录同步更新。离线示例保持原有顺序。

  The public demo opens with the camera reveal, followed by six winners and a 20-person draw. It requests fullscreen on start. The roster mixes landscapes, portraits, pixel art and name initials. Local events and sample order are unchanged.

### 工程目录 / Repository layout

- 构建和检查配置移至 [config](config/)，第三方许可和名单模板分别移至 [licenses](licenses/) 和 [templates](templates/)。pnpm 命令、后台下载地址和离线包结构保持不变。直接调用工具时请使用[配置参数](CONTRIBUTING.md#仓库目录)。

  Build settings, third-party notices and the roster template have moved to `config/`, `licenses/` and `templates/`. Existing pnpm commands, download URLs in the app and offline bundle paths are unchanged.

## [1.0.0](https://github.com/Moluuuu/GalaDraw/releases/tag/v1.0.0) — 2026-12-30

### 新增 / Added

- 奖品管理支持双栏编辑与舞台预览，开奖编排使用可排序票券，现场控制台提供大屏预览和进度。

  Edit prizes beside a stage preview, rearrange tickets and monitor the stage from the operator console.
- 新增后台、旧版存档与备份、Pages 子目录的浏览器回归，以及带 SHA-256 的本机离线打包命令。

  Browser checks cover the dashboard, older events, backup restoration and Pages subpaths. Offline packaging produces a SHA-256 checksum.

### 调整 / Changed

- 管理后台迁移到 Vue 3 和 Pinia。抽奖规则、舞台引擎与礼盒场景各自独立，保留 WebGL 2 和 Canvas 2D 两条渲染路径。

  The dashboard uses Vue 3 and Pinia. Draw rules, the animation engine and the gift-box scene are separate. Both renderers remain available.
- 源码开发使用 pnpm 和 Vite。本机应用输出至 `dist/v1/app/`，公开体验单独构建至 `dist/v1/demo/`。

  Source builds use pnpm and Vite with separate local and demo outputs.

### 修复 / Fixed

- 修复从编排页编辑奖品时面板内边距丢失，统一两个编辑入口的图片位置与缩放操作。

  Restored editor padding in the running order and aligned image positioning and zoom across both entry points.

### 升级 / Upgrade notes

保留 IndexedDB 版本 1 和 `GalaDraw/1` 备份。旧记录没有逐人奖品列表时沿用该批奖品。升级前请导出 `.gala`，保留旧程序并用副本排练。更换端口、主机名或浏览器配置时需要恢复备份。

The storage version and backup format are unchanged. Older results without per-winner prize IDs use the batch prize. Export a private backup first and rehearse on a copy. Changing the origin or browser profile requires a restore.

## 0.1.0 — 2026-12-30

[初始公开代码 / Initial public baseline](https://github.com/Moluuuu/GalaDraw/commit/06ebeb3) · 日期取自基线提交。 Date of the baseline commit.

- 支持本机名单导入、单人翻签、多人合开、每页 16 人、双屏控制、备份恢复及 CSV 和海报导出。

  Local rosters, solo and grouped reveals, 16 winners per page, dual displays, backups, CSV and poster exports.
- 提供仅含虚构数据的 GitHub Pages 体验。

  A GitHub Pages demo with fictional data.
