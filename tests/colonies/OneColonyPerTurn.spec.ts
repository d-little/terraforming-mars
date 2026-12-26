import {expect} from 'chai';
import {ColonyName} from '@/common/colonies/ColonyName';
import {Phase} from '@/common/Phase';
import {IGame} from '@/server/IGame';
import {Player} from '@/server/Player';
import {Maria} from '@/server/cards/ceos/Maria';
import {BuildColonyStandardProject} from '@/server/cards/colonies/BuildColonyStandardProject';
import {MiningColony} from '@/server/cards/colonies/MiningColony';
import {ResearchColony} from '@/server/cards/colonies/ResearchColony';
import {AerospaceMission} from '@/server/cards/community/AerospaceMission';
import {VitalColony} from '@/server/cards/pathfinders/VitalColony';
import {Prospecting} from '@/server/cards/underworld/Prospecting';
import {Ganymede} from '@/server/colonies/Ganymede';
import {SelectColony} from '@/server/inputs/SelectColony';
import {cast} from '@/common/utils/utils';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {runAllActions} from '../TestingUtils';

describe('Maximum 1 colony per turn', () => {
  let game: IGame;
  let player: TestPlayer;
  let player2: TestPlayer;

  function setup(oneColonyPerTurn: boolean | undefined) {
    [game, player, player2] = testGame(2, {
      expansions: {colonies: true, community: true, ceo: true},
      oneColonyPerTurn,
      customColoniesList: [ColonyName.LUNA, ColonyName.PLUTO, ColonyName.IO, ColonyName.CALLISTO, ColonyName.CERES],
    });
    game.phase = Phase.ACTION;
    for (const p of [player, player2]) {
      p.megaCredits = 100;
      p.popWaitingFor();
    }
  }

  const build = (p: TestPlayer) => {
    p.colonies.getPlayableColonies()[0].addColony(p);
    runAllActions(game);
  };
  const canBuild = (p: TestPlayer) => p.colonies.getPlayableColonies(/* allowDuplicate= */ true).length > 0;

  for (const oneColonyPerTurn of [undefined, true]) {
    it('blocks every way to build a second colony: ' + oneColonyPerTurn, () => {
      setup(oneColonyPerTurn);
      const maria = new Maria();
      game.discardedColonies.push(new Ganymede()); // Maria adds one of these.
      const ways = () => [
        canBuild(player),
        new BuildColonyStandardProject().canAct(player),
        new MiningColony().canPlay(player),
        new ResearchColony().canPlay(player),
        new Prospecting().canPlay(player),
        new VitalColony().bespokeCanPlay(player),
        maria.canAct(player),
      ];
      expect(ways()).deep.eq(Array(7).fill(true));
      build(player);
      expect(ways()).deep.eq(Array(7).fill(oneColonyPerTurn === undefined));
      expect(canBuild(player2)).is.true;
    });
  }

  it('lasts for both actions, and ends with the next turn', () => {
    setup(true);
    game.activePlayer = player;
    player.actionsTakenThisRound = 1;
    build(player);
    player.takeAction();
    runAllActions(game);
    expect(canBuild(player)).is.false;

    // The turn passes to the other player and back.
    player.popWaitingFor();
    game.playerIsFinishedTakingActions();
    runAllActions(game);
    expect(game.activePlayer).eq(player2);
    expect(canBuild(player2)).is.true;
    expect(canBuild(player)).is.false;
    player2.popWaitingFor();
    game.playerIsFinishedTakingActions();
    runAllActions(game);
    expect(game.activePlayer).eq(player);
    expect(canBuild(player)).is.true;
  });

  it('is per action once everyone else has passed', () => {
    setup(true);
    game.playerHasPassed(player2);
    player.actionsTakenThisRound = 1;
    build(player);
    expect(canBuild(player)).is.false;
    player.takeAction();
    runAllActions(game);
    expect(canBuild(player)).is.true;
  });

  it('is kept when the game is saved', () => {
    setup(true);
    expect(Player.deserialize(player.serialize()).colonies.builtThisTurn).is.false;
    build(player);
    expect(Player.deserialize(player.serialize()).colonies.builtThisTurn).is.true;
  });

  for (const phase of [Phase.PRELUDES, Phase.ACTION]) {
    it('one card can build two colonies, phase ' + phase, () => {
      setup(true);
      game.phase = phase;
      new AerospaceMission().play(player);
      for (let i = 0; i < 2; i++) {
        runAllActions(game);
        const selectColony = cast(player.popWaitingFor(), SelectColony);
        selectColony.cb(selectColony.colonies[0]);
      }
      runAllActions(game);
      cast(player.popWaitingFor(), undefined);
      expect(player.getColoniesCount()).eq(2);
      expect(canBuild(player)).eq(phase === Phase.PRELUDES);
    });
  }
});
