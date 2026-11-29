# Third-party notices

[简体中文](THIRD_PARTY_NOTICES.zh-CN.md) · [Project home](https://github.com/nexora-dev9/WebAgy)

WebAgy's own code is licensed under MIT; see LICENSE. Its panel, folder guards, launch and connection management were written for this project. WebCodex's conversation-to-workspace workflow inspired the idea. No source code, UI assets or brand marks from WebCodex, MCP SuperAssistant, DWN.BRIDGE, AionUi, Gemini Nexus, Cherry Studio or LobeHub were copied.

| Dependency | Version | License | Upstream |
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

The Windows package includes Node.js 24.18.0 and runtime npm dependencies. Node's license and component notices are retained in licenses/Node.js.txt; source: https://raw.githubusercontent.com/nodejs/node/v24.18.0/LICENSE . Dependencies retain their own license files.

The WebView2 SDK libraries in the Windows package carry their Microsoft license in `runtime/webview2/LICENSE.txt`.

ngrok is a separate service/client under its own terms. Public WebAgy packages do not include ngrok.exe. Install-Tunnel.ps1 downloads the official client for the user's installation and verifies Authenticode before moving it into place. The MIT license for WebAgy does not relicense ngrok or grant rights to the service.

Google, Gemini, ngrok, WebCodex and other product names belong to their respective owners. WebAgy is independent and unofficial.
