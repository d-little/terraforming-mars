import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import InfoTooltip from '@/client/components/create/InfoTooltip.vue';

describe('InfoTooltip', () => {
  function click(href?: string): {tag: string, prevented: boolean} {
    const wrapper = mount(InfoTooltip, {...globalConfig, props: {text: 'Explanation', href}});
    expect(wrapper.attributes('data-tooltip')).eq('Explanation');
    const event = new MouseEvent('click', {cancelable: true});
    wrapper.element.dispatchEvent(event);
    return {tag: wrapper.element.tagName, prevented: event.defaultPrevented};
  }

  it('does not change the option when clicked', () => {
    expect(click()).deep.eq({tag: 'SPAN', prevented: true});
  });

  it('can be a link', () => {
    expect(click('rebal')).deep.eq({tag: 'A', prevented: false});
  });
});
