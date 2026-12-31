# 复盘台 · A-Share Monitor

[下载 Windows x64 版](https://github.com/Tudor1713/A-Share-Monitor/releases/latest) · [更新与校验](#软件更新通知) · [开发与构建](#开发与构建) · [测试记录](docs/testing/windows-desktop.tdd.md)

复盘台把 A 股收盘后常做的四件事放进一个 Windows 窗口。先看市场情绪和连板梯队，再对照选股结果、指数表现与新闻时间。四个板块一共 18 个视图，切换板块后再回来，可以接着看上次打开的子页。

![复盘台的情绪周期页，展示阶段、梯队与十项指标](docs/workspace.png)

*情绪周期页的离线演示。数值由测试样例生成，供查看界面与指标布局。*

## 一次收盘复盘

| 快捷键 | 板块 | 可以从这里看什么 |
| --- | --- | --- |
| `1` | 择时 | 将情绪分拆回十项指标，比较涨停、炸板、最高连板和昨日涨停股的表现 |
| `2` | 择股 | 打开百日新高，查看候选名单，在不同筛选视图间核对同一只股票 |
| `3` | 大势 | 把个股放回指数与市场整体表现中观察 |
| `4` | 资讯 | 对照新闻发布时间与当天行情，回看消息发生的先后顺序 |

用 `←` 和 `→` 切换子页，按 `/` 搜索股票名称或代码。行情刷新依赖各自的数据源，失败的视图可单独重试。

## 下载安装

支持 Windows 10 / 11 x64。下载[最新安装包](https://github.com/Tudor1713/A-Share-Monitor/releases/latest)，双击 EXE 选择安装位置。运行环境随安装包提供。

1.0.1 增加了可跳过的开场动画，改进慢网下载。可将下面的输出与同页 `SHA256SUMS.txt` 中的记录核对。

```powershell
Get-FileHash .\FuPanTai-Setup-1.0.1-x64.exe -Algorithm SHA256
```

## 软件更新通知

- 启动后检查一次，运行期间每 6 小时检查一次公开 GitHub Releases。
- 有更高的正式版本时，在软件内显示提醒，并尝试发送 Windows 通知。
- 点击左侧底部的版本入口，或菜单“软件 → 检查更新”，可随时手动检查。
- 可查看更新说明、下载安装包；通过 SHA-256 校验后才出现安装入口，安装前再次确认。只要仍有数据传入就继续下载，连续 60 秒无数据才会停止。
- 检查更新可关闭。软件退出时不会继续运行常驻服务，也不会接收离线推送。
- **提交源码不等于发布版本**。必须创建更高版本号的正式 Release；草稿、预发布版和相同版本不会提醒普通用户。

## 本地数据与隐私

自选、扫描缓存和界面设置存储在本机应用数据目录中，升级默认保留。行情和资讯按原模块请求相应公开数据源；更新功能只请求本仓库的公开发行 API 和发行文件，不上传个人观察名单或本机文件。

已移除个人复盘、交易系统文档、研报库、打印页及对应内嵌数据。源码和安装包只包含 `baseline / breadth / scan / themeMap / universe` 五组公开市场相关数据。

## 开发与构建

```powershell
npm ci
npm start
npm test
npm run test:coverage
npm run smoke
npm run build:win
npm run release:checksums
```

产物位于 `dist/`。`app/dashboard.html` 是完整界面，`src/main.cjs` 为隔离的桌面主进程，`src/preload.cjs` 为本地更新界面，更新与下载的核心逻辑具有独立测试。网络受限时可设置 Electron 官方下载的镜像后安装依赖；不要把凭据或私人 npm 配置提交到仓库。

1.0.0 的安装版检查、覆盖范围与发布后下载验证见 [验证记录](docs/testing/windows-desktop.tdd.md)。图标由内置生图功能生成，原图和提示词保存在 `assets/`；`scripts/make-icon.py` 仅在重新导出图标时需要 Pillow，常规构建与软件运行不需要 Python。

替换界面 HTML 后，执行 `node scripts/prepare-html.cjs 路径`。该脚本会拒绝仍含已移除个人资料模块的输入，并为本地 JavaScript 生成 CSP 哈希；不会关闭 Electron 的浏览器安全保护。

## 发布流程

保持 `package.json` 与锁文件的版本一致。测试通过后推送对应的 `vX.Y.Z` 标签，Windows 工作流会检查版本、构建安装包并生成校验清单。在同一份正式 Release 里保留 EXE 和清单，客户端才能验证下载。

## 安全边界

桌面窗口开启进程沙箱与上下文隔离，关闭 Node 集成和 webview，阻止页面跳转，限制 IPC 来源。版本说明使用纯文本，安装包 URL 必须属于配置仓库，重定向仅允许 GitHub 下载域名，下载有大小与断流限制。

原 HTML 需要动态插入样式和公开行情 JSONP，因此 CSP 为样式保留 `unsafe-inline`，JavaScript 使用本地脚本哈希和固定 HTTPS 来源，不允许 `unsafe-eval` 或任意内联脚本。第三方行情服务可能改变可用性，界面保留真实的加载与错误状态。

## 许可

桌面应用代码使用 [MIT](LICENSE) 许可。第三方组件与公开行情、资讯的权利说明见 [NOTICE.md](NOTICE.md)。
