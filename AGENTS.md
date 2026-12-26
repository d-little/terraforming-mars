# AGENTS.md

Guidance for any AI agent or assistant working on this repository.

## What this is

A fork of [terraforming-mars/terraforming-mars](https://github.com/terraforming-mars/terraforming-mars) that is rebalancing the core cards. The work happens in the `rebal` branch.

`CLAUDE.md` describes the architecture and commands, and `STYLE.md` has the code style. Both come from upstream and apply here too. This file covers only what differs in the fork.

## Branches

- `main` is an unchanged copy of upstream's `main`. It is only ever updated by syncing with upstream. Never commit to it.
- `rebal` holds all of this fork's work. Commit there, or on a short-lived branch that starts from `rebal` and merges back into it.
- Merge `main` into `rebal` regularly, every week or two, so that conflicts stay small. Merge, don't rebase, and don't force-push `rebal`.
- Run lint and both test suites after each merge from `main`.

To update from upstream, sync `main` with "Sync fork" on GitHub, then:

```bash
git fetch origin
git switch rebal
git merge origin/main
```

## Documentation

Features that differ from upstream are documented in `docs/`. Update the page in the same commit as the code.

- [Incremental saves](docs/incremental-saves.md): how games are stored in the database.
- [Card versions](docs/card-versions.md): how to rebalance a card, and the rules for doing it safely.
- [Card statistics](docs/card-statistics.md): what is recorded about each card, and what the numbers mean.
- [Extra game options](docs/game-options.md): variants you can choose when creating a game.

## Pull requests

Open pull requests against `rebal` in this fork. GitHub suggests the upstream repository by default, so check the target. Don't open pull requests or issues on upstream: it [closes pull requests opened by AI agents](https://github.com/terraforming-mars/terraforming-mars/blob/main/CONTRIBUTING.md).
