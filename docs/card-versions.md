# Card versions

A rebalanced card sits beside the original instead of replacing it. Each game chooses whether to use rebalanced cards, and keeps the cards it started with until it ends.

## Releases

### 2652

| Card | General version | 2-player version |
| --- | --- | --- |
| Earth Catapult | Cost 23 → 28, 2 VP → 1 VP | Same |
| Research Outpost | Cost 18 → 22 | Same |
| Advanced Alloys | Cost 9 → 12 | Same |
| Immigrant City | Cost 13 → 10 | Same |
| Underground City | Decreases energy production 1 step, not 2 | Same |
| Business Network | Cost 4 → 1 | Original |
| Inventors' Guild | Cost 9 → 7 | Original |
| AI Central | Original | Cost 21 → 26 |
| Development Center | Original | Cost 11 → 14 |
| Mars University | Original | Cost 8 → 10 |
| Restricted Area | Original | Cost 11 → 15 |
| Mining Rights | Cost 9 → 12 | Same |
| Mining Area | Cost 4 → 6 | Same |
| Asteroid Mining Consortium | Original | Cost 13 → 15 |
| Nuclear Zone | Cost 10 → 12 | Same |
| Natural Preserve | Cost 9 → 11 | Same |
| Giant Ice Asteroid | Cost 36 → 38 | Same |
| Space Elevator | Cost 27 → 29 | Same |
| Mass Converter | Cost 8 → 10 | Same |
| Earth Office | Cost 1 → 3 | Same |
| Electro Catapult | Cost 17 → 19 | Same |
| Media Group | Cost 6 → 8 | Same |
| Olympus Conference | Cost 10 → 11 | Same |
| Psychrophiles | Cost 2 → 3 | Same |
| Pets | Original | Cost 10 → 8 |
| Protected Habitats | Original | Cost 5 → 3 |
| Rover Construction | Original | Cost 8 → 6 |
| Lava Tube Settlement | Cost 15 → 13 | Same |
| Phobos Space Haven | Cost 25 → 23 | Same |
| Search For Life | Original | Cost 3 → 1 |
| SF Memorial | Cost 7 → 5 | Same |
| Colonizer Training Camp | Cost 8 → 7 | Same |
| Urbanized Area | Original | Cost 10 → 8 |
| Hackers | -1 VP → 0 VP | Original |
| Sabotage | You also gain 2 M€ | Original |

## Names

A release is named after its ISO year and week. A changed card's stored name adds the release that changed it.

| Stored name | Meaning |
| --- | --- |
| `Algae` | The original card |
| `Algae:2652` | Algae as changed in the release of 2026, week 52 |
| `Algae:2652.1` | Changed again in a second release that week |
| `Algae:2652-2p` | A version from release `2652` that is used only in 2-player games |

Players see only "Algae", with a ∆ mark that shows what changed.

The cards page, `/cards`, shows every version beside the original, with a label saying which it is. A version that puts the original values back isn't shown. Its "All cards" button switches to "Rebalanced only", which leaves only cards with more than one version. A search or filter that matches one version then shows them all. The choice is kept in the page's link.

The `/rebal` page lists every change, when it applies and why. The create game page links to it. The values come from the cards. The reasons and the play data are in `src/client/components/rebal/balanceNotes.ts`.

## Options for a new game

| Rebalanced cards | Adjust for player count | Cards used |
| --- | --- | --- |
| Off | Not available | Originals |
| On | Off | The general version of each changed card |
| On | On | The version for that number of players where there is one, otherwise the general version |

A game stores its release as `balanceVersion`, and its player count as `balancePlayers` when the second option is on. It uses the newest change to each card up to its release. Both options are on by default.

A predefined game uses the cards of the game it copies, whatever is selected.

## Changing a card

1. Add the release to `src/common/cards/BalanceVersions.ts`.
2. Add the card's changes under that release in `src/server/cards/balance/CardVersions.ts`. List every difference from the original card, not from the previous release. If the printed text or icons should change, include them in `metadata`.
3. Run `npx tsx src/server/tools/publish_balance.ts`, and commit the file it writes in `src/server/cards/balance/history/`.
4. Run `npm run make:cards`, so that the client knows the new version.
5. Explain the change in `src/client/components/rebal/balanceNotes.ts`, for the `/rebal` page.
6. Run `tests/cards/balance/BalanceVersions.spec.ts` and `tests/client/components/rebal/RebalancedCards.spec.ts`.

A version can change a card's data, such as its cost, tags, requirements and `behavior`. A card with its own code, such as Sabotage, needs a code change for anything that code decides.

## Rules

- **Never edit or delete a published version.** Saved games refer to it by name. Make a new release instead. A test compares every release with its record in `history/`.
- **Compare base names.** Code that looks for a particular card must use `baseCardName()` from `src/common/cards/CardVersion.ts`, or it misses the rebalanced versions. Looking in `tableau` or `playedCards` with `has()` or `get()` already does this. A test fails if a card with versions is still looked up by its exact name.
- **Don't change an original card's values** to rebalance it.
- **Expansions come first.** When an expansion replaces a core card, as Ares and Promo do, the game uses the expansion's card and not the rebalanced core card.

If the test for the `original` record fails after a merge from upstream, upstream changed a core card. Check the change, delete `history/original.json`, and publish again.
