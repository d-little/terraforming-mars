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

### 2652.1

Each card uses the same version for every number of players, except AI Central.

| Card | General version |
| --- | --- |
| AI Central | Cost 21 → 23. With 2 players it stays at 26, from `2652`. |
| Kelp Farming | Cost 17 → 19 |
| Arctic Algae | Cost 12 → 14 |
| Research | Cost 11 → 12 |
| Industrial Center | The action costs 6 M€, not 7 |
| Fusion Power | Cost 14 → 12 |
| GHG Factories | Cost 11 → 9 |
| Solar Power | Cost 11 → 9 |
| Soletta | Cost 35 → 31 |
| Underground Detonations | Cost 6 → 2. The action costs 8 M€, not 10, and steel can pay for it. |
| Power Grid | Cost 18 → 15 |
| Energy Saving | Also has a building tag |
| Soil Factory | Cost 9 → 10. Gains 2 plant production, not 1. |
| Inventrix | Cards with a requirement cost 2 M€ less |
| Helion | Starts with 4 heat production and 40 M€, not 3 and 42 |
| PhoboLog | Starts with 8 titanium and 30 M€, not 10 and 23 |
| Early Settlement | Also gains 3 plants |
| Huge Asteroid | Costs 2 M€, not 5 |
| Society Support | Costs 3 M€ instead of 1 M€ production |
| Loan | Gains 32 M€, not 30 |

### 2652.2

Three attack cards can't be played before a certain generation. The generations are from [rebalakefak](https://rebalakefak.herokuapp.com). They are printed as requirements, and replace the "Attack cards from generation" [game option](game-options.md) for these cards.

| Card | General version | 2-player version |
| --- | --- | --- |
| Asteroid Mining Consortium | Requires generation 4 | Requires generation 4, and costs 15 as in `2652` |
| Sabotage | Requires generation 5, and gains 2 M€ as in `2652` | Requires generation 5 |
| Energy Tapping | Requires generation 6 | Same |

### 2652.3

When Ares is on, its own versions of these cards replace the core cards. They now have the same changes. What they give or cost players who build next to them is unchanged.

| Card | General version | 2-player version |
| --- | --- | --- |
| Mining Rights (Ares) | Cost 9 → 12 | Same |
| Mining Area (Ares) | Cost 4 → 6 | Same |
| Natural Preserve (Ares) | Cost 9 → 11 | Same |
| Nuclear Zone (Ares) | Cost 11 → 12 | Same |
| Restricted Area (Ares) | Original | Cost 11 → 15 |
| Industrial Center (Ares) | The action costs 6 M€, not 7 | Same |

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

The `/rebal` page lists every change, when it applies and why. The create game page links to it. The values come from the cards, and the reasons and the play data from a [comment on each card](#explaining-a-change).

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
4. [Explain the change](#explaining-a-change) in a comment on the card's class, for the `/rebal` page.
5. Run `npm run make:cards`, so that the client knows the new version and the explanation.
6. Run `tests/cards/balance/BalanceVersions.spec.ts`, `tests/cards/balance/BalanceNotes.spec.ts` and `tests/client/components/rebal/RebalancedCards.spec.ts`.

A version can change a card's data, such as its cost, tags, requirements, `behavior`, `action` and `cardDiscount`. This also works for corporations and preludes. A card with its own code, such as Sabotage, needs a code change for anything that code decides.

## Explaining a change

Each rebalanced card has an `@rebal` comment directly above its class, such as this one in `src/server/cards/base/Sabotage.ts`:

```ts
/**
 * @rebal 2652.2
 * group: Attacks too early
 * change: With 3 or more players, you also gain 2 M€
 * reason: Losing resources hurts most in the first generations. With 3 or more players it is also a weak card, because
 *   taking resources from one opponent helps every other player. There you now gain something yourself.
 * effects: 2p +0.8, 3p -1.8, 4p -1.2
 * kept: 2p 86%, 3p 25%
 */
export class Sabotage extends Card implements IProjectCard {
```

| Line | Needed | Meaning |
| --- | --- | --- |
| `@rebal` | Yes | The release that made the change. The card must have a version from it. |
| `group` | Yes | The heading on the page: `Too strong`, `Too weak`, `Too weak with 3 or 4 players`, `Too strong with 2 players`, `Too weak with 2 players` or `Attacks too early`. |
| `change` | No | What changed, if it's the text of the card. Changes to cost and points are found automatically. |
| `reason` | Yes | Why the card changed. |
| `effects` | Yes | How the original card did, in percentage points and always with a sign, for `2p`, `3p`, `4p` or `3-4p` (counted together). |
| `kept` | No | How often players kept the original card when it was dealt to them, by number of players. |

To continue a line, indent the next one. A card has one comment, about its newest change, so replace it when the card changes again.

The comment only explains. The new values themselves are in `CardVersions.ts`, and editing the comment never changes a game.

`npm run make:cards`, which is part of `npm run build`, collects the comments in `src/genfiles/rebal.json`. It stops with the name of the file if it can't read one. The code is in `src/server/cards/balance/BalanceNotes.ts`. To add a group, edit `src/common/cards/BalanceNote.ts` and `src/client/components/rebal/balanceNotes.ts`.

## Rules

- **Never edit or delete a published version.** Saved games refer to it by name. Make a new release instead. A test compares every release with its record in `history/`.
- **Compare base names.** Code that looks for a particular card must use `baseCardName()` from `src/common/cards/CardVersion.ts`, or it misses the rebalanced versions. Looking in `tableau` or `playedCards` with `has()` or `get()` already does this. A test fails if a card with versions is still looked up by its exact name.
- **Don't change an original card's values** to rebalance it.
- **Expansions come first.** When an expansion replaces a core card, as Ares and Promo do, the game uses the expansion's card and not the rebalanced core card. So when you change a core card that Ares replaces, decide whether its Ares version (`CardName.*_ARES`) needs the change too.

If the test for the `original` record fails after a merge from upstream, upstream changed a core card. Check the change, delete `history/original.json`, and publish again.
