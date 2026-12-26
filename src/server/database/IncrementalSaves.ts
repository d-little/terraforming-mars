import zlib from 'zlib';
import {IGame} from '../IGame';

/** A stored save. When `baseId` is set, `data` can only be read together with that save's data. */
export type PackedSave = {saveId: number, baseId: number | undefined, data: Buffer};

type Base = {saveId: number, generation: number, data: Buffer};

function decompress(data: Buffer, dictionary?: Buffer): Buffer {
  return zlib.zstdDecompressSync(data, {dictionary});
}

function compress(text: string, dictionary?: Buffer): Buffer {
  return zlib.zstdCompressSync(text, {
    params: {
      [zlib.constants.ZSTD_c_compressionLevel]: 6,
      [zlib.constants.ZSTD_c_checksumFlag]: 1,
    },
    dictionary,
  });
}

export function unpack(data: Buffer, baseData: Buffer | undefined): string {
  return decompress(data, baseData === undefined ? undefined : decompress(baseData)).toString('utf8');
}

/**
 * Stores each save as its difference from a full save.
 *
 * The first save of each generation is full. The others are compressed with it as the zstd dictionary, so they
 * take little more than what changed. A save never depends on more than one other, which is always full.
 */
export class IncrementalSaves {
  // Keyed by the game object. Undo and reloading make a new object, which starts with a full save.
  private readonly bases: WeakMap<IGame, Base> = new WeakMap();

  public pack(game: IGame, saveId: number, generation: number, json: string): PackedSave {
    const base = this.bases.get(game);
    if (base === undefined || base.generation !== generation || base.saveId >= saveId) {
      return {saveId, baseId: undefined, data: compress(json)};
    }
    return {saveId, baseId: base.saveId, data: compress(json, decompress(base.data))};
  }

  /** Call once the save is safely stored, and not before. */
  public stored(game: IGame, generation: number, save: PackedSave) {
    if (save.baseId === undefined) {
      this.bases.set(game, {saveId: save.saveId, generation, data: save.data});
    }
  }
}
