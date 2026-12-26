import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import CardVersionLabel from '@/client/components/cardlist/CardVersionLabel.vue';
import {CardName} from '@/common/cards/CardName';

describe('CardVersionLabel', () => {
  for (const [name, text] of [
    ['Algae', ''],
    ['AI Central', 'Original'],
    ['Business Network', 'Original'],
    ['Business Network:2652', '2652, general version'],
    ['AI Central:2652-2p', '2652, 2 players'],
  ]) {
    it(name, () => {
      const wrapper = mount(CardVersionLabel, {...globalConfig, props: {name: name as CardName}});
      expect(wrapper.text().replaceAll('\u00a0', ' ')).eq(text);
    });
  }
});
