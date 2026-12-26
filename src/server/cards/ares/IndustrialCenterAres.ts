import {CardName} from '../../../common/cards/CardName';
import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {IndustrialCenter} from '../base/IndustrialCenter';
import {TileType} from '../../../common/TileType';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652.3
 * group: Too weak
 * change: The action costs 6 M€, not 7
 * reason: Changed to match the card used without Ares. There are no results for games with Ares, so these are for that card.
 * effects: 2p -0.7, 3-4p -1.3
 */
export class IndustrialCenterAres extends IndustrialCenter {
  constructor() {
    super(
      CardName.INDUSTRIAL_CENTER_ARES,
      {bonus: [SpaceBonus.STEEL]},
      {
        cardNumber: 'A10',
        renderData: CardRenderer.builder((b) => {
          b.action('Spend 7 M€ to increase your steel production 1 step.', (eb) => {
            eb.megacredits(7).startAction.production((pb) => pb.steel(1));
          }).br;
          b.tile(TileType.INDUSTRIAL_CENTER, false, true).asterix();
        }),
        description: 'Place this tile adjacent to a city tile. This tile grants an ADJACENCY BONUS of 1 steel.',
      });
  }
}
