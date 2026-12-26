<template>
  <table class="rebal-effects">
    <caption>Effect on results, original card</caption>
    <tbody>
      <tr v-for="effect in effects" :key="effect.players" :title="describe(effect)">
        <th scope="row">{{ effect.players }}</th>
        <td class="rebal-effects-plot" aria-hidden="true">
          <div class="rebal-effects-zero"></div>
          <div class="rebal-effects-bar" :class="effect.points < 0 ? 'rebal-effects-weak' : 'rebal-effects-strong'" :style="barStyle(effect.points)"></div>
          <div v-if="effect.margin !== undefined" class="rebal-effects-margin" :style="marginStyle(effect.points, effect.margin)"></div>
        </td>
        <td class="rebal-effects-value">{{ signed(effect.points) }}</td>
      </tr>
    </tbody>
    <tfoot aria-hidden="true">
      <tr><td></td><td class="rebal-effects-ends"><span>← weaker</span><span>average</span><span>stronger →</span></td><td></td></tr>
    </tfoot>
  </table>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {Effect} from '@/client/components/rebal/balanceNotes';

/** The largest effect that fits, in either direction. Every chart uses the same scale, so that they can be compared. */
const MAX_POINTS = 10;

/** The position of a value, in percent from the left. */
function position(points: number): number {
  return 50 + Math.max(-MAX_POINTS, Math.min(MAX_POINTS, points)) / MAX_POINTS * 50;
}

export default defineComponent({
  name: 'EffectChart',
  props: {
    effects: {
      type: Array as () => ReadonlyArray<Effect>,
      required: true,
    },
  },
  methods: {
    signed(points: number): string {
      return (points < 0 ? '−' : '+') + Math.abs(points).toFixed(1);
    },
    describe(effect: Effect): string {
      const margin = effect.margin === undefined ? '' : `, give or take about ${effect.margin}`;
      return `${effect.players}: ${this.signed(effect.points)} percentage points${margin}`;
    },
    span(from: number, to: number) {
      const [left, right] = [position(Math.min(from, to)), position(Math.max(from, to))];
      return {left: `${left}%`, width: `${right - left}%`};
    },
    barStyle(points: number) {
      return this.span(0, points);
    },
    marginStyle(points: number, margin: number) {
      return this.span(points - margin, points + margin);
    },
  },
});

</script>
