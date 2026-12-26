import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import PlayerResources from '@/client/components/overview/PlayerResources.vue';
import {fakePublicPlayerModel} from '../testHelpers';
import {CardName} from '@/common/cards/CardName';
import {versionedCardName} from '@/common/cards/CardVersion';

describe('PlayerResources', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(PlayerResources, {
      ...globalConfig,
      props: {
        player: fakePublicPlayerModel(),
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('shows the value of heat for a rebalanced Helion', () => {
    const wrapper = shallowMount(PlayerResources, {
      ...globalConfig,
      props: {
        player: fakePublicPlayerModel({tableau: [{name: versionedCardName(CardName.HELION, '2652.1')}]}),
      },
    });
    expect(wrapper.vm.canUseHeatAsMegaCredits).is.true;
  });
});
