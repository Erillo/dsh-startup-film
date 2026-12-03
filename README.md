# dsh-startup-film

给官方 DeepSeek Harness Web 界面用的可选开场动画（DELTA CIRCUIT 莱茵风）：徽章、身份卡、真实的 Skills／插件清单，结束后等你点「进入 Harness」。

- 纯 Cordis bundle：`webServer` 路由 + `webserver/index-inject`，不改 DSH 源码，不替换 `dsh`。
- 只在本机 loopback 提供路由；写入接口另有一次性 token。
- 所有行为可在 `cordis.patch.yml` 里配置：主题（跟随时间/强制明暗）、交互或连续播放、首幕停留、点击或倒计时进入、标题栏融合、声音、身份覆盖。

安装、配置、操作与卸载见 [`docs/DETAIL.md`](docs/DETAIL.md)。

```yaml
- insert:
    - id: startup-film
      name: 'dsh-startup-film'
      config:
        theme: auto
        autoPlay: interactive
        enterGate: click
```

MIT。动画、字体子集与语音来自 dsh-rust 仓库（见 `assets/assets/licenses` 与 `docs/DETAIL.md`）。