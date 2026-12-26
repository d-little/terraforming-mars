import {BalanceGroupTitle, BALANCE_GROUP_TITLES, BalanceNote as CardBalanceNote, EffectPlayers} from '@/common/cards/BalanceNote';
import notesJson from '@/genfiles/rebal.json';

/** A measured effect, as shown in a chart. */
export type Effect = {players: string, points: number, margin?: number};

export type BalanceNote = Omit<CardBalanceNote, 'effects'> & {effects: ReadonlyArray<Effect>};

/** Whether a change makes a card better or worse. */
export type Direction = 'buff' | 'nerf';

export type BalanceGroup = {title: string, direction: Direction, description: string, notes: ReadonlyArray<BalanceNote>};

// The margins are for 95% confidence. They were estimated for each player count, not for each card.
const EFFECTS: Record<EffectPlayers, Omit<Effect, 'points'>> = {
  '2': {players: '2 players'},
  '3': {players: '3 players', margin: 1},
  '4': {players: '4 players', margin: 2.5},
  '3-4': {players: '3 or 4 players'},
};

const GROUPS: Record<BalanceGroupTitle, {direction: Direction, description: string}> = {
  'Too strong': {
    direction: 'nerf',
    description: 'These cost more in every game.',
  },
  'Too weak': {
    direction: 'buff',
    description: 'These are cheaper or easier to play in every game.',
  },
  'Too weak with 3 or 4 players': {
    direction: 'buff',
    description: 'These are cheaper or better, except in 2-player games, where the original is already good enough.',
  },
  'Too strong with 2 players': {
    direction: 'nerf',
    description: 'These cost more in 2-player games only. Other games use the original.',
  },
  'Too weak with 2 players': {
    direction: 'buff',
    description: 'These are cheaper in 2-player games only. Other games use the original.',
  },
  'Attacks too early': {
    direction: 'nerf',
    description: 'These attack cards can only be played from a certain generation.',
  },
};

/** Why each card changed, from the `@rebal` comments on the cards. What changed comes from the cards themselves. */
export const BALANCE_GROUPS: ReadonlyArray<BalanceGroup> = BALANCE_GROUP_TITLES.map((title) => ({
  title,
  ...GROUPS[title],
  notes: notesJson
    .filter((note) => note.group === title)
    .map((note) => ({...note, effects: note.effects.map(({players, points}) => ({...EFFECTS[players], points}))})),
}));

/** The games that the effects were measured in. */
export const SAMPLES: ReadonlyArray<{players: number, games: number, margin?: number}> = [
  {players: 2, games: 245_652},
  {players: 3, games: 29_099, margin: 1},
  {players: 4, games: 3_055, margin: 2.5},
];
