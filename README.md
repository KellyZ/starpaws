# 星语萌宠岛 · StarPaws

适合横屏 iPad 的英语听音、拼写与默写小游戏。题库包括 30 个课内单词、5 个句子和 10 个拓展词。萌宠会带孩子完成探索、字母描画和独立默写。答错的词会再次出现，成绩保存在当前设备的浏览器中。

## 在 iPad 上玩

用 Safari 打开 [星语萌宠岛](https://starpaws.zgb-panda.workers.dev/)，点「共享」→「添加到主屏幕」。若有「作为网页 App 打开」开关，保持开启。从主屏幕图标联网打开，等左上角显示「离线就绪」后就能断网。

后续从同一个图标进入。Safari 标签页和主屏幕应用可能分别保存数据。更新后仍见旧版时，先让游戏联网下载，再关闭此站点的全部标签页和游戏窗口，重新打开。请保留网站数据和主屏幕图标。

## 部署至现有的 Cloudflare Worker

1. 在 Cloudflare 控制台打开 **Workers & Pages → starpaws → Settings → Builds → Connect**，选择 GitHub，授权访问 **KellyZ/starpaws**。
2. 保留原 Worker 和地址，按下表设置。若原 Worker 配置过其他域名、绑定或服务端代码，先检查并保留必要配置。这个项目只发布静态游戏文件。
3. 保存并触发构建。如果连接后没有自动运行首次构建，向 main 推送一次提交。之后 main 的新提交会触发构建和发布。

| 参数 | 填写内容 |
| --- | --- |
| Worker name | `starpaws` |
| Production branch | `main` |
| Root directory | 保持默认，仓库根目录 |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

`wrangler.jsonc` 已指定静态资源目录为 `./dist`。不要把构建根目录改为 dist。无需把 Cloudflare API 令牌放进仓库。部署完成后，可在新浏览器窗口打开首页，检查地图的「探险册」，再确认「离线就绪」。[Cloudflare 官方接入说明](https://developers.cloudflare.com/workers/ci-cd/builds/)

## 开发和校验

使用 Node.js 22.19+ 或 24 LTS。在仓库根目录运行以下命令。

```sh
npm ci
npm run build
npm run check
npm run dev
```

- 直接编辑 `dist/` 下的 HTML、CSS、JavaScript、图片和录音。词句编号对应存档和音频，请保持已有编号稳定。
- 修改离线逻辑时编辑根目录的 `offline-worker.js`。构建脚本根据文件内容生成 `dist/sw.js`，请勿手改生成文件。
- 新增根目录网页资源时同步维护 `build-pwa.cjs` 中的资源列表。构建会重新生成离线清单并运行测试。检查命令只做部署预演，不会修改线上站点。
- 推送前提交生成后的 `dist/sw.js`，让源码包也可以直接作为静态站点使用。
