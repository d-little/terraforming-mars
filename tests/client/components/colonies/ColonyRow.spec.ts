import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import ColonyRow from '@/client/components/colonies/ColonyRow.vue';
import ColonySpace from '@/client/components/colonies/ColonySpace.vue';
import {ColonyName} from '@/common/colonies/ColonyName';
import {getColonyOrThrow} from '@/client/colonies/ClientColonyManifest';

describe('ColonyRow', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(ColonyRow, {
      ...globalConfig,
      props: {
        metadata: getColonyOrThrow(ColonyName.GANYMEDE),
        colony: {
          colonies: [],
          isActive: false,
          name: ColonyName.GANYMEDE,
          trackPosition: 1,
          visitors: [],
        },
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('shows colonies beyond the third beside the track', () => {
    const wrapper = shallowMount(ColonyRow, {
      ...globalConfig,
      props: {
        metadata: getColonyOrThrow(ColonyName.GANYMEDE),
        colony: {
          colonies: ['red', 'blue', 'green', 'black', 'yellow'],
          isActive: true,
          name: ColonyName.GANYMEDE,
          trackPosition: 3,
          visitors: [],
        },
      },
    });
    const spaces = wrapper.findAllComponents(ColonySpace);
    expect(spaces.map((space) => space.props('player'))).deep.eq(['red', 'blue', 'green', undefined, undefined, undefined, undefined]);
    expect(wrapper.findAll('.overbuilt-colonies .board-cube').map((cube) => cube.classes())).deep.eq([
      ['board-cube', 'board-cube--black'],
      ['board-cube', 'board-cube--yellow'],
    ]);
  });
});
