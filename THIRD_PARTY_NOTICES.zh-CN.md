# 第三方声明

[English](THIRD_PARTY_NOTICES.md) · [项目首页](https://github.com/nexora-dev9/WebAgy/blob/main/README.zh-CN.md)

本项目自己的代码采用 MIT。控制面板、目录范围限制、启动和连接管理由本项目编写；WebCodex 的聊天工作区方式是灵感来源之一，未复制上述项目源码、界面素材或标志。

| 依赖 | 版本 | 许可证 | 来源 |
| --- | --- | --- | --- |
| MCP TypeScript SDK | 1.32.1 | MIT | https://github.com/modelcontextprotocol/typescript-sdk |
| Express | 4.22.3 | MIT | https://github.com/expressjs/express |
| Zod | 3.25.76 | MIT | https://github.com/colinhacks/zod |
| officeparser | 8.2.0 | MIT | https://github.com/harshankur/officeParser |
| PDF.js | 6.2.108 | Apache-2.0 | https://github.com/mozilla/pdf.js |
| @napi-rs/canvas | 1.1.0 | MIT | https://github.com/Brooooooklyn/canvas |
| sharp | 0.35.5 | Apache-2.0 | https://github.com/lovell/sharp |
| yauzl | 3.4.0 | MIT | https://github.com/thejoshwolfe/yauzl |
| fflate (test fixtures and transitive dependency) | 0.8.3 | MIT | https://github.com/101arrowz/fflate |
| Microsoft Edge WebView2 SDK | 1.0.3856.49 | BSD-3-Clause | https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.3856.49 |

Windows 包包含 Node.js 24.18.0 及 npm 运行依赖，保留各自许可声明。源码包不包含这些运行二进制与依赖目录。

Windows 包中的 WebView2 SDK 库附有微软原版许可，位于 `runtime/webview2/LICENSE.txt`。

ngrok 使用自己的服务和客户端条款。公开包不包含 ngrok.exe，由用户首次启动时从官方取得并验证签名。本项目 MIT 许可证不重新授权 ngrok，也不授予服务使用权。

相关名称属于各自所有者，本项目独立开发，并非其官方产品。
