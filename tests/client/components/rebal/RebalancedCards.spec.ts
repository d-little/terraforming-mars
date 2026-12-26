import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import RebalancedCards from '@/client/components/rebal/RebalancedCards.vue';
import {BALANCE_GROUPS} from '@/client/components/rebal/balanceNotes';
import {getCardOrThrow, getCards, getCardVersions} from '@/client/cards/ClientCardManifest';
import {getCardChanges} from '@/client/cards/cardChanges';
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

  it('calls a change that only raises the cost a nerf, and one that only lowers it a buff', () => {
    for (const {direction, notes} of BALANCE_GROUPS) {
      for (const {card} of notes) {
        const original = getCardOrThrow(card).cost!;
        for (const name of getCardVersions(card)) {
          const cost = getCardOrThrow(name).cost!;
          if (cost !== original && getCardChanges(name).length === 1) {
            expect(cost > original ? 'nerf' : 'buff', name).eq(direction);
          }
        }
      }
    }
  });

  // The number of columns that each cell covers, and its text.
  function row(card: string) {
    const wrapper = mount(RebalancedCards, {...globalConfig});
    const cells = wrapper.findAll('.rebal-summary tbody tr').find((tr) => tr.find('th').text() === card)!.findAll('td');
    const result = cells.map((cell) => `${cell.attributes('colspan')}: ${cell.text()}`);
    wrapper.unmount();
    return result;
  }

  for (const [card, expected] of [
    [CardName.EARTH_CATAPULT, ['3: Cost 23 → 28, 2 → 1 VP']],
    [CardName.UNDERGROUND_CITY, ['3: Lose 1 energy production, not 2']],
    [CardName.BUSINESS_NETWORK, ['1: Original', '2: Cost 4 → 1']],
    [CardName.AI_CENTRAL, ['1: Cost 21 → 26', '2: Cost 21 → 23']],
    [CardName.MARS_UNIVERSITY, ['1: Cost 8 → 10', '2: Original']],
    [CardName.HELION, ['3: Starting M€ 42 → 40, Start with 4 heat production, not 3']],
    [CardName.LOAN, ['3: Gain 32 M€, not 30']],
    [CardName.ENERGY_SAVING, ['3: Tags Power → Power, Building']],
    [CardName.ENERGY_TAPPING, ['3: Requirement none → generation 6']],
    ['Nuclear Zone (Ares)', ['3: Cost 11 → 12']],
    ['Restricted Area (Ares)', ['1: Cost 11 → 15', '2: Original']],
    ['Industrial Center (Ares)', ['3: The action costs 6 M€, not 7']],
  ] as const) {
    it(`says when ${card} changes`, () => {
      expect(row(card)).deep.eq(expected);
    });
  }

  it('explains the versions in new games, not older ones', () => {
    const wrapper = mount(RebalancedCards, {...globalConfig});
    const captions = wrapper.findAll('#asteroid-mining-consortium figcaption').map((caption) => caption.text());
    expect(captions).to.have.members(['Original', 'New', 'New, 2 players']);
    wrapper.unmount();
  });

  it('shows the original and the changed card while the mouse is over it', async () => {
    const wrapper = mount(RebalancedCards, {...globalConfig, attachTo: document.body});
    const captions = () => [...document.querySelectorAll('.rebal-preview figcaption')].map((caption) => caption.textContent);
    const marsUniversity = wrapper.findAll('.rebal-summary tbody tr').find((tr) => tr.find('th').text() === CardName.MARS_UNIVERSITY)!;

    const cells = marsUniversity.findAll('td');
    await cells[0].trigger('pointerenter', {pointerType: 'mouse'});
    expect(captions()).deep.eq(['Original', '2 players']);
    await cells[0].trigger('pointerleave');
    expect(captions()).is.empty;
    await cells[1].trigger('pointerenter', {pointerType: 'mouse'});
    expect(captions()).deep.eq(['Original']);
    await cells[1].trigger('pointerleave');

    await marsUniversity.find('th').trigger('pointerenter', {pointerType: 'mouse'});
    expect(captions()).deep.eq(['Original', '2 players']);
    await marsUniversity.find('th').trigger('pointerleave');

    await cells[0].trigger('pointerenter', {pointerType: 'touch'});
    expect(captions()).is.empty;
    wrapper.unmount();
  });
});
