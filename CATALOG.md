# Catalog submission draft — not submitted

- Name: OpenCode VS Code links
- Type: Plugin / Desktop GUI
- Repository: https://github.com/kiakimov/opencode-vscode-links
- Package: https://www.npmjs.com/package/opencode-vscode-links
- License: MIT
- Install: `opencode-vscode-links@latest`
- Git install: `github:kiakimov/opencode-vscode-links#main`
- Tested host: OpenCode Desktop 2.4.5; experimental public GUI SDK.

## Short description

Open client-local repository and source-file links from OpenCode Desktop in Visual Studio Code.
Optionally keep files in OpenCode's built-in viewer while repository links open in VS Code.

## Requirements and scope

VS Code must handle `vscode://` on the client. Links use absolute client-local paths.
Files support line and column fragments. No server-side editor launch, shell commands,
terminal sessions, LLM calls or other plugins. Standalone Web and TUI extensions are not included.

## Submission status

This is preparation only. No forms, pull requests or catalog submissions have been sent.
The [community marketplace](https://opencode.cafe) has a submission page; its requirements
must be rechecked when submission is authorized. No V2-specific catalog contract was found
in the current OpenCode plugin documentation.

The npm keyword `opencode-plugin` is deliberately omitted because some community catalogs
automatically discover it. Public GitHub/npm publication still permits general search engines
and crawlers to discover the project; it cannot guarantee exclusion from all third-party indexes.
