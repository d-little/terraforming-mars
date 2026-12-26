<template>
  <span
    ref="icon"
    class="card-changes-icon"
    role="button"
    tabindex="0"
    aria-label="Show what changed on this card"
    @pointerenter="onPointerEnter"
    @pointerleave="hovering = false"
    @focus="updatePosition"
    @click.stop.prevent="toggle"
    @keydown.enter.stop.prevent="toggle"
    @keydown.space.stop.prevent="toggle"
    @keydown.esc="close">∆</span>
  <Teleport to="body">
    <div v-if="hovering || pinned" class="card-changes" :style="position" role="tooltip">
      <div class="card-changes-title"><span v-i18n>Changed from the original</span></div>
      <div v-for="change in changes" :key="change.label" class="card-changes-row">
        <span class="card-changes-label" v-i18n>{{ change.label }}</span>
        <template v-if="change.label === 'Text'">
          <div class="card-changes-before" v-i18n>{{ change.before }}</div>
          <div class="card-changes-after" v-i18n>{{ change.after }}</div>
        </template>
        <template v-else>
          <span class="card-changes-before" v-i18n>{{ change.before }}</span>
          <span> → </span>
          <span class="card-changes-after" v-i18n>{{ change.after }}</span>
        </template>
      </div>
      <div class="card-changes-version">{{ version }}</div>
    </div>
  </Teleport>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {CardName} from '@/common/cards/CardName';
import {parseCardVersion} from '@/common/cards/CardVersion';
import {CardChange, getCardChanges} from '@/client/cards/cardChanges';

const WIDTH = 280;
const MARGIN = 8;

/**
 * Marks a rebalanced card, and shows how it differs from the original: with a mouse, while over the mark,
 * and on a touch screen, by tapping it. Clicking keeps it open until the next click elsewhere.
 */
export default defineComponent({
  name: 'CardChanges',
  props: {
    name: {
      type: String as () => CardName,
      required: true,
    },
  },
  data() {
    return {
      hovering: false,
      pinned: false,
      position: {},
    };
  },
  computed: {
    changes(): ReadonlyArray<CardChange> {
      return getCardChanges(this.name);
    },
    version(): string {
      const {version, players} = parseCardVersion(this.name);
      return players === undefined ? version : `${version}, ${players} players`;
    },
  },
  mounted() {
    // Capturing, since cards stop some clicks. Scrolling would leave the box behind.
    document.addEventListener('pointerdown', this.onOutside, true);
    window.addEventListener('scroll', this.close, true);
  },
  beforeUnmount() {
    document.removeEventListener('pointerdown', this.onOutside, true);
    window.removeEventListener('scroll', this.close, true);
  },
  methods: {
    onPointerEnter(event: PointerEvent) {
      // A tap also sends this, just before its click.
      if (event.pointerType === 'mouse') {
        this.updatePosition();
        this.hovering = true;
      }
    },
    onOutside(event: Event) {
      if (event.target !== this.$refs.icon) {
        this.close();
      }
    },
    toggle() {
      this.updatePosition();
      this.pinned = !this.pinned;
    },
    close() {
      this.hovering = false;
      this.pinned = false;
    },
    // The box is outside the card, which would cut it off.
    updatePosition() {
      const rect = (this.$refs.icon as HTMLElement).getBoundingClientRect();
      const left = Math.max(MARGIN, Math.min(rect.left, document.documentElement.clientWidth - WIDTH - MARGIN));
      const below = rect.top < window.innerHeight / 2;
      this.position = {
        left: `${left}px`,
        width: `${WIDTH}px`,
        ...(below ? {top: `${rect.bottom + 4}px`} : {bottom: `${window.innerHeight - rect.top + 4}px`}),
      };
    },
  },
});

</script>
