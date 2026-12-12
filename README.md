# Ergogen documentation

This repository contains the documentation for [Ergogen](https://github.com/ergogen/ergogen).  
Read the [published documentation](https://docs.ergogen.xyz).

### Contributing

To submit improvements and fixes to the documentation: fork this repository and make your changes in [/docs](./docs).
Preview your changes locally with `yarn start`. GitHub Actions builds the site for each pull request.

### Versions

Each docs folder has an `_engine.json` that names the Ergogen `repository`, `release`, and latest checked `commit`. While `docs/` tracks an unreleased build, `docs/_engine.json` also sets `branch`. The navbar shows `version`, the release number without the leading `v`.

- **Snapshot a finished line.** Run `yarn docusaurus docs:version 4.3` to copy `docs/` to `versioned_docs/version-4.3/`. In the same pull request, point `docs/_engine.json` at the next release and add its `branch`. The snapshot stays at `/`, and `docs/` moves to `/next/` with an unreleased banner.
- **Publish the next release.** Set `repository`, `release`, and `commit` in `docs/_engine.json` to the release tag and remove `branch`. The site shows `docs/` at `/` again, and older snapshots move to `/<line>/`.
- **Patch releases.** Edit `docs/` or `versioned_docs/version-<line>/` in place, then update `release` and `commit` in its `_engine.json`.

Markdown pages can reference their folder's `_engine.json` with `{{engine.<field>}}` tokens, which Docusaurus replaces before parsing: `repository`, `release` (`v4.3.0`), `version` (`4.3.0`), `major` (`4`), `minor` (`4.3`), `nextMajor` (`5.0.0`), `nextMinor` (`4.4.0`), `nextPatch` (`4.3.1`), `commit`, `ref` (`release` on a released folder, `commit` when `branch` is set), and `branch` (when set).

### Deployment

On pushes to `main`, GitHub Actions builds the site for the configured Pages URL, publishes the files to `gh-pages`, and requests a Pages build.

### Local Development

```
$ yarn
$ yarn start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server. It needs Node.js 20 or newer.

`yarn build` builds the site for the root of a domain. To build it for a project site such as `https://<owner>.github.io/ergogen-docs/`, set `BASE_URL=/ergogen-docs/` and `SITE_URL=https://<owner>.github.io`.

This website is built using [Docusaurus 3](https://docusaurus.io/), a modern static website generator.
