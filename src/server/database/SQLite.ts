import fs from 'fs';
import path from 'path';
import BetterSqlite3 = require('better-sqlite3');

import {GameIdLedger, IDatabase} from './IDatabase';
import {IGame, Score} from '../IGame';
import {GameOptions} from '../game/GameOptions';
import {GameId, ParticipantId} from '../../common/Types';
import {SerializedGame} from '../SerializedGame';
import {GameStatistics} from '../GameStatistics';
import {daysAgoToSeconds, stringToBoolean} from './utils';
import {MultiMap} from 'mnemonist';
import {Session, SessionId} from '../auth/Session';
import {toID} from '../../common/utils/utils';
import {IncrementalSaves, unpack} from './IncrementalSaves';

export const IN_MEMORY_SQLITE_PATH = ':memory:';

export class SQLite implements IDatabase {
  private _db: BetterSqlite3.Database | undefined;

  protected get db(): BetterSqlite3.Database {
    if (this._db === undefined) {
      throw new Error('attempt to get db before initialize');
    }
    return this._db;
  }

  protected incremental = stringToBoolean(process.env.DB_INCREMENTAL_SAVES, true);
  private readonly incrementalSaves = new IncrementalSaves();

  constructor(private filename: undefined | string = undefined, private throwQuietFailures: boolean = false) {
  }

  public async initialize(): Promise<void> {
    const Database = require('better-sqlite3') as typeof import('better-sqlite3');
    const dbFolder = path.resolve(process.cwd(), './db');
    const dbPath = path.resolve(dbFolder, 'game.db');
    if (this.filename === undefined) {
      this.filename = dbPath;
    }
    if (this.filename !== IN_MEMORY_SQLITE_PATH) {
      if (!fs.existsSync(dbFolder)) {
        fs.mkdirSync(dbFolder);
      }
    }
    this._db = new Database(String(this.filename));
    if (this.filename !== IN_MEMORY_SQLITE_PATH) {
      // Saves append to a write-ahead log rather than rewriting the database file and waiting for the disk each time.
      // A power cut can lose the last few saves, but does not corrupt the file.
      this.db.pragma('journal_mode = WAL');
      this.db.pragma('synchronous = NORMAL');
    }
    await this.asyncRun('CREATE TABLE IF NOT EXISTS games(game_id varchar, players integer, save_id integer, game text, status text default \'running\', created_time timestamp default (strftime(\'%s\', \'now\')), PRIMARY KEY (game_id, save_id))');
    const columns = this.db.pragma('table_info(games)') as Array<{name: string}>;
    if (!columns.some((column) => column.name === 'game_packed')) {
      await this.asyncRun('ALTER TABLE games ADD COLUMN game_packed blob');
      await this.asyncRun('ALTER TABLE games ADD COLUMN base_save_id integer');
    }
    await this.asyncRun('CREATE TABLE IF NOT EXISTS participants(game_id varchar, participant varchar, PRIMARY KEY (game_id, participant))');
    await this.asyncRun('CREATE TABLE IF NOT EXISTS game_results(game_id varchar not null, seed_game_id varchar, players integer, generations integer, game_options text, scores text, PRIMARY KEY (game_id))');
    await this.asyncRun(
      `CREATE TABLE IF NOT EXISTS completed_game(
      game_id varchar not null,
      completed_time timestamp not null default (strftime('%s', 'now')),
      PRIMARY KEY (game_id))`);
    await this.asyncRun(
      `CREATE TABLE IF NOT EXISTS game_statistics(
      game_id varchar not null,
      completed_time timestamp not null default (strftime('%s', 'now')),
      statistics text not null,
      PRIMARY KEY (game_id))`);
    await this.asyncRun('DROP TABLE IF EXISTS purges');

    await this.asyncRun(
      `CREATE TABLE IF NOT EXISTS session(
        session_id varchar not null,
        data varchar not null,
        expiration_time timestamp not null,
        PRIMARY KEY (session_id)
      )`);
  }

  public async getPlayerCount(gameId: GameId): Promise<number> {
    const sql = 'SELECT players FROM games WHERE save_id = 0 AND game_id = ? LIMIT 1';
    const row = await this.asyncGet<{players: number}>(sql, [gameId]);
    if (row === undefined) {
      throw new Error(`bad game id ${gameId}`);
    }
    return row.players;
  }

  public async getGameIds(): Promise<Array<GameId>> {
    const sql = 'SELECT distinct game_id game_id FROM games';
    const rows = await this.asyncAll<{game_id: GameId}>(sql, []);
    return rows.map((row) => row.game_id);
  }

  saveGameResults(gameId: GameId, players: number, generations: number, gameOptions: GameOptions, scores: Array<Score>): void {
    try {
      this.db.prepare(
        'INSERT INTO game_results (game_id, seed_game_id, players, generations, game_options, scores) VALUES(?, ?, ?, ?, ?, ?)',
      ).run([gameId, gameOptions.clonedGamedId, players, generations, JSON.stringify(gameOptions), JSON.stringify(scores)]);
    } catch (err) {
      console.error('SQLite:saveGameResults', err);
      throw err;
    }
  }

  public async saveGameStatistics(statistics: GameStatistics): Promise<void> {
    await this.asyncRun(
      `INSERT INTO game_statistics (game_id, statistics) VALUES (?, ?)
      ON CONFLICT (game_id) DO UPDATE SET statistics = excluded.statistics`,
      [statistics.gameId, JSON.stringify(statistics)]);
  }

  public async getGameStatistics(): Promise<Array<GameStatistics>> {
    const rows = await this.asyncAll<{statistics: string}>('SELECT statistics FROM game_statistics ORDER BY completed_time, rowid');
    return rows.map((row) => JSON.parse(row.statistics));
  }

  public async getGame(gameId: GameId): Promise<SerializedGame> {
    // Retrieve last save from database
    const row = await this.asyncGet<{save_id: number}>('SELECT save_id FROM games WHERE game_id = ? ORDER BY save_id DESC LIMIT 1', [gameId]);
    if (row === undefined) {
      throw new Error(`bad game id ${gameId}`);
    }
    return this.getGameVersion(gameId, row.save_id);
  }

  public async getGameId(participantId: ParticipantId): Promise<GameId> {
    const participant = await this.asyncGet<{game_id: GameId}>('SELECT game_id FROM participants WHERE participant = ?', [participantId]);
    if (participant !== undefined) {
      return participant.game_id;
    }
    // Default sql is for player id;
    let sql = 'SELECT game_id from games, json_each(games.game, \'$.players\') e where json_extract(e.value, \'$.id\') = ?';
    if (participantId.charAt(0) === 's') {
      sql = 'SELECT game_id from games where json_extract(games.game, \'$.spectatorId\') = ?';
    } else if (participantId.charAt(0) !== 'p') {
      throw new Error(`id ${participantId} is neither a player id or spectator id`);
    }

    const row = await this.asyncGet<{game_id: GameId}>(sql, [participantId]);
    if (row === undefined) {
      throw new Error(`No game id found for participant id ${participantId}`);
    }
    return row.game_id;
  }

  public async getSaveIds(gameId: GameId): Promise<Array<number>> {
    const rows = await this.asyncAll<{save_id: number}>('SELECT distinct save_id FROM games WHERE game_id = ?', [gameId]);
    return rows.map((row) => row.save_id);
  }

  public async getGameVersion(gameId: GameId, saveId: number): Promise<SerializedGame> {
    const sql = `SELECT games.game, games.game_packed, games.base_save_id, base.game_packed base_packed
      FROM games
      LEFT JOIN games base ON base.game_id = games.game_id AND base.save_id = games.base_save_id
      WHERE games.game_id = ? and games.save_id = ?`;
    const row = await this.asyncGet<{game: string | null, game_packed: Buffer | null, base_save_id: number | null, base_packed: Buffer | null}>(sql, [gameId, saveId]);
    if (row === undefined) {
      throw new Error(`Game ${gameId} not found`);
    }
    if (row.game_packed !== null) {
      if (row.base_save_id !== null && row.base_packed === null) {
        throw new Error(`base save ${row.base_save_id} is missing`);
      }
      return JSON.parse(unpack(row.game_packed, row.base_packed ?? undefined));
    }
    return JSON.parse(row.game as string);
  }

  async getMaxSaveId(gameId: GameId): Promise<number> {
    const row = await this.asyncGet<{save_id: number}>('SELECT MAX(save_id) AS save_id FROM games WHERE game_id = ?', [gameId]);
    if (row === undefined) {
      throw new Error(`bad game id ${gameId}`);
    }
    return row.save_id;
  }

  async markFinished(gameId: GameId): Promise<void> {
    const promise1 = this.asyncRun('INSERT into completed_game (game_id) values (?)', [gameId]);
    const promise2 = this.asyncRun('UPDATE games SET status = \'finished\' WHERE game_id = ?', [gameId]);
    await Promise.all([promise1, promise2]);
  }


  async purgeUnfinishedGames(maxGameDays: string | undefined = process.env.MAX_GAME_DAYS): Promise<Array<GameId>> {
    // Purge unfinished games older than MAX_GAME_DAYS days. If this .env variable is not present, unfinished games will not be purged.
    if (maxGameDays !== undefined) {
      const dateToSeconds = daysAgoToSeconds(maxGameDays, 0);
      const selectResult = await this.asyncAll<{game_id: GameId}>('SELECT DISTINCT game_id game_id FROM games WHERE created_time < ? and status = \'running\'', [dateToSeconds]);
      let gameIds = selectResult.map((row) => row.game_id);
      if (gameIds.length > 1000) {
        console.log('Truncated purge to 1000 games.');
        gameIds = gameIds.slice(0, 1000);
      } else {
        console.log(`${gameIds.length} games to be purged.`);
      }

      if (gameIds.length > 0) {
        console.log(`About to purge ${gameIds.length} games`);
        const placeholders = gameIds.map(() => '?').join(', ');
        const deleteResult = await this.asyncRun(`DELETE FROM games WHERE game_id in ( ${placeholders} )`, [...gameIds]);
        console.log(`Purged ${deleteResult.changes} rows from games`);
        const deleteParticipantsResult = await this.asyncRun(`DELETE FROM participants WHERE game_id in ( ${placeholders} )`, [...gameIds]);
        console.log(`Purged ${deleteParticipantsResult.changes} rows from participants`);
      }
      return gameIds;
    } else {
      return Promise.resolve([]);
    }
  }

  async compressCompletedGames(compressCompletedGamesDays: string | undefined = process.env.COMPRESS_COMPLETED_GAMES_DAYS): Promise<void> {
    if (compressCompletedGamesDays === undefined) {
      return;
    }
    const dateToSeconds = daysAgoToSeconds(compressCompletedGamesDays, 0);
    const selectResult = await this.asyncAll<{game_id: GameId}>('SELECT DISTINCT game_id FROM completed_game WHERE completed_time < ?', [dateToSeconds]);
    const gameIds = selectResult.map((row) => row.game_id);
    console.log(`${gameIds.length} completed games to be compressed.`);
    if (gameIds.length > 1000) {
      gameIds.length = 1000;
      console.log('Compressing 1000 games.');
    }
    for (const gameId of gameIds) {
      // This isn't using await because nothing really depends on it.
      this.compressCompletedGame(gameId);
    }
  }

  async compressCompletedGame(gameId: GameId): Promise<BetterSqlite3.RunResult> {
    const maxSaveId = await this.getMaxSaveId(gameId);
    return this.asyncRun(
      `DELETE FROM games WHERE game_id = ? AND save_id < ? AND save_id > 0
      AND save_id NOT IN (SELECT base_save_id FROM games WHERE game_id = ? AND save_id = ? AND base_save_id IS NOT NULL)`,
      [gameId, maxSaveId, gameId, maxSaveId])
      .then(() => {
        return this.asyncRun('DELETE FROM completed_game where game_id = ?', [gameId]);
      });
  }

  async saveGame(game: IGame): Promise<void> {
    if (this.incremental) {
      await this.saveIncremental(game);
      return;
    }
    const gameJSON = JSON.stringify(game.serialize());

    // This app has a bad habit of re-saving the same state. It hasn't been fully cleaned, but OK.
    // If this is the first time we're saving the game, then store the participants. No need
    // to store them again.
    const isFirstSave = game.lastSaveId === 0 &&
      await this.asyncGet<unknown>('SELECT 1 FROM games WHERE game_id = ? AND save_id = 0', [game.id]) === undefined;

    // Insert
    await this.runQuietly(
      `INSERT INTO games (game_id, save_id, game, players) VALUES (?, ?, ?, ?)
      ON CONFLICT (game_id, save_id) DO UPDATE SET game = excluded.game, game_packed = NULL, base_save_id = NULL`,
      [game.id, game.lastSaveId, gameJSON, game.players.length]);

    if (isFirstSave) {
      await this.storeGameParticipants(game);
    }

    // This must occur after the save.
    game.lastSaveId++;
  }

  // Stores the save and advances lastSaveId before the first await, so that saves in quick succession
  // each get their own id.
  private async saveIncremental(game: IGame): Promise<void> {
    const saveId = game.lastSaveId;
    const save = this.incrementalSaves.pack(game, saveId, game.generation, JSON.stringify(game.serialize()));
    try {
      this.db.prepare(
        `INSERT INTO games (game_id, save_id, game_packed, base_save_id, players) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT (game_id, save_id) DO UPDATE SET game = NULL, game_packed = excluded.game_packed, base_save_id = excluded.base_save_id`,
      ).run(game.id, saveId, save.data, save.baseId ?? null, game.players.length);
    } catch (err) {
      console.error('SQLite:saveGame', err);
      if (this.throwQuietFailures) {
        throw err;
      }
      // The next save reuses the id, because undo counts saves and expects no gaps.
      return;
    }
    this.incrementalSaves.stored(game, game.generation, save);
    game.lastSaveId = saveId + 1;

    if (saveId === 0) {
      await this.storeGameParticipants(game);
    }
  }

  private async storeGameParticipants(game: IGame): Promise<void> {
    const participantIds: Array<ParticipantId> = game.players.map(toID);
    if (game.spectatorId) {
      participantIds.push(game.spectatorId);
    }
    try {
      await this.storeParticipants({gameId: game.id, participantIds: participantIds});
    } catch (e) {
      console.error(e);
    }
  }

  deleteGameNbrSaves(gameId: GameId, rollbackCount: number): Promise<void> {
    if (rollbackCount <= 0) {
      console.error(`invalid rollback count for ${gameId}: ${rollbackCount}`);
      // Should this be an error?
      return Promise.resolve();
    }
    return this.runQuietly('DELETE FROM games WHERE rowid IN (SELECT rowid FROM games WHERE game_id = ? ORDER BY save_id DESC LIMIT ?)', [gameId, rollbackCount]);
  }

  public stats(): Promise<{[key: string]: string | number}> {
    const size = this.filename === IN_MEMORY_SQLITE_PATH ? -1 : fs.statSync(String(this.filename)).size;

    return Promise.resolve({
      type: 'SQLite',
      path: String(this.filename),
      size_bytes: size,
    });
  }

  public async storeParticipants(entry: GameIdLedger): Promise<void> {
    // Sequence of '(?, ?)' pairs.
    const placeholders = entry.participantIds.map(() => '(?, ?)').join(', ');
    // Sequence of [game_id, id] pairs.
    const values: Array<GameId | ParticipantId> = entry.participantIds.map((participant) => [entry.gameId, participant]).flat();

    await this.asyncRun('INSERT INTO participants (game_id, participant) VALUES ' + placeholders + ' ON CONFLICT (game_id, participant) DO NOTHING', values);
  }

  public async getParticipants(): Promise<Array<GameIdLedger>> {
    const rows = await this.asyncAll<{game_id: GameId, participant: ParticipantId}>('SELECT game_id, participant FROM participants');
    const multimap = new MultiMap<GameId, ParticipantId>();
    rows.forEach((row) => multimap.set(row.game_id, row.participant));
    const result: Array<GameIdLedger> = [];
    multimap.forEachAssociation((participantIds, gameId) => {
      result.push({gameId, participantIds});
    });
    return result;
  }

  public async createSession(session: Session): Promise<void> {
    await this.asyncRun('INSERT INTO session (session_id, data, expiration_time) VALUES(?, ?, ?)', [session.id, JSON.stringify(session.data), session.expirationTimeMillis / 1000]);
  }

  public async deleteSession(sessionId: SessionId): Promise<void> {
    await this.asyncRun('DELETE FROM session where session_id = ?', [sessionId]);
  }

  public async deleteExpiredSessions(): Promise<number> {
    const expired = await this.asyncAll<{session_id: SessionId}>('SELECT session_id FROM session where expiration_time <= ?', [Date.now() / 1000]);
    await this.asyncRun('DELETE FROM session where expiration_time <= ?', [Date.now() / 1000]);
    return expired.length;
  }

  async getSessions(): Promise<Array<Session>> {
    const selectResult = await this.asyncAll<{session_id: SessionId, data: string, expiration_time: number}>('SELECT session_id, data, expiration_time FROM session where expiration_time > ?', [Date.now() / 1000]);
    return selectResult.map((row) => {
      return {
        id: row.session_id,
        data: JSON.parse(row.data),
        expirationTimeMillis: row.expiration_time * 1000,
      };
    });
  }

  protected asyncRun(sql: string, params?: ReadonlyArray<unknown>): Promise<BetterSqlite3.RunResult> {
    try {
      const stmt = this.db.prepare<unknown[], BetterSqlite3.RunResult>(sql);
      const result = params !== undefined ? stmt.run(params) : stmt.run();
      return Promise.resolve(result);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  protected asyncGet<T>(sql: string, params?: ReadonlyArray<unknown>): Promise<T | undefined> {
    try {
      const stmt = this.db.prepare<unknown[], T>(sql);
      const row = params !== undefined ? stmt.get(params) : stmt.get();
      return Promise.resolve(row);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  protected asyncAll<T>(sql: string, params?: ReadonlyArray<unknown>): Promise<Array<T>> {
    try {
      const stmt = this.db.prepare<unknown[], T>(sql);
      const rows = params !== undefined ? stmt.all(params) : stmt.all();
      return Promise.resolve(rows);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  // Run the given SQL but do not return errors.
  protected async runQuietly(sql: string, params: ReadonlyArray<unknown> = []): Promise<void> {
    try {
      await this.asyncRun(sql, params);
    } catch (err) {
      console.error(err);
      console.error('for sql: ' + sql);
      if (this.throwQuietFailures) {
        throw err;
      }
    }
  }
}
