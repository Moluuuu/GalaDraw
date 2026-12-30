# 管理后台开发指南

[贡献指南](../CONTRIBUTING.md) · [现场手册](guide.md) · [场景开发](scenes.md)

运行 `pnpm dev`，访问 `http://127.0.0.1:18336/admin.html`。开发端口与现场服务的数据相互独立。需要复现旧活动时，用虚构名单的 `.gala` 备份恢复一份副本。

## 页面与组件

[入口](../src/app/admin.ts) 注册 Pinia，读取活动成功后挂载 [AdminApp](../src/admin/AdminApp.vue)。活动编号优先取 URL 的 `event`，其次取 `GalaDraw.selection`。首次打开空白后台时初始化[星光年会](../src/admin/starlight.ts)，也可用 `admin.html?event=starlight-01` 指定该活动。既有选择和旧默认示例优先，图集只在创建新示例时按固定区域读取并存入活动。侧栏选页只切换组件。切换活动按活动编号重新挂载页面，避免旧表单、筛选条件和文件选择跨活动残留。

| 改动目标 | 入口 | 需要保留的行为 |
| --- | --- | --- |
| 活动概览、备份和新场次 | [OverviewPage](../src/admin/pages/OverviewPage.vue) | 备份读取最新存档。恢复与重置均创建新编号 |
| 搜索、分页、导入和头像 | [PeoplePage](../src/admin/pages/PeoplePage.vue)、[头像匹配](../src/admin/avatars.ts) | 员工编号按文本处理，更新同编号人员并保留已有头像 |
| 奖品、图片与位置 | [PrizesPage](../src/admin/pages/PrizesPage.vue)、[PrizeEditor](../src/admin/components/PrizeEditor.vue) | 列表和网格共用右侧草稿。使用场景预览接口与 `dragUnit` 将画布拖动映射到原有位置字段 |
| 编排、合并、拆分 | [PlanPage](../src/admin/pages/PlanPage.vue)、[PlanList](../src/admin/components/PlanList.vue)、[编排操作](../src/admin/prizePlan.ts) | 概览使用列表，编排和现场控制复用[奖品图](../src/admin/components/PrizeArt.vue)。三处均按核心的 `groups` 读取排列 |
| 音乐与试听 | [AudioPage](../src/admin/pages/AudioPage.vue)、[MixerControl](../src/admin/components/MixerControl.vue) | 试听关闭时释放本地音频 URL，音量与控制台共享 |
| 现场控制 | [DeskPage](../src/admin/pages/DeskPage.vue) | 大屏忙碌或版本不一致时禁止推进。离开页面解除键盘监听 |
| 中奖、筛选、导出 | [WinnersPage](../src/admin/pages/WinnersPage.vue)、[WinnerTable](../src/admin/components/WinnerTable.vue) | CSV、海报与当前筛选结果一致，合并批次保留每人实际奖品 |

## 视觉调整

样式由入口按下列顺序载入。管理后台与大屏使用各自的样式入口。

1. [base.css](../src/admin/styles/base.css) 集中定义色彩变量、字体、按钮、输入框、表格和弹窗。优先在 `:root` 调整主色、文字、边框及纸面色。
2. [layout.css](../src/admin/styles/layout.css) 定义导航、顶栏和内容区宽度。全局操作在 AdminApp，页面标题和操作区使用 [PageHeading](../src/admin/components/PageHeading.vue)。
3. [pages.css](../src/admin/styles/pages.css) 控制概览和通用页面元素。[catalog.css](../src/admin/styles/catalog.css) 控制双栏和列表。[editor.css](../src/admin/styles/editor.css) 为奖品页与编排页共用的编辑器提供独立内边距、预览和图片选项，避免依赖特定外层容器。[plan.css](../src/admin/styles/plan.css) 控制票券和奖品图，[desk.css](../src/admin/styles/desk.css) 控制暗色控制台。舞台背景通过 `--stage-backdrop` 从场景提供。
4. [responsive.css](../src/admin/styles/responsive.css) 覆盖不同视口。改动后至少检查桌面、平板和窄屏的导航、长标题、表格滚动、奖品编辑与控制按钮。

共用弹窗使用 [EditorDialog](../src/admin/components/EditorDialog.vue)，表单字段在组件内编辑。图片由 [AssetImage](../src/admin/components/AssetImage.vue) 按活动和素材编号读取，失效时撤销对象 URL。保持按钮的 `data-do` 与表单的 `name` 稳定，浏览器验收依赖这些选择器。

## 状态和存档

[activity.ts](../src/admin/activity.ts) 维护跨页面活动快照、连接、混音和提交状态。页面内的搜索、分页、勾选、编辑草稿由页面或组件持有。提交时传入普通对象及素材 Map，由 [storage.js](../src/services/storage.js) 的读写事务核对 revision 和已开奖限制。成功后整体替换浅引用快照，避免将深层响应式代理交给 IndexedDB。

大屏经 [live.js](../src/services/live.js) 通知阶段与版本变化。后台读取同源数据库中的已提交结果。有未保存的奖品修改或弹窗打开期间暂缓自动刷新。后台的推进和重播使用大屏通道，抽取和结果提交仍在大屏侧执行。

组合的可选 `groupName` 仅用作后台标题。旧记录无此字段时显示「组合奖项」。移出单件时放到原组后方，若只剩一件则自动拆分。奖品编号、每批数量以及已开奖记录中的 `prizeIds` 继续决定结果归属。

[大屏预览](../src/admin/components/StagePreview.vue) 通过原有同源通道按会话请求画面。大屏实际绘制后才采样，每秒最多 4 帧、640 × 360，编码在途时跳过，控制台只显示匹配当前会话、阶段和版本的图片。离开页面释放通道、定时器和图片 URL。未打开控制台时不采集。待机和谢幕显示活动状态。

## 回归验证

运行 `pnpm check`、`pnpm build`、`pnpm build:demo`、`pnpm test:admin` 和 `pnpm test:integration`。Edge 可用 `pnpm test:admin msedge`。后台用例在 [admin.mjs](../tests/e2e/admin.mjs)，离线与异常恢复见[贡献指南](../CONTRIBUTING.md)。
