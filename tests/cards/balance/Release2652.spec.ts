import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {cardNameInBalance} from '@/server/cards/balance/CardVersions';
import {newProjectCard} from '@/server/createCard';

function cardIn2652(name: CardName, players: number) {
  return newProjectCard(cardNameInBalance(name, '2652', players))!;
}

describe('balance release 2652', () => {
  for (const run of [
    {name: CardName.EARTH_CATAPULT, cost: 28, cost2p: 28},
    {name: CardName.RESEARCH_OUTPOST, cost: 22, cost2p: 22},
    {name: CardName.ADVANCED_ALLOYS, cost: 12, cost2p: 12},
    {name: CardName.IMMIGRANT_CITY, cost: 10, cost2p: 10},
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
});
