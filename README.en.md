<h1 align="center">GalaDraw · Live prize draws</h1>
<p align="center"><strong>One laptop. One space bar. The host sets the pace.</strong></p>
<p align="center"><a href="https://moluuuu.github.io/GalaDraw/"><strong>▶ Try the demo</strong></a> · <a href="docs/OFFLINE.md">Offline guide</a> · <a href="templates/participants.xlsx">Roster template</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="README.md">简体中文</a></p>

[![Stage recording with the opening grand prize, grouped prizes and paging](docs/media/galadraw.webp)](https://moluuuu.github.io/GalaDraw/)

GalaDraw runs raffles at company parties and live events. Keep the audience on the big screen while the operator arranges prizes, controls the draw and exports results on a laptop. Once built, the app runs offline. **The interface is in Chinese.**

## Try a complete show

Open the [live demo](https://moluuuu.github.io/GalaDraw/) and start with the camera giveaway. Press **Space** or tap the stage to start, then do it again to stop. The golden ticket flips to reveal the winner’s avatar or first character of their name as the camera rises from the gift box. Advance when you’re ready.

| [01 · Grand prize](https://moluuuu.github.io/GalaDraw/?scene=solo) | [02 · Grouped prizes](https://moluuuu.github.io/GalaDraw/?scene=merge) |
| --- | --- |
| [![A koi avatar and a camera rising from the gift box](docs/media/solo.jpg)](docs/media/solo.jpg) | [![Six people each win a backpack, flask or speaker](docs/media/group.jpg)](docs/media/group.jpg) |
| The first draw reveals one winner. Upload a photo to change the prize. | Award three types of prizes together. Each card and export shows the exact prize won. |

[03 · The final draw](https://moluuuu.github.io/GalaDraw/?scene=pages) shows 16 winners, then four more on the next page. Three stops award 27 gifts. Use the trophy button to download a CSV or PNG poster.

The stage fills the window and requests fullscreen when you start. Press **Esc** to exit or **F** to toggle fullscreen. The draw also works if your browser declines the request.

**The public demo uses fictional participants and resets on refresh.** Run locally to use your own roster.

## Run your own event

**Offline bundle** — Download `GalaDraw-offline.tar.gz` and its `.sha256` file from the [v1.0.0 release](https://github.com/Moluuuu/GalaDraw/releases/tag/v1.0.0). With Node.js 24 installed, follow the [offline guide](docs/OFFLINE.md) to verify and extract the archive. Run `node scripts/preview.mjs app` in the extracted folder.

**From source** — Use Node.js 24 and pnpm 11.25.0 in the project directory.

```sh
pnpm install --frozen-lockfile
pnpm start
```

Open the [local dashboard](http://127.0.0.1:18236/admin.html). Rehearse with the built-in 星光年会 event or create your own.

1. **Prepare the roster** — Create an event under 活动概览. Replace the two sample rows in the [template](templates/participants.xlsx) and import XLSX or CSV. Keep the Chinese headers. Use text for 员工编号 (ID) and fill in 姓名 (name). IDs distinguish people with the same name.
2. **Arrange prizes** — In 奖品管理, set quantities and batch sizes and drag the product image into place. In 开奖编排, reorder tickets or group prizes for a single stop.
3. **Run the stage** — Choose 进入大屏. Use **F** for fullscreen or move the stage window to a projector. Press **R** to replay the current page. After rehearsal, 重置为新场次 copies the setup and participants into a new event and preserves the old results.
4. **Export results** — In 中奖名单, export the filtered list as CSV with IDs or grouped PNG posters without IDs. Clear filters for the full list.

| Prize editor | Running order |
| --- | --- |
| [![Prize catalog and gift box preview](docs/media/prizes.jpg)](docs/media/prizes.jpg) | [![Reorder and group tickets](docs/media/plan.jpg)](docs/media/plan.jpg) |

[![Operator console with a live preview, current prize and progress](docs/media/desk.jpg)](docs/media/desk.jpg)

## Before going on stage

- **When are winners chosen?** On stop, the stage draws the entire batch using Web Crypto and saves it before the reveal. By default an ID can win once per event. Paging, reloading and replaying preserve the draw.
- **Can I run offline?** Keep the local server running. The stage falls back to Canvas 2D if WebGL 2 is unavailable. Audio is optional and starts unconfigured. Rehearse on the actual equipment.
- **How do I move an event?** IndexedDB storage belongs to the browser profile and origin. Export a private, unencrypted `.gala` backup before switching devices, changing ports or clearing site data.

## Documentation

| Operators | Contributors |
| --- | --- |
| [Offline guide](docs/OFFLINE.md) · [Demo](docs/demo.md) · [Security](SECURITY.md) | [Contributing](CONTRIBUTING.md#contributing) · [Changelog](CHANGELOG.md) · [Release process](docs/RELEASING.md) |
| [Operator manual](docs/guide.md) · [Compatibility](docs/ACCEPTANCE.md) (Chinese) | [Dashboard](docs/admin.md) · [Stage](docs/scenes.md) · [Roadmap](docs/ROADMAP.md) (Chinese) |

[Report a bug or suggest a feature](https://github.com/Moluuuu/GalaDraw/issues/new/choose) with fictional data. Report [security issues](SECURITY.md) privately.

## License and credits

Code, documentation and artwork are [MIT licensed](LICENSE) to the extent of the project's rights. Thanks to [geeknull/lottery-3d](https://github.com/geeknull/lottery-3d). Stage artwork and the sample portrait are AI-generated. The demo renders [original illustrations](src/demo/portraits.ts) in the browser. Retain the [upstream license](licenses/UPSTREAM-LICENSE) and review the [attribution notes](licenses/THIRD_PARTY_NOTICES.md) when redistributing.

**Community link** · [LINUX DO](https://linux.do/)
