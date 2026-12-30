<h1 align="center">GalaDraw</h1>
<p align="center"><strong>Run a live prize draw from one laptop.</strong><br>One-key control · Grouped prizes · Dual displays · Offline operation</p>
<p align="center"><a href="https://moluuuu.github.io/GalaDraw/"><strong>▶ Try the demo</strong></a>　 ·　 <a href="participants.xlsx">Roster template</a>　 ·　 <a href="README.md">简体中文</a></p>

[![Live capture of spinning tickets, grouped prizes, paging and the grand prize](docs/media/galadraw.webp)](https://moluuuu.github.io/GalaDraw/)

<p align="center"><sub>Stage artwork and the sample portrait are AI-generated. All participants are fictional.</sub></p>

## Try it

Open the [online demo](https://moluuuu.github.io/GalaDraw/). Press **Space** to start, press again to draw, then advance at your own pace. On a phone, tap the stage. The demo uses fictional participants and resets on refresh.

| Three prizes in one draw | A single grand prize |
| --- | --- |
| [![Six winners with their individual prizes](docs/media/group.jpg)](docs/media/group.jpg) | [![A square winner card and a camera rising from the gift box](docs/media/solo.jpg)](docs/media/solo.jpg) |

The first draw awards six prizes. The second reveals 20 winners across two pages of 16 and 4. The last draw reveals one winner. Download a CSV or PNG poster from the trophy button.

## Run an event

Download and extract the source. Use Node.js 24 LTS and pnpm 11.25.0 in the project folder. See the [1.0 roadmap](docs/ROADMAP.md). The current interface is in Chinese.

```sh
pnpm install --frozen-lockfile
pnpm start
```

Open the [local dashboard](http://127.0.0.1:18236/admin.html). Create an event, import an XLSX or CSV roster, add prizes and group them in the running order. Keep the template headers in Chinese and store IDs as text. You can supply your own prize images and audio.

[![Event dashboard and prize order](docs/media/desk.jpg)](docs/media/desk.jpg)

- Use a single display or move the stage to a projector and control it from the laptop. Press F for fullscreen and R to replay a result.
- Winners are selected on stop with Web Crypto. By default each ID can win once. The stage saves the entire batch before revealing it. Replays keep the original result.
- The app runs locally with WebGL 2 and a Canvas 2D fallback. Keep the local server running. Data stays in the same browser profile and origin. Export a private, unencrypted `.gala` backup before switching devices, changing ports or clearing site data.

[Demo & local preview](docs/demo.md) · [Operator guide (中文)](docs/guide.md) · [Scene development (中文)](docs/scenes.md) · [Compatibility (中文)](ACCEPTANCE.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Code, documentation and artwork are [MIT licensed](LICENSE) to the extent of the project’s rights. Thanks to [geeknull/lottery-3d](https://github.com/geeknull/lottery-3d). See the [upstream license](UPSTREAM-LICENSE) and [artwork and attribution notes](THIRD_PARTY_NOTICES.md).
