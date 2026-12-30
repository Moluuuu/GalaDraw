# 数据与安全

- 本地版只在回环地址启动。活动、素材和中奖记录保存在当前浏览器中。同一设备和浏览器配置的使用者可以接触这些数据。请在可信设备上操作，避免共享浏览器配置。
- 活动备份未加密。导出的 CSV 带员工编号，PNG 可能含姓名、头像和部门。只向合适的接收人提供对应文件。勿将它们放入仓库或静态目录。
- 分享体验时只使用 `dist/v1/demo/`。示例在页面内存中运行，刷新会清空进度。请勿将实际人员写进示例配置。
- 报告漏洞时优先使用仓库的私密漏洞报告入口（如已启用），或通过维护者提供的私下渠道联系。仅提供版本、影响、虚构复现步骤和脱敏证据。公开讨论中请勿包含利用细节或真实人员资料。

## Reporting a vulnerability

Use the repository's private vulnerability reporting option if enabled, or a private channel provided by the maintainer. Include the version, impact, fictional reproduction steps and redacted evidence. Keep exploit details, event files and personal information out of public issues and pull requests.

Use a trusted device and browser profile. Anyone with access to the profile may be able to read local data. Backups are unencrypted. CSV files contain participant IDs and posters can include names, photos and departments. Share only with the intended recipients. Publish only the fictional `dist/v1/demo/` build.
