import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {CardTotalsModel} from '@/common/cards/CardTotals';
import {newGameStatistics} from '@/server/GameStatistics';
import {newCorporationCard, newProjectCard} from '@/server/createCard';
import {ApiCardTotals} from '@/server/routes/ApiCardTotals';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';
import {testGame} from '../TestGame';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';

describe('ApiCardTotals', () => {
  let db: InMemoryDatabase;

  beforeEach(() => {
    db = new InMemoryDatabase();
    setTestDatabase(db);
  });

  afterEach(() => restoreTestDatabase());

  async function getTotals(): Promise<{model: CardTotalsModel, text: string}> {
    const scaffolding = new RouteTestScaffolding();
    const res = new MockResponse();
    scaffolding.url = '/api/card-totals';
    await scaffolding.get(ApiCardTotals.INSTANCE, res);
    return {model: JSON.parse(res.content), text: res.content};
  }

  it('is empty without finished games', async () => {
    expect((await getTotals()).model).deep.eq({games: {'2': 0, '3-4': 0}, cards: []});
  });

  it('counts each player once, without identifying anyone', async () => {
    const [game, player, player2, player3] = testGame(3);
    const ants = newProjectCard(CardName.ANTS)!;
    const catapult = newProjectCard('Earth Catapult:2652' as CardName)!;
    const ecoline = newCorporationCard(CardName.ECOLINE)!;
    game.recordCards(player, 'bought', [ants]);
    game.recordCards(player, 'drawn', [ecoline]);
    game.recordCards(player2, 'skipped', [ants]);
    game.recordCards(player2, 'declined', [ecoline]);
    game.generation = 4;
    game.recordCards(player, 'played', [ants]);
    game.recordCards(player, 'replayed', [ants]);
    game.recordCards(player3, 'passed', [ants]);
    game.recordCards(player3, 'bought', [catapult]);
    await db.saveGameStatistics(newGameStatistics(game)!);

    const {model, text} = await getTotals();

    expect(model.games).deep.eq({'2': 0, '3-4': 1});
    expect(model.cards).to.have.deep.members([
      {card: CardName.ANTS, version: 'original', players: '3-4', dealt: 2, kept: 1, seen: 3, played: 1},
      {card: CardName.ECOLINE, version: 'original', players: '3-4', dealt: 2, kept: 1, seen: 2, played: 0},
      {card: CardName.EARTH_CATAPULT, version: '2652', players: '3-4', dealt: 0, kept: 0, seen: 1, played: 0},
    ]);
    expect(text).does.not.contain(player.id);
    expect(text).does.not.contain(game.id);
  });

  it('leaves out solo games', async () => {
    const [game, player] = testGame(1);
    game.recordCards(player, 'bought', [newProjectCard(CardName.ANTS)!]);
    await db.saveGameStatistics(newGameStatistics(game)!);
    expect((await getTotals()).model).deep.eq({games: {'2': 0, '3-4': 0}, cards: []});
  });
});
