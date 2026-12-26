import {BalanceVersion, compareBalanceVersions, ORIGINAL_BALANCE_VERSION} from './CardVersion';

/**
 * Every published release of balance changes, with a description.
 *
 * What each release changed is in src/server/cards/balance/CardVersions.ts. After adding a release,
 * run src/server/tools/publish_balance.ts.
 */
export const BALANCE_VERSIONS: Readonly<Record<BalanceVersion, string>> = {
  [ORIGINAL_BALANCE_VERSION]: 'Original cards',
  '2652': 'First changes to core cards',
  '2652.1': 'More core cards, and the first corporations and preludes',
  '2652.2': 'Three attack cards have a minimum generation',
  '2652.3': 'The Ares versions of rebalanced cards get the same changes',
};

/** The newest release, or `original` when there are none yet. */
export function latestBalanceVersion(): BalanceVersion {
  return Object.keys(BALANCE_VERSIONS).toSorted(compareBalanceVersions).at(-1) ?? ORIGINAL_BALANCE_VERSION;
}
