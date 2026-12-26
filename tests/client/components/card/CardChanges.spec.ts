import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import CardTitle from '@/client/components/card/CardTitle.vue';
import {CardType} from '@/common/cards/CardType';
import {CardName} from '@/common/cards/CardName';
import {versionedCardName} from '@/common/cards/CardVersion';

describe('CardChanges', () => {
  const popup = () => document.querySelector('.card-changes');

  function mountTitle(title: CardName, type = CardType.AUTOMATED) {
    return mount(CardTitle, {...globalConfig, props: {title, type}, attachTo: document.body});
  }

  it('original cards have no mark', () => {
    for (const name of [CardName.ALGAE, CardName.DEIMOS_DOWN_PROMO]) {
      const wrapper = mountTitle(name);
      expect(wrapper.find('.card-changes-icon').exists()).is.false;
      wrapper.unmount();
    }
  });

  it('a version with the original values has no mark', () => {
    const wrapper = mountTitle(versionedCardName(CardName.BUSINESS_NETWORK, '2652', 2), CardType.ACTIVE);
    expect(wrapper.text()).eq('Business Network');
    wrapper.unmount();
  });

  it('a rebalanced card has one mark after its name', () => {
    const wrapper = mountTitle(versionedCardName(CardName.ALGAE, '2652'));
    expect(wrapper.findAll('.card-changes-icon')).has.length(1);
    expect(wrapper.text()).eq('Algae∆');
    wrapper.unmount();
  });

  it('a rebalanced corporation keeps its logo and has one mark', () => {
    const original = mountTitle(CardName.ECOLINE, CardType.CORPORATION);
    const wrapper = mountTitle(versionedCardName(CardName.ECOLINE, '2652'), CardType.CORPORATION);
    expect(wrapper.find('.card-corporation-logo').html()).eq(original.find('.card-corporation-logo').html());
    expect(wrapper.findAll('.card-changes-icon')).has.length(1);
    original.unmount();
    wrapper.unmount();
  });

  it('shows while the mouse is over the mark', async () => {
    const wrapper = mountTitle(versionedCardName(CardName.ALGAE, '2652'));
    const icon = wrapper.find('.card-changes-icon');
    await icon.trigger('pointerenter', {pointerType: 'mouse'});
    expect(popup()).is.not.null;
    await icon.trigger('pointerleave');
    expect(popup()).is.null;
    wrapper.unmount();
  });

  it('a tap opens it without selecting the card, and a tap elsewhere closes it', async () => {
    const wrapper = mountTitle(versionedCardName(CardName.ALGAE, '2652.1', 2));
    let selected = false;
    wrapper.element.addEventListener('click', () => selected = true);
    const icon = wrapper.find('.card-changes-icon');
    await icon.trigger('pointerenter', {pointerType: 'touch'});
    expect(popup()).is.null;
    await icon.trigger('pointerdown');
    await icon.trigger('click');
    expect(popup()?.textContent).contains('2652.1, 2 players');
    expect(selected).is.false;

    document.body.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    await wrapper.vm.$nextTick();
    expect(popup()).is.null;
    wrapper.unmount();
  });
});
