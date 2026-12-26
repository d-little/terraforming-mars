import {CardName} from './CardName';
import {BalanceVersion} from './CardVersion';

/** The headings on the `/rebal` page. Each note is under one of them. */
export const BALANCE_GROUP_TITLES = [
  'Too strong',
  'Too weak',
  'Too weak with 3 or 4 players',
  'Too strong with 2 players',
  'Too weak with 2 players',
  'Attacks too early',
] as const;

export type BalanceGroupTitle = typeof BALANCE_GROUP_TITLES[number];

/** The numbers of players that an effect can be measured for. `3-4` counts those games together. */
export const EFFECT_PLAYERS = ['2', '3', '4', '3-4'] as const;

export type EffectPlayers = typeof EFFECT_PLAYERS[number];

/**
 * How much being offered the card in the opening hand changed the share of opponents a player beat, in percentage points,
 * after allowing for player ratings. Zero is an average card.
 */
export type MeasuredEffect = {players: EffectPlayers, points: number};

/**
 * The reason for a change to a card, with the play data behind it.
 *
 * It's written as an `@rebal` comment on the card's class. See docs/card-versions.md.
 */
export type BalanceNote = {
  card: CardName,
  version: BalanceVersion,
  group: BalanceGroupTitle,
  /** Describes a change to the text of the card, which is too long for the table. */
  textChange?: string,
  reason: string,
  effects: ReadonlyArray<MeasuredEffect>,
  /** How often players kept the card when it was in their opening hand, in percent, by number of players. */
  kept?: Readonly<Record<number, number>>,
};
