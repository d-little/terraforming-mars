import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652.1
 * group: Too weak
 * change: Gain 2 plant production, not 1
 * reason: Few players keep it, because it gave too little for its cost and energy production. Now it costs slightly
 *   more, but gives twice the plants.
 * effects: 2p -1.2, 3-4p -1.8
 */
export class SoilFactory extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.SOIL_FACTORY,
      tags: [Tag.BUILDING],
      cost: 9,

      behavior: {
        production: {energy: -1, plants: 1},
      },
      victoryPoints: 1,

      metadata: {
        cardNumber: '179',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => {
            pb.energy(-1).br;
            pb.plus().plants(1);
          });
        }),
        description: 'Decrease your energy production 1 step and increase your plant production 1 step.',
      },
    });
  }
}
