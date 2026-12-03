# 发布状态 / publishing

已上架（公开）：

| 项 | 地址 |
|---|---|
| 仓库 | https://github.com/Erillo/dsh-startup-film |
| 市场索引 | https://raw.githubusercontent.com/Erillo/dsh-startup-film/main/market/index.json |
| Release | https://github.com/Erillo/dsh-startup-film/releases/tag/v2.1.0 |
| 安装包 | dsh-startup-film-2.1.0.tgz（附在 Release 里，1.09 MB） |
| 索引钉住的提交 | `ac54eabc6640b44360afcb355b2c07f743dc9752` |

索引已用 DSH 自带校验器验证：`dsh-startup-film@2.1.0`，`source` 为 git 源、内联图标 918 B。

## 别人怎么装

**市场**：DSH → **Discover → 添加索引** → 粘贴

```
https://raw.githubusercontent.com/Erillo/dsh-startup-film/main/market/index.json
```

**直接按 git 装**（不经过索引）：

```
plugin_manager install_bundle
target: git+https://github.com/Erillo/dsh-startup-film@ac54eabc6640b44360afcb355b2c07f743dc9752
```

**离线**：下 Release 里的 `.tgz`，`npm install --global ./dsh-startup-film-2.1.0.tgz` 后按包名装，或 `plugin_manager install_bundle` 指向该文件。

## 以后发新版

```bash
# 1. 改代码后提版本
npm version patch --no-git-tag-version      # 2.1.1
git commit -am "2.1.1" && git push

# 2. 生成索引并钉住"含本次改动"的提交
node market/build-index.mjs --commit <刚推的 40 位 sha>
git commit -am "market: pin 2.1.1" && git push

# 3. 打 tag + 传 tgz
npm pack
# GitHub Release 里上传 dsh-startup-film-2.1.1.tgz
```

索引里 `source.commit` 指向**内容提交**（第二步里那个 sha），而不是钉索引的那次提交，所以安装拿到的就是这一版。

## 想改走 npm

`node market/build-index.mjs --npm` 会生成 `{ "type": "npm", "registry": "https://registry.npmjs.org" }` 的索引；届时 `npm publish --access public` 之后重新提交该索引、改钉新提交即可。npm 包名 `dsh-startup-film` 目前仍未被占用。

## 校验

```bash
node market/build-index.mjs --commit <sha>     # 生成
# 校验器随 DSH 提供：@deepseek-ai/dsh-plugin-market-index 的 parseMarketIndex
```