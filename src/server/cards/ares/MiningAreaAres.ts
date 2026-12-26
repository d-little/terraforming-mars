import {CardName} from '../../../common/cards/CardName';
import {MiningArea} from '../base/MiningArea';
import {TileType} from '../../../common/TileType';
import {CardRenderer} from '../render/CardRenderer';

/**
 * @rebal 2652.3
 * group: Too strong
 * reason: Changed to match the card used without Ares. There are no results for games with Ares, so these are for that card.
 * effects: 2p +4.1, 3-4p +4.3
 */
export class MiningAreaAres extends MiningArea {
  protected override readonly isAres = true;
  constructor() {
    super(
      CardName.MINING_AREA_ARES,
      {
        cardNumber: 'A14',
        renderData: CardRenderer.builder((b) => {
          b.tile(TileType.MINING_STEEL_BONUS, false, true);
          b.tile(TileType.MINING_TITANIUM_BONUS, false, true).asterix().br;
          b.production((pb) => {
            pb.steel(1).or().titanium(1);
          }).asterix();
        }),
        description: 'Place one of these tiles on an area with a steel or titanium placement bonus, ADJACENT TO ANOTHER OF YOUR TILES. This tile provides an ADJACENCY BONUS of the same resource as the area. Increase your production of that resource 1 step.',
      });
  }
}
