import {IPlayer} from '../../IPlayer';
import {InequalityRequirement} from './InequalityRequirement';
import {RequirementType} from '../../../common/cards/RequirementType';

/**
 * Evaluate whether the game has reached (or is not past) a given generation.
 */
export class GenerationRequirement extends InequalityRequirement {
  public readonly type = RequirementType.GENERATION;
  public override getScore(player: IPlayer): number {
    return player.game.generation;
  }
}
