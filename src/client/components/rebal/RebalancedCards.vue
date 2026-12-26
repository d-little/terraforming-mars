<template>
  <div class="rebal">
    <h1>Rebalanced cards</h1>
    <p class="rebal-lead">
      {{ allNotes.length }} core cards have a new version. The records of about 278,000 online games suggest that each was too strong or too weak, some of them only with a certain number of players.
      The original cards are still there: every new game can choose which to use.
    </p>

    <h2>What changes, and when</h2>
    <table class="rebal-summary">
      <thead>
        <tr><th scope="col">Card</th><th v-for="players in PLAYER_COUNTS" :key="players" scope="col">{{ players }} players</th></tr>
      </thead>
      <tbody v-for="group in groups" :key="group.title">
        <tr class="rebal-summary-group">
          <th colspan="4" scope="colgroup">{{ group.title }} <span :class="'rebal-badge rebal-' + group.direction">{{ group.direction }}</span></th>
        </tr>
        <tr v-for="note in group.notes" :key="note.card">
          <th scope="row" @pointerenter="onPointerEnter($event, note, columns(note))" @pointerleave="hidePreview">
            <a :href="'#' + anchor(note)" @focus="showPreview($event, note, columns(note))" @blur="hidePreview">{{ note.card }}</a>
          </th>
          <td v-for="column in columns(note)" :key="column.name" :colspan="column.players.length" @pointerenter="onPointerEnter($event, note, [column])" @pointerleave="hidePreview">
            <div class="rebal-cell" :class="column.original ? 'rebal-original' : 'rebal-' + group.direction">{{ column.original ? 'Original' : describeChanges(note, column.name) }}</div>
          </td>
        </tr>
      </tbody>
    </table>
    <Teleport to="body">
      <div v-if="preview !== undefined" class="rebal-preview" :style="preview.position" role="tooltip">
        <figure>
          <Card :card="{name: preview.card}" />
          <figcaption>Original</figcaption>
        </figure>
        <figure v-for="column in preview.columns" :key="column.name">
          <Card :card="{name: column.name}" />
          <figcaption>{{ playersText(column.players) }}</figcaption>
        </figure>
      </div>
    </Teleport>
    <p>Point at a change to compare that card with the original, or at a card's name to see all its versions.</p>
    <p>
      This is with both options on when creating a game: "Rebalanced cards" and "Adjust for player count", as they are by default.
      Without "Adjust for player count", every game uses the version for 3 and 4 players. Solo and 5-player games always do.
    </p>

    <h2>Why each card changed</h2>
    <p>
      The bars show how the <b>original</b> card did: how much being dealt it at the start changed the share of opponents a player beat, in percentage points.
      Zero is an average card. The thin line on some bars is the margin of error.
    </p>
    <section v-for="group in groups" :key="group.title">
      <h3>{{ group.title }} <span :class="'rebal-badge rebal-' + group.direction">{{ group.direction }}</span></h3>
      <p>{{ group.description }}</p>
      <article v-for="note in group.notes" :key="note.card" :id="anchor(note)" class="rebal-card">
        <div class="rebal-card-pair">
          <figure v-for="name in shownVersions(note)" :key="name">
            <Card :card="{name}" />
            <figcaption>{{ caption(name) }}</figcaption>
          </figure>
        </div>
        <div class="rebal-card-text">
          <h4>{{ note.card }}</h4>
          <p class="rebal-change" :class="'rebal-' + group.direction">{{ changeText(note) }}</p>
          <p>{{ note.reason }}</p>
          <EffectChart :effects="note.effects" />
          <p v-if="note.kept !== undefined" class="rebal-kept">Kept when dealt: {{ keptText(note.kept) }}</p>
        </div>
      </article>
    </section>

    <h2>Where the numbers come from</h2>
    <p>
      They were worked out from the records of Board Game Arena games published by <a href="https://www.tfmstats.com/" target="_blank" rel="noopener">TFMStats</a>.
      They count games with drafting and Corporate Era, with or without Prelude and Colonies, and allow for how good the players were.
    </p>
    <table class="rebal-samples">
      <thead><tr><th scope="col">Players</th><th scope="col">Games</th><th scope="col">Margin of error</th></tr></thead>
      <tbody>
        <tr v-for="sample in SAMPLES" :key="sample.players">
          <td>{{ sample.players }}</td>
          <td>{{ sample.games.toLocaleString('en') }}</td>
          <td>{{ sample.margin === undefined ? 'Smallest: it has the most games' : `About ±${sample.margin.toFixed(1)}` }}</td>
        </tr>
      </tbody>
    </table>
    <ul>
      <li><b>The direction comes from the data. The size is a judgement.</b> The records show which cards are too strong or weak, not what each M€ is worth, so these are moderate first steps.</li>
      <li><b>Results with 4 players are a rough guide.</b> There are few of those games. Where a chart says "3 or 4 players", they are counted together.</li>
      <li><b>It compares everyone who was dealt a card</b>, whether or not they kept it. Looking only at those who played it would mislead, because players who are already ahead play more cards.</li>
      <li><b>"Kept when dealt" is from a slightly smaller set</b> of 227,120 games with 2 players and 20,265 with 3, all with Prelude and without Colonies.</li>
    </ul>
    <p>To compare every version of these cards, see the <a href="cards#~dr">cards page</a>.</p>
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {CardName} from '@/common/cards/CardName';
import {compareBalanceVersions, parseCardVersion} from '@/common/cards/CardVersion';
import {getCardVersions} from '@/client/cards/ClientCardManifest';
import {getCardChanges, getVersionsLikeOriginal} from '@/client/cards/cardChanges';
import {setDocumentTitle} from '@/client/utils/documentTitle';
import Card from '@/client/components/card/Card.vue';
import EffectChart from '@/client/components/rebal/EffectChart.vue';
import {BALANCE_GROUPS, BalanceGroup, BalanceNote, SAMPLES} from '@/client/components/rebal/balanceNotes';

const PLAYER_COUNTS = [2, 3, 4] as const;

/** The version of a card in a new game: the newest for that number of players, or else the newest general one. */
function versionFor(card: CardName, players: number): CardName {
  const newest = (count: number | undefined) => getCardVersions(card)
    .filter((name) => name !== card && parseCardVersion(name).players === count)
    .toSorted((a, b) => compareBalanceVersions(parseCardVersion(a).version, parseCardVersion(b).version))
    .at(-1);
  return newest(players) ?? newest(undefined) ?? card;
}

// The space that a card takes in the preview, including its caption.
const PREVIEW_CARD_WIDTH = 278;
const PREVIEW_HEIGHT = 380;
const PREVIEW_PADDING = 32;
const MARGIN = 8;

/** Numbers of players next to each other that use the same version of a card. */
type Column = {name: CardName, players: Array<number>, original: boolean};

/** Shows the original card, and then the others. */
type Preview = {card: CardName, columns: ReadonlyArray<Column>, position: Record<string, string>};

export default defineComponent({
  name: 'RebalancedCards',
  components: {
    Card,
    EffectChart,
  },
  data() {
    return {
      preview: undefined as Preview | undefined,
    };
  },
  mounted() {
    window.addEventListener('scroll', this.hidePreview, true);
    setDocumentTitle('Rebalanced cards');
    // The page is loaded after the browser has looked for the part that the link points to.
    if (window.location.hash.length > 1) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  },
  beforeUnmount() {
    window.removeEventListener('scroll', this.hidePreview, true);
  },
  computed: {
    PLAYER_COUNTS(): typeof PLAYER_COUNTS {
      return PLAYER_COUNTS;
    },
    SAMPLES(): typeof SAMPLES {
      return SAMPLES;
    },
    groups(): ReadonlyArray<BalanceGroup> {
      return BALANCE_GROUPS;
    },
    allNotes(): ReadonlyArray<BalanceNote> {
      return BALANCE_GROUPS.flatMap((group) => group.notes);
    },
  },
  methods: {
    columns(note: BalanceNote): ReadonlyArray<Column> {
      const columns: Array<Column> = [];
      for (const players of PLAYER_COUNTS) {
        const version = versionFor(note.card, players);
        const original = getCardChanges(version).length === 0;
        const name = original ? note.card : version;
        const last = columns.at(-1);
        if (last?.name === name) {
          last.players.push(players);
        } else {
          columns.push({name, players: [players], original});
        }
      }
      return columns;
    },
    playersText(players: ReadonlyArray<number>): string {
      const text = players.length === 1 ? String(players[0]) : `${players.slice(0, -1).join(', ')} or ${players.at(-1)}`;
      return `${text} players`;
    },
    onPointerEnter(event: PointerEvent, note: BalanceNote, columns: ReadonlyArray<Column>) {
      // A tap also sends this, and has nothing to end it.
      if (event.pointerType === 'mouse') {
        this.showPreview(event, note, columns);
      }
    },
    showPreview(event: Event, note: BalanceNote, allColumns: ReadonlyArray<Column>) {
      // The original is always shown, so it needs no second copy.
      const columns = allColumns.filter((column) => !column.original);
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const width = (columns.length + 1) * PREVIEW_CARD_WIDTH + PREVIEW_PADDING;
      const left = Math.max(MARGIN, Math.min(rect.left, document.documentElement.clientWidth - width - MARGIN));
      const below = window.innerHeight - rect.bottom >= PREVIEW_HEIGHT + MARGIN || rect.top < window.innerHeight / 2;
      this.preview = {
        card: note.card,
        columns,
        position: {
          left: `${left}px`,
          ...(below ? {top: `${rect.bottom + 4}px`} : {bottom: `${window.innerHeight - rect.top + 4}px`}),
        },
      };
    },
    hidePreview() {
      this.preview = undefined;
    },
    anchor(note: BalanceNote): string {
      return note.card.toLowerCase().replaceAll(/[^a-z]+/g, '-');
    },
    describeChanges(note: BalanceNote, name: CardName): string {
      return getCardChanges(name).map((change) => {
        switch (change.label) {
        case 'Text': return note.textChange ?? 'New text';
        case 'Points': return `${change.before} → ${change.after} VP`;
        default: return `${change.label} ${change.before} → ${change.after}`;
        }
      }).join(', ');
    },
    shownVersions(note: BalanceNote): ReadonlyArray<CardName> {
      const duplicates = getVersionsLikeOriginal(note.card);
      return getCardVersions(note.card).filter((name) => !duplicates.includes(name));
    },
    caption(name: CardName): string {
      const {baseName, players} = parseCardVersion(name);
      return name === baseName ? 'Original' : players === undefined ? 'New' : `New, ${players} players`;
    },
    changeText(note: BalanceNote): string {
      return this.columns(note)
        .filter((column) => !column.original)
        .map((column) => {
          const text = this.describeChanges(note, column.name);
          return column.players.length === PLAYER_COUNTS.length ? text : `${text}, with ${this.playersText(column.players)}`;
        })
        .join('. ');
    },
    keptText(kept: Readonly<Record<number, number>>): string {
      return Object.entries(kept).map(([players, percent]) => `${percent}% with ${players} players`).join(', ');
    },
  },
});

</script>
