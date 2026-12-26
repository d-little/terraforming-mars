import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {GameId} from '@/common/Types';
import {statusCode} from '@/common/http/statusCode';
import {zip} from '@/common/utils/utils';
import {newGameStatistics} from '@/server/GameStatistics';
import {newProjectCard} from '@/server/createCard';
import {ApiCardStatistics} from '@/server/routes/ApiCardStatistics';
import {addTestReleases, removeTestReleases} from '../testing/balanceReleases';
import {InMemoryDatabase} from '../testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';
import {testGame} from '../TestGame';
import {MockResponse} from './HttpMocks';
import {RouteTestScaffolding} from './RouteTestScaffolding';

describe('ApiCardStatistics', () => {
  let res: MockResponse;
  let scaffolding: RouteTestScaffolding;
  let db: InMemoryDatabase;

  beforeEach(() => {
    scaffolding = new RouteTestScaffolding();
    res = new MockResponse();
    db = new InMemoryDatabase();
    setTestDatabase(db);
  });

  afterEach(() => restoreTestDatabase());

  it('validates server id', async () => {
    scaffolding.url = '/api/card-statistics';
    await scaffolding.get(ApiCardStatistics.INSTANCE, res);
    expect(res.statusCode).eq(statusCode.forbidden);
  });

  it('is empty without finished games', async () => {
    scaffolding.url = '/api/card-statistics?serverId=1';
    await scaffolding.get(ApiCardStatistics.INSTANCE, res);
    expect(res.content).eq('');
  });

  it('has a row for each card of each player', async () => {
    const [game, player, player2] = testGame(2);
    const ants = newProjectCard(CardName.ANTS)!;
    const birds = newProjectCard(CardName.BIRDS)!;
    player.setTerraformRating(30);
    player2.setTerraformRating(25);
    game.recordCards(player, 'bought', [ants, birds]);
    game.recordCards(player2, 'skipped', [ants]);
    game.generation = 3;
    game.recordCards(player, 'played', [ants]);
    player.cardsInHand = [birds];
    const statistics = newGameStatistics(game)!;
    await db.saveGameStatistics({...statistics, gameId: 'game,"1"' as GameId});

    scaffolding.url = '/api/card-statistics?serverId=1';
    await scaffolding.get(ApiCardStatistics.INSTANCE, res);

    expect(res.headers.get('Content-Type')).eq('text/csv; charset=utf-8');
    const [header, ...lines] = res.content.replace('\uFEFF', '').trimEnd().split('\r\n');
    expect(lines).has.length(3);
    expect(lines.every((line) => line.startsWith('"game,""1""",'))).is.true;
    const columns = header.split(',').slice(1);
    const rows = lines.map((line) => Object.fromEntries(zip(columns, line.replace('"game,""1""",', '').split(','))));
    expect(rows[0]).to.include({
      player_id: player.id, player_count: '2', generations: '3', board: 'Tharsis', score: '30', place: '1', score_difference: '2.5',
      balance_version: 'original', balance_for_player_count: 'false', card_version: 'original',
      card: 'Ants', card_type: 'active', bought: '1', played: '1', left_in_hand: '0', bought_generation: '1', played_generation: '3',
    });
    expect(rows[1]).to.include({card: 'Birds', bought: '1', played: '0', left_in_hand: '1', played_generation: ''});
    expect(rows[2]).to.include({player_id: player2.id, card: 'Ants', skipped: '1', bought: '0', place: '2', score_difference: '-2.5'});
  });

  it('shows the version of a rebalanced card', async () => {
    addTestReleases();
    try {
      const [game, player] = testGame(2, {balanceVersion: '2652.1', balancePlayers: 2});
      game.recordCards(player, 'bought', [newProjectCard('Algae:2652.1-2p' as CardName)!]);
      await db.saveGameStatistics(newGameStatistics(game)!);

      scaffolding.url = '/api/card-statistics?serverId=1';
      await scaffolding.get(ApiCardStatistics.INSTANCE, res);
    } finally {
      removeTestReleases();
    }

    const [header, line] = res.content.replace('\uFEFF', '').split('\r\n');
    expect(Object.fromEntries(zip(header.split(','), line.split(',')))).to.include({
      balance_version: '2652.1', balance_for_player_count: 'true', card: 'Algae', card_version: '2652.1-2p', card_type: 'automated',
    });
  });
});
