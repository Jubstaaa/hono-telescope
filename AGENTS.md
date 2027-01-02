# Agent instructions

## Commands

- Start and environment: "Getting started" in the [README](README.md).
- Gate, before every pull request: `bun run verify`.

## Standards

- Conventions live in [Jubstaaa/skills](https://github.com/Jubstaaa/skills): read `rules.md` and the matching skill there. Linters enforce the rest, so nothing is repeated here.

## Documentation

- Code and its documentation change in the same pull request. Search the README, this file and `docs/adr` for every command, path, variable and behaviour the change touches, and correct or delete what no longer holds.
- A decision that is expensive to reverse, or that looks wrong without its reason, gets a record in `docs/adr`.

## Do not touch

- `CHANGELOG.md` and version numbers belong to the release automation.
- `bun.lock` changes only through `bun`.
- Secrets never go into the repository, a log or a pull request.
- Deploys, releases and production data need the explicit approval of the owner.
