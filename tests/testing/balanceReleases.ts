import {CardName} from '@/common/cards/CardName';
import {BALANCE_VERSIONS} from '@/common/cards/BalanceVersions';
import {BalanceVersion, ORIGINAL_BALANCE_VERSION} from '@/common/cards/CardVersion';
import {CARD_VERSIONS} from '@/server/cards/balance/CardVersions';

const descriptions = BALANCE_VERSIONS as Record<BalanceVersion, string>;

const versions = CARD_VERSIONS as Record<string, unknown>;

let published: {descriptions: Record<string, string>, versions: Record<string, unknown>} | undefined;

function replaceAll<T>(target: Record<string, T>, source: Record<string, T>): void {
  Object.keys(target).forEach((key) => delete target[key]);
  Object.assign(target, source);
}

/**
 * Replaces the published releases with two that change Algae: `2652` makes it cheaper, and `2652.1` cheaper still with 2 players.
 *
 * Call `removeTestReleases` afterwards. The server caches card values by name, so every test must use these values.
 */
export function addTestReleases(): void {
  published ??= {descriptions: {...descriptions}, versions: {...versions}};
  replaceAll(descriptions, {[ORIGINAL_BALANCE_VERSION]: 'Original cards', '2652': 'Test', '2652.1': 'Test'});
  replaceAll(versions, {
    [CardName.ALGAE]: {
      general: {'2652': {cost: 9}},
      players: {2: {'2652.1': {cost: 8}}},
    },
  });
}

/** Puts the published releases back. */
export function removeTestReleases(): void {
  if (published !== undefined) {
    replaceAll(descriptions, published.descriptions);
    replaceAll(versions, published.versions);
    published = undefined;
  }
}
