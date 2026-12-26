<template>
  <div v-if="hasVersions" class="card-version-label">
    <span v-if="card.version === ORIGINAL_BALANCE_VERSION" v-i18n>Original</span>
    <template v-else>
      <span>{{ card.version }}, </span>
      <span v-if="card.players === undefined" v-i18n>general version</span>
      <template v-else><span>{{ card.players }}</span>&nbsp;<span v-i18n>players</span></template>
    </template>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {CardName} from '@/common/cards/CardName';
import {ORIGINAL_BALANCE_VERSION, parseCardVersion} from '@/common/cards/CardVersion';
import {getCardVersions} from '@/client/cards/ClientCardManifest';

/** Says which version of a card this is. Shows nothing for a card that has only the original. */
export default defineComponent({
  name: 'CardVersionLabel',
  props: {
    name: {
      type: String as () => CardName,
      required: true,
    },
  },
  computed: {
    ORIGINAL_BALANCE_VERSION(): typeof ORIGINAL_BALANCE_VERSION {
      return ORIGINAL_BALANCE_VERSION;
    },
    hasVersions(): boolean {
      return getCardVersions(this.name).length > 1;
    },
    card(): ReturnType<typeof parseCardVersion> {
      return parseCardVersion(this.name);
    },
  },
});

</script>
