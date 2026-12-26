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
 * reason: Its action is the same as that of Business Network, and it follows the same pattern: good with 2 players,
 *   below average with more.
 * effects: 2p +2.1, 3p -1.5, 4p -1.4
 */
export class InventorsGuild extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.INVENTORS_GUILD,
      tags: [Tag.SCIENCE],
      cost: 9,

      action: {
        drawCard: {count: 1, pay: true},
      },

      metadata: {
        cardNumber: '006',
        renderData: CardRenderer.builder((b) => {
          b.action(undefined, (eb) => eb.empty().startAction.empty()).text('Action: Look at the top card and either buy it or discard it', {size: Size.SMALL, uppercase});
        }),
      },
    });
  }
}
