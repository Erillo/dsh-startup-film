# 莱茵风开场动画 / DELTA CIRCUIT startup film

在本机 DSH Web 界面前叠加播放莱茵风（DELTA CIRCUIT）开场：徽章、身份卡、真实的 Skills／插件清单，结束时停在欢迎页，等你点「进入 Harness」（或按设定倒计时进入）。不改 DSH 源码，不替换 `dsh`，不读取模型凭据。

## 安装

1. 把本目录放到一个长期位置（例如 `D:\plugins\dsh-startup-film`），不要把链接目录删掉——本地安装是**链接**，不是拷贝。
2. DSH 里打开 **设置 → 插件 → 添加插件**，选择该目录；或让 agent 用 `plugin_manager` 的 `install_bundle` 安装这个路径。
3. 打开 Web 界面即播（每个标签页一次）。桌面端窗口需要重开一次才能加载新插件。

打包分发：

```bash
npm pack                     # 生成 dsh-startup-film-2.0.0.tgz
```

对方 `npm install --global ./dsh-startup-film-2.0.0.tgz` 后，profile 里按包名 `dsh-startup-film` 安装即可。

## 配置

写在 bundle 的 `cordis.patch.yml` 里（改完需要重启 DSH 或重新安装 bundle 才生效）：

| 选项 | 取值 | 默认 | 说明 |
|---|---|---|---|
| `enabled` | `true` / `false` | `true` | 总开关 |
| `theme` | `auto` / `light` / `dark` | `auto` | `auto`：07:00–18:59 纸白版，其余时间深色版 |
| `autoPlay` | `interactive` / `continuous` | `interactive` | `interactive` 保留动画自带的确认点；`continuous` 一路播到终幕 |
| `holdAfterFirstAct` | `true` / `false` | `false` | 第一幕结束处停住，等你按「继续」 |
| `enterGate` | `click` / `auto` | `click` | 终幕等点击，或倒计时自动进入 |
| `autoEnterDelay` | 1–30（秒） | `6` | `enterGate: auto` 时的倒计时 |
| `captionBlend` | `true` / `false` | `true` | 播放期间把 Windows 标题栏三键融进画面底色 |
| `sound` | `true` / `false` | `true` | 旁白与音效 |
| `username` / `badge` | 文本 | 空 | 覆盖身份卡上的名字与编号；留空用已保存的档案 |

身份与风格另存于 `%USERPROFILE%\.dsh\startup-animation\settings.json`（与 `dsh-native` 命令行共用同一份）：

```powershell
dsh-native startup profile --name CatShark --visual-style laterano
```

## 设置界面（推荐）

安装后打开 **设置 → 插件**，列表里有一张「开场动画」卡片，直接改：

| 卡片项 | 对应配置 |
|---|---|
| 启用开场动画 | `enabled` |
| 配色：跟随时间 / 始终纸白 / 始终深色 | `theme` |
| 播放方式：三段交互 / 连续播放 | `autoPlay` |
| 第一幕结束后停住 | `holdAfterFirstAct` |
| 结束方式：等我点 / 倒计时自动进入 | `enterGate` |
| 倒计时秒数 | `autoEnterDelay` |
| 标题栏按钮融入画面 | `captionBlend` |
| 旁白与音效 | `sound` |

「保存」写入 `~/.dsh/startup-animation/options.json`，**下次打开界面生效**，不用改 YAML、不用重启；卡片上的「立即重播」会当场重放一次，方便看效果。

优先级：设置界面保存的值 → bundle `cordis.patch.yml` 的值 → 内置默认值。
## 播放时的操作

| 按键 | 作用 |
|---|---|
| `Enter` / `Space` / 点击 | 继续当前阶段 |
| `C` | 打开/收起动画设置（暂停、重播、三段交互/连续播放、速度） |
| `M` | 静音 |
| `Esc` | 直接退出动画，回到 Harness |
| `Ctrl+Shift+R` | 重新播放（无需刷新页面） |

右下角「返回 Harness」随时可用；终幕时它变成「进入 Harness」。

## 数据来源

- `/__dsh_rhine/api/profile`：本机用户名、编号、风格、工作目录。
- `/__dsh_rhine/api/load`：`skills.snapshot()`（借用默认 Agent 预设的作用域）、`loader.entries()`、默认预设的 `compositionInventory()` —— 与设置里看到的清单是同一份真实数据，不造假进度。
- 启动时预取并缓存 20 秒，第 5 幕不会等目录扫描。

## 边界

- 只在**本机 loopback**上提供路由；跨站 Origin 拒绝，写入接口还要一次性 `X-DSH-Token`。
- 不注册、不覆盖任何官方 `/api/*`。
- 标题栏融合依赖桌面壳把 `--dsw-specific-sidebar-fill` / `--dsw-alias-label-primary` 映射到窗口按钮，只在 Windows 桌面端有可见效果；浏览器里没有标题栏可融合。
- 每标签页只播一次；中断后刷新不重播（`Ctrl+Shift+R` 可手动重播）。
- 系统开启「减少动态效果」时，淡入淡出与装饰运动会自动收敛。

## 卸载

**设置 → 插件** 里移除；或 `plugin_manager` 的 `remove_bundle`。`~/.dsh/startup-animation` 可单独保留或删除。

## 资源与许可

动画、字体子集与语音来自上游 dsh-rust 仓库的 `docs/startup-*` 与 `docs/assets/{fonts,voice,licenses}`（MIT；字体与语音许可见 `assets/assets/licenses`）。本插件只做承载与配置。