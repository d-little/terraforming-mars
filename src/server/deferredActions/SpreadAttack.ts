import {PRODUCTION_MINIMUMS} from '@/common/constants';
import {CardName} from '@/common/cards/CardName';
import {Resource} from '@/common/Resource';
import {sum} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';
import {message} from '@/server/logs/MessageBuilder';

/** How much each player loses. Players who lose nothing are left out. */
export type Shares = ReadonlyMap<IPlayer, number>;

type AttackOptions = {
  stealing?: boolean,
  /** The opponents who can be attacked. Everyone, when absent. */
  targets?: ReadonlyArray<IPlayer>,
};

/**
 * The rules of the Spread attacks variant, in which attackers don't choose whom to attack.
 *
 * Opponents lose 1 each in turn, clockwise, until the whole loss is shared out. The first opponent to lose is the
 * next one clockwise from the attacker, and moves on one player each generation.
 */
export class SpreadAttack {
  public static isOn(game: IGame): boolean {
    return game.gameOptions.spreadAttacks === true && !game.isSoloMode();
  }

  /** Shares `count` among the attacker's opponents. `capacity` returns the most that an opponent can lose. */
  public static share(attacker: IPlayer, count: number, capacity: (target: IPlayer) => number): Shares {
    const {players, generation} = attacker.game;
    const seat = players.indexOf(attacker);
    const clockwise = [...players.slice(seat + 1), ...players.slice(0, seat)];
    const first = (generation - 1) % clockwise.length;
    const targets = [...clockwise.slice(first), ...clockwise.slice(0, first)];

    const shares = new Map<IPlayer, number>();
    let left = Math.min(count, sum(targets.map(capacity)));
    while (left > 0) {
      for (const target of targets) {
        const share = shares.get(target) ?? 0;
        if (left > 0 && share < capacity(target)) {
          shares.set(target, share + 1);
          left--;
        }
      }
    }
    return shares;
  }

  /**
   * Narrows `targets` to the opponent who is next in turn, for an attack that can only hit one player.
   *
   * Returns `targets` as it is in games without the variant, or when no opponent is among them.
   */
  public static singleTarget(attacker: IPlayer, targets: ReadonlyArray<IPlayer>): ReadonlyArray<IPlayer> {
    if (!SpreadAttack.isOn(attacker.game)) {
      return targets;
    }
    const shares = SpreadAttack.share(attacker, 1, (target) => targets.includes(target) ? 1 : 0);
    return shares.size > 0 ? Array.from(shares.keys()) : targets;
  }

  private static resourceCapacity(resource: Resource, target: IPlayer): number {
    return target.isProtected(resource) ? 0 : target.stock.get(resource);
  }

  /** Returns true if opponents have at least `count` between them that they can lose. */
  public static canShareResources(attacker: IPlayer, resource: Resource, count: number): boolean {
    return sum(attacker.opponents.map((target) => SpreadAttack.resourceCapacity(resource, target))) >= count;
  }

  /** Shares a loss of standard resources. A player with Botanical Experience loses half of their share of plants. */
  public static shareResources(attacker: IPlayer, resource: Resource, count: number, targets = attacker.opponents): Shares {
    const shares = SpreadAttack.share(attacker, count, (target) => {
      return targets.includes(target) ? SpreadAttack.resourceCapacity(resource, target) : 0;
    });
    if (resource !== Resource.PLANTS) {
      return shares;
    }
    return new Map(Array.from(shares, ([target, share]) =>
      [target, target.tableau.has(CardName.BOTANICAL_EXPERIENCE) ? Math.ceil(share / 2) : share]));
  }

  private static productionCapacity(attacker: IPlayer, target: IPlayer, resource: Resource): number {
    return target.canHaveProductionReduced(resource, 1, attacker) ? target.production[resource] - PRODUCTION_MINIMUMS[resource] : 0;
  }

  /** Shares a loss of production. The attacker takes what the opponents can't lose, as far as possible. */
  public static shareProduction(attacker: IPlayer, resource: Resource, count: number): Shares {
    const shares = new Map(SpreadAttack.share(attacker, count, (target) => SpreadAttack.productionCapacity(attacker, target, resource)));
    const own = Math.min(count - sum(Array.from(shares.values())), SpreadAttack.productionCapacity(attacker, attacker, resource));
    if (own > 0) {
      shares.set(attacker, own);
    }
    return shares;
  }

  private static attack(attacker: IPlayer, resource: Resource, shares: Shares, stealing: boolean): void {
    for (const [target, share] of shares) {
      target.attack(attacker, resource, share, {log: true, stealing});
    }
  }

  /** Removes or steals up to `count` standard resources, without asking. */
  public static attackResources(attacker: IPlayer, resource: Resource, count: number, options?: AttackOptions): void {
    const shares = SpreadAttack.shareResources(attacker, resource, count, options?.targets);
    SpreadAttack.attack(attacker, resource, shares, options?.stealing ?? false);
  }

  /** An option to remove or steal up to `count` standard resources, or `undefined` if nobody has any to lose. */
  public static resourceOption(attacker: IPlayer, resource: Resource, count: number, options?: AttackOptions): SelectOption | undefined {
    const shares = SpreadAttack.shareResources(attacker, resource, count, options?.targets);
    if (shares.size === 0) {
      return undefined;
    }
    const stealing = options?.stealing ?? false;
    const total = sum(Array.from(shares.values()));
    const losses = Array.from(shares, ([target, share]) => `${target.name} ${share}`).join(', ');
    return new SelectOption(
      message(stealing ? 'Steal ${0} ${1}, shared among opponents (${2})' : 'Remove ${0} ${1}, shared among opponents (${2})',
        (b) => b.number(total).string(resource).rawString(losses)),
      stealing ? 'Steal' : 'Remove')
      .andThen(() => {
        SpreadAttack.attack(attacker, resource, shares, stealing);
        return undefined;
      });
  }

  /** Asks the attacker which of `attacks` to make, if any. Returns `undefined` if none of them is possible. */
  public static selectAttack(
    attacker: IPlayer,
    attacks: ReadonlyArray<{resource: Resource, count: number}>,
    skipTitle: string,
    options?: AttackOptions,
  ): OrOptions | undefined {
    const selectOptions = attacks.flatMap(({resource, count}) => SpreadAttack.resourceOption(attacker, resource, count, options) ?? []);
    return selectOptions.length === 0 ? undefined : new OrOptions(...selectOptions, new SelectOption(skipTitle));
  }
}
