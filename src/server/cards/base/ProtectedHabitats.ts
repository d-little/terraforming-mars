import {IProjectCard} from '../IProjectCard';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {CardResource} from '../../../common/CardResource';
import {uppercase} from '../Options';

/**
 * @rebal 2652
 * group: Too weak with 2 players
 * reason: Almost everyone who is dealt it keeps it, and then does worse than average with 2 players. With more it is
 *   about average.
 * effects: 2p -1.9, 3-4p -0.1
 * kept: 2p 94%, 3p 89%
 */
export class ProtectedHabitats extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.PROTECTED_HABITATS,
      cost: 5,

      metadata: {
        cardNumber: '173',
        renderData: CardRenderer.builder((b) => {
          b.text('Opponents may not remove your', {size: Size.SMALL, uppercase}).br;
          b.plants(1).resource(CardResource.ANIMAL).resource(CardResource.MICROBE);
        }),
      },
    });
  }
}
