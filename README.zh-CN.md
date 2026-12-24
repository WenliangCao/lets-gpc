# Let's GPC

[![Release](https://img.shields.io/github/v/release/WenliangCao/lets-gpc)](https://github.com/WenliangCao/lets-gpc/releases)
[![Chrome 应用商店](https://img.shields.io/chrome-web-store/v/ckmmgmllopcmflfebjhgnchodkdakdig?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig?hl=zh-CN)
[![Chrome 应用商店用户数](https://img.shields.io/chrome-web-store/users/ckmmgmllopcmflfebjhgnchodkdakdig)](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig?hl=zh-CN)
[![Tests](https://github.com/WenliangCao/lets-gpc/actions/workflows/test.yml/badge.svg)](https://github.com/WenliangCao/lets-gpc/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

[English](README.md) | **简体中文**

面向 Chrome 145+ 的零依赖 Manifest V3 扩展。发送 Global Privacy Control（GPC），管理顶层站点例外，并检查当前页面的隐私信号。

[从 Chrome 应用商店安装 Let's GPC](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig?hl=zh-CN)。带版本号的安装包仍可从 [GitHub Releases](https://github.com/WenliangCao/lets-gpc/releases) 下载；开发时也可以直接加载源码目录。

## 什么是 GPC？

Global Privacy Control（GPC，全局隐私控制）是 W3C 工作草案定义的一种表达方式，让用户告诉网站和服务：**请不要把我的个人信息出售或共享给第三方，也不要把它用于跨上下文的定向广告。**

它的信号本身很简单：

- HTTP 请求携带 `Sec-GPC: 1`。
- 页面 JavaScript 可以读取 `navigator.globalPrivacyControl === true`。
- 这是浏览器上下文中的用户偏好，不需要用户在每个网站重新选择一次。

[W3C GPC 规范](https://www.w3.org/TR/gpc/) 将它定义为一种隐私偏好信号；网站和服务需要结合适用法律以及与用户的关系来处理它。它并不会把浏览器变成法律执行系统。

### GPC 不是什么

GPC 不是广告拦截器、Cookie 清理器、同意弹窗自动点击器，也不是删除数据请求。它不保证每个网站都会遵守，也不会自动行使每个司法辖区中的所有隐私权。它负责表达用户意图；接收方再决定自己必须或愿意如何响应。

## 0.2.0 使用说明

[Chrome 原生 GPC](https://support.google.com/chrome/answer/18797212) 的可用性取决于地区和个人资料。扩展可独立发送信号，站点例外仅控制本扩展。若浏览器已经开启 GPC，关闭扩展也不会撤销该信号。

- **信号自检** — 弹窗分别显示扩展规则和页面 API。展开自检可对照隔离环境中的浏览器值、站点权限、网络规则和脚本注册状态。自检无法看到服务器实际收到的请求头。
- **切换偏好** — 对已打开的受支持页面，扩展尽量保留原偏好。标有 ↻ 的标签页可单独刷新或经确认批量刷新。请先保存未提交的内容。例外覆盖该顶层域名及其子域，与页面加载的第三方域名无关。
- **网站声明** — 打开弹窗时并行检查当前来源的 `/.well-known/gpc.json`。请求不附带凭据，拒绝重定向，最多读取 64 KiB，超时 2.5 秒。普通窗口同一标签页、同一来源复用结果 60 秒，可手动重新检查。声明不能证明网站已履行义务。
- **本地记录** — 访问域名和资源域名分别选择开启，默认都关闭。仅打开弹窗时读取页面资源域名。无痕窗口不自动记录，也不缓存声明。可选 7、30、90 天清理，或手动清理。启动、访问页面和打开界面时按需清理，自动清理保留例外。最多保存 5,000 个域名，每次渲染 500 条，搜索覆盖全部记录。
- **升级** — 保留已有设置、例外和域名数据。可导入 0.1.x 的 v1 备份，导出格式为 v2。旧版备份不会开启自动记录。因 [Chrome 已移除 Topics](https://privacysandbox.google.com/private-advertising/topics)，本版不再申请 `privacy` 权限，旧版 Chrome 上也不再控制 Topics。
- 支持中英文、系统主题、明暗模式。没有遥测、远程代码或运行时依赖。打包脚本强制 ZIP 不超过 50,000 字节。

## 安装

日常使用建议直接[从 Chrome 应用商店添加 Let's GPC](https://chromewebstore.google.com/detail/lets-gpc/ckmmgmllopcmflfebjhgnchodkdakdig?hl=zh-CN)，以便自动接收更新。

### 本地安装

1. 打开 `chrome://extensions`。
2. 打开**开发者模式**。
3. 选择**加载已解压的扩展程序**。
4. 源码安装请选择仓库的 `extension` 目录；Release 安装请先解压带版本号的压缩包（例如 `lets-gpc-v0.2.0.zip`），再选择解压后的目录。

Chrome 145 是最低版本，因为站点例外依赖该版本引入的 `excludedTopDomains`。

## 验证与打包

无需安装依赖：

```sh
npm test
npm run package
```

测试包含纯函数、manifest 检查和真实 Chrome 集成测试，覆盖网络信号、页面 API、站点例外、原生 GPC 模式、页面导航、存储流程、本地化界面和 Release 包约束。

可用 `CHROME_BINARY` 指定 Chrome/Chromium 路径；设置 `UI_SCREENSHOT_DIR` 可在集成测试中保存真实渲染的 popup 和 options 截图。

## W3C 规范与实现边界

对照 [W3C 工作草案](https://www.w3.org/TR/gpc/) 和[编辑草案](https://w3c.github.io/gpc/)，0.2.0 在受支持的 HTTP(S) 顶层文档于 `document_start` 提供布尔值。动态 DNR 规则用 `set` 写入单个 `Sec-GPC: 1`。关闭时不添加请求头，也不删除 Chrome 或其他扩展发出的信号。

- 顶层导航采用新偏好。旧页面的子请求通过标签页会话规则保留原值。Chrome 无法把规则切换和文档提交合成原子操作，导航早期请求、后退缓存恢复及没有标签页归属的请求可能不一致。
- 同源 iframe 读取顶层值。存在例外或待刷新标签页时，跨源 iframe 异步取得偏好，首段脚本可能读到旧值。
- MV3 无法在所有 Dedicated、Shared、Service Worker 启动前提供 `WorkerNavigator.globalPrivacyControl`，也不能可靠地重启网站的 Service Worker。原生实现决定这些属性。
- Chrome 内部页、商店、受限站点、不可配置的属性、企业策略及其他扩展可能影响结果。扩展不承诺完整的浏览器级规范符合性。

## 许可证

项目采用 [Apache License 2.0](LICENSE)，包含明确的贡献者专利授权和专利诉讼终止条款。Apache-2.0 同时允许商业使用和重新分发，但必须遵守许可证条件。

## 隐私

请阅读公开的 [Let's GPC 隐私政策](https://wenliangcao.github.io/lets-gpc/)。扩展没有遥测或开发者自建后端；有限的域名记录和设置仅保存在 Chrome 本地存储中。

## 主要依据

- [W3C Global Privacy Control](https://www.w3.org/TR/gpc/)
- [Global Privacy Control 项目](https://globalprivacycontrol.org/)
- [Chrome Declarative Net Request API](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [Chrome Scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting)
