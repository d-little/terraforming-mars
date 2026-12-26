# Extra game options

These options are not in upstream. All of them are off by default, and a game without them plays exactly as before.

## Attack cards from generation

Attack cards can't be played before the chosen generation. The default, 1, means no limit. Multiplayer only.

This is the default limit for every attack card. A card with its own generation requirement follows that instead, whether it is earlier or later than the default. In games with rebalanced cards from release `2652.2`, those are Asteroid Mining Consortium (4), Sabotage (5) and Energy Tapping (6). They keep their own limit even when this option is 1. With the original cards, they use the default.

- An attack card is any card that can reduce another player's resources or production. That includes cards that do something else too, such as Asteroid, Birds and Predators.
- The list is the one the Warmonger award uses, plus Law Suit, Cosmic Radiation, Media Frenzy and Subnautic Pirates. See `src/server/cards/AttackCards.ts`. A new card with a `removeAnyPlants` or `decreaseAnyProduction` behavior is included automatically. Other new attack cards must be added to a list.
- Attack cards can still be drafted, bought, sold and discarded.
- Preludes are played in the first generation, so Recession is left out of the deck. It stays in if it is in a custom preludes list.
- The CEO Bjorn can be played, but can't steal until the chosen generation.
- Corporations are not affected: Mons Insurance and The Darkside of The Moon Syndicate work as usual.

## Overbuild colonies

A player without a colony on a full colony tile may still build one there. Needs Colonies.

- The new colony gives no placement bonus. That includes Vital Colony's double bonus and Leavitt's science tag.
- Its owner gets the colony bonus each time someone trades there, like any other owner.
- After a trade the track returns to 3 at most, however many colonies there are.
- Cards that allow a second colony on a tile, such as Research Colony, don't allow one on a full tile. They can still be used to overbuild a tile where the player has no colony.
- The extra colonies count wherever colonies are counted, for example for Ecology Research.

## Show future Global Events

Everyone can open a list of the next 10 global events in the deck, soonest first. Needs Turmoil. This also comes from rebalakefak, which shows the whole deck.

If the deck runs out, the discarded events are shuffled into a new one, and the list only covers the cards still in the deck.
