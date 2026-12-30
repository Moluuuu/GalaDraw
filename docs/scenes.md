# 制作自己的舞台

[现场手册](guide.md) · [贡献指南](../CONTRIBUTING.md)

只换活动标题、Logo、奖品图、音频或开奖顺序时，直接使用管理后台。若要改变丝绸运动、卡片或整套美术，从下列入口开始。

## 舞台基准与动画结构

单人开奖采用金签翻转成方形金边获奖照的版本。红绸从签下掠过，保持开放曲线。有头像与无头像、重播与刷新恢复均使用相同的方形卡片。

- `src/choreography.js` 计算四层飞签、接签轨迹、变宽样条网格与礼盒位姿。以喊停为零点，金签翻到正面后由金箔过渡为获奖照，2.94 秒卡片落定，4.25 秒题字定格。
- `src/gallery.js` 负责多人卡片布局、发签、翻面与换页。页面按整批人数决定样式，末页剩 1 人仍使用同批卡片。翻页保存当前页的首位人员偏移，旧逐人存档按原偏移定位到所在页。
- `src/gpu.js` 提供 WebGL 2 绘制和丝绸高光。照片和姓名首字共用 `src/art.js` 绘制的方形金边。
- `src/canvas.js` 复用相同网格和时间轴，以渐变和分段贴图绘制兼容版本，限制画布宽度以降低软件渲染负担。
- `src/art.js` 加载材质，预绘中文纸签、标题、光效。中文字体优先使用本机华文宋体和宋体。
- `src/silk-gift.js` 管理场景合成和奖品升降。画布使用 1600×900 逻辑坐标，按视口等比显示。

## 替换场景

1. 照 [silk-gift.js](../src/silk-gift.js) 的接口实现异步工厂 `createScene(renderer, asset, event)`。用 `await asset(key)` 取活动的 Blob。固定的舞台纹理用基于 `import.meta.url` 的相对地址。通过 [stage.js](../src/stage.js) 顶部的导入切换场景，保持本地版和 Demo 的场景一致。
2. 实现下表中的时钟与绘制方法。时间单位为秒。按 `view.cards` 的顺序绘制每个人自己的 `person` 与 `prize`。抽取、名单去重和记录提交集中在 [抽奖核心](../src/core/index.ts) 与 [storage.js](../src/storage.js)。
3. 两个渲染器均要能绘制同一版式。切换至 2D 会重新创建场景。用静态导入引入模块，在 [素材入口](../src/asset-url.js) 和 [摘要检查](../scripts/demo.ts) 注册新美术，更新 [来源记录](../THIRD_PARTY_NOTICES.md) 后执行 `pnpm build:demo`。

| 接口 | 调用时机 |
| --- | --- |
| `prepare(view, pool)` | 初次打开、切批、翻页或恢复时等待素材准备就绪。pool 用于滚动飞签 |
| `welcome(clock)` | 礼盒待机帧 |
| `render(clock, stop, turn)` | stop 为空时滚动，喊停后经过时间为 clock − stop。turn 在换页时给出已过秒数 |
| `duration` | 当前揭晓时长。恢复结果时直接用这个时间绘制定格帧 |
| `finishTurn()` | 翻页结束，清理上一页的绘制缓存 |

验收时从不同滚动时刻喊停，用 S 慢放，检查方形翻签、末页不足 16 人、重播与刷新。用 `?render=2d` 对照兼容渲染。调整单人节奏时一并检查 `src/stage.js` 的揭晓声音切入时间。
