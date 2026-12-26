import {CardName} from '@/common/cards/CardName';
import {BALANCE_VERSIONS} from '@/common/cards/BalanceVersions';
import {BalanceVersion} from '@/common/cards/CardVersion';
import {CARD_VERSIONS} from '@/server/cards/balance/CardVersions';

const descriptions = BALANCE_VERSIONS as Record<BalanceVersion, string>;

/**
 * Adds two releases that change Algae: `2652` makes it cheaper, and `2652.1` cheaper still with 2 players.
 *
 * Call `removeTestReleases` afterwards. The server caches card values by name, so every test must use these values.
 */
export function addTestReleases(): void {
  descriptions['2652'] = 'Test';
  descriptions['2652.1'] = 'Test';
  CARD_VERSIONS[CardName.ALGAE] = {
    general: {'2652': {cost: 9}},
    players: {2: {'2652.1': {cost: 8}}},
  };
}

export function removeTestReleases(): void {
  delete descriptions['2652'];
  delete descriptions['2652.1'];
  delete CARD_VERSIONS[CardName.ALGAE];
}
