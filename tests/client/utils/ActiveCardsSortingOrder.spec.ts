import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {versionedCardName} from '@/common/cards/CardVersion';
import {toName} from '@/common/utils/utils';
import {sortActiveCards} from '@/client/utils/ActiveCardsSortingOrder';

describe('ActiveCardsSortingOrder', () => {
  it('sorts a rebalanced card like the original', () => {
    const catapult = versionedCardName(CardName.EARTH_CATAPULT, '2652');
    const cards = [{name: CardName.PETS}, {name: catapult}, {name: CardName.AI_CENTRAL}];
    expect(sortActiveCards(cards).map(toName)).deep.eq([catapult, CardName.AI_CENTRAL, CardName.PETS]);
  });
});
