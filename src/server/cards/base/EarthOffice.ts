import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652
 * group: Too strong
 * reason: Its discount pays back its cost with the first Earth tag. Now it takes one tag to break even.
 * effects: 2p +2.8, 3-4p +3.8
 * kept: 2p 97%, 3p 88%
 */
export class EarthOffice extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.EARTH_OFFICE,
      tags: [Tag.EARTH],
      cost: 1,

      cardDiscount: {tag: Tag.EARTH, amount: 3},
      metadata: {
        cardNumber: '105',
        renderData: CardRenderer.builder((b) => {
          b.effect('When you play an Earth tag, you pay 3 M€ less for it.', (eb) => {
            eb.tag(Tag.EARTH).startEffect.megacredits(-3);
          });
        }),
      },
    });
  }
}
