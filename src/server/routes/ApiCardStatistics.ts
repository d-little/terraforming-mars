import {CardName} from '@/common/cards/CardName';
import {ORIGINAL_BALANCE_VERSION, parseCardVersion} from '@/common/cards/CardVersion';
import {sum} from '@/common/utils/utils';
import {CardEventType} from '@/server/CardHistory';
import {GameStatistics, PlayerStatistics} from '@/server/GameStatistics';
import {newCorporationCard, newProjectCard} from '@/server/createCard';
import {Database} from '@/server/database/Database';
import {Request} from '@/server/Request';
import {Response} from '@/server/Response';
import {Handler} from './Handler';
import {Context} from './IHandler';

const EVENT_TYPES: ReadonlyArray<CardEventType> = [
  'drafted', 'passed', 'bought', 'skipped', 'drawn', 'declined', 'played', 'replayed', 'returned', 'sold', 'discarded',
];

type Row = Record<string, string | number | undefined>;

/** Downloads the card statistics of every finished game as CSV, with one row for each card a player was offered or held in a game. */
export class ApiCardStatistics extends Handler {
  public static readonly INSTANCE = new ApiCardStatistics();
  private constructor() {
    super({validateServerId: true});
  }

  public override async get(_req: Request, res: Response, _ctx: Context): Promise<void> {
    const games = await Database.getInstance().getGameStatistics();
    const rows = games.flatMap((game) => game.players.flatMap((player) => this.rows(game, player)));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="card-statistics.csv"');
    res.end(this.toCsv(rows));
  }

  private rows(game: GameStatistics, player: PlayerStatistics): Array<Row> {
    const events = game.cardHistory.filter((event) => event.player === player.id);
    const averageScore = sum(game.players.map((p) => p.score)) / game.players.length;
    const options = game.gameOptions;
    return Array.from(new Set(events.flatMap((event) => event.cards)), (card) => {
      const cardEvents = events.filter((event) => event.cards.includes(card));
      const firstGeneration = (type: CardEventType) => cardEvents.find((event) => event.type === type)?.generation;
      return {
        game_id: game.gameId,
        completed: new Date(game.completedTimeMs).toISOString(),
        player_count: game.players.length,
        generations: game.generations,
        board: options.boardName,
        expansions: Object.entries(options.expansions).filter(([_name, on]) => on).map(([name]) => name).join(' '),
        draft: String(options.draftVariant),
        initial_draft: String(options.initialDraftVariant),
        automa: String(options.automa),
        balance_version: options.balanceVersion ?? ORIGINAL_BALANCE_VERSION,
        balance_for_player_count: String(options.balancePlayers !== undefined),
        player_id: player.id,
        corporations: player.corporations.join(' + '),
        score: player.score,
        place: player.place,
        score_difference: Number((player.score - averageScore).toFixed(2)),
        card: parseCardVersion(card).baseName,
        card_version: this.cardVersion(card),
        card_type: this.cardType(card),
        ...Object.fromEntries(EVENT_TYPES.map((type) => [type, cardEvents.filter((event) => event.type === type).length])),
        left_in_hand: player.cardsInHand.includes(card) ? 1 : 0,
        bought_generation: firstGeneration('bought'),
        played_generation: firstGeneration('played'),
      };
    });
  }

  /** The part of a stored name after the colon, such as `2652-2p`, or `original`. */
  private cardVersion(name: CardName): string {
    const {version, players} = parseCardVersion(name);
    return players === undefined ? version : `${version}-${players}p`;
  }

  // `newProjectCard` also finds preludes and CEOs.
  private cardType(name: CardName): string | undefined {
    return (newProjectCard(name) ?? newCorporationCard(name))?.type;
  }

  private toCsv(rows: ReadonlyArray<Row>): string {
    if (rows.length === 0) {
      return '';
    }
    const columns = Object.keys(rows[0]);
    const lines = [columns, ...rows.map((row) => columns.map((column) => row[column]))]
      .map((values) => values.map((value) => this.quote(String(value ?? ''))).join(','));
    // Excel needs the byte order mark to read card names such as CO² Reducers.
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  private quote(value: string): string {
    return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  }
}
