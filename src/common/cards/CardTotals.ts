import {CardName} from './CardName';

/** The player counts that are counted together. A card can have a version for each. */
export const PLAYER_GROUPS = ['2', '3-4'] as const;
export type PlayerGroup = typeof PLAYER_GROUPS[number];

/** What happened to one version of a card in this server's finished games, counting each player in each game once. */
export type CardTotals = {
  /** The name of the original card. */
  card: CardName;
  /** The release that changed the card, such as `2652-2p`, or `original`. */
  version: string;
  players: PlayerGroup;
  /** Players who had the card in their opening hand. */
  dealt: number;
  /** Those of `dealt` who bought or chose it. */
  kept: number;
  /** Players who were offered or held the card at any time. */
  seen: number;
  /** Those of `seen` who played it. */
  played: number;
};

export type CardTotalsModel = {
  games: Record<PlayerGroup, number>;
  cards: ReadonlyArray<CardTotals>;
};
