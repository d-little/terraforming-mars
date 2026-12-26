import {CardName} from '@/common/cards/CardName';
import {baseCardName} from '@/common/cards/CardVersion';
import {Warmonger} from '@/server/awards/terraCimmeria/Warmonger';
import {IGame} from '@/server/IGame';
import {ICard} from './ICard';

/** The rules for the "Attack cards from generation" game option. */
export class AttackCards {
  /** Attack cards that the Warmonger award doesn't count. */
  private static readonly EXTRA_CARDS: ReadonlyArray<CardName> = [
    CardName.COSMIC_RADIATION,
    CardName.LAW_SUIT,
    CardName.MEDIA_FRENZY,
    CardName.SUBNAUTIC_PIRATES,
  ];

  /** Returns true if `card` can reduce another player's resources or production. */
  public static include(card: ICard): boolean {
    return Warmonger.include(card) || AttackCards.EXTRA_CARDS.includes(baseCardName(card.name));
  }

  /**
   * Returns true if the "Attack cards from generation" option stops `card` from being played now.
   *
   * A card with its own generation requirement follows that instead, whether it is earlier or later.
   */
  public static isTooEarly(card: ICard, game: IGame): boolean {
    return !AttackCards.areAllowed(game) &&
      AttackCards.include(card) &&
      !card.requirements.some((requirement) => requirement.generation !== undefined);
  }

  /** Returns true if the game has reached the first generation in which attack cards can be used. */
  public static areAllowed(game: IGame): boolean {
    return game.generation >= (game.gameOptions.attackCardsFromGeneration ?? 1);
  }
}
