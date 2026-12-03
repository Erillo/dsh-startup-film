# 发布清单 / publishing playbook

这个目录里是**格式 1 的插件市场索引**，已用 DSH 自带的校验器验证通过（`parseMarketIndex` 接受，插件条目 `dsh-startup-film@2.1.0`，内联图标 918 B）。

```bash
node build-index.mjs      # 重新生成并校验 market/index.json
```

## 路线 A：npm（推荐，两步）

```bash
# 1. 登录（在你自己机器上执行，token 不要贴进聊天）
npm login
#    或：npm config set //registry.npmjs.org/:_authToken=<你的 token>

# 2. 发布（包名 dsh-startup-film 目前未被占用）
cd rhine-startup
npm publish --access public
```

发布后任何人装：

```
plugin_manager → install_bundle → target: dsh-startup-film
```

已核对：`npm publish --dry-run` 通过，43 个文件 / 1.1 MB，包名可用（registry 返回 404）。

## 路线 B：市场索引

市场不是"上传"而是"索引 URL"——把 `market/index.json` 放到任意 https 静态地址即可：

- GitHub raw：`https://raw.githubusercontent.com/<owner>/<repo>/main/market/index.json`
- Gist raw、GitHub Pages、自己的域名都行（必须 canonical，http(s)，无凭据、无 fragment）

然后在 DSH：**Discover → 添加索引 → 粘贴该 URL**。条目会按索引里的 `source` 去 npm 取版本，安装仍走 `pluginManager`。

索引里的 `icon` 已内联成 `data:` URL，所以**不依赖图标托管**；`source` 目前是：

```json
{ "type": "npm", "registry": "https://registry.npmjs.org" }
```

## 路线 C：不发布 npm，走 git 源

把 `source` 换成固定提交：

```json
{ "type": "git", "url": "https://github.com/<owner>/<repo>", "commit": "<40 位小写 sha>", "path": "." }
```

`commit` 必须是真实的 40 位小写 SHA；之后重新 `node build-index.mjs` 校验。

## 路线 D：进官方市场（harness.deepseek.com）

官方索引由 DeepSeek 维护，没有公开的自助上架入口；要进那个列表需要向官方提交（等他们有入口，或走他们的 issue/表单）。A/B/C 三条我们自己就能完成。

## 需要提供什么

| 选择 | 需要你给 | 我给你做 |
|---|---|---|
| npm 发布 | 一次 `npm login`（你自己执行），或 read+write token | 发布、核对 registry 元数据、回填 `homepage`/`repository`、重新打包 |
| git 源 | 仓库地址 + 是否允许我 push | 推代码、建 release、取 commit SHA、生成 git 源索引 |
| 仅自托管 | 一个能放文件的 https 地址（或允许我用 GitHub 建仓库） | 部署 `index.json`、给出 Discover 里要粘贴的 URL |