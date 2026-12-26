import {CardName} from '@/common/cards/CardName';
import {PLAYER_GROUPS, PlayerGroup} from '@/common/cards/CardTotals';
import {CardType} from '@/common/cards/CardType';
import {compareBalanceVersions, parseCardVersion} from '@/common/cards/CardVersion';
import {getCard, getCardVersions} from '@/client/cards/ClientCardManifest';
import {getCardChanges} from '@/client/cards/cardChanges';
import onlineStatistics from '@/client/components/statistics/onlineStatistics.json';

/** How a card did in online games. scripts/refresh_statistics.py works these out. */
export type OnlineStatistics = {
  /** Players who had the card in their opening hand. */
  dealt: number;
  /** How much being dealt the card changed the share of opponents a player beat, in percentage points. */
  effect: number;
  /** The 95% margin of error of `effect`. */
  margin: number;
  /** Percent of the players dealt the card who kept it. */
  kept: number;
  /** Percent of the players who saw the card at any time who played it. */
  played?: number;
  /** Percent of the players who played the card who won. */
  won?: number;
  /** Average generation it was played in. */
  generation?: number;
  /** The same as `won`, for the best players only. */
  expertWon?: number;
  expertPlays?: number;
};

type OnlineData = {
  updated: string;
  games: Record<PlayerGroup, number>;
  cards: Partial<Record<CardName, Partial<Record<PlayerGroup, OnlineStatistics>>>>;
};

export const ONLINE_DATA: OnlineData = onlineStatistics;

export type SuggestionKind = 'strong' | 'weak' | 'unused' | 'other';

export type Suggestion = {
  card: CardName;
  kind: SuggestionKind;
  players: ReadonlyArray<PlayerGroup>;
  change: string;
};

/** The least a card must differ from average, after taking off the margin of error, in percentage points. */
export const STRONG_EFFECT = 2.5;
export const WEAK_EFFECT = -1;
/** A weak card is only a trap if at least this many percent keep it. */
export const WEAK_KEPT = 50;
export const UNUSED_PLAYED = 7;
/** Results less certain than this are ignored. */
const MAX_MARGIN = 1.5;

/** M€ for each percentage point. These give steps of about the size of those in release 2652. */
const STRONG_STEP = 0.6;
const WEAK_STEP = 1;
const MAX_STEP = 5;

/** Whether new games with this many players already use a rebalanced version of the card. */
export function isRebalanced(card: CardName, players: PlayerGroup): boolean {
  const newest = (count: number | undefined) => getCardVersions(card)
    .filter((name) => name !== card && parseCardVersion(name).players === count)
    .toSorted((a, b) => compareBalanceVersions(parseCardVersion(a).version, parseCardVersion(b).version))
    .at(-1);
  const version = newest(players === '2' ? 2 : 3) ?? newest(undefined) ?? card;
  return getCardChanges(version).length > 0;
}

export function isProjectCard(card: CardName): boolean {
  const type = getCard(card)?.type;
  return type === CardType.EVENT || type === CardType.ACTIVE || type === CardType.AUTOMATED;
}

function classify(card: CardName, statistics: OnlineStatistics): SuggestionKind | undefined {
  const {effect, margin, kept, played} = statistics;
  if (margin > MAX_MARGIN) {
    return undefined;
  }
  if (!isProjectCard(card)) {
    return Math.abs(effect) - margin >= STRONG_EFFECT ? 'other' : undefined;
  }
  if (effect - margin >= STRONG_EFFECT) {
    return 'strong';
  }
  if (effect + margin <= WEAK_EFFECT && kept >= WEAK_KEPT) {
    return 'weak';
  }
  return played !== undefined && played < UNUSED_PLAYED ? 'unused' : undefined;
}

function describeChange(card: CardName, kind: SuggestionKind, effect: number): string {
  if (kind === 'unused') {
    return 'Cheaper, or easier to use';
  }
  if (kind === 'other') {
    return effect > 0 ? 'Weaker' : 'Stronger';
  }
  const cost = getCard(card)?.cost ?? 0;
  const step = Math.min(MAX_STEP, Math.max(1, Math.round(Math.abs(effect) * (kind === 'strong' ? STRONG_STEP : WEAK_STEP))));
  const newCost = kind === 'strong' ? cost + step : Math.max(0, cost - step);
  return newCost === cost ? 'Stronger' : `Cost ${cost} → ${newCost}`;
}

/**
 * Whether the results for two player counts point the same way and are about equally strong.
 *
 * There are far fewer games with 3 or 4 players, so a card can pass the limits for 2 players only because of the margins.
 */
function agree(a: OnlineStatistics, b: OnlineStatistics): boolean {
  return Math.sign(a.effect) === Math.sign(b.effect) &&
    Math.abs(a.effect) > a.margin && Math.abs(b.effect) > b.margin &&
    Math.abs(a.effect - b.effect) <= a.margin + b.margin;
}

/** Suggests changes to cards that new games still use the original of, strongest evidence first. */
export function getSuggestions(cards: OnlineData['cards'] = ONLINE_DATA.cards): ReadonlyArray<Suggestion> {
  const found: Array<Suggestion & {effect: number, played: number}> = [];
  for (const card of Object.keys(cards) as Array<CardName>) {
    const results = PLAYER_GROUPS.flatMap((players) => {
      const statistics = cards[card]?.[players];
      return statistics === undefined || isRebalanced(card, players) ? [] : [{players, statistics, kind: classify(card, statistics)}];
    });
    for (const kind of new Set(results.map((result) => result.kind))) {
      if (kind === undefined) {
        continue;
      }
      const flagged = results.filter((result) => result.kind === kind);
      const included = results.filter((result) => result.kind === kind ||
        (result.kind === undefined && kind !== 'unused' && agree(result.statistics, flagged[0].statistics)));
      // One change for every game is simplest, so use the smallest effect.
      const effect = included.map((result) => result.statistics.effect).toSorted((a, b) => Math.abs(a) - Math.abs(b))[0];
      found.push({
        card,
        kind,
        players: included.map((result) => result.players),
        change: describeChange(card, kind, effect),
        effect,
        played: flagged[0].statistics.played ?? 0,
      });
    }
  }
  return found
    .toSorted((a, b) => a.kind === 'unused' && b.kind === 'unused' ? a.played - b.played : Math.abs(b.effect) - Math.abs(a.effect))
    .map(({card, kind, players, change}) => ({card, kind, players, change}));
}
