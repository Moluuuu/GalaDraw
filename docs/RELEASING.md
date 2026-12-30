# GalaDraw 发布流程 · Release process

[变更记录](../CHANGELOG.md) · [贡献指南](../CONTRIBUTING.md) · [CI 与 Pages](../.github/workflows/ci.yml) · [English](#english)

**合并到 main 会触发 Pages 流程，合并前就要确认发布范围。** 公开演示与离线包分别发布。

| 操作 | 结果 |
| --- | --- |
| 本地执行 `pnpm pack:offline` | 构建两种产物，生成离线包和校验文件，不上传 |
| PR 或非 main 分支推送 | Node 22 / 24 检查和构建，Node 24 额外验证打包、后台和集成 |
| main 推送或从 main 手动运行工作流 | 矩阵检查通过后部署 `dist/v1/demo/` 到 Pages |
| 推送版本标签 | 运行检查。创建 GitHub Release 和上传附件需单独操作 |

## 1. 确定候选版本

- [ ] 确认目标版本、分支和变更范围，记录当前线上提交、上一可用版本、Pages 运行记录和旧包校验值。首发没有历史标签时记录准确提交号。
- [ ] 在发布准备分支将 `package.json` 版本改为 `X.Y.Z`，把 [Unreleased](../CHANGELOG.md#unreleased) 的内容移入同版本日期标题并保留空的 Unreleased。同步中英文 README、截图、兼容性和升级说明。保持 `private: true`。
- [ ] 查看 `git ls-files`、本次差异、名单模板与截图。排除活动文件、真实名单、个人照片、内部链接、密钥、无权分发的音乐及测试产物。忽略规则无法过滤已跟踪文件。
- [ ] 对照[来源说明](../licenses/THIRD_PARTY_NOTICES.md)核对素材、MIT 与上游许可、运行依赖和锁文件。Demo 构建会校验素材 SHA-256。检查本地版生成的 `THIRD_PARTY_LICENSES.md` 是否覆盖所有打包依赖。

## 2. 构建和验收

在干净的候选提交上运行。准备 Node.js 24、pnpm 11.25.0、可用的 `tar` 命令与本机 Chrome、Edge。浏览器验收详见[贡献指南](../CONTRIBUTING.md#浏览器验收)。任一步失败时停止，修复后从新提交重新构建。禁止沿用上一次打包留下的文件。

```sh
git status --short
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm check
pnpm pack:offline
pnpm test:admin chrome
pnpm test:integration chrome
pnpm test:browser 0 chrome
pnpm test:browser 0 msedge --software
```

`pnpm pack:offline` 无需参数，依次重建应用与 Demo，再运行[打包脚本](../scripts/pack-offline.mjs)。脚本核对本地依赖许可标记和归档清单。构建失败、找不到 tar、缺文件或清单不符时以非零状态退出。重复成功执行会替换以下文件。

| 文件 | 用途 |
| --- | --- |
| `dist/release/GalaDraw-offline.tar.gz` | 本地应用、模板、许可、Node 启动器和离线说明 |
| `dist/release/GalaDraw-offline.tar.gz.sha256` | 对应本次生成的归档，须与原包配对分发 |

- [ ] 按[离线说明](OFFLINE.md)核对摘要，解压到空目录。在独立浏览器配置和未占用端口断外网运行。用虚构活动完成 6 人合开、20 人按 16 + 4 翻页、1 人翻签。核对 27 个不同编号、逐人奖品、重播和 CSV、海报。
- [ ] 用旧版虚构活动或备份检查历史和恢复副本。确认单屏按键、双屏预览与投影可读性，记录真实设备和未覆盖环境。不要用真实活动试升级。
- [ ] 检查 [Demo 子目录](demo.md) 仅含舞台、虚构数据与声明，无后台入口、导入模板和活动存档。确认刷新重开、2D 回退、翻页和结果下载。

## 3. 经批准后发布

1. 明确获得对应的推送、PR、合并及 Pages 更新授权，核对目标分支和两个 Node 版本的检查。合并后核对 main 提交、部署记录与[线上体验](https://moluuuu.github.io/GalaDraw/)，包括 `?scene=solo`、`?scene=merge` 和 `?scene=pages`。工作流不会自动发布离线包。
2. 在最终提交上重新执行上述验收和打包，记录完整 SHA、归档摘要与验证环境。版本、变更记录、CI、附件必须对应同一提交。
3. 获得标签和 Release 授权后，为该 SHA 创建带注释的 `vX.Y.Z` 标签。发布说明列出中英文亮点、升级和备份提示、已知限制及 SHA-256。附上归档和配套校验文件，核对下载后再公告。保留历史版本和校验记录。

## 4. 回退

- **Pages**　暂停推广，记录失败提交与运行链接。经授权通过回退 PR 恢复已验证的源码，等待 main 检查和 Pages 完成，再复核线上各入口。手动重跑当前错误版本无法恢复旧代码。
- **现场应用**　停止开奖，备份当前记录并保留原浏览器数据。解压上一份已核验的包至另一目录，在独立浏览器配置中用兼容备份检查最后一批、页码和导出。若备份落后于现场进度，先核对已发奖名单，避免重复开奖。
- **已发布版本**　注明影响和可用替代版本。通过新的修复版本发布更正，保留原标签与下载记录。

## English

1. Confirm the target version and record the last known good commit, deployment and archive digest. Update the package version, dated changelog and both READMEs together. Review tracked files, fictional samples, asset rights, runtime licenses and upgrade instructions.
2. Run the commands in section 2 against a clean commit with Node.js 24, pnpm 11.25.0, tar, Chrome and Edge. Stop on failure. The two files in `dist/release/` belong together. Check the digest and follow the [offline guide](OFFLINE.md) in an empty folder. Rehearse the 6, 20 and 1 winner batches, exports, older backups, replay and projector setup. Test the static demo separately.
3. Obtain approval **before merging**. A successful push or manual dispatch on main deploys only `dist/v1/demo/` to Pages. Verify the deployed entry points. Rebuild and retest the exact final commit. With separate approval, tag it as `vX.Y.Z` and publish a GitHub Release with both files, checksums, upgrade notes and limitations. CI does not create Releases.
4. On failure, pause distribution. Restore Pages via an approved revert PR. Keep existing event data intact, verify an earlier archive against a compatible backup in a separate profile and reconcile the last winners before resuming. Publish fixes under a new version.
