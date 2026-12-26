import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import CardExtraContent from '@/client/components/card/CardExtraContent.vue';
import {CardName} from '@/common/cards/CardName';

describe('CardExtraContent', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(CardExtraContent, {
      ...globalConfig,
      props: {
        card: {
          name: CardName.ECOLINE,
        },
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  for (const run of [
    {name: CardName.SEARCH_FOR_LIFE, resources: 1, expected: true},
    {name: 'Search For Life:2652-2p' as CardName, resources: 1, expected: true},
    {name: 'Search For Life:2652-2p' as CardName, resources: 0, expected: false},
    {name: CardName.PHYSICS_COMPLEX, resources: 1, expected: false},
  ] as const) {
    it('shows that life was found ' + JSON.stringify(run), () => {
      const wrapper = shallowMount(CardExtraContent, {
        ...globalConfig,
        props: {card: {name: run.name, resources: run.resources}},
      });
      expect(wrapper.find('.little-green-men').exists()).eq(run.expected);
    });
  }
});
