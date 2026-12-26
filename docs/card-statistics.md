# Card statistics

The server records what happens to every card that a player is offered or holds, so that card balance can be judged from real games. Upstream does not keep this information.

## Card history

Each game has a `cardHistory`: a list of events, oldest first. An event names the player, the generation, what happened, and the cards it happened to.

| Event | Meaning |
| --- | --- |
| `drafted`, `passed` | Picked, or handed on, in one draft round |
| `bought`, `skipped` | Offered for M€, and taken or not |
| `drawn`, `declined` | Offered for free, and taken or not |
| `played` | The player's first play of the card |
| `replayed` | Any later play by that player, or a play that copies a card, such as with Double Down or Playwrights |
| `returned` | Moved from the played cards back to the hand, such as with Astra Mechanica |
| `sold` | Sold with the Sell Patents standard project |
| `discarded` | Discarded from the hand for any other reason, or a prelude that fizzled |

The opening corporations, preludes and CEOs count as `drawn` or `declined`. So do those offered later by other cards, such as Merger and Valley Trust, except that Board of Directors charges M€, so its preludes count as `bought` or `skipped`. The opening project cards count as `bought` or `skipped`, in generation 1.

The types are in `src/server/CardHistory.ts`. Events are added with `game.recordCards()`.

## Statistics table

When a game ends, the server copies its card history into the `game_statistics` table, with one row for each game. The table is separate from the saves, so compressing or purging saves does not affect it.

| Column | Contents |
| --- | --- |
| `game_id` | The game |
| `completed_time` | When the row was written |
| `statistics` | JSON with the game options, the number of generations, the card history, and each player's corporations, score, final M€, place and cards left in hand |

Storing the full history, rather than totals, means a new kind of total can also be worked out for old games. Player names are not stored, only player ids.

Games that started before card history existed are not in the table. `LocalFilesystem` writes one file for each game in `db/files/statistics`. The type is in `src/server/GameStatistics.ts`.

## Export

`/api/card-statistics?serverId=<server id>` downloads the statistics of every finished game as a CSV file that opens in a spreadsheet. The admin page links to it. Like the other admin pages, it needs the server id, which the server prints when it starts.

There is one row for each card that a player was offered or held in a game. Each row has:

- **The game:** id, completion time, number of players and generations, board, expansions, draft settings, the release of [rebalanced cards](card-versions.md), and whether cards were adjusted for the player count.
- **The player:** id, corporations, score, place, and the score minus the average score of the game's players.
- **The card:** name, version, type, the number of events of each kind, whether it was left in hand, and the generation it was first bought and first played.

The version is `original`, or the release that changed the card, such as `2652`, or `2652-2p` for a version only for 2 players. Corporations of the player keep the version in their name.

Useful totals for each card, best worked out separately for each version and number of players:

| Total | Calculation | What it can show |
| --- | --- | --- |
| Buy rate | `bought` ÷ (`bought` + `skipped`) | A very high or low rate suggests a wrong cost |
| Play rate | `played` ÷ `bought` | A low rate suggests requirements that are hard to meet. Leave out cards that were `drawn` |
| Score difference | Average `score_difference` where `played` is 1 | How players who played the card did. Strong players may simply prefer it, so this is a link and not a cause |

## Statistics page

`/statistics` shows every card's results, and suggests what to rebalance next. It has two kinds of data:

- **Online games** are a snapshot in `src/client/components/statistics/onlineStatistics.json`, with totals for each card and nothing about players or games. To update it, run `npm run make:cards` and then `uv run scripts/refresh_statistics.py`. It downloads about 770 MB from [TFMStats](https://www.tfmstats.com/), and win rates from [terraforming-mars-dataset](https://github.com/RuneDK93/terraforming-mars-dataset). Commit the new file.
- **This server's games** come from the statistics table through `/api/card-totals`, so they are always up to date. Unlike the CSV file, anyone can read these totals, so they never identify a game or player. Only games with 2 to 4 players count, and not those against MarsBot.

The online effect of a card compares the players who were dealt it at the start with everyone else. It is the share of opponents they beat, less the average share for players with the same rating advantage. Games count if they have drafting and Corporate Era and are not friendly games.

The rules for suggestions are the constants at the top of `src/client/components/statistics/suggestions.ts`. A card that is already rebalanced for a number of players is not suggested again for it. The online data only describes original cards, so it can't show whether a rebalanced version works.

## Things to know when reading the numbers

- A draft pick is recorded when every player has picked, because picks can change until then. The last card of a draft is not a choice, so it has no `drafted` event.
- `passed` counts each time a card is handed on, so one card can be passed several times in a draft.
- `skipped` includes cards the player could not afford, and `declined` includes cards the player could not play.
- A card linked to Self-Replicating Robots leaves the hand without an event. If it is never played, it counts as left in hand.
- Places ignore MarsBot, so the player's place in a game against MarsBot is always 1.
- MarsBot's cards are not recorded.

## Rules to keep when changing this code

- **Keep the history inside the saved game.** Undo loads an earlier save, which also removes the undone events. Events written straight to the database would still be counted.
- **Record new ways to gain or lose cards.** Code that changes `cardsInHand` directly, instead of through `keep()` or `discardCardFromHand()`, needs its own `recordCards()` call.
- **Leave `cardHistory` undefined in games that started without it.** Their counts would be incomplete.
