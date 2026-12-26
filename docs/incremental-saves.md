# Incremental saves

The server saves a game after almost every action. Upstream stores each save as a complete copy of the game, so one long game can take tens of megabytes. This fork stores most saves as the difference from an earlier one.

It applies to SQLite and PostgreSQL, and is on by default. `LocalFilesystem` still writes plain JSON files, for debugging.

## How it works

- The first save of each generation is a **full save**: the game's JSON, compressed with [Zstandard](https://www.rfc-editor.org/rfc/rfc8878) (zstd).
- Every later save in that generation is a **delta**: the same JSON, compressed with the full save's JSON as the zstd dictionary. Only what changed takes up space. The zstd command line tool offers the same technique as `--patch-from`.
- A delta depends on one full save and never on another delta. Reading any save takes at most two rows.
- A game loaded from the database, including after an undo or a restart, starts with a full save.
- Each save carries a zstd checksum, so reading it with the wrong base fails instead of returning a wrong game.

The code is in `src/server/database/IncrementalSaves.ts`. `SQLite.ts` and `PostgreSQL.ts` store the result.

## Storage

Two columns are added to the `games` table. The server adds them at startup if they are missing.

| Column | Contents |
| --- | --- |
| `game_packed` | The compressed save |
| `base_save_id` | The `save_id` of the full save this delta needs, or null for a full save |

Each row uses exactly one of `game`, `game_compressed` (PostgreSQL only) and `game_packed`. All of them can be read, whatever the settings are, so existing games continue without a conversion.

On PostgreSQL, an incremental save contains the log and the game options. They are not split into the `game` table as they are for other saves.

## Rules to keep when changing this code

- **Never delete a full save that a remaining delta needs.** Trimming and `compressCompletedGame` keep them, so a completed game can have three rows left instead of two.
- **Use a full save as a base only once it is stored.** Otherwise a failed write would leave deltas that can't be read.
- **Take the save id and the JSON before the first `await`.** The game can change, or be saved again, while a write is in progress.
- **Give each save its own id, without gaps.** Undo works out how many rows to delete from the save ids.
- **Finish pending writes before an undo deletes rows.** `PostgreSQL.ts` queues the saves of each game for this reason. SQLite writes are synchronous.

## Settings

| Variable | Default | Effect |
| --- | --- | --- |
| `DB_INCREMENTAL_SAVES` | `true` | When false, new saves are written in upstream's format |
| `DB_COMPRESS_ON_WRITE` | `false` | PostgreSQL only. Has no effect while incremental saves are on |

SQLite database files also use [write-ahead logging](https://www.sqlite.org/wal.html) with `synchronous = NORMAL`, whether or not incremental saves are on. Two things follow from that:

- A power cut can lose the last few saves, but does not corrupt the database. A crash of the server alone loses nothing that was saved.
- Recent saves can be in `game.db-wal` rather than `game.db`. Back up with [SQLite's backup command](https://www.sqlite.org/backup.html), not by copying `game.db` while the server runs.

## Going back to upstream

Upstream can't read `game_packed`. Setting `DB_INCREMENTAL_SAVES=false` changes only new saves, and there is no tool to convert old ones. Back up the database before first running this version if you may need to return.

## Measurements

Each game was played for 13 generations by a script choosing random moves, with undo, drafting, Corporate Era, Prelude, Venus and Colonies on. The same saves were then written to a SQLite file on Windows with Node 26.15.1.

| Players | Saves | Upstream file | Incremental file | Upstream median save | Incremental median save |
| --- | --- | --- | --- | --- | --- |
| 2 | 414 | 20.4 MB | 0.34 MB | 2.3 ms | 0.5 ms |
| 3 | 618 | 36.8 MB | 0.51 MB | 3.0 ms | 0.7 ms |
| 4 | 850 | 65.1 MB | 0.73 MB | 2.9 ms | 0.8 ms |

The smaller file comes from the deltas. The faster save comes from write-ahead logging: with full saves and write-ahead logging the median was 0.2 to 0.3 ms, because no time goes into compression. Reading a save took about 0.1 ms longer with incremental saves in the three- and four-player games, and no longer in the two-player game.

## Tests

```bash
npx mocha --import=tsx --require tests/testing/setup.ts "tests/database/*.spec.ts"
npm run test:postgresql   # needs a database, see tests/integration/PostgreSQL.md
```

Node still marks its zstd functions as experimental, so run both before moving to a new major version of Node.
