# Have a coding agent set up WebAgy

[简体中文](AI_SETUP.zh-CN.md) · [Project home](../README.md)

The [copyable installation prompt](../README.md#install-with-a-desktop-agent) is for a desktop agent with PowerShell, internet access and permission to use the chosen installation folder. It directs the agent to the latest public release.

## What the agent should report after installation

1. Report the version installed, where it was extracted, the checksum result and whether the workbench opened. Back up an existing installation before upgrading and keep its private local state in place.
2. In **Workspace**, ask the user to select a test folder and file access level. Enable the minimum access needed for the test. Command access is separate and runs PowerShell with the Windows account's permissions. [Tool reference](AGENT_TOOLS.md)
3. In **Connection**, walk the user through starting an **ngrok** tunnel or a **Cloudflare** Quick or Named Tunnel. The user enters any account credentials directly in the workbench. Wait for **Online** and then copy the private HTTPS MCP URL. [Tunnel setup](NETWORKING.md)
4. Open **Gemini → Connected Apps**, add a custom app named **WebAgy**, and verify its actions are available. Keep the private MCP URL out of chats, logs and public posts. [Custom app setup](SETUP.md#4-register-the-custom-app)
5. Open a **Task** on Gemini Web, type `@`, select **WebAgy** and ask it to write and read back a small test file. If asked, have the user confirm the write. Report the file result and the matching **Activity** entry. Chat is also available on supported accounts and is convenient for a quick read. Task is the recommended starting point for multi-step file work.

Report the workbench, tunnel, app registration and actual file operation as separate checks. For steps that need a login, 2FA or a write confirmation, tell the user where to act and resume when they are done. Keep the user's network and existing connection settings unless they request a specific change.
