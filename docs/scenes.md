# 制作自己的舞台

[现场手册](guide.md) · [贡献指南](../CONTRIBUTING.md)

只换活动标题、Logo、奖品图、音频或开奖顺序时，直接使用管理后台。若要改变丝绸运动、卡片或整套美术，从下列入口开始。

## 场景接入

本地大屏、后台和静态体验版从 [场景选择入口](../src/scenes/index.ts) 导入 `activeScene`。在 `src/scenes/` 下增加自己的目录，实现 [SceneDefinition](../src/engine/scene.ts)，然后修改这一处导出。选择在构建时完成，场景不写入活动记录。现有礼盒的入口在 [silk-gift/index.ts](../src/scenes/silk-gift/index.ts)。

- [舞台](../src/app/stage.js) 处理控制台和按键。先提交开奖或翻页，再把 [当前画面](../src/core/view.ts) 和该批抽取前的候选池交给场景。按 `view.cards` 的顺序展示每个人的 `person` 与 `prize`，保留同名人员和合并奖品的对应关系。
- [画布管理](../src/engine/surface.ts) 按视口与[画质预算](../src/engine/quality.ts) 设置 16∶9 画布。必须实现 `canvas2d(canvas, context)`，可选 `webgl2(canvas, context)`。缺少 WebGL、初始化失败或运行中丢失上下文时，使用新画布创建 2D 场景。场景需要能直接绘制当前页。
- [时间轴](../src/engine/timeline.ts) 驱动动画和音频提示。场景只绘制当前帧，使用传入的秒数，避免自建定时器。待机、滚动、喊停和谢幕分别触发 `idle`、`spin`、`stop` 和 `end`。
- 工厂从 `context.event` 取得标题、标语和 Logo 引用，通过 `await context.asset(key)` 读取活动素材。静态美术用相对 `import.meta.url` 的 URL，放入 `assets/`，同步登记[来源和摘要](../licenses/THIRD_PARTY_NOTICES.md)。`pnpm build:demo` 检查目录与登记是否一致。
- 场景可提供背景 `backdrop`、滚动提示 `spinTitle` 和后台 `preview(canvas)`。预览自定画布尺寸，`setImage` 内需同步复制图片，返回后宿主会关闭 ImageBitmap。滑块只调用 `paint({ scale, x, y })`。

| 场景实例接口 | 调用时机 |
| --- | --- |
| `prepare(view, pool)` | 初次打开、喊停提交后、切批、翻页、恢复时等待素材就绪。重播使用原页和原候选池 |
| `welcome(clock)` | 待机帧 |
| `render(clock, stop, turn)` | stop 为 null 时滚动，喊停后的时间为 clock − stop。翻页时 turn 是换页已过秒数，其余时间为 null |
| `duration`、`winAt?` | 当前页揭晓时长和可选的中奖音切入时间。重播从零开始，恢复直接定格并跳过音效 |
| `turnDuration`、`finishTurn?()` | 换页时长和完成后清理旧页的回调 |
| `dispose?()` | 页面离开或降级换画布时释放实例资源 |

## 舞台基准与动画结构

单人开奖采用金签翻转成方形金边获奖照的版本。红绸从签下掠过，保持开放曲线。有头像与无头像、重播与刷新恢复均使用相同的方形卡片。

- `src/scenes/silk-gift/choreography.js` 计算四层飞签、接签轨迹、变宽样条网格与礼盒位姿。以喊停为零点，金签翻到正面后由金箔过渡为获奖照，2.94 秒卡片落定，4.25 秒题字定格。
- `src/scenes/silk-gift/gallery.js` 负责多人卡片布局、发签、翻面与换页。页面按整批人数决定样式，末页剩 1 人仍使用同批卡片。翻页保存当前页的首位人员偏移，旧逐人存档按原偏移定位到所在页。
- `src/scenes/silk-gift/gpu.js` 提供 WebGL 2 绘制和丝绸高光。照片和姓名首字共用 `src/scenes/silk-gift/art.js` 绘制的方形金边。
- `src/scenes/silk-gift/canvas.js` 复用相同网格和时间轴，以渐变和分段贴图绘制兼容版本，限制画布宽度以降低软件渲染负担。
- `src/scenes/silk-gift/art.js` 加载材质，预绘中文纸签、标题、光效。中文字体优先使用本机华文宋体和宋体。
- `src/scenes/silk-gift/draw.js` 管理场景合成和奖品升降。画布使用 1600×900 逻辑坐标，按视口等比显示。

## 验收

先运行 `pnpm check`、`pnpm build` 和 `pnpm build:demo`。在隔离的浏览器配置中打开本地开发页，从不同滚动时刻喊停，用 S 慢放。对照默认渲染和 `?render=2d`，检查单人翻签、合并奖品、超过 16 人后翻页、重播和刷新。用后台编辑一件带图奖品，核对预览与定格的位置。浏览器验收命令见[贡献指南](../CONTRIBUTING.md)。
