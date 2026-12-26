import {expect} from 'chai';
import {CardResource} from '@/common/CardResource';
import {Resource} from '@/common/Resource';
import {cast} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {getBehaviorExecutor} from '@/server/behavior/BehaviorExecutor';
import {Ants} from '@/server/cards/base/Ants';
import {Asteroid} from '@/server/cards/base/Asteroid';
import {EnergyTapping} from '@/server/cards/base/EnergyTapping';
import {Fish} from '@/server/cards/base/Fish';
import {HiredRaiders} from '@/server/cards/base/HiredRaiders';
import {Pets} from '@/server/cards/base/Pets';
import {Predators} from '@/server/cards/base/Predators';
import {ProtectedHabitats} from '@/server/cards/base/ProtectedHabitats';
import {Sabotage} from '@/server/cards/base/Sabotage';
import {Tardigrades} from '@/server/cards/base/Tardigrades';
import {Virus} from '@/server/cards/base/Virus';
import {SpecialPermit} from '@/server/cards/prelude2/SpecialPermit';
import {MonsInsurance} from '@/server/cards/promo/MonsInsurance';
import {BotanicalExperience} from '@/server/cards/pathfinders/BotanicalExperience';
import {MediaFrenzy} from '@/server/cards/underworld/MediaFrenzy';
import {CometForVenus} from '@/server/cards/venusNext/CometForVenus';
import {CorroderSuits} from '@/server/cards/venusNext/CorroderSuits';
import {DecreaseAnyProduction} from '@/server/deferredActions/DecreaseAnyProduction';
import {RemoveAnyPlants} from '@/server/deferredActions/RemoveAnyPlants';
import {RemoveResourcesFromCard, Response} from '@/server/deferredActions/RemoveResourcesFromCard';
import {SpreadAttack} from '@/server/deferredActions/SpreadAttack';
import {StealResources} from '@/server/deferredActions/StealResources';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectPlayer} from '@/server/inputs/SelectPlayer';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {fakeCard, formatMessage, runAllActions} from '../TestingUtils';

describe('SpreadAttack', () => {
  let game: IGame;
  let player: TestPlayer;
  let second: TestPlayer;
  let third: TestPlayer;
  let fourth: TestPlayer;

  beforeEach(() => {
    [game, player, second, third, fourth] = testGame(4, {spreadAttacks: true, expansions: {underworld: true}});
  });

  const opponents = () => [second, third, fourth];

  for (const run of [
    {count: 5, has: [9, 9, 9], generation: 1, expected: [2, 2, 1]},
    {count: 5, has: [9, 9, 9], generation: 2, expected: [1, 2, 2]},
    {count: 5, has: [9, 9, 9], generation: 3, expected: [2, 1, 2]},
    {count: 5, has: [9, 9, 9], generation: 4, expected: [2, 2, 1]},
    {count: 1, has: [9, 9, 9], generation: 2, expected: [0, 1, 0]},
    {count: 1, has: [9, 0, 9], generation: 2, expected: [0, 0, 1]},
    {count: 8, has: [1, 0, 9], generation: 1, expected: [1, 0, 7]},
    {count: 8, has: [1, 0, 2], generation: 1, expected: [1, 0, 2]},
    {count: 8, has: [0, 0, 0], generation: 1, expected: [0, 0, 0]},
  ] as const) {
    it('share ' + JSON.stringify(run), () => {
      game.generation = run.generation;
      const shares = SpreadAttack.share(player, run.count, (target) => run.has[opponents().indexOf(target as TestPlayer)]);
      expect(opponents().map((p) => shares.get(p) ?? 0)).deep.eq(run.expected);
      expect(shares.has(player)).is.false;
    });
  }

  it('goes clockwise from the attacker', () => {
    const shares = SpreadAttack.share(third, 1, () => 1);
    expect(Array.from(shares.keys())).deep.eq([fourth]);
  });

  it('is off in solo games and without the option', () => {
    expect(SpreadAttack.isOn(testGame(1, {spreadAttacks: true})[0])).is.false;
    expect(SpreadAttack.isOn(testGame(2)[0])).is.false;
    expect(SpreadAttack.isOn(game)).is.true;
  });

  it('plants', () => {
    player.plants = 8;
    second.plants = 8;
    third.plants = 8;
    third.playedCards.push(new ProtectedHabitats());
    fourth.plants = 1;

    new Asteroid().play(player);
    runAllActions(game);
    const orOptions = cast(player.popWaitingFor(), OrOptions);

    expect(orOptions.options).has.length(2);
    expect(formatMessage(orOptions.options[0].title)).eq(
      `Remove 3 plants, shared among opponents (${second.name} 2, ${fourth.name} 1)`);
    orOptions.options[0].cb();
    runAllActions(game);
    expect([player, second, third, fourth].map((p) => p.plants)).deep.eq([8, 6, 8, 0]);
  });

  it('plants, nobody to attack', () => {
    player.plants = 8;
    expect(new RemoveAnyPlants(player, 3).execute()).is.undefined;
  });

  it('plants, Botanical Experience', () => {
    second.plants = 8;
    second.playedCards.push(new BotanicalExperience());
    cast(new RemoveAnyPlants(player, 6).execute(), OrOptions).options[0].cb();
    runAllActions(game);
    expect(second.plants).eq(5);
  });

  it('each player can block their own share', () => {
    second.plants = 8;
    second.underworldData.corruption = 1;
    third.plants = 8;
    cast(new RemoveAnyPlants(player, 4).execute(), OrOptions).options[0].cb();
    runAllActions(game);

    cast(second.popWaitingFor(), OrOptions).options[0].cb();
    runAllActions(game);
    expect([second.plants, third.plants]).deep.eq([8, 6]);
  });

  it('Mons Insurance pays every victim', () => {
    const owner = fourth;
    owner.playedCards.push(new MonsInsurance());
    game.monsInsuranceOwner = owner;
    owner.megaCredits = 20;
    second.plants = 8;
    third.plants = 8;
    cast(new RemoveAnyPlants(player, 4).execute(), OrOptions).options[0].cb();
    runAllActions(game);
    expect([second.megaCredits, third.megaCredits, owner.megaCredits]).deep.eq([3, 3, 14]);
  });

  for (const run of [
    {production: [0, 3, 3, 3], count: 2, expected: [0, 2, 2, 3], calls: [true]},
    {production: [3, 1, 0, 0], count: 2, expected: [2, 0, 0, 0], calls: [true]},
    {production: [0, 0, 0, 0], count: 2, expected: [0, 0, 0, 0], calls: [false]},
  ]) {
    it('production ' + JSON.stringify(run), () => {
      const players = [player, second, third, fourth];
      players.forEach((p, idx) => p.production.override({plants: run.production[idx]}));
      const calls: Array<boolean> = [];
      const action = new DecreaseAnyProduction(player, Resource.PLANTS, {count: run.count}).andThen((proceed) => calls.push(proceed));
      expect(action.execute()).is.undefined;
      runAllActions(game);
      expect(players.map((p) => p.production.plants)).deep.eq(run.expected);
      expect(calls).deep.eq(run.calls);
    });
  }

  it('M€ production can go down to -5', () => {
    second.production.override({megacredits: -5});
    third.production.override({megacredits: -4});
    new DecreaseAnyProduction(player, Resource.MEGACREDITS, {count: 3}).execute();
    runAllActions(game);
    expect(opponents().map((p) => p.production.megacredits)).deep.eq([-5, -5, -2]);
  });

  it('playability depends on what opponents can lose together', () => {
    const card = fakeCard({behavior: {decreaseAnyProduction: {type: Resource.PLANTS, count: 2}}});
    const canPlay = () => getBehaviorExecutor().canExecute(card.behavior!, player, card);

    second.production.override({plants: 1});
    expect(canPlay()).is.false;
    third.production.override({plants: 1});
    expect(canPlay()).is.true;
    expect(card.warnings.has('decreaseOwnProduction')).is.false;

    third.production.override({});
    player.production.override({plants: 1});
    expect(canPlay()).is.true;
    expect(card.warnings.has('decreaseOwnProduction')).is.true;
  });

  it('Energy Tapping gains production once', () => {
    third.production.override({energy: 1});
    new EnergyTapping().play(player);
    runAllActions(game);
    expect([player.production.energy, third.production.energy]).deep.eq([1, 0]);
  });

  it('Sabotage', () => {
    second.megaCredits = 2;
    third.megaCredits = 20;
    fourth.steel = 1;
    const orOptions = cast(new Sabotage().play(player), OrOptions);
    // Nobody has titanium.
    expect(orOptions.options).has.length(3);
    orOptions.options[1].cb();
    runAllActions(game);
    expect([second.megaCredits, third.megaCredits, fourth.steel]).deep.eq([0, 15, 1]);
  });

  it('Hired Raiders', () => {
    opponents().forEach((p) => p.megaCredits = 5);
    cast(new HiredRaiders().play(player), OrOptions).options[0].cb();
    runAllActions(game);
    expect([player, second, third, fourth].map((p) => p.megaCredits)).deep.eq([3, 4, 4, 4]);
  });

  it('Comet for Venus only hits players with Venus tags', () => {
    opponents().forEach((p) => p.megaCredits = 5);
    third.playedCards.push(new CorroderSuits());
    cast(new CometForVenus().bespokePlay(player), OrOptions).options[0].cb();
    runAllActions(game);
    expect(opponents().map((p) => p.megaCredits)).deep.eq([5, 1, 5]);
  });

  it('mandatory steal needs the full amount between all opponents', () => {
    const card = new SpecialPermit();
    second.plants = 2;
    third.plants = 1;
    expect(card.bespokeCanPlay(player)).is.false;
    fourth.plants = 1;
    expect(card.bespokeCanPlay(player)).is.true;
    fourth.playedCards.push(new ProtectedHabitats());
    expect(card.bespokeCanPlay(player)).is.false;
    fourth.playedCards.remove(fourth.playedCards.asArray()[0]);

    expect(new StealResources(player, Resource.PLANTS, 4, undefined, /* mandatory= */ true).execute()).is.undefined;
    runAllActions(game);
    expect([player, second, third, fourth].map((p) => p.plants)).deep.eq([4, 0, 0, 0]);
  });

  describe('resources on cards', () => {
    let responses: Array<Response>;
    beforeEach(() => {
      responses = [];
    });

    const remove = (count: number) =>
      new RemoveResourcesFromCard(player, CardResource.MICROBE, count).andThen((response) => responses.push(response));

    function give(target: TestPlayer, ...cards: Array<Ants | Tardigrades>) {
      target.playedCards.push(...cards);
      cards.forEach((card) => card.resourceCount = 1);
    }

    it('takes the only card without asking, and calls back once', () => {
      const [ants, tardigrades] = [new Ants(), new Tardigrades()];
      give(second, ants);
      give(fourth, tardigrades);
      expect(remove(2).execute()).is.undefined;
      runAllActions(game);
      expect([ants.resourceCount, tardigrades.resourceCount]).deep.eq([0, 0]);
      expect(responses).deep.eq([{card: tardigrades, owner: fourth, proceed: true}]);
    });

    it('the attacker chooses among one player\'s cards', () => {
      const [ants, tardigrades] = [new Ants(), new Tardigrades()];
      give(second, ants, tardigrades);
      const first = cast(remove(2).execute(), SelectCard);
      expect(first.cards).to.have.members([ants, tardigrades]);
      expect(first.cb([ants])).is.undefined;
      runAllActions(game);
      expect([ants.resourceCount, tardigrades.resourceCount]).deep.eq([0, 0]);
      expect(responses).has.length(1);
    });

    it('calls back once when players block out of order', () => {
      const [ants, tardigrades] = [new Ants(), new Tardigrades()];
      give(second, ants);
      give(third, tardigrades);
      second.underworldData.corruption = 1;
      third.underworldData.corruption = 1;
      remove(2).execute();
      runAllActions(game);
      cast(second.popWaitingFor(), OrOptions).options[0].cb();
      runAllActions(game);
      expect(responses).is.empty;
      cast(third.popWaitingFor(), OrOptions).options[1].cb();
      runAllActions(game);
      expect([ants.resourceCount, tardigrades.resourceCount]).deep.eq([1, 0]);
      expect(responses).has.length(1);
      expect(responses[0].proceed).is.true;
    });

    it('uses the attacker\'s own cards only when opponents have none', () => {
      const [ants, tardigrades] = [new Ants(), new Tardigrades()];
      give(player, ants);
      give(second, tardigrades);
      remove(1).execute();
      runAllActions(game);
      expect([ants.resourceCount, tardigrades.resourceCount]).deep.eq([1, 0]);
      remove(1).execute();
      runAllActions(game);
      expect(ants.resourceCount).eq(0);
    });

    it('Predators', () => {
      const [predators, fish, pets] = [new Predators(), new Fish(), new Pets()];
      player.playedCards.push(predators);
      second.playedCards.push(pets);
      third.playedCards.push(fish);
      pets.resourceCount = 3;
      fish.resourceCount = 3;
      predators.action(player);
      runAllActions(game);
      cast(player.popWaitingFor(), undefined);
      expect([predators.resourceCount, fish.resourceCount, pets.resourceCount]).deep.eq([1, 2, 3]);
    });

    it('Virus', () => {
      const fish = new Fish();
      second.playedCards.push(fish);
      fish.resourceCount = 1;
      third.plants = 4;
      const orOptions = cast(new Virus().play(player), OrOptions);
      expect(orOptions.options).has.length(3);
      orOptions.options[0].cb();
      runAllActions(game);
      expect([fish.resourceCount, third.plants]).deep.eq([0, 4]);
      orOptions.options[1].cb();
      runAllActions(game);
      expect(third.plants).eq(0);
    });
  });

  it('single-player attacks hit the next player in turn who qualifies', () => {
    third.underworldData.corruption = 1;
    fourth.underworldData.corruption = 1;
    for (const [generation, target] of [[1, third], [2, third], [3, fourth]] as const) {
      game.generation = generation;
      new MediaFrenzy().bespokePlay(player);
      runAllActions(game);
      expect(cast(player.popWaitingFor(), SelectPlayer).players).deep.eq([target]);
    }
  });
});
