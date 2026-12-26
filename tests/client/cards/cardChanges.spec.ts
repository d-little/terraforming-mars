import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {ClientCard} from '@/common/cards/ClientCard';
import {Tag} from '@/common/cards/Tag';
import {getCardOrThrow, getCards} from '@/client/cards/ClientCardManifest';
import {compareCards, getCardChanges} from '@/client/cards/cardChanges';

describe('cardChanges', () => {
  function changes(name: CardName, overrides: Partial<ClientCard>) {
    const original = getCardOrThrow(name);
    return compareCards(original, {...original, ...overrides});
  }

  it('original cards have no changes', () => {
    expect(getCardChanges(CardName.ALGAE)).deep.eq([]);
    expect(getCardChanges(CardName.DEIMOS_DOWN_PROMO)).deep.eq([]);
    expect(changes(CardName.ALGAE, {})).deep.eq([]);
  });

  it('cost', () => {
    expect(changes(CardName.ALGAE, {cost: 9})).deep.eq([{label: 'Cost', before: '10', after: '9'}]);
  });

  it('starting M€', () => {
    expect(changes(CardName.ECOLINE, {startingMegaCredits: 40}))
      .deep.eq([{label: 'Starting M€', before: '36', after: '40'}]);
  });

  it('tags', () => {
    expect(changes(CardName.ALGAE, {tags: [Tag.PLANT, Tag.MICROBE]}))
      .deep.eq([{label: 'Tags', before: 'Plant', after: 'Plant, Microbe'}]);
    expect(changes(CardName.ALGAE, {tags: []})).deep.eq([{label: 'Tags', before: 'Plant', after: 'none'}]);
  });

  it('requirements', () => {
    expect(changes(CardName.ALGAE, {requirements: [{oceans: 4, count: 4}]}))
      .deep.eq([{label: 'Requirement', before: '5 Ocean', after: '4 Ocean'}]);
    expect(changes(CardName.ALGAE, {requirements: [{oxygen: 9, count: 9, max: true}, {tag: Tag.SCIENCE, count: 2}]})[0].after)
      .eq('max 9% O2, 2 science tags');
    expect(changes(CardName.ALGAE, {requirements: [{temperature: -12, count: -12}]})[0].after).eq('-12°C');
    expect(changes(CardName.ALGAE, {requirements: []})[0].after).eq('none');
  });

  it('points', () => {
    expect(changes(CardName.BIRDS, {victoryPoints: {resourcesHere: {}, per: 2}}))
      .deep.eq([{label: 'Points', before: '1 per animal', after: '1 per 2 animal'}]);
    expect(changes(CardName.ALGAE, {victoryPoints: 1})).deep.eq([{label: 'Points', before: 'none', after: '1'}]);
  });

  it('text', () => {
    const metadata = getCardOrThrow(CardName.ALGAE).metadata;
    const result = changes(CardName.ALGAE, {metadata: {...metadata, description: 'Gain 2 plants.', renderData: undefined}});
    expect(result).has.length(1);
    expect(result[0].label).eq('Text');
    expect(result[0].before).contains('Gain 1 plant');
    expect(result[0].after).eq('Gain 2 plants.');
  });

  it('leaves out text that is the same', () => {
    const metadata = getCardOrThrow(CardName.BIRDS).metadata;
    const result = changes(CardName.BIRDS, {metadata: {...metadata, description: 'New text.'}});
    expect(result).has.length(1);
    expect(result[0].before).does.not.contain('Add an animal');
    expect(result[0].after).eq('New text.');
  });

  it('points out changed icons when the text is the same', () => {
    const metadata = getCardOrThrow(CardName.ALGAE).metadata;
    expect(changes(CardName.ALGAE, {metadata: {...metadata, renderData: undefined}}).map((c) => c.label)).deep.eq(['Icons']);
  });

  it('describes every card', () => {
    const empty = {...getCardOrThrow(CardName.ALGAE), cost: undefined, tags: [], requirements: [], victoryPoints: undefined, metadata: {}};
    for (const card of getCards(() => true)) {
      for (const change of compareCards(empty, card)) {
        expect(change.after, `${card.name} ${change.label}`).does.not.match(/undefined|\[object|per item/);
      }
    }
  });
});
