import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {digit} from '../Options';

/**
 * @rebal 2652.1
 * group: Too weak
 * reason: Players often keep it, but it costs a lot for heat production, and needs energy production too.
 * effects: 2p -1.2, 3-4p -0.9
 */
export class GHGFactories extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.GHG_FACTORIES,
      tags: [Tag.BUILDING],
      cost: 11,

      behavior: {
        production: {energy: -1, heat: 4},
      },

      metadata: {
        cardNumber: '126',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => {
            pb.energy(-1).br;
            pb.plus().heat(4, {digit});
          });
        }),
        description: 'Decrease your energy production 1 step and increase your heat production 4 steps.',
      },
    });
  }
}
