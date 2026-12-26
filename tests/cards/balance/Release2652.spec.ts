import {expect} from 'chai';
import {SelectCard} from '@/server/inputs/SelectCard';
import {DarksideObservatory} from '@/server/cards/moon/DarksideObservatory';
import {NanotechIndustries} from '@/server/cards/moon/NanotechIndustries';
import {CardName} from '@/common/cards/CardName';
import {cardNameInBalance} from '@/server/cards/balance/CardVersions';
import {newProjectCard} from '@/server/createCard';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';

function cardIn2652(name: CardName, players: number) {
  return newProjectCard(cardNameInBalance(name, '2652', players))!;
}

describe('balance release 2652', () => {
  for (const run of [
    {name: CardName.EARTH_CATAPULT, cost: 28, cost2p: 28},
    {name: CardName.RESEARCH_OUTPOST, cost: 22, cost2p: 22},
    {name: CardName.ADVANCED_ALLOYS, cost: 12, cost2p: 12},
    {name: CardName.IMMIGRANT_CITY, cost: 10, cost2p: 10},
    {name: CardName.UNDERGROUND_CITY, cost: 18, cost2p: 18},
    {name: CardName.BUSINESS_NETWORK, cost: 1, cost2p: 4},
    {name: CardName.INVENTORS_GUILD, cost: 7, cost2p: 9},
    {name: CardName.AI_CENTRAL, cost: 21, cost2p: 26},
    {name: CardName.DEVELOPMENT_CENTER, cost: 11, cost2p: 14},
    {name: CardName.MARS_UNIVERSITY, cost: 8, cost2p: 10},
    {name: CardName.OLYMPUS_CONFERENCE, cost: 11, cost2p: 11},
  ] as const) {
    it(`cost of ${run.name}`, () => {
      expect([2, 3, 4].map((players) => cardIn2652(run.name, players).cost)).deep.eq([run.cost2p, run.cost, run.cost]);
    });
  }

  it('Earth Catapult is worth 1 VP', () => {
    expect(cardIn2652(CardName.EARTH_CATAPULT, 3).victoryPoints).eq(1);
    expect(cardIn2652(CardName.EARTH_CATAPULT, 3).metadata.victoryPoints).eq(1);
    expect(newProjectCard(CardName.EARTH_CATAPULT)!.victoryPoints).eq(2);
  });

  it('Underground City needs and uses 1 energy production', () => {
    const [game, player] = testGame(3);
    const card = cardIn2652(CardName.UNDERGROUND_CITY, 3);
    expect(card.canPlay(player)).is.false;

    player.production.override({energy: 1});
    expect(card.canPlay(player)).is.true;
    card.play(player);
    runAllActions(game);
    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    selectSpace.cb(selectSpace.spaces[0]);

    expect(game.board.getCities()).has.length(1);
    expect(player.production.asUnits()).to.include({energy: 0, steel: 2});
  });

  it('Olympus Conference can hold resources from Moon cards', () => {
    const [game, player] = testGame(3, {expansions: {moon: true}});
    const [olympusConference, nanotechIndustries] = [cardIn2652(CardName.OLYMPUS_CONFERENCE, 3), new NanotechIndustries()];
    player.playedCards.push(olympusConference, nanotechIndustries);
    nanotechIndustries.action(player);
    runAllActions(game);
    expect(cast(player.popWaitingFor(), SelectCard).cards).has.members([nanotechIndustries, olympusConference]);

    player.playedCards.remove(nanotechIndustries);
    new DarksideObservatory().action(player);
    expect(olympusConference.resourceCount).eq(1);
  });
});
