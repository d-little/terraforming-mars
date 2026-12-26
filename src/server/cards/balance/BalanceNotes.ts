import fs from 'fs';
import path from 'path';
import {BALANCE_GROUP_TITLES, BalanceNote, EFFECT_PLAYERS, MeasuredEffect} from '../../../common/cards/BalanceNote';
import {CardName} from '../../../common/cards/CardName';
import {parseCardVersion} from '../../../common/cards/CardVersion';
import {newCard} from '../../createCard';
import {allVersionNames, CARD_VERSIONS} from './CardVersions';

const CARDS_DIRECTORY = 'src/server/cards';

const FIELDS = ['group', 'change', 'reason', 'effects', 'kept'] as const;
type Field = typeof FIELDS[number];

type ParsedNote = Omit<BalanceNote, 'card'> & {className: string};

function parseFields(lines: ReadonlyArray<string>): Partial<Record<Field, string>> {
  const fields: Partial<Record<Field, string>> = {};
  let current: Field | undefined;
  for (const line of lines) {
    if (line.trim() === '') {
      continue;
    }
    if (/^\s/.test(line)) {
      if (current === undefined) {
        throw new Error(`"${line.trim()}" continues nothing`);
      }
      fields[current] = `${fields[current]} ${line.trim()}`.trim();
      continue;
    }
    const match = /^(\w+):(.*)$/.exec(line);
    const field = FIELDS.find((field) => field === match?.[1]);
    if (match === null || field === undefined) {
      throw new Error(`"${line}" must start with one of ${FIELDS.join(', ')}, or be indented to continue the line above`);
    }
    if (fields[field] !== undefined) {
      throw new Error(`${field} is there twice`);
    }
    fields[field] = match[2].trim();
    current = field;
  }
  return fields;
}

function required(fields: Partial<Record<Field, string>>, field: Field): string {
  const value = fields[field];
  if (value === undefined || value === '') {
    throw new Error(`${field} is missing`);
  }
  return value;
}

function parseEffect(text: string): MeasuredEffect {
  const match = /^([\d-]+)p ([+-]\d+(?:\.\d+)?)$/.exec(text);
  const players = EFFECT_PLAYERS.find((players) => players === match?.[1]);
  if (match === null || players === undefined) {
    throw new Error(`effect "${text}" must look like "2p +9.9", for ${EFFECT_PLAYERS.join(', ')} players`);
  }
  return {players, points: Number(match[2])};
}

function parseKept(text: string): Record<number, number> {
  return Object.fromEntries(text.split(/,\s*/).map((item) => {
    const match = /^(\d)p (\d+)%$/.exec(item);
    if (match === null || Number(match[2]) > 100) {
      throw new Error(`kept "${item}" must look like "2p 99%"`);
    }
    return [Number(match[1]), Number(match[2])];
  }));
}

function parseNote(className: string, version: string, lines: ReadonlyArray<string>): ParsedNote {
  const fields = parseFields(lines);
  const title = required(fields, 'group');
  const group = BALANCE_GROUP_TITLES.find((group) => group === title);
  if (group === undefined) {
    throw new Error(`group "${title}" must be one of: ${BALANCE_GROUP_TITLES.join(', ')}`);
  }
  return {
    className,
    version,
    group,
    ...(fields.change !== undefined ? {textChange: required(fields, 'change')} : {}),
    reason: required(fields, 'reason'),
    effects: required(fields, 'effects').split(/,\s*/).map(parseEffect),
    ...(fields.kept !== undefined ? {kept: parseKept(required(fields, 'kept'))} : {}),
  };
}

/** Reads the `@rebal` comments in the source of a card. Throws an error if one can't be read. */
export function parseBalanceNotes(source: string): Array<ParsedNote> {
  const notes: Array<ParsedNote> = [];
  for (const comment of source.matchAll(/\/\*\*(?:(?!\*\/)[^])*\*\//g)) {
    const lines = comment[0].slice(3, -2).split(/\r?\n/).map((line) => line.replace(/^\s*\* ?/, '').trimEnd());
    const start = lines.findIndex((line) => line.startsWith('@rebal'));
    if (start === -1) {
      continue;
    }
    const version = /^@rebal (\d{4}(?:\.\d+)?)$/.exec(lines[start])?.[1];
    if (version === undefined) {
      throw new Error(`"${lines[start]}" must name a release, such as "@rebal 2652"`);
    }
    const className = /^\s*export class (\w+)/.exec(source.slice(comment.index + comment[0].length))?.[1];
    if (className === undefined) {
      throw new Error('an @rebal comment must be directly above the class of the card');
    }
    notes.push(parseNote(className, version, lines.slice(start + 1)));
  }
  // Otherwise a comment that starts with `/*` or `//` would be left out without a word.
  if (source.split('@rebal').length - 1 !== notes.length) {
    throw new Error('@rebal must start a line of a /** */ comment, once in each');
  }
  return notes;
}

/** Collects the notes on every rebalanced card, in the order of `CARD_VERSIONS`. */
export function readBalanceNotes(): Array<BalanceNote> {
  const names = Object.keys(CARD_VERSIONS) as Array<CardName>;
  const cardsByClass = new Map(names.map((name) => [newCard(name).constructor.name, name]));
  const notes = new Map<CardName, BalanceNote>();

  for (const file of fs.readdirSync(CARDS_DIRECTORY, {recursive: true, encoding: 'utf8'})) {
    if (!file.endsWith('.ts') || path.dirname(file) === 'balance') {
      continue;
    }
    try {
      for (const {className, ...note} of parseBalanceNotes(fs.readFileSync(path.join(CARDS_DIRECTORY, file), 'utf8'))) {
        const card = cardsByClass.get(className);
        if (card === undefined) {
          throw new Error(`${className} has no versions in CardVersions.ts`);
        }
        if (notes.has(card)) {
          throw new Error(`${card} already has an @rebal comment`);
        }
        if (!allVersionNames(card).some((name) => parseCardVersion(name).version === note.version)) {
          throw new Error(`${card} did not change in release ${note.version}`);
        }
        notes.set(card, {card, ...note});
      }
    } catch (error) {
      throw new Error(`${path.join(CARDS_DIRECTORY, file)}: ${error instanceof Error ? error.message : error}`, {cause: error});
    }
  }
  return names.flatMap((name) => notes.get(name) ?? []);
}
