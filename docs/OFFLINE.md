# GalaDraw 离线启动 · Offline quick start

## 中文

1. 在可信设备上准备 Node.js 24。比对 `GalaDraw-offline.tar.gz` 与同版本的 `.sha256` 校验文件。Windows 用 `Get-FileHash .\GalaDraw-offline.tar.gz -Algorithm SHA256`，Linux 在两个文件所在目录用 `sha256sum -c GalaDraw-offline.tar.gz.sha256`。不一致时停止。
2. 将压缩包完整解压至**单独的空文件夹**。在含 `scripts` 和 `dist` 的目录打开终端，运行下方命令。无需安装 pnpm 或下载依赖，使用期间保持终端打开。

```sh
node scripts/preview.mjs app
```

3. 在 Chrome 或 Edge 打开 <http://127.0.0.1:18236/admin.html>。先用「星光年会」排练。新建活动时，可从后台下载名单模板，也可使用包内 `dist/v1/app/participants.xlsx`，替换两行虚构数据。
4. 设置奖品、编排顺序后点击「进入大屏」，允许弹窗。按空格开始、喊停、翻页，F 全屏，R 重播当页。排练后用「重置为新场次」保留排练记录并复制配置。
5. 结束时在「中奖名单」清除筛选再导出，另存一份活动备份。关闭页面，回到终端按 Ctrl+C 停止服务。

如果端口冲突，可在命令末尾加空格和端口号，如 `18238`，同步修改后台地址。换端口、浏览器配置或设备会打开不同的存储空间。原活动请回到原地址和浏览器配置，或恢复事先导出的 `.gala`。备份未加密，请勿公开分享。应用许可和第三方声明位于 `dist/v1/app/`。

## English

1. Install Node.js 24 before going offline. Verify the SHA-256 digest of the archive against the matching checksum file from a trusted release. On Windows use `Get-FileHash .\GalaDraw-offline.tar.gz -Algorithm SHA256`. On Linux use `sha256sum -c GalaDraw-offline.tar.gz.sha256`. Stop on a mismatch.
2. Extract the whole archive into a new empty directory. From the folder containing `scripts` and `dist`, run `node scripts/preview.mjs app`. Keep the terminal open. No package install is needed.
3. Open <http://127.0.0.1:18236/admin.html> in Chrome or Edge. Rehearse with 星光年会 or create an event under 活动概览. Replace the two fictional rows in `dist/v1/app/participants.xlsx`. Keep IDs as text and retain the Chinese headers.
4. Add prizes in 奖品管理 and arrange them in 开奖编排. Click 进入大屏 and allow the popup. Press Space to start, stop and advance. F toggles fullscreen and R replays the current page. 重置为新场次 copies the setup to a fresh event.
5. Clear filters in 中奖名单 before exporting all results. Save a separate event backup. Close the windows and press Ctrl+C in the terminal.

If the port is taken, append a space and a port number such as `18238` to the command and update the URL. Use the original browser profile and address to resume an event. Export an unencrypted `.gala` backup before switching devices or ports and keep it private. Licenses and notices are in `dist/v1/app/`.
