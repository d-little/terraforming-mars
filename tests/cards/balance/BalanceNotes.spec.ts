import {expect} from 'chai';
import {parseBalanceNotes, readBalanceNotes} from '../../../src/server/cards/balance/BalanceNotes';
import {CARD_VERSIONS} from '../../../src/server/cards/balance/CardVersions';

const VALID = [
  '@rebal 2652.1',
  'group: Too strong with 2 players',
  'change: Gain 1 plant, not 2',
  'reason: A long reason: it needs',
  '  two lines.',
  'effects: 2p +8.0, 3-4p -1.1',
  'kept: 2p 96%, 3p 87%',
];

function source(lines: ReadonlyArray<string>): string {
  return `import {A} from 'a';\n\n/**\n${lines.map((line) => ` * ${line}\n`).join('')} */\nexport class Algae extends Card {}\n`;
}

describe('BalanceNotes', () => {
  it('reads a note', () => {
    const expected = [{
      className: 'Algae',
      version: '2652.1',
      group: 'Too strong with 2 players',
      textChange: 'Gain 1 plant, not 2',
      reason: 'A long reason: it needs two lines.',
      effects: [{players: '2', points: 8}, {players: '3-4', points: -1.1}],
      kept: {2: 96, 3: 87},
    }];
    expect(parseBalanceNotes(source(VALID))).deep.eq(expected);
    expect(parseBalanceNotes(source(['A plant card.', '', ...VALID]))).deep.eq(expected);
    expect(parseBalanceNotes(source(VALID).replaceAll('\n', '\r\n'))).deep.eq(expected);
  });

  it('ignores other comments', () => {
    expect(parseBalanceNotes(source(['A plant card.']))).is.empty;
  });

  for (const {from, to, expected} of [
    {from: '@rebal 2652.1', to: '@rebal', expected: /must name a release/},
    {from: 'group: Too strong with 2 players', to: 'group: Too good', expected: /group "Too good" must be one of/},
    {from: 'effects:', to: 'efects:', expected: /must start with one of/},
    {from: '  two lines.', to: 'two lines.', expected: /must start with one of/},
    {from: 'kept: 2p 96%, 3p 87%', to: 'reason: Again', expected: /reason is there twice/},
    {from: 'effects: 2p +8.0, 3-4p -1.1', to: '', expected: /effects is missing/},
    {from: '2p +8.0', to: '2p 8.0', expected: /effect "2p 8.0" must look like/},
    {from: '3-4p', to: '5p', expected: /effect "5p -1.1" must look like/},
    {from: '96%', to: '960%', expected: /kept "2p 960%" must look like/},
    {from: '/**', to: '/*', expected: /must start a line of a/},
    {from: 'export class', to: 'const a = 1;\nexport class', expected: /directly above the class/},
  ]) {
    it(`rejects "${to}" in place of "${from}"`, () => {
      expect(() => parseBalanceNotes(source(VALID).replace(from, to))).to.throw(expected);
    });
  }

  it('every rebalanced card has a note', () => {
    expect(readBalanceNotes().map((note) => note.card)).deep.eq(Object.keys(CARD_VERSIONS));
  });
});
