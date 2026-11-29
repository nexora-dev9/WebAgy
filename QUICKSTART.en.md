# WebAgy quick start

[简体中文](docs/QUICKSTART.zh-CN.md) · [Full guide](README.md)

1. For a new installation, open Start-WebAgy.cmd once to prepare the official tunnel client. Afterward use WebAgy.exe or a shortcut.
2. Check the HTTPS status, choose a folder and permission, then enable file access.
3. Open a **Task** in Gemini Web. Type `@` and select **WebAgy**. Chat can also invoke the app on supported accounts. Task makes progress easier to follow for multi-step work.
4. Describe what should be done in the current workspace. Review and approve the website's Allow card for writes.
5. Check Activity and the actual files.

Use **Preferences** to choose a language, launch at Windows sign-in, connect the tunnel on startup or enable file access on startup. File management and PowerShell command access are separate options. Changing the folder or permission pauses access. Commands run as the current Windows user and can access other folders. [Tool parameters and builds/tests](docs/AGENT_TOOLS.md)

For a new file, ask for one workspace lookup followed by a complete create-only write. If animation is required, explicitly request actual playback. See [usage and quality](docs/USAGE.md).

For initial setup, save your own ngrok development domain and token in Connection, then register the private URL as a custom Gemini app. Optional auto-connect restores the tunnel on launch. No old browser extension, green overlay or long Insert prompt is required.

**A manually added custom MCP app requires manual write confirmation.** A registered Connected App can configure per-tool confirmation in Google Connected Console; see the registration guide in docs.

“HTTPS online” is connection state; “Tool activity” requires an actual successful remote tool call. A handshake or a code block is not proof of file access.

When Windows sign-in startup is enabled, the workspace opens at its default size after sign-in. Closing the window leaves WebAgy in the tray, and reopening returns to the default size. Use the power button or **Stop service and quit** to stop the service before upgrading.

TUN depends on your network and is not a universal requirement. Routing rules determine which traffic uses a proxy. WebAgy does not change network settings. See the full guide for installation, boundaries and troubleshooting.
