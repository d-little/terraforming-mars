import {Tag} from '../../../common/cards/Tag';
import {ActionCard} from '../ActionCard';
import {CardType} from '../../../common/cards/CardType';
import {IProjectCard} from '../IProjectCard';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {uppercase} from '../Options';

/**
 * @rebal 2652
 * group: Too weak with 3 or 4 players
 * reason: It is close to average with 2 players, and below average with 3 or 4.
 * effects: 2p +0.8, 3p -1.3, 4p -3.3
 */
export class BusinessNetwork extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.BUSINESS_NETWORK,
      tags: [Tag.EARTH],
      cost: 4,
      behavior: {
        production: {megacredits: -1},
      },

      action: {
        drawCard: {count: 1, pay: true},
      },

      metadata: {
        cardNumber: '110',
        description: 'Decrease your M€ production 1 step.',
        renderData: CardRenderer.builder((b) => {
          b.action(undefined, (eb) => eb.empty().startAction.empty()).text('Action: Look at the top card and either buy it or discard it', {size: Size.SMALL, uppercase}).br;
          b.production((pb) => pb.megacredits(-1));
        }),
      },
    });
  }
}
