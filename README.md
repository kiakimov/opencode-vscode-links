# OpenCode VS Code links

A standalone GUI plugin for OpenCode Desktop 2.4.5. Absolute local Markdown links open client-local Visual Studio Code instead of OpenCode's file viewer. No server plugin, shell commands, terminal sessions, LLM calls or other plugins are used.

[Source](https://github.com/kiakimov/opencode-vscode-links) · [npm](https://www.npmjs.com/package/opencode-vscode-links) · [Releases](https://github.com/kiakimov/opencode-vscode-links/releases) · [MIT license](https://github.com/kiakimov/opencode-vscode-links/blob/main/LICENSE)

## Links to generate

```markdown
[Repository](file:///Users/user/projects/my-repo/)
[Main.java:42](file:///Users/user/projects/my-repo/src/Main.java#L42)
[Main.java:42:10](file:///Users/user/projects/my-repo/src/Main.java#L42C10)
[Unicode path](file:///Users/user/My%20Projects/%D0%9C%D0%BE%D0%B9/Main.java#L42C10)
```

Use absolute paths accessible on the **client**, including when Desktop connects to a remote server. Spaces and Unicode can be percent-encoded. Keep coordinates in `#L42C10`, not `:42:10`: OpenCode's Markdown routing drops the column from the latter. Windows file URLs use `file:///C:/project/file.ts#L42C10`.

The handler also receives decoded absolute paths and, by default, redirects those links to VS Code. Relative links, HTTP(S), other URL schemes, UNC paths and line ranges are not handled. OpenCode has already decoded paths before routing; a filename containing `#L` followed by digits is ambiguous with its position marker.

## Install

**Current publication status:** GitHub installation is available. Initial npm publication is
pending interactive npm two-factor authentication; use the GitHub entry below until the npm
package is available. The `@latest` example is the intended npm configuration after publication.

Add the package to `plugins` in the **client Desktop's global** `opencode.json(c)`, preserving other entries. No local clone or build is needed:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["opencode-vscode-links@latest"]
}
```

Alternatively, install directly from the [GitHub repository](https://github.com/kiakimov/opencode-vscode-links):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["github:kiakimov/opencode-vscode-links#main"]
}
```

The ready-to-load GUI bundle is committed to the repository. `#main` follows the branch; use `#v1.0.0` to pin this release. `@latest` is an npm tag, not a GitHub suffix. OpenCode checks tracked npm tags and Git branches on startup and every 24 hours; updates are not instantaneous. See [OpenCode plugin updates](https://opencode.ai/docs/plugins/#manage).

This makes the GUI available across projects and sessions; installing only on a remote server does not load it on the client. Disable the GUI in Settings > Extensions > Plugins to restore the previous local-link behavior.

## Configuration

`openFilesInVSCode` is a boolean, defaulting to `true` (the original behavior). Set it to `false` to leave file links with OpenCode's built-in viewer while repository links still open in VS Code. Replace this plugin's string entry with the object below, preserving other configuration:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "opencode-vscode-links@latest",
      "options": {
        "openFilesInVSCode": false
      }
    }
  ]
}
```

With file handling disabled, directory links must end in `/` and have no line/column fragment. Directory links without the trailing slash also stay with OpenCode. Matching is synchronous; the client-local filesystem is checked before a handled link launches VS Code. Changing the plugin's options reloads its GUI.

## Development

Clone the [repository](https://github.com/kiakimov/opencode-vscode-links). Requires Node.js 24+ and npm. Electron is a development dependency for types only; its binary is not needed to build.

```sh
git clone https://github.com/kiakimov/opencode-vscode-links.git
cd opencode-vscode-links
npm ci --ignore-scripts
npm run typecheck
npm test
npm pack
```

`npm test` builds the GUI first; `npm run bundle` builds it without running tests. `npm pack` packages the existing bundle. The build script deliberately uses the name `bundle`, with no packaging/install hooks, so npm does not install development dependencies to prepare Git installs. The package ships only the bundle, metadata, README and license. Commit the rebuilt bundle with source changes. See [Releasing](https://github.com/kiakimov/opencode-vscode-links/blob/main/RELEASING.md) and [catalog preparation](https://github.com/kiakimov/opencode-vscode-links/blob/main/CATALOG.md).

## Behavior and limitations

- The public `LinkHandler` routes a click through typed `Ipc` to `shell.openExternal` in Electron's client main process. VS Code must be installed and registered for `vscode://`.
- Syntax validation and local filesystem checks happen again in main before opening. Missing paths, invalid targets and failed launches report an error toast; there is no remote-path fallback.
- Existence checks never launch an editor. The only opening action is the link handler's `open`.
- `vscode://` links in Markdown do **not** reach public `LinkHandler` contributions in OpenCode 2.4.5. The renderer keeps them as inert `data-app-link` targets for a built-in review/copy route. `ctx.system.openExternal` also filters custom schemes, hence the IPC bridge.
- Browser Web UI does not load third-party GUI bundles through Desktop's main-process bridge. These `file://` links do not launch VS Code there; Web integration is not implemented.

## Example AGENTS.md instructions

Replace existing local-link rules with this block rather than appending conflicting rules. Client metadata is not always available to the agent, so the block asks once when necessary.

```markdown
## Local repository and source links

- Choose local Markdown link URLs for the active client:
  - Desktop or Web: `file:///absolute/path/` for repository directories and
    `file:///absolute/path/File.java#L42C10` for files.
    Example: [my-repo](file:///example/my-repo/)/[Main.java:109:1](file:///example/my-repo/src/Main.java#L109C1)
    Use `#L42` for a line without a column; omit the fragment when no position is needed.
    Never append `:line:column` to these URLs.
  - TUI: `vscode://file/absolute/path/` for repository directories and
    `vscode://file/absolute/path/File.java:42:10` for files.
    Example: [my-repo](vscode://file/example/my-repo/)/[Main.java:109:1](vscode://file/example/my-repo/src/Main.java:109:1)
    Omit the column or both position numbers when not needed.
  Use explicit client metadata or the person's stated client.
  Do not infer the client from the OS, server location or available tools.
  If the client is unknown, ask once per session before generating the first local link.
  Reuse the answer unless the client changes.
- When referencing source files, use two Markdown links: first the repository root folder,
  then the file. Omit the project-folder link when the repository root matches the current session project.
- For any local repository reference, use an absolute folder link in the client-specific format above.
  Percent-encode spaces and other URL-sensitive path characters without encoding `/` separators.
  Do not invent a client-local equivalent for a remote path or imply it exists locally.
```
