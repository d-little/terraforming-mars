import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {ColonyName} from '@/common/colonies/ColonyName';
import {IColony} from '@/server/colonies/IColony';
import {IGame} from '@/server/IGame';
import {MinorityRefuge} from '@/server/cards/colonies/MinorityRefuge';
import {Resource} from '@/common/Resource';
import {testGame} from '../TestGame';
import {TestPlayer} from '../TestPlayer';
import {runAllActions} from '../TestingUtils';

describe('Overbuild Colonies', () => {
  let game: IGame;
  let players: Array<TestPlayer>;
  let fourth: TestPlayer;
  let luna: IColony;

  function setup(overbuildColonies: boolean | undefined, colonyName = ColonyName.LUNA) {
    [game, ...players] = testGame(5, {
      expansions: {colonies: true, community: true},
      overbuildColonies,
      customColoniesList: [colonyName, ColonyName.PLUTO, ColonyName.IO, ColonyName.CALLISTO, ColonyName.CERES, ColonyName.GANYMEDE, ColonyName.TRITON],
    });
    luna = game.colonies.find((colony) => colony.name === colonyName)!;
    fourth = players[3];
    players.slice(0, 3).forEach((player) => luna.addColony(player));
    runAllActions(game);
  }

  it('a full tile is closed without the option', () => {
    setup(undefined);
    expect(fourth.colonies.getPlayableColonies()).does.not.include(luna);
    expect(fourth.colonies.getPlayableColonies(true)).does.not.include(luna);
  });

  it('only players without a colony can overbuild, even when duplicates are allowed', () => {
    setup(true);
    expect(fourth.colonies.getPlayableColonies()).includes(luna);
    expect(players[0].colonies.getPlayableColonies()).does.not.include(luna);
    expect(players[0].colonies.getPlayableColonies(true)).does.not.include(luna);

    luna.addColony(fourth);
    expect(fourth.colonies.getPlayableColonies(true)).does.not.include(luna);
    expect(players[4].colonies.getPlayableColonies()).includes(luna);
  });

  it('gives no placement bonus, but does give the colony bonus', () => {
    setup(true);
    luna.addColony(fourth, {giveBonusTwice: true});
    runAllActions(game);
    expect(fourth.production.megacredits).eq(0);
    expect(fourth.getColoniesCount()).eq(1);

    fourth.megaCredits = 0;
    luna.trade(players[0]);
    runAllActions(game);
    expect(fourth.megaCredits).eq(2);
  });

  it('the track still returns to 3', () => {
    setup(true);
    luna.addColony(fourth);
    luna.addColony(players[4]);
    expect(luna.trackPosition).eq(3);

    luna.trackPosition = 6;
    luna.trade(players[0]);
    runAllActions(game);
    expect(luna.trackPosition).eq(3);

    luna.trackPosition = 4;
    luna.decreaseTrack(4);
    expect(luna.trackPosition).eq(3);
  });

  it('Leavitt gives no science tag', () => {
    setup(true, ColonyName.LEAVITT);
    expect(players[0].tags.extraScienceTags).eq(1);
    luna.addColony(fourth);
    runAllActions(game);
    expect(fourth.tags.extraScienceTags).eq(0);
  });

  it('a placement bonus that would cost M€ does not block overbuilding', () => {
    setup(true, ColonyName.EUROPA);
    fourth.canAfford = () => false;
    expect(fourth.colonies.getPlayableColonies()).includes(luna);
  });

  for (const run of [
    {overbuildColonies: undefined, expected: false},
    {overbuildColonies: true, expected: true},
  ] as const) {
    it(CardName.MINORITY_REFUGE + ' on a full Luna ' + JSON.stringify(run), () => {
      setup(run.overbuildColonies);
      fourth.production.override({[Resource.MEGACREDITS]: -4});
      expect(new MinorityRefuge().canPlay(fourth)).eq(run.expected);
    });
  }
});
