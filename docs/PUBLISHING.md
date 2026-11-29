# Publishing WebAgy

[简体中文](PUBLISHING.zh-CN.md) · [Project home](../README.md)

## Prepare the release draft

1. Confirm the repository, target commit, version, and release scope. Use a clean source checkout or the reviewed source ZIP. Keep the live installation, private workspace, and local archive out of the publishing directory.
2. Draft the README, repository description, and release notes in English. Add the corresponding Chinese pages and point the release notes to the Chinese changelog. Keep the versions, download steps, and feature claims consistent in both languages.
3. Write only what the current build and tests support. Report local service, tunnel and actual Gemini file-operation checks separately. Include any unverified Windows or Gemini behavior.

## Review the draft before publishing

- Compare the draft to the build and test records. Correct any inaccurate or outdated claims, then review the changed pages again.
- Open the README language links, quick starts, security pages, and issue templates. Check the installation prompts against the actual Windows x64 ZIP, `SHA256SUMS.txt`, and `Start-WebAgy.cmd`.
- Review the staged files and both release ZIPs. Exclude local state, used tunnel or account configuration, private MCP URLs, logs, snapshots and the local archive. Check the intended tag and asset hashes.
- After publication is authorized, verify the public tag, linked pages, asset names and checksums against the reviewed draft.
