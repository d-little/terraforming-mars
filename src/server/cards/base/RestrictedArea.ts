import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {ActionCard} from '../ActionCard';
import {CardType} from '../../../common/cards/CardType';
import {TileType} from '../../../common/TileType';
import {CardName} from '../../../common/cards/CardName';
import {AdjacencyBonus} from '../../ares/AdjacencyBonus';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652
 * group: Too strong with 2 players
 * reason: One of the strongest cards with 2 players. Like the other cards that draw cards every generation, it is
 *   worth less with more players.
 * effects: 2p +6.8, 3p +1.9, 4p -0.1
 * kept: 2p 98%, 3p 94%
 */
export class RestrictedArea extends ActionCard implements IProjectCard {
  constructor(
    name = CardName.RESTRICTED_AREA,
    adjacencyBonus: AdjacencyBonus | undefined = undefined,
    metadata = {
      cardNumber: '199',
      renderData: CardRenderer.builder((b) => {
        b.action('Spend 2 M€ to draw a card.', (eb) => {
          eb.megacredits(2).startAction.cards(1);
        }).br;
        b.tile(TileType.RESTRICTED_AREA, true);
      }),
      description: 'Place this tile.',
    }) {
    super({
      type: CardType.ACTIVE,
      name,
      tags: [Tag.SCIENCE],
      cost: 11,

      behavior: {
        tile: {
          type: TileType.RESTRICTED_AREA,
          on: 'land',
          adjacencyBonus: adjacencyBonus,
        },
      },

      action: {
        spend: {megacredits: 2},
        drawCard: 1,
      },

      metadata,
    });
  }
}
