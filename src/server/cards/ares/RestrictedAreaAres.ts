import {CardName} from '../../../common/cards/CardName';
import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {RestrictedArea} from '../base/RestrictedArea';
import {TileType} from '../../../common/TileType';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652.3
 * group: Too strong with 2 players
 * reason: Changed to match the card used without Ares. There are no results for games with Ares, so these are for that card.
 * effects: 2p +6.8, 3p +1.9, 4p -0.1
 * kept: 2p 98%, 3p 94%
 */
export class RestrictedAreaAres extends RestrictedArea {
  constructor() {
    super(
      CardName.RESTRICTED_AREA_ARES,
      {bonus: [SpaceBonus.DRAW_CARD]},
      {
        cardNumber: 'A24',
        renderData: CardRenderer.builder((b) => {
          b.action('Spend 2 M€ to draw a card.', (eb) => {
            eb.megacredits(2).startAction.cards(1);
          }).br;
          b.tile(TileType.RESTRICTED_AREA, false, true);
        }),
        description: 'Place this tile which grants an ADJACENCY BONUS of 1 card.',
      });
  }
}
