import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import CardList from '@/client/components/cardlist/CardList.vue';
import {hashToModel, modelToHash} from '@/client/components/cardlist/CardListModel';
import {baseCardName} from '@/common/cards/CardVersion';
import {CardName} from '@/common/cards/CardName';

describe('CardList', () => {
  // Its version for 2 players is the same as the original, so it isn't shown.
  const EVERY_BUSINESS_NETWORK = ['Business Network', 'Business Network:2652'];
  const EVERY_MARS_UNIVERSITY = ['Mars University', 'Mars University:2652-2p'];

  function mountList(hash = '') {
    window.location.hash = hash;
    return shallowMount(CardList, {...globalConfig});
  }

  function versions(names: ReadonlyArray<CardName>, baseName: CardName) {
    return names.filter((name) => baseCardName(name) === baseName);
  }

  afterEach(() => {
    window.location.hash = '';
  });

  for (const sortOrder of ['a', '1'] as const) {
    it(`shows versions together, after the original, in sort order ${sortOrder}`, () => {
      const wrapper = mountList();
      wrapper.vm.sortOrder = sortOrder;
      const names = wrapper.vm.visibleProjectCards;
      const start = names.indexOf(CardName.BUSINESS_NETWORK);
      expect(names.slice(start, start + 2)).deep.eq(EVERY_BUSINESS_NETWORK);
      expect(names).includes(CardName.ALGAE);
      wrapper.unmount();
    });
  }

  it('can show only rebalanced cards', async () => {
    const wrapper = mountList();
    await wrapper.find('#rebalanced-only').trigger('click');
    const names = wrapper.vm.visibleProjectCards;
    expect(versions(names, CardName.BUSINESS_NETWORK)).deep.eq(EVERY_BUSINESS_NETWORK);
    expect(versions(names, CardName.MARS_UNIVERSITY)).deep.eq(EVERY_MARS_UNIVERSITY);
    expect(names).does.not.include(CardName.ALGAE);
    for (const others of [wrapper.vm.visibleColonyNames, wrapper.vm.visibleGlobalEvents, wrapper.vm.visibleMilestoneNames, wrapper.vm.visibleAwardNames, wrapper.vm.visibleAgendaIds]) {
      expect(others).is.empty;
    }
    wrapper.unmount();
  });

  it('shows every version when only one matches the search', () => {
    const wrapper = mountList();
    wrapper.vm.filterText = 'university:2652-2p';
    expect(wrapper.vm.visibleProjectCards).deep.eq(['Mars University:2652-2p']);
    wrapper.vm.rebalancedOnly = true;
    expect(wrapper.vm.visibleProjectCards).deep.eq(EVERY_MARS_UNIVERSITY);
    wrapper.unmount();
  });

  it('keeps the choice in the link', () => {
    const model = hashToModel('');
    expect(model.rebalancedOnly).is.false;
    model.rebalancedOnly = true;
    expect(hashToModel(modelToHash(model)).rebalancedOnly).is.true;
  });
});
