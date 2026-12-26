import {CardName} from './CardName';

/**
 * The name of a release of balance changes: the ISO year and week, `yyww`, such as `2652`.
 * Further releases in the same week add a number: `2652.1`, `2652.2`.
 *
 * `original` is the game before any changes.
 */
export type BalanceVersion = string;

export const ORIGINAL_BALANCE_VERSION: BalanceVersion = 'original';

/** Orders versions from oldest to newest. */
export function compareBalanceVersions(a: BalanceVersion, b: BalanceVersion): number {
  const parts = (version: BalanceVersion) => version === ORIGINAL_BALANCE_VERSION ? [0, 0] : [...version.split('.').map(Number), 0];
  const [weekA, releaseA] = parts(a);
  const [weekB, releaseB] = parts(b);
  return weekA - weekB || releaseA - releaseB;
}

/**
 * A rebalanced card keeps its original name, followed by the release that changed it.
 * Algae as changed in release 2652 is `Algae:2652`, and its version for 2 players is `Algae:2652-2p`.
 * An original card has no suffix.
 *
 * Saved games, the log and the client refer to cards by this name, so each always gets the version that was used.
 * What players see leaves out everything after the colon. See CardTitle.vue.
 */
const VERSION_SUFFIX = /^(.+):(\d{4}(?:\.\d+)?)(?:-(\d)p)?$/;

type NameAndVersion = {
  baseName: CardName,
  version: BalanceVersion,
  /** Set when the version is only for this many players. */
  players?: number,
};

const parsed = new Map<CardName, NameAndVersion>();

export function parseCardVersion(name: CardName): NameAndVersion {
  let result = parsed.get(name);
  if (result === undefined) {
    const match = VERSION_SUFFIX.exec(name);
    if (match === null) {
      result = {baseName: name, version: ORIGINAL_BALANCE_VERSION};
    } else {
      result = {baseName: match[1] as CardName, version: match[2]};
      if (match[3] !== undefined) {
        result.players = Number(match[3]);
      }
    }
    parsed.set(name, result);
  }
  return result;
}

/** The name of the original card, for finding a card whichever version it is. */
export function baseCardName(name: CardName): CardName {
  return parseCardVersion(name).baseName;
}

export function versionedCardName(baseName: CardName, version: BalanceVersion, players?: number): CardName {
  if (version === ORIGINAL_BALANCE_VERSION) {
    return baseName;
  }
  return `${baseName}:${version}${players === undefined ? '' : `-${players}p`}` as CardName;
}
