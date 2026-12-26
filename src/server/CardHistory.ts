import {CardName} from '@/common/cards/CardName';
import {PlayerId} from '@/common/Types';

/**
 * What happened to a card a player was offered or held.
 *
 * - `drafted`, `passed`: picked, or handed on, in one draft round.
 * - `bought`, `skipped`: offered for M€, and taken or not.
 * - `drawn`, `declined`: offered for free, and taken or not. Includes the opening corporations, preludes and CEOs.
 * - `played`, `replayed`: `replayed` is any play after the player's first, and any play that copies a card.
 * - `returned`: moved from the player's played cards back to their hand.
 * - `sold`, `discarded`: left the hand without being played. `sold` is for the Sell Patents standard project.
 */
export type CardEventType =
  'drafted' | 'passed' |
  'bought' | 'skipped' |
  'drawn' | 'declined' |
  'played' | 'replayed' |
  'returned' |
  'sold' | 'discarded';

/** One thing that happened to one or more of a player's cards at the same moment. */
export type CardEvent = {
  player: PlayerId;
  generation: number;
  type: CardEventType;
  cards: ReadonlyArray<CardName>;
};
