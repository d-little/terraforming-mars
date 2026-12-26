import {expect} from 'chai';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SpaceName} from '@/common/boards/SpaceName';
import {WildlifeSponsors} from '@/server/cards/community/WildlifeSponsors';
import {ExportConvoy} from '@/server/cards/underworld/ExportConvoy';
import {Payment} from '@/common/inputs/Payment';
import {SelectCard} from '@/server/inputs/SelectCard';
import {DarksideObservatory} from '@/server/cards/moon/DarksideObservatory';
import {NanotechIndustries} from '@/server/cards/moon/NanotechIndustries';
import {AmazonisEngineer} from '@/server/awards/amazonisPlanitia/AmazonisEngineer';
import {Warmonger} from '@/server/awards/terraCimmeria/Warmonger';
import {SpaceType} from '@/common/boards/SpaceType';
import {TileType} from '@/common/TileType';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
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
    {name: CardName.RESTRICTED_AREA, cost: 11, cost2p: 15},
    {name: CardName.MINING_RIGHTS, cost: 12, cost2p: 12},
    {name: CardName.MINING_AREA, cost: 6, cost2p: 6},
    {name: CardName.ASTEROID_MINING_CONSORTIUM, cost: 13, cost2p: 15},
    {name: CardName.NUCLEAR_ZONE, cost: 12, cost2p: 12},
    {name: CardName.NATURAL_PRESERVE, cost: 11, cost2p: 11},
    {name: CardName.GIANT_ICE_ASTEROID, cost: 38, cost2p: 38},
    {name: CardName.SPACE_ELEVATOR, cost: 29, cost2p: 29},
    {name: CardName.MASS_CONVERTER, cost: 10, cost2p: 10},
    {name: CardName.EARTH_OFFICE, cost: 3, cost2p: 3},
    {name: CardName.ELECTRO_CATAPULT, cost: 19, cost2p: 19},
    {name: CardName.MEDIA_GROUP, cost: 8, cost2p: 8},
    {name: CardName.OLYMPUS_CONFERENCE, cost: 11, cost2p: 11},
    {name: CardName.PSYCHROPHILES, cost: 3, cost2p: 3},
    {name: CardName.PETS, cost: 10, cost2p: 8},
    {name: CardName.PROTECTED_HABITATS, cost: 5, cost2p: 3},
    {name: CardName.ROVER_CONSTRUCTION, cost: 8, cost2p: 6},
    {name: CardName.LAVA_TUBE_SETTLEMENT, cost: 13, cost2p: 13},
    {name: CardName.PHOBOS_SPACE_HAVEN, cost: 23, cost2p: 23},
    {name: CardName.SEARCH_FOR_LIFE, cost: 3, cost2p: 1},
    {name: CardName.SF_MEMORIAL, cost: 5, cost2p: 5},
    {name: CardName.COLONIZER_TRAINING_CAMP, cost: 7, cost2p: 7},
    {name: CardName.URBANIZED_AREA, cost: 10, cost2p: 8},
    {name: CardName.HACKERS, cost: 3, cost2p: 3},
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

  it('Mining Rights places its own tile', () => {
    const [game, player] = testGame(3);
    const space = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.includes(SpaceBonus.STEEL) && !s.bonus.includes(SpaceBonus.TITANIUM))!;
    cast(cardIn2652(CardName.MINING_RIGHTS, 3).play(player), SelectSpace).cb(space);
    runAllActions(game);

    expect(space.tile?.tileType).eq(TileType.MINING_RIGHTS);
    expect(player.production.steel).eq(1);
  });

  it('Mining Area places its own tile', () => {
    const [game, player] = testGame(3);
    const space = game.board.getAvailableSpacesOnLand(player).find((s) => s.bonus.includes(SpaceBonus.STEEL) && !s.bonus.includes(SpaceBonus.TITANIUM))!;
    const neighbor = game.board.getAdjacentSpaces(space).find((s) => s.spaceType === SpaceType.LAND && s.tile === undefined)!;
    game.simpleAddTile(player, neighbor, {tileType: TileType.GREENERY});
    cast(cardIn2652(CardName.MINING_AREA, 3).play(player), SelectSpace).cb(space);
    runAllActions(game);

    expect(space.tile?.tileType).eq(TileType.MINING_AREA);
    expect(player.production.steel).eq(1);
  });

  it('Asteroid Mining Consortium counts for Warmonger', () => {
    expect(Warmonger.include(cardIn2652(CardName.ASTEROID_MINING_CONSORTIUM, 2))).is.true;
  });

  it('Asteroid Mining Consortium counts for Engineer', () => {
    const [/* game */, player] = testGame(2);
    player.playedCards.push(cardIn2652(CardName.ASTEROID_MINING_CONSORTIUM, 2));
    expect(new AmazonisEngineer().getScore(player)).eq(1);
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

  it('Psychrophiles can pay for plant cards', () => {
    const [/* game */, player] = testGame(3);
    const psychrophiles = cardIn2652(CardName.PSYCHROPHILES, 3);
    player.playedCards.push(psychrophiles);
    psychrophiles.resourceCount = 2;
    expect(player.getSpendable('microbes')).eq(2);
    player.pay(Payment.of({microbes: 1}));
    expect(psychrophiles.resourceCount).eq(1);
  });

  it('Pets gains animals from cities, and Export Convoy cannot take them', () => {
    const [game, player] = testGame(2, {expansions: {underworld: true}});
    const pets = cardIn2652(CardName.PETS, 2);
    player.playedCards.push(pets);
    pets.resourceCount = 2;
    game.addCity(player, game.board.getAvailableSpacesForCity(player)[0]);
    runAllActions(game);

    expect(pets.resourceCount).eq(3);
    expect(new ExportConvoy().animalCards(player)).is.empty;
  });

  it('Protected Habitats protects plants and shows an animal', () => {
    const [/* game */, player, player2] = testGame(2);
    const card = cardIn2652(CardName.PROTECTED_HABITATS, 2);
    expect(player.plantsAreProtected()).is.false;
    player.playedCards.push(card);

    expect(player.plantsAreProtected()).is.true;
    expect(player2.plantsAreProtected()).is.false;
    expect(WildlifeSponsors.hasAnimalIcon(card)).is.true;
  });

  it('Phobos Space Haven places its city', () => {
    const [game, player] = testGame(3);
    cast(cardIn2652(CardName.PHOBOS_SPACE_HAVEN, 3).play(player), undefined);
    runAllActions(game);
    expect(game.board.getSpaceOrThrow(SpaceName.PHOBOS_SPACE_HAVEN).tile?.tileType).eq(TileType.CITY);
    expect(player.production.titanium).eq(1);
  });

  it('Search For Life is worth 3 VP once life is found', () => {
    const [/* game */, player] = testGame(2);
    const card = cardIn2652(CardName.SEARCH_FOR_LIFE, 2);
    expect(card.getVictoryPoints(player)).eq(0);
    card.resourceCount = 1;
    expect(card.getVictoryPoints(player)).eq(3);
  });

  it('Hackers counts for Warmonger', () => {
    expect(Warmonger.include(cardIn2652(CardName.HACKERS, 3))).is.true;
  });

  it('Hackers costs no VP', () => {
    const [/* game */, player] = testGame(3);
    expect(cardIn2652(CardName.HACKERS, 3).getVictoryPoints(player)).eq(0);
    expect(cardIn2652(CardName.HACKERS, 2).getVictoryPoints(player)).eq(-1);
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
