import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import RebalancedCards from '@/client/components/rebal/RebalancedCards.vue';
import {BALANCE_GROUPS} from '@/client/components/rebal/balanceNotes';
import {getCards, getCardVersions} from '@/client/cards/ClientCardManifest';
import {CardName} from '@/common/cards/CardName';

describe('RebalancedCards', () => {
  const notes = BALANCE_GROUPS.flatMap((group) => group.notes);

  it('explains every rebalanced card once', () => {
    const rebalanced = getCards((card) => getCardVersions(card.name).length > 1).map((card) => card.name);
    expect(notes.map((note) => note.card)).to.have.members(rebalanced);
  });

  it('explains a version that exists', () => {
    for (const note of notes) {
      expect(getCardVersions(note.card).some((name) => name.startsWith(`${note.card}:${note.version}`)), note.card).is.true;
    }
  });

  function row(card: CardName) {
    const wrapper = mount(RebalancedCards, {...globalConfig});
    const cells = wrapper.findAll('.rebal-summary tbody tr').find((tr) => tr.find('th').text() === card)!.findAll('td');
    const result = cells.map((cell) => cell.text());
    wrapper.unmount();
    return result;
  }

  for (const [card, expected] of [
    [CardName.EARTH_CATAPULT, ['Cost 23 → 28, 2 → 1 VP', 'Cost 23 → 28, 2 → 1 VP', 'Cost 23 → 28, 2 → 1 VP']],
    [CardName.UNDERGROUND_CITY, ['Lose 1 energy production, not 2', 'Lose 1 energy production, not 2', 'Lose 1 energy production, not 2']],
    [CardName.BUSINESS_NETWORK, ['Original', 'Cost 4 → 1', 'Cost 4 → 1']],
    [CardName.AI_CENTRAL, ['Cost 21 → 26', 'Original', 'Original']],
  ] as const) {
    it(`says when ${card} changes`, () => {
      expect(row(card)).deep.eq(expected);
    });
  }

  it('shows the card for a column, or for every column, while the mouse is over it', async () => {
    const wrapper = mount(RebalancedCards, {...globalConfig, attachTo: document.body});
    const captions = () => [...document.querySelectorAll('.rebal-preview figcaption')].map((caption) => caption.textContent);
    const aiCentral = wrapper.findAll('.rebal-summary tbody tr').find((tr) => tr.find('th').text() === CardName.AI_CENTRAL)!;

    const cells = aiCentral.findAll('td');
    await cells[0].trigger('pointerenter', {pointerType: 'mouse'});
    expect(captions()).deep.eq(['2 players: new']);
    await cells[0].trigger('pointerleave');
    expect(captions()).is.empty;
    await cells[1].trigger('pointerenter', {pointerType: 'mouse'});
    expect(captions()).deep.eq(['3 players: original']);
    await cells[1].trigger('pointerleave');

    await aiCentral.find('th').trigger('pointerenter', {pointerType: 'mouse'});
    expect(captions()).deep.eq(['2 players: new', '3 players: original', '4 players: original']);
    await aiCentral.find('th').trigger('pointerleave');

    await cells[0].trigger('pointerenter', {pointerType: 'touch'});
    expect(captions()).is.empty;
    wrapper.unmount();
  });
});
