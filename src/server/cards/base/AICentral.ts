import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {ActionCard} from '../ActionCard';

/**
 * @rebal 2652
 * group: Too strong with 2 players
 * reason: One of the strongest cards with 2 players. It is above average with 3 as well, but not with 4, so it only
 *   changes with 2.
 * effects: 2p +8.0, 3p +3.4, 4p -1.1
 * kept: 2p 96%, 3p 87%
 */
export class AICentral extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.AI_CENTRAL,
      tags: [Tag.SCIENCE, Tag.BUILDING],
      cost: 21,

      behavior: {
        production: {energy: -1},
      },

      action: {
        drawCard: {count: 2},
      },

      victoryPoints: 1,

      requirements: {tag: Tag.SCIENCE, count: 3},
      metadata: {
        cardNumber: '208',
        renderData: CardRenderer.builder((b) => {
          b.action('Draw 2 cards.', (ab) => ab.empty().startAction.cards(2)).br;
          b.production((pb) => pb.energy(-1))
            .plainText('Requires 3 science tags to play. Decrease your energy production 1 step.', /* parens= */ true);
        }),
      },
    });
  }
}
