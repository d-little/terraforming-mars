<template>
  <component
    :is="href === undefined ? 'span' : 'a'"
    class="tooltip info-tooltip"
    :href="href"
    :target="href === undefined ? undefined : '_blank'"
    :tabindex="href === undefined ? 0 : undefined"
    :data-tooltip="$t(text)"
    :aria-label="$t(text)"
    @click="onClick">&#9432;</component>
</template>

<script lang="ts">
import {defineComponent} from 'vue';

/** An information icon that explains an option as soon as the mouse is over it, or when it's focused or tapped. */
export default defineComponent({
  name: 'InfoTooltip',
  props: {
    text: {
      type: String,
      required: true,
    },
    /** Opens in a new tab when the icon is clicked. */
    href: {
      type: String,
      default: undefined,
    },
  },
  methods: {
    onClick(event: Event) {
      // Otherwise a click on the icon would also change the option whose label it is in.
      if (this.href === undefined) {
        event.preventDefault();
      }
    },
  },
});
</script>
