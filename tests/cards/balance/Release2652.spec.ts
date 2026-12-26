import {expect} from 'chai';
import {OrOptions} from '@/server/inputs/OrOptions';
import {Warmonger} from '@/server/awards/terraCimmeria/Warmonger';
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
    {name: CardName.SABOTAGE, cost: 1, cost2p: 1},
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

  it('Sabotage counts for Warmonger', () => {
    expect(Warmonger.include(cardIn2652(CardName.SABOTAGE, 3))).is.true;
  });

  for (const run of [
    {players: 3, expected: 2},
    {players: 2, expected: 0},
  ] as const) {
    it('M€ gained from Sabotage ' + JSON.stringify(run), () => {
      const [game, player, player2] = testGame(run.players);
      player2.megaCredits = 10;
      const orOptions = cast(cardIn2652(CardName.SABOTAGE, run.players).play(player), OrOptions);
      orOptions.options[0].cb();
      runAllActions(game);

      expect(player2.megaCredits).eq(3);
      expect(player.megaCredits).eq(run.expected);
    });
  }

  it('Sabotage gives M€ when there is nothing to remove', () => {
    const [game, player] = testGame(3);
    cast(cardIn2652(CardName.SABOTAGE, 3).play(player), undefined);
    runAllActions(game);
    expect(player.megaCredits).eq(2);
  });
});
