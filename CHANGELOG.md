# Changelog

[简体中文](CHANGELOG.zh-CN.md) · [Project home](README.md)

## 1.0.4 — Wider workspace window

- Open the workspace at about 1580 × 1210 pixels on a 2560 × 1440 display. At other resolutions the width and height scale together, and the window fits within the current display's work area.
- Verify the compiled window's default bounds on 720p, 1080p, 1440p, 4K, and portrait display sizes, including taskbar offsets and secondary displays.

## 1.0.3 — Workspace window and Windows sign-in

- Open the workspace at about 1460 × 1220 pixels on a 2560 × 1440 display. The window scales to the selected display and fits its usable desktop area.
- When Windows sign-in startup is enabled, show the workspace directly. Closing the window keeps WebAgy in the system tray. Reopening returns to the default window size.

## 1.0.2 — Workspace connection controls and reliability

- Start, cancel or disconnect the saved tunnel from Workspace. The desktop opens at a 12.5:9 width-to-height ratio when the display can fit it, using the existing default width.
- Cloudflare Quick waits for an established tunnel and uses a temporary private MCP URL. Registered apps, domain verification and OAuth use the configured stable HTTPS hostname.
- Restore an eligible snapshot locally while file tools are paused or read-only. Folder-specific read-only locks also apply to snapshot restoration and survive Windows path case changes.
- Cache dashboard Skills, Rules and snapshot summaries briefly. Activity saves in batches using atomic replacement and flushes on a normal shutdown.
- Use structured codes for common workspace and tunnel errors, show diagnostic details in both languages, and streamline batch editing while preserving LF/CRLF behavior.

## 1.0.1 — Windows workbench and startup

- Auto-connect stays saved after disconnecting. A configured tunnel can make up to five startup attempts per connection.
- Added a per-user Windows sign-in option that opens WebAgy in the system tray.
- Updated the WebView2 layout with one desktop title bar, the original WebAgy colors and per-monitor DPI support. Root filenames use English, and Preferences keeps the selected language.

## 1.0.0 — WebAgy 1.0: Local Skills, Snapshots, Per-Root Read-Only & Cloudflare Tunnel

- Rebranded the project to **WebAgy** (`WebAgy.exe`, `WebAgy.WorkspaceHost.exe`, `Start-WebAgy.cmd`, MCP server name `WebAgy`) and released v1.0.0.
- Added read-only local Skills discovery (`skills.mjs`) and the 12th MCP tool `read_skill`, supporting user-selected custom skill folders (single skill, skills root, or nested `.agents/skills`), workspace/additional-root `.agents/skills`, global `~/.gemini/config/skills.json` / `~/.agents/skills`, `hidden`/`disable-model-invocation` frontmatter handling, and optional `AGENTS.md` / `GEMINI.md` always-on rules in `workspace_info`.
- Added automatic pre-write/pre-edit file snapshots (`snapshots.mjs`, up to 30 snapshots) and one-click restore in Activity with automatic safety backup before restoring.
- Added per-root read-only locks (`readOnlyRoots` / `root_permissions`) and graceful handling for temporarily unmounted additional drives/folders.
- Added Cloudflare Tunnel (`cloudflared`) provider support alongside ngrok, with both zero-account Quick Tunnel and DPAPI-encrypted Named Tunnel (Token) modes, plus signed `cloudflared` installation in `Install-Tunnel.ps1`.
- Fresh installations open in English. Preferences remembers English or Simplified Chinese across launches. Nested folders and snapshot restores respect read-only locks.

## 0.4.6 — Search, organization and commands

- Added find_files/search_text with dependency-directory exclusions, bounded results and worker-isolated regex timeouts.
- Added guarded move_path/delete_path, default Windows recycling with no permanent fallback, and retained backups for overwrite moves.
- Added separately authorized PowerShell run_command with checked cwd, process-tree timeouts/cancellation, bounded head/tail output and exit codes. Commands use current-user permissions, not an OS filesystem sandbox.
- Added bilingual permission/startup controls and restoration when reopening an existing backend. New installations still require explicit grants.
- Normalized CRLF/LF matching in edit_file while preserving the original newline style and atomic batch behavior.
- Activity now includes new tool calls, validation refusals, command/target, status, duration and exit code. Added native helper build/package support and integration tests.

## 0.4.5 — Document and large-file reading

- Removed the 2 MiB read limit for text; bounded responses and file-bound cursors support large logs/CSV and long single lines.
- Extended the existing read_file tool with local DOCX/PDF/PPTX/XLSX/OpenDocument/RTF/EPUB extraction, embedded images, image/PDF-page previews, NPY/NPZ data and bounded raw-byte fallback.
- Added directory pagination so entries after 500 remain reachable. list_files now returns { entries, total_entries, next_offset } rather than a bare array.
- Kept the six-tool surface, scoped folder guards, read-only mode, OAuth configuration and the 2 MiB text-write limit. Pausing/switching also invalidates in-flight document results.
- Added local and real MCP reading checks. Gemini's handling of image tool results still requires website-side acceptance testing.

## 0.4.4 — Machine-to-machine OAuth

- Added a separate public /mcp endpoint protected by OAuth Client Credentials; the legacy keyed endpoint remains compatible until explicitly retired.
- Added OAuth authorization-server and protected-resource metadata, Basic/Post client authentication, one-hour signed bearer tokens and DPAPI-encrypted client-secret storage.
- Added one-time credential generation/copy controls and a migration switch that can require OAuth on the legacy public endpoint after the registered app is verified.
- Added integration tests for OAuth token exchange, bearer enforcement and legacy compatibility.

## 0.4.3 — Registered Connected Apps

- Added a separate registered-app MCP endpoint protected by machine-to-machine OAuth Client Credentials, including metadata discovery and a token endpoint.
- Added DPAPI-encrypted OAuth client-secret storage, one-time credential display and an optional switch to retire the legacy keyed endpoint after migration.
- Added the Google domain-verification challenge and narrowly scoped public privacy, terms and help pages; the ngrok policy exposes only exact MCP/OAuth/registration paths.
- Added local dashboard controls for verification data and OAuth credentials, plus a guide for per-tool confirmation settings.
- Kept write-tool annotations honest and preserved folder, workspace-ID, read-only and paused-state enforcement.

## 0.4.2 — Leaner file tasks

- Added opt-in startup file access, saved permissions, fresh startup IDs and fail-closed root validation.
- Added create-only writes and parent-folder creation, enabling a two-call new-file path without unrelated directory inspection.
- Identified the MCP server as ArgonDesk and added concise guidance preserving detail, actual animation and interactivity.
- Removed duplicate structured copies from successful results; canonical JSON text remains in content[0].text.
- Added bilingual usage/quality guidance and startup regression checks. Payload reduction is measured locally; Google quota and creative quality improvements are not claimed as verified.

## 0.4.1 — Open-source preview

- Formalized the ArgonDesk name and MIT license.
- Added first-run startup and signature-checked ngrok installation; public packages exclude its binary.
- Added detailed bilingual installation, networking, troubleshooting, AI-assisted setup and contribution guides.
- Added Windows CI definition and release checks. Hosted CI results must be verified after publication.
- Preserved the six tools and directory permissions from 0.4.0.

## 0.4.0 — Local validation

Simplified the workspace, added Chinese/English preferences, repaired picker ownership, improved tunnel recovery and added up to 50 replacements per edit_file call. The picker foreground behavior was manually confirmed on the current Windows installation.
