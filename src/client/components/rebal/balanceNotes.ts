import {CardName} from '@/common/cards/CardName';
import {BalanceVersion} from '@/common/cards/CardVersion';

/**
 * How much being offered the card in the opening hand changed the share of opponents a player beat, in percentage points,
 * after allowing for player ratings. Zero is an average card.
 */
export type Effect = {players: string, points: number, margin?: number};

export type BalanceNote = {
  card: CardName,
  version: BalanceVersion,
  /** Describes a change to the text of the card, which is too long for the table. */
  textChange?: string,
  reason: string,
  effects: ReadonlyArray<Effect>,
  /** How often players kept the card when it was in their opening hand, in percent, by number of players. */
  kept?: Readonly<Record<number, number>>,
};

/** Whether a change makes a card better or worse. */
export type Direction = 'buff' | 'nerf';

export type BalanceGroup = {title: string, direction: Direction, description: string, notes: ReadonlyArray<BalanceNote>};

// The margins are for 95% confidence. They were estimated for each player count, not for each card.
const twoPlayers = (points: number): Effect => ({players: '2 players', points});
const threePlayers = (points: number): Effect => ({players: '3 players', points, margin: 1});
const fourPlayers = (points: number): Effect => ({players: '4 players', points, margin: 2.5});
const threeOrFour = (points: number): Effect => ({players: '3 or 4 players', points});

/** Why each card changed. What changed comes from the cards themselves. */
export const BALANCE_GROUPS: ReadonlyArray<BalanceGroup> = [
  {
    title: 'Too strong',
    direction: 'nerf',
    description: 'These cost more in every game.',
    notes: [
      {
        card: CardName.EARTH_CATAPULT,
        version: '2652',
        reason: 'The strongest core card measured, and almost everyone who is dealt it keeps it. Its discount is untouched, so it will probably still be a strong card.',
        effects: [twoPlayers(9.9), threeOrFour(9.3)],
        kept: {2: 99, 3: 97},
      },
      {
        card: CardName.RESEARCH_OUTPOST,
        version: '2652',
        reason: 'A discount, a city and a science tag in one card. Only the cost changes, so it still does all three.',
        effects: [twoPlayers(6.7), threeOrFour(7.0)],
        kept: {2: 100, 3: 99},
      },
      {
        card: CardName.ADVANCED_ALLOYS,
        version: '2652',
        reason: 'It costs more but keeps its science tag, so it still helps to play other science cards.',
        effects: [twoPlayers(6.6), threeOrFour(5.4)],
        kept: {2: 98, 3: 95},
      },
      {
        card: CardName.MINING_RIGHTS,
        version: '2652',
        reason: 'Equally strong with any number of players. Only the cost changes, so it still gives a tile, the bonus under it and production.',
        effects: [twoPlayers(4.3), threeOrFour(4.4)],
      },
      {
        card: CardName.MINING_AREA,
        version: '2652',
        reason: 'About as strong as Mining Rights. It stays cheaper, because its tile has to go next to one of yours.',
        effects: [twoPlayers(4.1), threeOrFour(4.3)],
      },
      {
        card: CardName.NUCLEAR_ZONE,
        version: '2652',
        reason: 'Two temperature steps and a tile are worth more than the 2 VP it takes away. It keeps both, and costs more.',
        effects: [twoPlayers(4.4), threeOrFour(3.7)],
      },
      {
        card: CardName.NATURAL_PRESERVE,
        version: '2652',
        reason: 'It gives a tile, production, a point and a science tag for a low cost. It keeps all four.',
        effects: [twoPlayers(3.4), threeOrFour(3.7)],
      },
      {
        card: CardName.GIANT_ICE_ASTEROID,
        version: '2652',
        reason: 'Equally strong with any number of players. The increase is small next to its cost, so this is a careful first step.',
        effects: [twoPlayers(3.3), threeOrFour(3.3)],
      },
      {
        card: CardName.SPACE_ELEVATOR,
        version: '2652',
        reason: 'It combines production, points and an action that turns steel into M€. Only the cost changes.',
        effects: [twoPlayers(4.2), threeOrFour(3.1)],
      },
      {
        card: CardName.MASS_CONVERTER,
        version: '2652',
        reason: 'Six steps of energy production for a low cost. It still needs 5 science tags, which is what holds it back.',
        effects: [twoPlayers(3.4), threeOrFour(2.9)],
      },
      {
        card: CardName.EARTH_OFFICE,
        version: '2652',
        reason: 'Its discount pays back its cost with the first Earth tag. Now it takes one tag to break even.',
        effects: [twoPlayers(2.8), threeOrFour(3.8)],
        kept: {2: 97, 3: 88},
      },
      {
        card: CardName.ELECTRO_CATAPULT,
        version: '2652',
        reason: 'Its action gives 7 M€ for one plant or steel, every generation. The action stays, and the card takes longer to pay back.',
        effects: [twoPlayers(3.3), threeOrFour(2.8)],
      },
      {
        card: CardName.MEDIA_GROUP,
        version: '2652',
        reason: 'It used to pay for itself after two events. Now it takes three.',
        effects: [twoPlayers(3.9), threeOrFour(2.7)],
      },
      {
        card: CardName.OLYMPUS_CONFERENCE,
        version: '2652',
        reason: 'Strong with 2 players and less so with more, so the increase is the smallest possible.',
        effects: [twoPlayers(3.4), threeOrFour(2.2)],
      },
      {
        card: CardName.PSYCHROPHILES,
        version: '2652',
        reason: 'It is above average with any number of players. It is so cheap that 1 M€ is already a clear change.',
        effects: [twoPlayers(3.0), threeOrFour(1.9)],
      },
    ],
  },
  {
    title: 'Too weak',
    direction: 'buff',
    description: 'These are cheaper or easier to play in every game.',
    notes: [
      {
        card: CardName.IMMIGRANT_CITY,
        version: '2652',
        reason: 'A trap: most players keep it, and then do worse than average. A lower cost makes up for some of the production it takes away.',
        effects: [twoPlayers(-3.7), threeOrFour(-3.2)],
        kept: {2: 75, 3: 89},
      },
      {
        card: CardName.UNDERGROUND_CITY,
        version: '2652',
        textChange: 'Lose 1 energy production, not 2',
        reason: 'Needing 2 energy production can make it slow to play. Now it needs only 1. The change is based on games with 3 or 4 players, and applies to every game.',
        effects: [threeOrFour(-2.2)],
      },
      {
        card: CardName.LAVA_TUBE_SETTLEMENT,
        version: '2652',
        reason: 'Most players keep it, and then do worse than average. It can only go on a volcanic area, and it takes energy production.',
        effects: [twoPlayers(-1.8), threeOrFour(-1.7)],
      },
      {
        card: CardName.PHOBOS_SPACE_HAVEN,
        version: '2652',
        reason: 'An expensive card that does worse than average with any number of players.',
        effects: [twoPlayers(-2.1), threeOrFour(-1.7)],
      },
      {
        card: CardName.SF_MEMORIAL,
        version: '2652',
        reason: 'A point and a card were not worth 7 M€ with any number of players.',
        effects: [twoPlayers(-1.6), threeOrFour(-1.5)],
      },
      {
        card: CardName.COLONIZER_TRAINING_CAMP,
        version: '2652',
        reason: 'A little below average with any number of players, so the decrease is the smallest possible.',
        effects: [twoPlayers(-1.5), threeOrFour(-1.2)],
      },
    ],
  },
  {
    title: 'Too weak with 3 or 4 players',
    direction: 'buff',
    description: 'These are cheaper or better, except in 2-player games, where the original is already good enough.',
    notes: [
      {
        card: CardName.BUSINESS_NETWORK,
        version: '2652',
        reason: 'It is close to average with 2 players, and below average with 3 or 4.',
        effects: [twoPlayers(0.8), threePlayers(-1.3), fourPlayers(-3.3)],
      },
      {
        card: CardName.INVENTORS_GUILD,
        version: '2652',
        reason: 'Its action is the same as that of Business Network, and it follows the same pattern: good with 2 players, below average with more.',
        effects: [twoPlayers(2.1), threePlayers(-1.5), fourPlayers(-1.4)],
      },
      {
        card: CardName.HACKERS,
        version: '2652',
        reason: 'It takes production from one opponent, which helps less when there are several. It no longer costs a point as well.',
        effects: [twoPlayers(1.8), threePlayers(-0.7), fourPlayers(-2.3)],
        kept: {2: 56, 3: 18},
      },
      {
        card: CardName.SABOTAGE,
        version: '2652',
        textChange: 'You also gain 2 M€',
        reason: 'It takes resources from one opponent, which also helps every other player. Now you gain something yourself.',
        effects: [twoPlayers(0.8), threePlayers(-1.8), fourPlayers(-1.2)],
        kept: {2: 86, 3: 25},
      },
    ],
  },
  {
    title: 'Too strong with 2 players',
    direction: 'nerf',
    description: 'These cost more in 2-player games only. Other games use the original.',
    notes: [
      {
        card: CardName.AI_CENTRAL,
        version: '2652',
        reason: 'One of the strongest cards with 2 players. It is above average with 3 as well, but not with 4, so for now it changes only where the problem is clear.',
        effects: [twoPlayers(8.0), threePlayers(3.4), fourPlayers(-1.1)],
        kept: {2: 96, 3: 87},
      },
      {
        card: CardName.DEVELOPMENT_CENTER,
        version: '2652',
        reason: 'Another card that draws cards every generation, which is worth most with 2 players.',
        effects: [twoPlayers(4.2), threePlayers(1.8), fourPlayers(-0.8)],
      },
      {
        card: CardName.MARS_UNIVERSITY,
        version: '2652',
        reason: 'Good with 2 players, and close to average with more. The increase is smaller because the card is less far off.',
        effects: [twoPlayers(3.1), threePlayers(0.7), fourPlayers(-0.3)],
        kept: {2: 96, 3: 88},
      },
      {
        card: CardName.RESTRICTED_AREA,
        version: '2652',
        reason: 'One of the strongest cards with 2 players. Like the other cards that draw cards every generation, it is worth less with more players.',
        effects: [twoPlayers(6.8), threePlayers(1.9), fourPlayers(-0.1)],
        kept: {2: 98, 3: 94},
      },
      {
        card: CardName.ASTEROID_MINING_CONSORTIUM,
        version: '2652',
        reason: 'It takes titanium production from one opponent, which matters most when there is only one. With more players it is closer to average.',
        effects: [twoPlayers(3.9), threeOrFour(1.9)],
      },
    ],
  },
  {
    title: 'Too weak with 2 players',
    direction: 'buff',
    description: 'These are cheaper in 2-player games only. Other games use the original.',
    notes: [
      {
        card: CardName.PETS,
        version: '2652',
        reason: 'It gains an animal for every new city, and there are usually fewer cities with 2 players.',
        effects: [twoPlayers(-2.1), threePlayers(0.1), fourPlayers(2.5)],
      },
      {
        card: CardName.PROTECTED_HABITATS,
        version: '2652',
        reason: 'Almost everyone who is dealt it keeps it, and then does worse than average with 2 players. With more it is about average.',
        effects: [twoPlayers(-1.9), threeOrFour(-0.1)],
        kept: {2: 94, 3: 89},
      },
      {
        card: CardName.ROVER_CONSTRUCTION,
        version: '2652',
        reason: 'It pays for every new city, and there are usually fewer cities with 2 players. With more players it is above average.',
        effects: [twoPlayers(-1.8), threePlayers(1.3), fourPlayers(4.0)],
      },
      {
        card: CardName.SEARCH_FOR_LIFE,
        version: '2652',
        reason: 'Its points depend on luck, and looking for them costs 1 M€ a try. The result with 3 or 4 players points the same way, but is too uncertain to act on.',
        effects: [twoPlayers(-1.6), threeOrFour(-0.9)],
      },
      {
        card: CardName.URBANIZED_AREA,
        version: '2652',
        reason: 'It needs a space next to 2 cities, which is harder to find with 2 players. The results with 3 and 4 players disagree, so those games use the original.',
        effects: [twoPlayers(-1.5), threePlayers(0.6), fourPlayers(-1.7)],
      },
    ],
  },
];

/** The games that the effects were measured in. */
export const SAMPLES: ReadonlyArray<{players: number, games: number, margin?: number}> = [
  {players: 2, games: 245_652},
  {players: 3, games: 29_099, margin: 1},
  {players: 4, games: 3_055, margin: 2.5},
];
