import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {ActionCard} from '../ActionCard';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {max} from '../Options';

/**
 * @rebal 2652
 * group: Too strong
 * reason: Its action gives 7 M€ for one plant or steel, every generation. The action is unchanged, but the card takes
 *   longer to pay back.
 * effects: 2p +3.3, 3-4p +2.8
 */
export class ElectroCatapult extends ActionCard implements IProjectCard {
  constructor() {
    super({
      type: CardType.ACTIVE,
      name: CardName.ELECTRO_CATAPULT,
      tags: [Tag.BUILDING],
      cost: 17,

      behavior: {
        production: {energy: -1},
      },

      action: {
        or: {
          autoSelect: true,
          behaviors: [{
            title: 'Spend 1 plant to gain 7 M€.',
            spend: {plants: 1},
            stock: {megacredits: 7},
          },
          {
            title: 'Spend 1 steel to gain 7 M€.',
            spend: {steel: 1},
            stock: {megacredits: 7},
          }],
        },
      },

      victoryPoints: 1,

      requirements: {oxygen: 8, max},
      metadata: {
        cardNumber: '069',
        renderData: CardRenderer.builder((b) => {
          b.action('Spend 1 plant or 1 steel to gain 7 M€.', (eb) => {
            eb.plants(1).slash().steel(1).startAction.megacredits(7);
          }).br;
          b.production((pb) => pb.energy(-1)).plainText('Oxygen must be 8% or less. Decrease your energy production 1 step.', true);
        }),
      },
    });
  }

  // KEEP THIS
  // private log(player: IPlayer, resource: Resources) {
  //   player.game.log('${0} spent 1 ${1} to gain 7 M€', (b) => b.player(player).string(resource));
  // }
}
