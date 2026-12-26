import {CardName} from '@/common/cards/CardName';
import {CardTotals, CardTotalsModel, PlayerGroup} from '@/common/cards/CardTotals';
import {CardType} from '@/common/cards/CardType';
import {parseCardVersion} from '@/common/cards/CardVersion';
import {CardEvent} from '@/server/CardHistory';
import {newCorporationCard, newProjectCard} from '@/server/createCard';
import {Database} from '@/server/database/Database';
import {Request} from '@/server/Request';
import {Response} from '@/server/Response';
import * as responses from '@/server/server/responses';
import {Handler} from './Handler';
import {Context} from './IHandler';

/**
 * Totals for each card over all finished games with 2 to 4 players, for the statistics page.
 *
 * Anyone can read them, so they say nothing about separate games or players.
 */
export class ApiCardTotals extends Handler {
  public static readonly INSTANCE = new ApiCardTotals();
  private constructor() {
    super();
  }

  public override async get(_req: Request, res: Response, _ctx: Context): Promise<void> {
    const games: Record<PlayerGroup, number> = {'2': 0, '3-4': 0};
    const totals = new Map<string, CardTotals>();
    for (const game of await Database.getInstance().getGameStatistics()) {
      const count = game.players.length;
      if (count < 2 || count > 4 || game.gameOptions.automa) {
        continue;
      }
      const players = count === 2 ? '2' : '3-4';
      games[players]++;
      for (const player of game.players) {
        const events = game.cardHistory.filter((event) => event.player === player.id);
        for (const name of new Set(events.flatMap((event) => event.cards))) {
          const key = `${name} ${players}`;
          const total = totals.get(key) ?? this.newTotals(name, players);
          totals.set(key, total);
          this.add(total, name, events.filter((event) => event.cards.includes(name)));
        }
      }
    }
    const model: CardTotalsModel = {games, cards: Array.from(totals.values())};
    responses.writeJson(res, model);
  }

  private newTotals(name: CardName, players: PlayerGroup): CardTotals {
    const {baseName, version, players: versionPlayers} = parseCardVersion(name);
    return {
      card: baseName,
      version: versionPlayers === undefined ? version : `${version}-${versionPlayers}p`,
      players,
      dealt: 0,
      kept: 0,
      seen: 0,
      played: 0,
    };
  }

  private add(total: CardTotals, name: CardName, events: ReadonlyArray<CardEvent>) {
    // Opening project cards are paid for. Other opening cards are free.
    const [kept, refused] = this.isProjectCard(name) ? ['bought', 'skipped'] : ['drawn', 'declined'];
    const opening = events.find((event) => event.generation === 1 && (event.type === kept || event.type === refused));
    if (opening !== undefined) {
      total.dealt++;
      if (opening.type === kept) {
        total.kept++;
      }
    }
    total.seen++;
    if (events.some((event) => event.type === 'played')) {
      total.played++;
    }
  }

  private isProjectCard(name: CardName): boolean {
    // `newProjectCard` also finds preludes and CEOs.
    const type = (newProjectCard(name) ?? newCorporationCard(name))?.type;
    return type !== CardType.CORPORATION && type !== CardType.PRELUDE && type !== CardType.CEO;
  }
}
