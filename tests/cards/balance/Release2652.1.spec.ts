import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {baseCardName, versionedCardName} from '@/common/cards/CardVersion';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {cast} from '@/common/utils/utils';
import {Game} from '@/server/Game';
import {GameCards} from '@/server/GameCards';
import {cardNameInBalance} from '@/server/cards/balance/CardVersions';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {RoboticWorkforce} from '@/server/cards/base/RoboticWorkforce';
import {newCard, newCorporationCard, newPrelude, newProjectCard} from '@/server/createCard';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectPayment} from '@/server/inputs/SelectPayment';
import {Payment} from '@/common/inputs/Payment';
import {assertPlaceCity} from '../../assertions';
import {testGame} from '../../TestGame';
import {addCity, runAllActions} from '../../TestingUtils';
import {IActionCard} from '@/server/cards/ICard';

const RELEASE = '2652.1';

function projectCard(name: CardName) {
  return newProjectCard(versionedCardName(name, RELEASE))!;
}

function corporation(name: CardName): ICorporationCard {
  return newCorporationCard(versionedCardName(name, RELEASE))!;
}

describe('balance release 2652.1', () => {
  for (const run of [
    {name: CardName.AI_CENTRAL, cost: 23, cost2p: 26},
    {name: CardName.KELP_FARMING, cost: 19, cost2p: 19},
    {name: CardName.ARCTIC_ALGAE, cost: 14, cost2p: 14},
    {name: CardName.RESEARCH, cost: 12, cost2p: 12},
    {name: CardName.INDUSTRIAL_CENTER, cost: 4, cost2p: 4},
    {name: CardName.FUSION_POWER, cost: 12, cost2p: 12},
    {name: CardName.GHG_FACTORIES, cost: 9, cost2p: 9},
    {name: CardName.SOLAR_POWER, cost: 9, cost2p: 9},
    {name: CardName.SOLETTA, cost: 31, cost2p: 31},
    {name: CardName.UNDERGROUND_DETONATIONS, cost: 2, cost2p: 2},
    {name: CardName.POWER_GRID, cost: 15, cost2p: 15},
    {name: CardName.ENERGY_SAVING, cost: 15, cost2p: 15},
    {name: CardName.SOIL_FACTORY, cost: 10, cost2p: 10},
  ] as const) {
    it(`cost of ${run.name}`, () => {
      const costs = [2, 3, 4].map((players) => newProjectCard(cardNameInBalance(run.name, RELEASE, players))!.cost);
      expect(costs).deep.eq([run.cost2p, run.cost, run.cost]);
    });
  }

  it('keeps the changes of the release before it', () => {
    expect(cardNameInBalance(CardName.EARTH_CATAPULT, RELEASE, 3)).eq('Earth Catapult:2652');
  });

  it('deals the new corporations and preludes', () => {
    const cards = new GameCards({
      ...DEFAULT_GAME_OPTIONS,
      expansions: {...DEFAULT_GAME_OPTIONS.expansions, corpera: true, prelude: true},
      balanceVersion: RELEASE,
    });
    const versions = (names: ReadonlyArray<CardName>) => names.filter((name) => baseCardName(name) !== name);
    expect(versions(cards.getCorporationCards().map((card) => card.name))).to.have.members([
      'Helion:2652.1', 'Inventrix:2652.1', 'PhoboLog:2652.1',
    ]);
    expect(versions(cards.getPreludeCards().map((card) => card.name))).to.have.members([
      'Early Settlement:2652.1', 'Huge Asteroid:2652.1', 'Society Support:2652.1', 'Loan:2652.1',
    ]);
  });

  it('a saved game keeps its corporation and prelude', () => {
    const [game, player] = testGame(2, {balanceVersion: RELEASE});
    player.playedCards.push(corporation(CardName.HELION), newPrelude(versionedCardName(CardName.LOAN, RELEASE))!);
    const restored = Game.deserialize(JSON.parse(JSON.stringify(game.serialize())));
    const cards = restored.getPlayerById(player.id).playedCards.asArray();
    expect(cards.map((card) => [card.name, card.type])).deep.eq([
      ['Helion:2652.1', CardType.CORPORATION],
      ['Loan:2652.1', CardType.PRELUDE],
    ]);
  });

  it('Industrial Center spends 6 M€', () => {
    const [game, player] = testGame(2);
    const card = projectCard(CardName.INDUSTRIAL_CENTER) as unknown as IActionCard;
    player.megaCredits = 5;
    expect(card.canAct(player)).is.false;
    player.megaCredits = 6;
    expect(card.canAct(player)).is.true;
    card.action(player);
    runAllActions(game);
    expect(player.megaCredits).eq(0);
    expect(player.production.steel).eq(1);
  });

  it('Underground Detonations can be paid with steel', () => {
    const [game, player] = testGame(2);
    const card = projectCard(CardName.UNDERGROUND_DETONATIONS) as unknown as IActionCard;
    player.megaCredits = 4;
    player.steel = 1;
    expect(card.canAct(player)).is.false;
    player.steel = 2;
    expect(card.canAct(player)).is.true;
    card.action(player);
    runAllActions(game);
    cast(player.popWaitingFor(), SelectPayment).cb(Payment.of({megacredits: 4, steel: 2}));
    runAllActions(game);
    expect([player.megaCredits, player.steel, player.production.heat]).deep.eq([0, 0, 2]);
  });

  it('Energy Saving has a building tag, which Robotic Workforce can copy', () => {
    const [game, player] = testGame(2);
    const card = projectCard(CardName.ENERGY_SAVING);
    expect(card.tags).deep.eq([Tag.POWER, Tag.BUILDING]);
    addCity(player);
    player.playedCards.push(card);
    player.defer(new RoboticWorkforce().play(player));
    runAllActions(game);
    cast(player.popWaitingFor(), SelectCard).cb([card]);
    runAllActions(game);
    expect(player.production.energy).eq(1);
  });

  it('Soil Factory gives 2 plant production', () => {
    const [/* game */, player] = testGame(2);
    player.production.override({energy: 1});
    const card = projectCard(CardName.SOIL_FACTORY);
    card.play(player);
    expect(player.production.asUnits()).deep.include({energy: 0, plants: 2});
    expect(card.victoryPoints).eq(1);
  });

  for (const run of [
    {name: CardName.KELP_FARMING, what: 'a global requirement', expected: 15},
    {name: CardName.FUSION_POWER, what: 'a tag requirement', expected: 12},
    {name: CardName.SOLAR_POWER, what: 'no requirement', expected: 11},
  ] as const) {
    it(`cost with Inventrix of a card with ${run.what}`, () => {
      const [/* game */, player] = testGame(2);
      const card = newProjectCard(run.name)!;
      player.playedCards.push(newCard(CardName.INVENTRIX));
      expect(player.getCardCost(card)).eq(card.cost);
      player.playedCards.remove(player.playedCards.get(CardName.INVENTRIX)!);
      player.playedCards.push(corporation(CardName.INVENTRIX));
      expect(player.getCardCost(card)).eq(run.expected);
    });
  }

  it('Inventrix keeps its other effects', () => {
    const card = corporation(CardName.INVENTRIX);
    const [game, player] = testGame(2);
    expect(card.startingMegaCredits).eq(45);
    player.playedCards.push(card);
    player.defer(card.initialAction?.(player));
    runAllActions(game);
    expect(player.cardsInHand).has.length(3);
    (game as Game)['temperature'] = 0;
    expect(newProjectCard(CardName.CARETAKER_CONTRACT)!.canPlay(player)).is.true;
    (game as Game)['temperature'] = -4;
    expect(newProjectCard(CardName.CARETAKER_CONTRACT)!.canPlay(player)).is.true;
    (game as Game)['temperature'] = -6;
    expect(newProjectCard(CardName.CARETAKER_CONTRACT)!.canPlay(player)).is.false;
  });

  it('Helion starts with 4 heat production, and can spend heat', () => {
    const [/* game */, player] = testGame(2);
    const card = corporation(CardName.HELION);
    player.playCorporationCard(card);
    expect([player.megaCredits, player.production.heat]).deep.eq([40, 4]);
    expect(player.canUseHeatAsMegaCredits).is.true;
  });

  it('PhoboLog starts with 8 titanium, each worth 1 M€ more', () => {
    const [/* game */, player] = testGame(2);
    const value = player.getTitaniumValue();
    player.playCorporationCard(corporation(CardName.PHOBOLOG));
    expect([player.megaCredits, player.titanium, player.getTitaniumValue()]).deep.eq([30, 8, value + 1]);
  });

  it('Early Settlement gives 3 plants', () => {
    const [game, player] = testGame(2);
    newPrelude(versionedCardName(CardName.EARLY_SETTLEMENT, RELEASE))!.play(player);
    runAllActions(game);
    expect([player.plants, player.production.plants]).deep.eq([3, 1]);
    assertPlaceCity(player, player.popWaitingFor());
  });

  for (const run of [
    {name: CardName.HUGE_ASTEROID, price: 2, production: {heat: 1}},
    {name: CardName.SOCIETY_SUPPORT, price: 3, production: {megacredits: 0, plants: 1, energy: 1, heat: 1}},
  ] as const) {
    it(`${run.name} costs ${run.price} M€`, () => {
      const [game, player] = testGame(2);
      const card = newPrelude(versionedCardName(run.name, RELEASE))!;
      expect(card.startingMegaCredits).eq(-run.price);
      player.megaCredits = run.price - 1;
      expect(card.canPlay(player)).is.false;
      player.megaCredits = run.price;
      expect(card.canPlay(player)).is.true;
      card.play(player);
      runAllActions(game);
      expect(player.megaCredits).eq(0);
      expect(player.production.asUnits()).deep.include(run.production);
    });
  }

  it('Loan gives 32 M€', () => {
    const [/* game */, player] = testGame(2);
    newPrelude(versionedCardName(CardName.LOAN, RELEASE))!.play(player);
    expect([player.megaCredits, player.production.megacredits]).deep.eq([32, -2]);
  });
});
