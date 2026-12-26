<template>
  <div class="statistics">
    <h1>Card statistics</h1>
    <p class="statistics-lead">
      How the original cards did in {{ totalGames.toLocaleString('en') }} online games, what happened to cards in games on this server, and what to consider rebalancing next.
    </p>

    <h2>Suggested changes</h2>
    <p>
      These follow fixed rules, so treat them as a list to discuss and not as decisions. A suggestion covers any number of players when the results for 2 and for 3 or 4 players agree. Cards that are already <a href="rebal">rebalanced</a> for a number of players are left out for those games.
      "Effect" is how much being dealt the card at the start changed the share of opponents a player beat, in percentage points. Zero is an average card.
    </p>
    <section v-for="section in suggestionGroups" :key="section.kind">
      <h3>{{ section.title }}</h3>
      <p>{{ section.description }}</p>
      <div class="statistics-scroll">
        <table :id="`suggestions-${section.kind}`">
          <thead>
            <tr>
              <th scope="col">Card</th>
              <th scope="col">Consider</th>
              <th scope="col">In games with</th>
              <th scope="col" class="statistics-number">Effect, 2 players</th>
              <th scope="col" class="statistics-number">Effect, 3 or 4</th>
              <th scope="col" class="statistics-number">Kept, 2 / 3 or 4</th>
              <th scope="col" class="statistics-number">Played, 2 / 3 or 4</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="suggestion in section.suggestions" :key="suggestion.card">
              <th scope="row"><a :href="cardLink(suggestion.card)">{{ suggestion.card }}</a></th>
              <td class="statistics-change">{{ suggestion.change }}</td>
              <td>{{ suggestion.players.length > 1 ? 'Any number' : GROUP_NAMES[suggestion.players[0]] }}</td>
              <td v-for="group in PLAYER_GROUPS" :key="group" class="statistics-number">{{ effectText(online(suggestion.card, group)) }}</td>
              <td class="statistics-number">{{ bothPercents(suggestion.card, 'kept') }}</td>
              <td class="statistics-number">{{ bothPercents(suggestion.card, 'played') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <h2>All cards</h2>
    <p id="own-games">{{ ownGamesText }}</p>
    <div class="statistics-filters">
      <label>Players
        <select id="statistics-players" v-model="players">
          <option v-for="group in PLAYER_GROUPS" :key="group" :value="group">{{ GROUP_NAMES[group] }}</option>
        </select>
      </label>
      <label>Type
        <select id="statistics-type" v-model="type">
          <option v-for="option in TYPES" :key="option" :value="option">{{ option }}</option>
        </select>
      </label>
      <label>Name <input id="statistics-name" v-model="nameFilter" type="search"></label>
      <span>{{ rows.length }} cards</span>
    </div>
    <div class="statistics-scroll">
      <table id="all-cards">
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.key" scope="col" :class="{'statistics-number': column.key !== 'card'}" :aria-sort="ariaSort(column.key)">
              <button :title="column.title" @click="sortBy(column.key)">{{ column.label }}{{ sortKey === column.key ? (descending ? ' ↓' : ' ↑') : '' }}</button>
            </th>
            <th scope="col">Kept, this server</th>
            <th scope="col">Played, this server</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.card">
            <th scope="row"><a :href="cardLink(row.card)">{{ row.card }}</a></th>
            <td class="statistics-number">{{ effectText(row) }}</td>
            <td class="statistics-number">{{ percent(row.kept) }}</td>
            <td class="statistics-number">{{ percent(row.played) }}</td>
            <td class="statistics-number">{{ row.generation?.toFixed(1) ?? '–' }}</td>
            <td class="statistics-number">{{ percent(row.won) }}</td>
            <td v-if="players === '3-4'" class="statistics-number">{{ percent(row.expertWon) }}</td>
            <td><div v-for="total in row.own" :key="total.version">{{ ownText(total, total.kept, total.dealt) }}</div></td>
            <td><div v-for="total in row.own" :key="total.version">{{ ownText(total, total.played, total.seen) }}</div></td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2>How to read this</h2>
    <ul>
      <li><b>Trust the effect most.</b> It compares everyone who was dealt a card, whether or not they kept it, and allows for player ratings. The ± is the 95% margin of error.</li>
      <li><b>Don't judge a card by "Won when played".</b> Players who are already ahead play more cards, so nearly every late card looks good.</li>
      <li><b>A card that nobody keeps scores about −1, however weak it is.</b> It is only a wasted card in the hand. "Played" shows those cards better.</li>
      <li><b>The effect is for the opening hand.</b> A card that is best late in the game can look weaker than it is.</li>
      <li><b>Games with 3 and 4 players are counted together.</b> About nine in ten have 3 players.</li>
      <li><b>This server's games show whether people buy and play a card, not whether it wins.</b> Even a rough effect for one card needs thousands of games.</li>
    </ul>

    <h2>Where the numbers come from</h2>
    <ul>
      <li>
        <a href="https://www.tfmstats.com/" target="_blank" rel="noopener">TFMStats</a>: Board Game Arena games with drafting and Corporate Era, without friendly games.
        That is {{ ONLINE_DATA.games['2'].toLocaleString('en') }} games with 2 players and {{ ONLINE_DATA.games['3-4'].toLocaleString('en') }} with 3 or 4. Copied on {{ ONLINE_DATA.updated }}.
      </li>
      <li>
        <a href="https://github.com/RuneDK93/terraforming-mars-dataset" target="_blank" rel="noopener">terraforming-mars-dataset</a> by Rune Dodensig Kjærsgaard (MIT licence):
        "Won by top players" is from about 3,200 games with 3 players by the 25 best players on Board Game Arena. Some of these games may also be in TFMStats.
      </li>
      <li>This server: every finished game with 2 to 4 players. These numbers are always up to date.</li>
    </ul>
  </div>
</template>

<script setup lang="ts">

import {computed, onMounted, ref} from 'vue';
import {CardName} from '@/common/cards/CardName';
import {CardTotals, CardTotalsModel, PLAYER_GROUPS, PlayerGroup} from '@/common/cards/CardTotals';
import {CardType} from '@/common/cards/CardType';
import {ORIGINAL_BALANCE_VERSION} from '@/common/cards/CardVersion';
import {paths} from '@/common/app/paths';
import {getCard} from '@/client/cards/ClientCardManifest';
import {getSuggestions, isProjectCard, ONLINE_DATA, OnlineStatistics, STRONG_EFFECT, SuggestionKind, UNUSED_PLAYED, WEAK_KEPT} from '@/client/components/statistics/suggestions';
import {setDocumentTitle} from '@/client/utils/documentTitle';

const GROUP_NAMES: Record<PlayerGroup, string> = {'2': '2 players', '3-4': '3 or 4 players'};
const TYPES = ['Project cards', 'Corporations', 'Preludes'] as const;

type SortKey = 'card' | 'effect' | 'kept' | 'played' | 'generation' | 'won' | 'expertWon';
type Row = Partial<OnlineStatistics> & {card: CardName, own: ReadonlyArray<CardTotals>};

const GROUPS: ReadonlyArray<{kind: SuggestionKind, title: string, description: string}> = [
  {
    kind: 'strong',
    title: 'Too strong',
    description: `At least ${STRONG_EFFECT} points above average, even after taking off the margin of error. The new cost is a first step of about the same size as in release 2652: the data shows the direction, not what each M€ is worth.`,
  },
  {
    kind: 'weak',
    title: 'Too weak, but popular',
    description: `At least ${WEAK_KEPT}% of players keep these, and then do clearly worse than average.`,
  },
  {
    kind: 'unused',
    title: 'Hardly ever played',
    description: `Fewer than ${UNUSED_PLAYED}% of the players who see these ever play them. That shows what players think of a card, not how good it is, so there is no suggested cost.`,
  },
  {
    kind: 'other',
    title: 'Corporations and preludes',
    description: `At least ${STRONG_EFFECT} points from average, after the margin of error. Players choose from several, so the real difference is larger. Card versions so far cover only project cards.`,
  },
];

const players = ref<PlayerGroup>('3-4');
const type = ref<typeof TYPES[number]>('Project cards');
const nameFilter = ref('');
const sortKey = ref<SortKey>('effect');
const descending = ref(true);
const ownTotals = ref<CardTotalsModel | undefined>(undefined);
const loadFailed = ref(false);

const totalGames = ONLINE_DATA.games['2'] + ONLINE_DATA.games['3-4'];

const suggestions = getSuggestions();
const suggestionGroups = GROUPS
  .map((group) => ({...group, suggestions: suggestions.filter((suggestion) => suggestion.kind === group.kind)}))
  .filter((group) => group.suggestions.length > 0);

const columns = computed(() => {
  const all: Array<{key: SortKey, label: string, title: string}> = [
    {key: 'card', label: 'Card', title: 'Name of the card'},
    {key: 'effect', label: 'Effect', title: 'Change in the share of opponents beaten by players dealt the card, in percentage points'},
    {key: 'kept', label: 'Kept', title: 'Players who kept the card when it was in their opening hand'},
    {key: 'played', label: 'Played', title: 'Players who played the card, of those who saw it at any time'},
    {key: 'generation', label: 'Generation', title: 'Average generation it was played in'},
    {key: 'won', label: 'Won when played', title: 'Players who won, of those who played the card'},
  ];
  if (players.value === '3-4') {
    all.push({key: 'expertWon', label: 'Won by top players', title: 'The same for the 25 best players, with 3 players'});
  }
  return all;
});

const ownGamesText = computed(() => {
  if (loadFailed.value) {
    return 'The totals for this server could not be loaded.';
  }
  if (ownTotals.value === undefined) {
    return 'Loading the totals for this server…';
  }
  const {games} = ownTotals.value;
  return games['2'] + games['3-4'] === 0 ?
    'No game on this server has finished yet, so the last two columns are empty.' :
    `Finished on this server: ${games['2']} with 2 players, ${games['3-4']} with 3 or 4.`;
});

const rows = computed<ReadonlyArray<Row>>(() => {
  const own = new Map<CardName, Array<CardTotals>>();
  for (const total of ownTotals.value?.cards ?? []) {
    if (total.players === players.value) {
      own.set(total.card, [...(own.get(total.card) ?? []), total]);
    }
  }
  const names = new Set([...Object.keys(ONLINE_DATA.cards) as Array<CardName>, ...own.keys()]);
  const filter = nameFilter.value.trim().toLowerCase();
  const direction = descending.value ? -1 : 1;
  const key = sortKey.value;
  return Array.from(names)
    .filter((card) => typeOf(card) === type.value && card.toLowerCase().includes(filter))
    .map((card): Row => ({card, ...online(card, players.value), own: own.get(card) ?? []}))
    .filter((row) => row.effect !== undefined || row.own.length > 0)
    .toSorted((a, b) => {
      if (key === 'card') {
        return direction * a.card.localeCompare(b.card);
      }
      const [left, right] = [a[key], b[key]];
      // Cards without a value go last in both directions.
      if (left === undefined || right === undefined) {
        return Number(left === undefined) - Number(right === undefined);
      }
      return direction * (left - right);
    });
});

onMounted(async () => {
  setDocumentTitle('Card statistics');
  try {
    const response = await fetch(paths.API_CARD_TOTALS);
    if (!response.ok) {
      throw new Error(response.statusText);
    }
    ownTotals.value = await response.json();
  } catch (err) {
    console.error('could not load card totals', err);
    loadFailed.value = true;
  }
});

function online(card: CardName, group: PlayerGroup): OnlineStatistics | undefined {
  return ONLINE_DATA.cards[card]?.[group];
}

function typeOf(card: CardName): typeof TYPES[number] | undefined {
  const cardType = getCard(card)?.type;
  return isProjectCard(card) ? 'Project cards' :
    cardType === CardType.CORPORATION ? 'Corporations' :
      cardType === CardType.PRELUDE ? 'Preludes' : undefined;
}

function sortBy(key: SortKey) {
  descending.value = sortKey.value === key ? !descending.value : key !== 'card';
  sortKey.value = key;
}

function ariaSort(key: SortKey) {
  return sortKey.value !== key ? undefined : descending.value ? 'descending' : 'ascending';
}

function cardLink(card: CardName): string {
  return `${paths.CARDS}#${encodeURIComponent(card)}`;
}

function effectText(statistics: Partial<OnlineStatistics> | undefined): string {
  const {effect, margin} = statistics ?? {};
  if (effect === undefined || margin === undefined) {
    return '–';
  }
  const sign = effect < 0 ? '−' : effect > 0 ? '+' : '';
  return `${sign}${Math.abs(effect).toFixed(1)} ±${margin.toFixed(1)}`;
}

function percent(value: number | undefined): string {
  return value === undefined ? '–' : `${Math.round(value)}%`;
}

function bothPercents(card: CardName, key: 'kept' | 'played'): string {
  return PLAYER_GROUPS.map((group) => percent(online(card, group)?.[key])).join(' / ');
}

function ownText(total: CardTotals, count: number, of: number): string {
  const version = total.version === ORIGINAL_BALANCE_VERSION ? '' : ` (${total.version})`;
  return of === 0 ? `–${version}` : `${count} of ${of}${version}`;
}

</script>
