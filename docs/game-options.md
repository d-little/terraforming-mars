# Extra game options

These options are not in upstream. They are together under Rebal Options on the create-game page, along with [rebalanced cards](card-versions.md). The options below are off by default, except the first. A game without them plays exactly as before. The (i) next to each option explains it.

## Attack cards from generation

Attack cards can't be played before the chosen generation. The form starts with 3, the recommended value, which protects the first two generations. 1 means no limit. Multiplayer only.

The recommendation is a judgment, not based on play data. Later values hold back more cards that are mostly played for other reasons, such as Asteroid.

This is the default limit for every attack card. A card with its own generation requirement follows that instead, whether it is earlier or later than the default. In games with rebalanced cards from release `2652.2`, those are Asteroid Mining Consortium (4), Sabotage (5) and Energy Tapping (6). They keep their own limit even when this option is 1. With the original cards, they use the default.

- An attack card is any card that can reduce another player's resources or production. That includes cards that do something else too, such as Asteroid, Birds and Predators.
- The list is the one the Warmonger award uses, plus Law Suit, Cosmic Radiation, Media Frenzy and Subnautic Pirates. See `src/server/cards/AttackCards.ts`. A new card with a `removeAnyPlants` or `decreaseAnyProduction` behavior is included automatically. Other new attack cards must be added to a list.
- Attack cards can still be drafted, bought, sold and discarded.
- Preludes are played in the first generation, so Recession is left out of the deck. It stays in if it is in a custom preludes list.
- The CEO Bjorn can be played, but can't steal until the chosen generation.
- Corporations are not affected: Mons Insurance and The Darkside of The Moon Syndicate work as usual.

## Spread attacks

Attackers don't choose a target. The loss is shared among their opponents. Multiplayer only.

- Opponents lose 1 each in turn, clockwise, until the whole loss is shared out. Anyone who has nothing left to lose, or is protected, is passed over.
- The first to lose is the next player clockwise from the attacker in generation 1, the one after that in generation 2, and so on. Without this, a loss of 1 would always hit the same neighbor.
- Attacks that say "up to", and those that can be declined, can still be declined. The option shows who loses how much. Where a card offers a choice of resource, the attacker still makes it.
- For production, the attacker loses only what the opponents can't.
- For resources on cards, such as with Predators, the attacker chooses which of a player's cards loses them. The attacker's own cards are only used when no opponent has any to lose.
- Attacks limited to some players, such as Flooding, Comet for Venus and Subnautic Pirates, are shared among those players.
- Attacks that can only hit one player, such as Corporate Blackmail, Sting Operation and Media Frenzy, hit the next player in turn who qualifies. So does the colony that makes a player discard a card.
- Each player can block their own share, in games with Underworld. A player with Botanical Experience loses half of their share of plants.
- Mons Insurance pays every player who loses something, so one attack can cost its owner several payments.
- Law Suit still names its target, because it answers an attack by that player. Cards that already affect every player are unchanged.

The rules are in `src/server/deferredActions/SpreadAttack.ts`. New attack cards that use `RemoveAnyPlants`, `DecreaseAnyProduction`, `StealResources` or `RemoveResourcesFromCard` follow them automatically.

## Overbuild colonies

A player without a colony on a full colony tile may still build one there. Needs Colonies.

- The new colony gives no placement bonus. That includes Vital Colony's double bonus and Leavitt's science tag.
- Its owner gets the colony bonus each time someone trades there, like any other owner.
- After a trade the track returns to 3 at most, however many colonies there are.
- Cards that allow a second colony on a tile, such as Research Colony, don't allow one on a full tile. They can still be used to overbuild a tile where the player has no colony.
- The extra colonies count wherever colonies are counted, for example for Ecology Research.

## Maximum 1 colony per turn

A player can build at most one colony in each of their turns, across both actions. Multiplayer only, and needs Colonies.

- It covers every way to build one: the standard project, cards, corporations' first actions, CEOs and board bonuses. Until the player's next turn, cards that build a colony can't be played, and spaces that give one can't be chosen.
- A single card that builds two colonies still builds both.
- Colonies from preludes don't count, because preludes are played before the first turn.
- Once everyone else has passed, the last player can build one with each action. They could end their turn after each action and start another straight away.
- Trading is not limited. MarsBot is not affected.

## One-way initial draft

All 10 starting project cards are drafted in one pass, instead of two sets of 5 passed in opposite directions. Needs the Initial Draft variant, which the form turns on with it. Preludes and CEOs are drafted as before.

## Show future Global Events

Everyone can open a list of the next 10 global events in the deck, soonest first. Needs Turmoil. This also comes from rebalakefak, which shows the whole deck.

If the deck runs out, the discarded events are shuffled into a new one, and the list only covers the cards still in the deck.
