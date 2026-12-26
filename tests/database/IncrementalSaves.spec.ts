import fs from 'fs';
import os from 'os';
import path from 'path';
import BetterSqlite3 = require('better-sqlite3');
import {expect} from 'chai';
import {IncrementalSaves, PackedSave, unpack} from '../../src/server/database/IncrementalSaves';
import {IN_MEMORY_SQLITE_PATH, SQLite} from '../../src/server/database/SQLite';
import {IGame} from '../../src/server/IGame';
import {Game} from '../../src/server/Game';
import {testGame} from '../TestGame';

class TestSQLite extends SQLite {
  constructor(filename: string = IN_MEMORY_SQLITE_PATH) {
    super(filename, true);
    this.incremental = true;
  }

  public close() {
    this.db.close();
  }

  public setIncremental(incremental: boolean) {
    this.incremental = incremental;
  }

  public baseIds(): Array<number | null> {
    return this.db.prepare<[], {base_save_id: number | null}>('SELECT base_save_id FROM games ORDER BY save_id').all().map((row) => row.base_save_id);
  }
}

describe('IncrementalSaves', () => {
  let db: TestSQLite;
  let game: IGame;
  let expected: Map<number, unknown>;

  beforeEach(async () => {
    db = new TestSQLite();
    await db.initialize();
    [game] = testGame(2);
    game.lastSaveId = 0;
    expected = new Map();
  });

  async function save(from: IGame = game) {
    expected.set(from.lastSaveId, JSON.parse(JSON.stringify(from.serialize())));
    await db.saveGame(from);
  }

  async function saveGenerations(generations: number, savesEach: number) {
    for (let g = 1; g <= generations; g++) {
      game.generation = g;
      for (let i = 0; i < savesEach; i++) {
        game.players[0].megaCredits = (g * 100) + i;
        game.log(`generation ${g} save ${i}`);
        await save();
      }
    }
  }

  async function expectAllReadable() {
    for (const saveId of await db.getSaveIds(game.id)) {
      expect(await db.getGameVersion(game.id, saveId)).deep.eq(expected.get(saveId));
    }
  }

  it('stores one full save each generation, and bases the others on it', async () => {
    await saveGenerations(3, 4);
    expect(db.baseIds()).deep.eq([null, 0, 0, 0, null, 4, 4, 4, null, 8, 8, 8]);
    await expectAllReadable();
  });

  it('continues after undo, including to an earlier generation', async () => {
    await saveGenerations(3, 4);
    for (const saveId of [5, 2]) {
      const last = Math.max(...await db.getSaveIds(game.id));
      await db.deleteGameNbrSaves(game.id, last - saveId);
      const restored = Game.deserialize(await db.getGame(game.id));
      expect(restored.lastSaveId).eq(saveId);
      for (let i = 0; i < 3; i++) {
        restored.log('after undo ' + i);
        await save(restored);
      }
      await expectAllReadable();
    }
  });

  it('undo right after a save includes that save', async () => {
    await saveGenerations(1, 3);
    game.players[0].megaCredits = 999;
    const pending = save();
    await db.deleteGameNbrSaves(game.id, 1);
    await pending;
    expect(await db.getSaveIds(game.id)).deep.eq([0, 1, 2]);
    await expectAllReadable();
  });

  it('saves in quick succession each get their own id', async () => {
    await Promise.all([save(), save(), save()]);
    expect(game.lastSaveId).eq(3);
    expect(db.baseIds()).deep.eq([null, 0, 0]);
    await expectAllReadable();
  });

  it('compressing a completed game keeps the base of its last save', async () => {
    await saveGenerations(3, 4);
    await db.compressCompletedGame(game.id);
    expect(await db.getSaveIds(game.id)).deep.eq([0, 8, 11]);
    await expectAllReadable();
  });

  it('reads both formats while switching between them', async () => {
    db.setIncremental(false);
    await saveGenerations(1, 2);
    db.setIncremental(true);
    await saveGenerations(1, 3);
    db.setIncremental(false);
    await saveGenerations(1, 2);
    await expectAllReadable();
  });

  it('opens a database file from before incremental saves, and continues its game', async () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'incremental-saves-'));
    const filename = path.join(folder, 'game.db');
    const old = new BetterSqlite3(filename);
    old.exec('CREATE TABLE games(game_id varchar, players integer, save_id integer, game text, status text default \'running\', created_time timestamp default (strftime(\'%s\', \'now\')), PRIMARY KEY (game_id, save_id))');
    old.prepare('INSERT INTO games (game_id, save_id, game, players) VALUES (?, ?, ?, ?)').run(game.id, 0, JSON.stringify(game.serialize()), 2);
    old.close();

    // Opened twice, because the first time adds the columns.
    for (const saveId of [1, 2]) {
      db = new TestSQLite(filename);
      try {
        await db.initialize();
        expect(await db.getGameId(game.players[1].id)).eq(game.id);
        const loaded = Game.deserialize(await db.getGame(game.id));
        loaded.lastSaveId = saveId;
        loaded.players[0].megaCredits = saveId;
        await db.saveGame(loaded);
        expect((await db.getGameVersion(game.id, 0)).players[0].megaCredits).eq(0);
        expect((await db.getGame(game.id)).players[0].megaCredits).eq(saveId);
      } finally {
        db.close();
      }
    }
    fs.rmSync(folder, {recursive: true});
  });

  it('finds the game of a participant', async () => {
    await save();
    expect(await db.getGameId(game.players[1].id)).eq(game.id);
  });

  describe('pack', () => {
    const text = (n: number) => JSON.stringify({n, words: 'The same words in every save. '.repeat(20)});
    let saves: IncrementalSaves;

    beforeEach(() => {
      saves = new IncrementalSaves();
    });

    function store(saveId: number): PackedSave {
      const save = saves.pack(game, saveId, 1, text(saveId));
      saves.stored(game, 1, save);
      return save;
    }

    it('does not use a save that was not stored', () => {
      saves.pack(game, 0, 1, text(0));
      expect(saves.pack(game, 1, 1, text(1)).baseId).is.undefined;
    });

    it('a save that replaces the base is not based on itself', () => {
      store(1);
      expect(saves.pack(game, 1, 1, text(1)).baseId).is.undefined;
    });

    it('rejects a wrong base', () => {
      const base = store(0);
      const save = store(1);
      expect(save.baseId).eq(0);
      expect(unpack(save.data, base.data)).eq(text(1));
      const wrong = new IncrementalSaves().pack(game, 0, 1, 'Something else entirely. '.repeat(30));
      expect(() => unpack(save.data, wrong.data)).to.throw();
    });
  });
});
