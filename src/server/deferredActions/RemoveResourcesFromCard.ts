import {IPlayer} from '../IPlayer';
import {CardResource} from '../../common/CardResource';
import {OrOptions} from '../inputs/OrOptions';
import {SelectCard} from '../inputs/SelectCard';
import {SelectOption} from '../inputs/SelectOption';
import {ICard} from '../cards/ICard';
import {DeferredAction} from './DeferredAction';
import {Priority} from './Priority';
import {Message} from '../../common/logs/Message';
import {message} from '../logs/MessageBuilder';
import {PlayerInput} from '../PlayerInput';
import {sum} from '../../common/utils/utils';
import {CardName} from '../../common/cards/CardName';
import {SpreadAttack} from '@/server/deferredActions/SpreadAttack';

/** What one opponent loses, and the cards it can come from. */
type Share = {target: IPlayer, count: number, cards: ReadonlyArray<ICard>};

export type Source = 'self' | 'opponents' | 'all';
export type Response = {card: ICard, owner: IPlayer, proceed: boolean} | {card: undefined, owner: undefined, proceed: boolean};
export class RemoveResourcesFromCard extends DeferredAction<Response> {
  public cardResource: CardResource | undefined;
  public count: number;
  private source: Source;
  private mandatory: boolean;
  private blockable: boolean;
  private autoselect: boolean;
  private title: string | Message;
  private log: boolean;
  private min: number;

  public override priority: Priority = Priority.ATTACK_OPPONENT;
  constructor(
    player: IPlayer,
    cardResource: CardResource | undefined,
    count: number = 1,
    options?: {
      /** Which players to take from. Default all. */
      source?: Source,
      /** Resource must be removed (either it's a cost or the icon is not red-bordered.) default true. */
      mandatory?: boolean,
      /** If there's only one card, automatically select it. Default is true. Ignored if mandatory is false. */
      autoselect?: boolean
      title?: string | Message,
      blockable?: boolean,
      /** Log the removal. Default true. */
      log?: boolean,
      /** Minimum resources a card must have to be offered as a target. Default 1 — most callers remove "up to count," not exactly count. */
      min?: number,
    }) {
    super(player, Priority.ATTACK_OPPONENT);
    this.cardResource = cardResource;
    this.count = count;
    this.source = options?.source ?? 'all';
    this.mandatory = options?.mandatory ?? true;
    this.blockable = options?.blockable ?? true;
    this.autoselect = options?.autoselect ?? true;
    this.log = options?.log ?? true;
    this.title = options?.title ?? (`Select card to remove ${count} ${cardResource}(s)`);
    this.min = options?.min ?? 1;
    if (this.source === 'self') {
      this.priority = Priority.LOSE_RESOURCE_OR_PRODUCTION;
      if (this.blockable) {
        throw new Error('Cannot block removing resources from self');
      }
    }
  }

  public execute() {
    if (this.source !== 'self' && this.player.game.isSoloMode()) {
      this.player.resolveInsuranceInSoloGame();
      this.cb({card: undefined, owner: undefined, proceed: true});
      return undefined;
    }

    let cards = RemoveResourcesFromCard.getAvailableTargetCards(this.player, this.cardResource, this.source, this.min);

    if (this.source !== 'self' && SpreadAttack.isOn(this.player.game)) {
      const shares = this.shareAmongOpponents();
      if (shares.length > 0) {
        if (this.mandatory) {
          return this.spread(shares);
        }
        const names = shares.map(({target, count}) => `${target.name} ${count}`).join(', ');
        return new OrOptions(
          new SelectOption(
            message('Remove ${0} ${1}, shared among opponents (${2})',
              (b) => b.number(sum(shares.map(({count}) => count))).string(this.cardResource ?? 'resources').rawString(names)),
            'Remove resource(s)').andThen(() => this.spread(shares)),
          new SelectOption('Do not remove'));
      }
      // Nobody else has any, so the player can only use their own cards, and only has to if it's a cost.
      cards = this.mandatory ? cards.filter((card) => this.player.tableau.has(card.name)) : [];
    }

    if (cards.length === 0) {
      this.cb({card: undefined, owner: undefined, proceed: false});
      return undefined;
    }

    const selectCard = new SelectCard(
      this.title,
      'Remove resource(s)',
      cards,
      {showOwner: this.source !== 'self'})
      .andThen(([card]) => {
        this.attack(card);
        return undefined;
      });

    if (this.mandatory) {
      if (cards.length === 1 && this.autoselect === true) {
        this.attack(cards[0]);
        return undefined;
      }
      return selectCard;
    }

    return new OrOptions(
      selectCard,
      new SelectOption('Do not remove'));
  }

  private shareAmongOpponents(): Array<Share> {
    const cards = RemoveResourcesFromCard.getAvailableTargetCards(this.player, this.cardResource, 'opponents', this.min);
    const cardsOf = (target: IPlayer) => cards.filter((card) => target.tableau.has(card.name));
    const shares = SpreadAttack.share(this.player, this.count, (target) => sum(cardsOf(target).map((card) => card.resourceCount)));
    return Array.from(shares, ([target, count]) => ({target, count, cards: cardsOf(target)}));
  }

  /**
   * Takes each opponent's share. The player chooses which of their cards to take it from.
   *
   * Calls back once, about the last card, when every opponent has lost their share or blocked the attack.
   */
  private spread(shares: ReadonlyArray<Share>): PlayerInput | undefined {
    let waitingFor = 0;
    let anyProceeded = false;
    let allChosen = false;

    const next = ([share, ...others]: ReadonlyArray<Share>): PlayerInput | undefined => {
      const take = (card: ICard) => {
        const count = Math.min(share.count, card.resourceCount);
        const left = share.count - count;
        const remaining = left > 0 ? [{...share, count: left, cards: share.cards.filter((c) => c !== card)}, ...others] : others;
        waitingFor++;
        allChosen = remaining.length === 0;
        const resolve = (proceed: boolean) => {
          if (proceed) {
            share.target.removeResourceFrom(card, count, {removingPlayer: this.player, log: this.log});
            anyProceeded = true;
          }
          waitingFor--;
          if (waitingFor === 0 && allChosen) {
            this.cb({card, owner: share.target, proceed: anyProceeded});
          }
          return undefined;
        };
        if (this.blockable) {
          const msg = message('${0} ${1} from ${2}', (b) => b.number(count).string(card.resourceType || 'resources').card(card));
          share.target.maybeBlockAttack(this.player, msg, resolve);
        } else {
          resolve(true);
        }
        return remaining.length > 0 ? next(remaining) : undefined;
      };

      if (share.cards.length === 1 && this.autoselect) {
        return take(share.cards[0]);
      }
      const title = message('Select a card of ${0} to remove ${1} resource(s) from', (b) => b.player(share.target).number(share.count));
      return new SelectCard(title, 'Remove resource(s)', share.cards, {showOwner: true}).andThen(([card]) => take(card));
    };
    return next(shares);
  }

  private attack(card: ICard) {
    const target = this.player.game.getCardPlayerOrThrow(card.name);

    const resolve = (proceed: boolean) => {
      if (proceed) {
        target.removeResourceFrom(card, this.count, {removingPlayer: this.player, log: this.log});
      }
      this.cb({card: card, owner: target, proceed: proceed});
      return undefined;
    };
    if (this.blockable === false) {
      resolve(true);
      return;
    }
    const msg = message('${0} ${1} from ${2}', (b) => b.number(this.count).string(card.resourceType || 'resources').card(card));
    target.maybeBlockAttack(this.player, msg, resolve);
  }

  public static getAvailableTargetCards(player: IPlayer, resourceType: CardResource | undefined, source: Source = 'all', min: number = 1): Array<ICard> {
    const resourceCards: Array<ICard> = [];
    for (const p of player.game.players) {
      if (p === player) {
        if (source !== 'opponents') {
          for (const card of p.getCardsWithResources(resourceType)) {
            if (card.resourceCount < min) {
              continue;
            }
            // Protected resources can't be removed, even by the owner (e.g. Pets), except for
            // Bioengineering Enclosure, whose protection only stops *other* players.
            if (card.protectedResources === true && card.name !== CardName.BIOENGINEERING_ENCLOSURE) {
              continue;
            }
            resourceCards.push(card);
          }
        }
      } else {
        if (source !== 'self') {
          const hasProtetedHabitats = p.tableau.has(CardName.PROTECTED_HABITATS);
          for (const card of p.getCardsWithResources(resourceType)) {
            if (card.resourceCount < min) {
              continue;
            }
            if (card.protectedResources === true) {
              continue;
            }
            if (hasProtetedHabitats) {
              if (card.resourceType === CardResource.ANIMAL || card.resourceType === CardResource.MICROBE) {
                continue;
              }
            }
            resourceCards.push(card);
          }
        }
      }
    }
    return resourceCards;
  }
}
