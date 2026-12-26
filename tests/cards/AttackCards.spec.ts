import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {AttackCards} from '@/server/cards/AttackCards';
import {Bjorn} from '@/server/cards/ceos/Bjorn';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {newCard, newProjectCard} from '@/server/createCard';
import {GameCards} from '@/server/GameCards';
import {DEFAULT_GAME_OPTIONS} from '@/server/game/GameOptions';
import {testGame} from '../TestGame';
import {toName} from '@/common/utils/utils';

describe('AttackCards', () => {
  for (const run of [
    {cardName: CardName.SABOTAGE, expected: true},
    {cardName: CardName.ASTEROID, expected: true},
    {cardName: CardName.ENERGY_TAPPING, expected: true},
    {cardName: CardName.LAW_SUIT, expected: true},
    {cardName: CardName.COSMIC_RADIATION, expected: true},
    {cardName: CardName.TREES, expected: false},
    {cardName: CardName.STRATOSPHERIC_BIRDS, expected: false}, // Only takes the player's own floaters.
  ] as const) {
    it('include ' + run.cardName, () => {
      const card = newCard(run.cardName);
      expect(card !== undefined && AttackCards.include(card)).eq(run.expected);
    });
  }

  for (const run of [
    {attackCardsFromGeneration: undefined, generation: 1, expected: true},
    {attackCardsFromGeneration: 4, generation: 1, expected: false},
    {attackCardsFromGeneration: 4, generation: 3, expected: false},
    {attackCardsFromGeneration: 4, generation: 4, expected: true},
  ] as const) {
    it('playing attack cards ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {attackCardsFromGeneration: run.attackCardsFromGeneration});
      game.generation = run.generation;
      player.megaCredits = 100;
      const sabotage = newProjectCard(CardName.SABOTAGE)!;
      const asteroid = newProjectCard(CardName.ASTEROID)!;
      const mine = newProjectCard(CardName.MINE)!;
      player.cardsInHand = [sabotage, asteroid, mine];

      expect(player.getPlayableCards()).to.have.members(run.expected ? [sabotage, asteroid, mine] : [mine]);
    });
  }

  it('Bjorn cannot steal before attacks are allowed', () => {
    const [game, player, player2] = testGame(2, {expansions: {ceo: true}, attackCardsFromGeneration: 4});
    const bjorn = new Bjorn();
    player2.megaCredits = 10;

    expect(bjorn.canAct(player)).is.false;
    expect(player.canPlay(bjorn as unknown as IProjectCard)).is.true;
    game.generation = 4;
    expect(bjorn.canAct(player)).is.true;
  });

  it('attacking preludes are left out of the deck', () => {
    const expansions = {...DEFAULT_GAME_OPTIONS.expansions, prelude: true, prelude2: true};
    const names = (attackCardsFromGeneration: number | undefined) =>
      new GameCards({...DEFAULT_GAME_OPTIONS, expansions, attackCardsFromGeneration}).getPreludeCards().map(toName);

    expect(names(undefined)).includes(CardName.RECESSION);
    expect(names(4)).does.not.include(CardName.RECESSION);
  });
});
