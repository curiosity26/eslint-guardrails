# Changesets

Each package in this repo has its own version and is published on its own. A changeset records which packages a change affects and how (patch, minor, or major).

- Add one with `npm run changeset` in any pull request that changes a package's behavior.
- `npm run version-packages` turns the pending changesets into version bumps and changelog entries, for the affected packages only.
- `npm run release` publishes every package whose version isn't on npm yet.
