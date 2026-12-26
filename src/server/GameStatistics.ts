import {CardName} from '@/common/cards/CardName';
import {GameId, PlayerId} from '@/common/Types';
import {sum, toName} from '@/common/utils/utils';
import {CardEvent} from './CardHistory';
import {GameOptions} from './game/GameOptions';
import {IGame} from './IGame';
// Only the type, because importing the class makes a circular import.
import type {SelfReplicatingRobots} from './cards/promo/SelfReplicatingRobots';

export type PlayerStatistics = {
  id: PlayerId;
  corporations: ReadonlyArray<CardName>;
  score: number;
  /** Breaks ties between equal scores. */
  megacredits: number;
  /** 1 for the winner. Players who are still tied after counting M€ share a place. Ignores MarsBot. */
  place: number;
  /** Project cards never played, including those linked to Self-Replicating Robots. */
  cardsInHand: ReadonlyArray<CardName>;
};

/** Everything kept about a finished game for judging card balance. */
export type GameStatistics = {
  gameId: GameId;
  completedTimeMs: number;
  generations: number;
  gameOptions: GameOptions;
  players: ReadonlyArray<PlayerStatistics>;
  cardHistory: ReadonlyArray<CardEvent>;
};

/** Summarizes a game at its end, or returns undefined if it has no card history. */
export function newGameStatistics(game: IGame): GameStatistics | undefined {
  if (game.cardHistory === undefined) {
    return undefined;
  }
  const results = game.players.map((player) => ({player, score: player.getVictoryPoints().total}));
  return {
    gameId: game.id,
    completedTimeMs: Date.now(),
    generations: game.generation,
    gameOptions: game.gameOptions,
    players: results.map(({player, score}) => {
      const robots = player.tableau.get(CardName.SELF_REPLICATING_ROBOTS) as SelfReplicatingRobots | undefined;
      const playersAhead = sum(results.map((other) => {
        return other.score > score || (other.score === score && other.player.megaCredits > player.megaCredits) ? 1 : 0;
      }));
      return {
        id: player.id,
        corporations: player.playedCards.corporations().map(toName),
        score,
        megacredits: player.megaCredits,
        place: playersAhead + 1,
        cardsInHand: [...player.cardsInHand, ...(robots?.targetCards ?? [])].map(toName),
      };
    }),
    cardHistory: game.cardHistory,
  };
}
