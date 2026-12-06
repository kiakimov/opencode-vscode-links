# Releases

Source: [kiakimov/opencode-vscode-links](https://github.com/kiakimov/opencode-vscode-links).
Package: [opencode-vscode-links](https://www.npmjs.com/package/opencode-vscode-links).

## Release contract

- `package.json` and both root version entries in `package-lock.json` must agree.
- Stable version `1.0.0` uses the Git tag `v1.0.0`.
- Commit `dist/gui-experimental.cjs` with the source so Git installs need no build.
- npm ships only the bundle, metadata, README and license.
- The GitHub Release attaches the exact tarball published to npm.
- npm `latest` and Git `#main` track updates; Git `#v1.0.0` pins a release.

## Publishing

For the first publication, use the authenticated npm maintainer account to publish the
reviewed tarball from a clean, committed release checkout:

```sh
npm ci --ignore-scripts
npm run typecheck -- --noUnusedLocals --noUnusedParameters
npm test
git diff --exit-code -- dist/gui-experimental.cjs
npm pack --ignore-scripts
npm publish ./opencode-vscode-links-1.0.0.tgz --access public --tag latest
```

The [Publish workflow](https://github.com/kiakimov/opencode-vscode-links/blob/main/.github/workflows/publish.yml)
runs when a stable GitHub Release is published. Configure an npm Trusted Publisher for:

- GitHub account: `kiakimov`
- Repository: `opencode-vscode-links`
- Workflow filename: `publish.yml`
- Permission: allow direct `npm publish`

Trusted Publisher configuration is an npm account setting, not created by the workflow.
No long-lived npm token belongs in GitHub or the repository. Configure it when a release is
ready and validate it within npm's current activation window.

For subsequent releases, update the version and lockfile, run the checks above, obtain
independent review, commit the source and rebuilt bundle, then push the matching version tag.
Publish a non-prerelease GitHub Release for that tag. The workflow checks the version,
rebuilds and tests, rejects bundle drift, packs and publishes it as npm `latest`, and attaches
the same archive to the release. A manual workflow dispatch against the same tag supports recovery.

If that npm version already exists, the workflow downloads its archive, compares unpacked
contents with the locally built package, and attaches the downloaded archive only when the
contents match. This avoids depending on platform-specific gzip bytes while attaching exactly
what npm serves. It never silently overwrites a different release. Do not move published tags
or attempt to reuse an npm version.

Catalog submission is separate and is not part of this workflow. See
[the draft](https://github.com/kiakimov/opencode-vscode-links/blob/main/CATALOG.md).
