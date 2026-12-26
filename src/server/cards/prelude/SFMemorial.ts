import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652
 * group: Too weak
 * reason: A point and a card were not worth 7 M€ with any number of players.
 * effects: 2p -1.6, 3-4p -1.5
 */
export class SFMemorial extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.SF_MEMORIAL,
      tags: [Tag.BUILDING],
      cost: 7,
      victoryPoints: 1,

      behavior: {
        drawCard: 1,
      },

      metadata: {
        cardNumber: 'P41',
        renderData: CardRenderer.builder((b) => b.cards(1)),
        description: 'Draw 1 card.',
      },
    });
  }
}
