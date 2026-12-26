import {SpaceBonus} from '../../../common/boards/SpaceBonus';
import {TileType} from '../../../common/TileType';
import {CardName} from '../../../common/cards/CardName';
import {NaturalPreserve} from '../base/NaturalPreserve';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652.3
 * group: Too strong
 * reason: Changed to match the card used without Ares. There are no results for games with Ares, so these are for that card.
 * effects: 2p +3.4, 3-4p +3.7
 */
export class NaturalPreserveAres extends NaturalPreserve {
  constructor() {
    super(
      CardName.NATURAL_PRESERVE_ARES,
      {bonus: [SpaceBonus.MEGACREDITS]},
      {
        cardNumber: 'A18',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(1)).nbsp.tile(TileType.NATURAL_PRESERVE, false, true).asterix();
        }),
        description: 'Oxygen must be 4% or less. Place this tile NEXT TO NO OTHER TILE. The tile grants an ADJACENCY BONUS of of 1 M€. Increase your M€ production 1 step.',
      });
  }
}
