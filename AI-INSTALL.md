# 让 AI 帮你安装 / installing with an assistant

本页是给**Agent 读**的安装说明：把下面这段提示词原样交给任何带 DSH 工具的助手即可。

## 复制这段给 AI

```text
帮我安装 DeepSeek Harness 插件 dsh-startup-film（莱茵风开场动画）。
1) 用 plugin_manager 的 install_bundle，target 用：
   git+https://github.com/Erillo/dsh-startup-film.git#ac54eabc6640b44360afcb355b2c07f743dc9752
   如果 git 拉取失败，改用 Release 里的 tarball：
   https://github.com/Erillo/dsh-startup-film/releases/download/v2.1.0/dsh-startup-film-2.1.0.tgz
2) 装完告诉我，并说明需要重启 DSH 才能加载宿主模块和设置卡片。
3) 重启后请验证：GET http://127.0.0.1:<端口>/__dsh_rhine/launch
   应返回 {"enabled":true,"version":3,...}，并在 设置 → 插件 里能看到「开场动画」卡片。
4) 不要修改我的其他插件，也不要把插件目录放进工作区临时目录。
```

## Agent 的操作步骤

| 步 | 动作 | 说明 |
|---|---|---|
| 1 | `plugin_manager` → `install_bundle` → `target: git+https://github.com/Erillo/dsh-startup-film.git#ac54eabc6640b44360afcb355b2c07f743dc9752` | 固定提交，版本可复现；git 规格的版本用 `#`，不是 `@` |
| 2 | 观察返回的 `application` | `applied` 表示已生效；`restart-required` 或宿主模块导入失败则需要重启 DSH |
| 3 | 重启 DSH（托盘退出再开） | 浏览器端设置卡片与新宿主模块只在启动时加载 |
| 4 | 验证 | `GET /__dsh_rhine/launch`（带 `X-DSH-Startup: launch`）返回 `enabled/version/options`；设置 → 插件 出现「开场动画」 |
| 5 | 可选 | Discover → 添加索引 → `https://raw.githubusercontent.com/Erillo/dsh-startup-film/main/market/index.json` |

失败时的替代顺序：

1. tarball：`https://github.com/Erillo/dsh-startup-film/releases/download/v2.1.0/dsh-startup-film-2.1.0.tgz`（本地下载后 `install_bundle` 指向该文件）
2. 有 npm 凭据时：`npm publish` 后按包名 `dsh-startup-film` 安装（当前未发布 npm）

## 运行要求

- DSH 0.2.0-rc.5 或更新（用到 `webServer.register`、`webserver/index-inject`、`skills.snapshot`、`agentPresets`）。
- 安装时能访问 github.com（git 源）或 registry（pnpm 解析）；插件本身无运行时依赖。
- 只在 loopback 提供路由；写入接口需一次性 `X-DSH-Token`。

## 安装后能改什么

设置 → 插件 → 「开场动画」：配色（跟随时间/纸白/深色）、播放方式（三段交互/连续播放）、首幕停留、结束方式（点击/倒计时）、标题栏按钮融合、旁白与音效、启用开关。保存到 `~/.dsh/startup-animation/options.json`，下次打开界面生效。

## 卸载

`plugin_manager` → `remove_bundle` → `dsh-startup-film`；`~/.dsh/startup-animation` 可按需保留或删除。

---

# Installing with an assistant (English)

Give an assistant with DSH tools the prompt above, or ask it to:

1. `plugin_manager` → `install_bundle` → `git+https://github.com/Erillo/dsh-startup-film.git#ac54eabc6640b44360afcb355b2c07f743dc9752`
2. Restart DSH so the host module and the settings card load.
3. Verify `GET /__dsh_rhine/launch` (header `X-DSH-Startup: launch`) and the “Startup film” card under Settings → Plugins.

Fallback: the release tarball, or add the market index in Discover:
`https://raw.githubusercontent.com/Erillo/dsh-startup-film/main/market/index.json`