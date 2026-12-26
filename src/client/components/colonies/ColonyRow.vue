<template>
  <div class="colony-grid-container">
    <ColonySpace v-for="idx in [0, 1, 2, 3, 4, 5, 6]"
      :key="idx"
      :idx="idx"
      :metadata="metadata"
      :player="idx < MAX_COLONIES_PER_TILE ? colony.colonies[idx] : undefined"
      :marker="colony.isActive && colony.trackPosition === idx"
      :fadeMarker="fadeMarker" />
    <span v-if="overbuiltColonies.length > 0" class="overbuilt-colonies">
      <span v-for="(color, idx) in overbuiltColonies" :key="idx" :class="`board-cube board-cube--${color}`"></span>
    </span>
  </div>
</template>
<script lang="ts">

import {defineComponent} from 'vue';

import {Color} from '@/common/Color';
import {MAX_COLONIES_PER_TILE} from '@/common/constants';
import {ColonyMetadata} from '@/common/colonies/ColonyMetadata';
import {ColonyModel} from '@/common/models/ColonyModel';
import ColonySpace from './ColonySpace.vue';

export default defineComponent({
  name: 'ColonyRow',
  components: {
    ColonySpace,
  },
  props: {
    metadata: {
      type: Object as () => ColonyMetadata,
      required: true,
    },
    colony: {
      type: Object as () => ColonyModel,
      required: true,
    },
    fadeMarker: {
      type: Boolean,
    },
  },
  computed: {
    MAX_COLONIES_PER_TILE(): number {
      return MAX_COLONIES_PER_TILE;
    },
    /* Colonies beyond the printed spaces. They don't hold the track marker up, so they are shown beside the track. */
    overbuiltColonies(): Array<Color> {
      return this.colony.colonies.slice(MAX_COLONIES_PER_TILE);
    },
  },
});
</script>
