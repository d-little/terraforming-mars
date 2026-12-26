import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {Phase} from '@/common/Phase';
import {GameId} from '@/common/Types';
import {Database} from '@/server/database/Database';
import {newProjectCard} from '@/server/createCard';
import {newGameStatistics} from '@/server/GameStatistics';
import {SelfReplicatingRobots} from '@/server/cards/promo/SelfReplicatingRobots';
import {InMemoryDatabase} from './testing/InMemoryDatabase';
import {restoreTestDatabase, setTestDatabase} from './testing/setup';
import {testGame} from './TestGame';

class TestDatabase extends InMemoryDatabase {
  public override saveGameResults() {}
  /** Purging marks the game id as deleted in the `GameLoader` that all tests share. */
  public override purgeUnfinishedGames(): Promise<Array<GameId>> {
    return Promise.resolve([]);
  }
}

function projectCard(name: CardName) {
  const card = newProjectCard(name);
  if (card === undefined) {
    throw new Error(`${name} not found`);
  }
  return card;
}

describe('GameStatistics', () => {
  beforeEach(() => setTestDatabase(new TestDatabase()));
  afterEach(() => restoreTestDatabase());

  it('ranks players by score, then M€, and ties share a place', () => {
    const [game, player, player2, player3, player4] = testGame(4);
    player.setTerraformRating(30);
    player2.setTerraformRating(40);
    player3.setTerraformRating(30);
    player4.setTerraformRating(30);
    player.megaCredits = 5;
    player3.megaCredits = 9;
    player4.megaCredits = 5;

    const statistics = newGameStatistics(game);

    expect(statistics?.players.map((p) => p.place)).deep.eq([3, 1, 2, 3]);
    expect(statistics?.players.map((p) => p.score)).deep.eq([30, 40, 30, 30]);
  });

  it('lists cards left in hand, including those linked to Self-Replicating Robots', () => {
    const [game, player] = testGame(2);
    const robots = new SelfReplicatingRobots();
    robots.targetCards.push(projectCard(CardName.BIOMASS_COMBUSTORS));
    player.playedCards.push(robots);
    player.cardsInHand = [projectCard(CardName.ANTS)];

    expect(newGameStatistics(game)?.players[0].cardsInHand).deep.eq([CardName.ANTS, CardName.BIOMASS_COMBUSTORS]);
  });

  it('is stored when the game ends', async () => {
    const [game, player, player2] = testGame(2);
    player.playCard(projectCard(CardName.SPONSORS));
    player2.setTerraformRating(50);

    game.takeNextFinalGreeneryAction();
    await new Promise((resolve) => setImmediate(resolve));

    expect(game.phase).eq(Phase.END);
    const [statistics] = await Database.getInstance().getGameStatistics();
    expect(statistics.gameId).eq(game.id);
    expect(statistics.players.map((p) => p.place)).deep.eq([2, 1]);
    expect(statistics.cardHistory).deep.eq([{player: player.id, generation: 1, type: 'played', cards: [CardName.SPONSORS]}]);
  });

  it('is not stored for a game without card history', async () => {
    const [game] = testGame(2);
    game.cardHistory = undefined;

    game.takeNextFinalGreeneryAction();
    await new Promise((resolve) => setImmediate(resolve));

    expect(game.phase).eq(Phase.END);
    expect(await Database.getInstance().getGameStatistics()).is.empty;
  });
});
