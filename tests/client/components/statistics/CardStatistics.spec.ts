import {flushPromises, mount} from '@vue/test-utils';
import {expect} from 'chai';
import {vi} from 'vitest';
import {globalConfig} from '../getLocalVue';
import {CardName} from '@/common/cards/CardName';
import {CardTotalsModel} from '@/common/cards/CardTotals';
import {getCard} from '@/client/cards/ClientCardManifest';
import CardStatistics from '@/client/components/statistics/CardStatistics.vue';
import {getSuggestions, ONLINE_DATA, OnlineStatistics} from '@/client/components/statistics/suggestions';

describe('CardStatistics', () => {
  const average: OnlineStatistics = {dealt: 5000, effect: 0, margin: 0.5, kept: 60, played: 30};

  afterEach(() => vi.unstubAllGlobals());

  async function mountPage(totals: CardTotalsModel | undefined) {
    vi.stubGlobal('fetch', async () => ({ok: totals !== undefined, statusText: 'failed', json: async () => totals}));
    const wrapper = mount(CardStatistics, {...globalConfig});
    await flushPromises();
    return wrapper;
  }

  it('only has data for known cards', () => {
    expect(Object.keys(ONLINE_DATA.cards).filter((name) => getCard(name as CardName) === undefined)).is.empty;
  });

  for (const run of [
    {
      name: 'an average card',
      cards: {[CardName.PETS]: {'2': average}},
      expected: [],
    },
    {
      name: 'a strong card',
      cards: {[CardName.RESTRICTED_AREA]: {'2': {...average, effect: 6.8}, '3-4': average}},
      expected: [{card: CardName.RESTRICTED_AREA, kind: 'strong', players: ['2'], change: 'Cost 11 → 15'}],
    },
    {
      name: 'a card that is strong in every game, using the smaller step',
      cards: {[CardName.NUCLEAR_ZONE]: {'2': {...average, effect: 7}, '3-4': {...average, effect: 3.4}}},
      expected: [{card: CardName.NUCLEAR_ZONE, kind: 'strong', players: ['2', '3-4'], change: 'Cost 10 → 12'}],
    },
    {
      name: 'a strong card whose other result agrees but is less certain',
      cards: {[CardName.GIANT_ICE_ASTEROID]: {'2': {...average, effect: 3.3}, '3-4': {...average, effect: 3.3, margin: 0.9}}},
      expected: [{card: CardName.GIANT_ICE_ASTEROID, kind: 'strong', players: ['2', '3-4'], change: 'Cost 36 → 38'}],
    },
    {
      name: 'a weak card that players keep',
      cards: {[CardName.PETS]: {'2': {...average, effect: -2.1}}},
      expected: [{card: CardName.PETS, kind: 'weak', players: ['2'], change: 'Cost 10 → 8'}],
    },
    {
      name: 'a weak card that players refuse',
      cards: {[CardName.PETS]: {'2': {...average, effect: -2.1, kept: 10}}},
      expected: [],
    },
    {
      name: 'an unused card',
      cards: {[CardName.UNDERGROUND_DETONATIONS]: {'3-4': {...average, played: 2}}},
      expected: [{card: CardName.UNDERGROUND_DETONATIONS, kind: 'unused', players: ['3-4'], change: 'Cheaper, or easier to use'}],
    },
    {
      name: 'a strong card with too little data',
      cards: {[CardName.NUCLEAR_ZONE]: {'2': {...average, effect: 8, margin: 3}}},
      expected: [],
    },
    {
      name: 'a card that is only rebalanced with 2 players',
      cards: {[CardName.AI_CENTRAL]: {'2': {...average, effect: 8}, '3-4': {...average, effect: 8}}},
      expected: [{card: CardName.AI_CENTRAL, kind: 'strong', players: ['3-4'], change: 'Cost 21 → 26'}],
    },
    {
      name: 'a corporation',
      cards: {[CardName.INVENTRIX]: {'3-4': {...average, effect: -3.2}}},
      expected: [{card: CardName.INVENTRIX, kind: 'other', players: ['3-4'], change: 'Stronger'}],
    },
  ] as const) {
    it('suggestions for ' + run.name, () => {
      expect(getSuggestions(run.cards)).deep.eq(run.expected);
    });
  }

  it('shows the totals of this server by version', async () => {
    const wrapper = await mountPage({
      games: {'2': 0, '3-4': 12},
      cards: [
        {card: CardName.EARTH_CATAPULT, version: 'original', players: '3-4', dealt: 3, kept: 3, seen: 10, played: 6},
        {card: CardName.EARTH_CATAPULT, version: '2652', players: '3-4', dealt: 0, kept: 0, seen: 5, played: 2},
        {card: CardName.EARTH_CATAPULT, version: 'original', players: '2', dealt: 9, kept: 9, seen: 9, played: 9},
      ],
    });
    expect(wrapper.find('#own-games').text()).eq('Finished on this server: 0 with 2 players, 12 with 3 or 4.');
    const row = wrapper.findAll('#all-cards tbody tr').find((tr) => tr.find('th').text() === CardName.EARTH_CATAPULT)!;
    const cells = row.findAll('td').slice(-2).map((td) => td.findAll('div').map((div) => div.text()));
    expect(cells).deep.eq([['3 of 3', '– (2652)'], ['6 of 10', '2 of 5 (2652)']]);
  });

  it('still shows the online data when the totals cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const wrapper = await mountPage(undefined);
    expect(wrapper.find('#own-games').text()).contains('could not be loaded');
    expect(wrapper.findAll('#all-cards tbody tr').length).greaterThan(200);
  });

  it('filters and sorts', async () => {
    const wrapper = await mountPage({games: {'2': 0, '3-4': 0}, cards: []});
    const names = () => wrapper.findAll('#all-cards tbody th').map((th) => th.text());
    expect(names()[0]).eq(CardName.EARTH_CATAPULT);

    await wrapper.find('#statistics-type').setValue('Corporations');
    await wrapper.find('#all-cards thead button').trigger('click');
    expect(names()).deep.eq(names().toSorted((a, b) => a.localeCompare(b)));

    await wrapper.find('#statistics-name').setValue('thor');
    expect(names()).deep.eq([CardName.THORGATE]);
  });
});
