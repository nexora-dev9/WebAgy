# First installation and native Gemini connection

[简体中文](SETUP.zh-CN.md) · [Overview](../README.md)

## 1. Confirm the prerequisites

Use Windows 10/11 x64, Windows PowerShell 5.1, .NET Framework 4.8 and Microsoft Edge WebView2 Runtime. You also need a Gemini account eligible for custom Connected Apps and your own ngrok account. No model API key is used.

Google's [current requirements](https://support.google.com/gemini/answer/17209137) include personal-account, age/location, activity and English-interface conditions. Verify the actual feature in your account before investing time in tunnel setup. A subscription alone does not guarantee access.

## 2. Prepare WebAgy

For a Windows release ZIP, fully extract it into a writable directory such as D:\\Apps\\WebAgy. Double-click Start-WebAgy.cmd. On first run it downloads the official ngrok client, verifies its signature and opens the desktop entry. It never installs a system service. Later you can open WebAgy.exe directly.

For a source build, install Node.js 22.13 or newer and run these commands from the source root in PowerShell.

    .\Setup.ps1
    .\Build.ps1
    .\Start-WebAgy.cmd

Setup installs locked npm dependencies and the official connection client. Build uses the Windows .NET C# compiler and downloads a pinned WebView2 SDK from Microsoft NuGet. Do not run a ZIP without extracting it or copy only the EXE.

If script policy or signature checks fail, inspect the actual error and your Windows policy. Do not disable security controls or substitute an unverified executable.

## 3. Configure your tunnel

Choose a provider in **Connection**. For ngrok, use the HTTPS development domain and Authtoken from your own [ngrok dashboard](https://dashboard.ngrok.com/). For Cloudflare, choose Quick or use your own Named Tunnel domain and token. After saving, start or disconnect the tunnel from **Workspace**. See [Networking](NETWORKING.md).

The token field is write-only. Leave it blank to keep the saved token. DPAPI ties saved credentials to the current Windows user. On launch, auto-connect and file access follow their respective preferences. A configured tunnel gets up to five attempts per connection, including the first attempt. Disconnecting pauses the current session and keeps your auto-connect preference.

Wait for the tunnel status. If it fails, use [Networking](NETWORKING.md) and [Troubleshooting](TROUBLESHOOTING.md). TUN is not a universal prerequisite.

## 4. Register the custom app

Copy the private MCP URL from WebAgy. Open [Gemini Connected Apps](https://gemini.google.com/customize/connectors?hl=en), add a custom app, paste the URL and name it WebAgy. Follow the current site prompts. Refresh afterward and check for 12 tools, including `read_skill`. See [agent tools](AGENT_TOOLS.md) for optional command/file-management grants.

Treat the complete URL as a password. Do not post it in an issue or paste it into unrelated AI chats. The local panel is not the URL to register; localhost cannot be reached directly by Google's servers.

The custom-app route requires manual confirmation for each write. To configure no per-write prompt, use the registered Connected Apps Platform route described in the [registration guide](CONNECTED_APPS_PLATFORM.md).

For a registered app, configure a stable HTTPS hostname using ngrok or Cloudflare Named Tunnel. Copy the **Registered-app MCP endpoint** and generate credentials in WebAgy's OAuth card. Choose **Yes → Machine-to-machine OAuth Client Credentials** in Connected Console.

## 5. Select the folder

Choose an existing task folder, set Read only or Read and edit, then enable access. Prefer a new disposable folder for the first check. Changing the folder/permission pauses requests and changes the workspace ID. Re-enable locally and have the model query workspace_info again. The MCP URL stays the same.

## 6. Verify a real task

Use Gemini's English interface and start a **Task**. Type `@` and select **WebAgy** from the menu. Chat also supports custom apps on eligible accounts. Use Task for a clearer progress view when the work takes several steps.

Ask Gemini to inspect the workspace, create a small uniquely named text file, and read it back. A manually added custom app shows Allow for writes; a registered Connected App follows the per-tool confirmation settings configured in Connected Console. Verify the actual file and a successful tool entry in Activity.

Tunnel online, MCP handshake and tools/list alone do not prove model file access. A printed function-call code block is not an executed tool request. If the task cannot call tools, preserve the evidence and use a fresh native-app task rather than the old Insert workflow.

## 7. Daily use and shutdown

Open WebAgy, check the tunnel, choose the folder and enable access. Switching folders needs no app re-registration. A fresh install opens in English. Use **Preferences → Language** to switch and save the language for future launches. Set the Gemini website language separately.

Closing the window leaves WebAgy in the tray. Reopen it from the tray or desktop to return to the default size for the current display. Use the power button or **Stop service and quit** to stop the file service and tunnel. In **Preferences → Startup and restore**, enable Windows sign-in startup to open the workspace automatically after sign-in. The tunnel and file access each follow their own startup setting. Invalid roots remain paused. Before updating, stop the old instance and keep its private state locally.
