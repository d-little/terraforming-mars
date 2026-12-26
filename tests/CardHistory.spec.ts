import {expect} from 'chai';
import {CardName} from '@/common/cards/CardName';
import {cast} from '@/common/utils/utils';
import {CardEventType} from '@/server/CardHistory';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {Game} from '@/server/Game';
import {newProjectCard} from '@/server/createCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {SellPatentsStandardProject} from '@/server/cards/base/standardProjects/SellPatentsStandardProject';
import {Playwrights} from '@/server/cards/community/Playwrights';
import {Merger} from '@/server/cards/promo/Merger';
import {BoardOfDirectors} from '@/server/cards/prelude2/BoardOfDirectors';
import {DrawCeoCardFromDeck} from '@/server/deferredActions/DrawCeoCardFromDeck';
import {AstraMechanica} from '@/server/cards/promo/AstraMechanica';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectInitialCards} from '@/server/inputs/SelectInitialCards';
import {TestPlayer} from './TestPlayer';
import {testGame} from './TestGame';
import {finishGeneration, runAllActions} from './TestingUtils';

function projectCard(name: CardName): IProjectCard {
  const card = newProjectCard(name);
  if (card === undefined) {
    throw new Error(`${name} not found`);
  }
  return card;
}

/** The cards in `player`'s events of one type, in order. */
function recorded(game: IGame, player: IPlayer, type: CardEventType): Array<CardName> {
  return (game.cardHistory ?? [])
    .filter((event) => event.player === player.id && event.type === type)
    .flatMap((event) => event.cards);
}

function pick(player: TestPlayer, idx: number): CardName {
  const selectCard = cast(player.popWaitingFor(), SelectCard);
  const name = selectCard.cards[idx].name;
  selectCard.process({type: 'card', cards: [name]}, player);
  return name;
}

describe('CardHistory', () => {
  it('records the opening choices', () => {
    const [game, player] = testGame(2, {expansions: {prelude: true}, skipInitialCardSelection: false});
    const selectInitialCards = cast(player.popWaitingFor(), SelectInitialCards);
    const corporations = player.dealtCorporationCards.map((c) => c.name);
    const preludes = player.dealtPreludeCards.map((c) => c.name);
    const projects = player.dealtProjectCards.map((c) => c.name);

    selectInitialCards.process({type: 'initialCards', responses: [
      {type: 'card', cards: [corporations[0]]},
      {type: 'card', cards: preludes.slice(0, 2)},
      {type: 'card', cards: projects.slice(0, 3)},
    ]}, player);

    expect(recorded(game, player, 'bought')).deep.eq(projects.slice(0, 3));
    expect(recorded(game, player, 'skipped')).deep.eq(projects.slice(3));
    expect(recorded(game, player, 'drawn')).to.have.members([corporations[0], ...preludes.slice(0, 2)]);
    expect(recorded(game, player, 'declined')).to.have.members([...corporations.slice(1), ...preludes.slice(2)]);
  });

  it('records final draft picks and research, and loses undone events with the save', () => {
    const [game, player, player2] = testGame(2, {draftVariant: true});
    player.megaCredits = 20;
    player2.megaCredits = 20;
    finishGeneration(game);

    pick(player, 0);
    const changedPick = pick(player, 1);
    expect(recorded(game, player, 'drafted')).is.empty;
    pick(player2, 0);

    expect(recorded(game, player, 'drafted')).deep.eq([changedPick]);
    expect(recorded(game, player, 'passed')).has.length(3);

    for (let round = 0; round < 2; round++) {
      pick(player, 0);
      pick(player2, 0);
    }
    expect(recorded(game, player, 'drafted')).has.length(3);

    const beforeBuying = JSON.parse(JSON.stringify(game.serialize()));
    const bought = pick(player, 0);
    runAllActions(game);

    expect(recorded(game, player, 'bought')).deep.eq([bought]);
    expect(recorded(game, player, 'skipped')).has.length(3);
    expect(game.cardHistory?.at(-1)?.generation).eq(2);

    const restored = Game.deserialize(beforeBuying);
    expect(recorded(restored, player, 'bought')).is.empty;
    expect(recorded(restored, player, 'drafted')).has.length(3);
  });

  it('records the corporations Merger offers', () => {
    const [game, player] = testGame(2);
    player.megaCredits = 100;
    new Merger().play(player);
    runAllActions(game);
    const offered = cast(player.getWaitingFor(), SelectCard).cards.map((c) => c.name);
    const chosen = pick(player, 0);

    expect(recorded(game, player, 'drawn')).deep.eq([chosen]);
    expect(recorded(game, player, 'declined')).deep.eq(offered.slice(1));
    expect(recorded(game, player, 'played')).deep.eq([chosen]);
  });

  it('records the CEOs a card offers', () => {
    const [game, player] = testGame(2, {expansions: {ceo: true}});
    game.defer(new DrawCeoCardFromDeck(player, 3));
    runAllActions(game);
    const chosen = pick(player, 0);

    expect(recorded(game, player, 'drawn')).deep.eq([chosen]);
    expect(recorded(game, player, 'declined')).has.length(2);
  });

  for (const run of [
    {megaCredits: 12, buy: true, expected: 'bought'},
    {megaCredits: 12, buy: false, expected: 'skipped'},
    {megaCredits: 0, buy: false, expected: 'skipped'},
  ] as const) {
    it('records the prelude Board of Directors offers ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {expansions: {prelude: true, prelude2: true}});
      const board = new BoardOfDirectors();
      board.resourceCount = 1;
      player.playedCards.push(board);
      player.megaCredits = run.megaCredits;
      const prelude = game.preludeDeck.drawPile[game.preludeDeck.drawPile.length - 1];

      const input = board.action(player);
      if (input !== undefined) {
        input.cb(run.buy ? [prelude] : []);
        runAllActions(game);
      }

      expect(recorded(game, player, run.expected)).deep.eq([prelude.name]);
    });
  }

  it('separates sold cards from discarded cards', () => {
    const [game, player] = testGame(2);
    const [sold, discarded] = [projectCard(CardName.ANTS), projectCard(CardName.BIRDS)];
    player.cardsInHand = [sold, discarded];

    player.discardCardFromHand(discarded);
    const selectCard = cast(new SellPatentsStandardProject().action(player), SelectCard<IProjectCard>);
    selectCard.cb([sold]);

    expect(recorded(game, player, 'discarded')).deep.eq([CardName.BIRDS]);
    expect(recorded(game, player, 'sold')).deep.eq([CardName.ANTS]);
  });

  it('separates replays from first plays', () => {
    const [game, player, player2] = testGame(2);
    const comet = projectCard(CardName.COMET);
    player2.playCard(comet);
    player.playCard(projectCard(CardName.SPONSORS));
    runAllActions(game);
    player2.popWaitingFor();
    player.megaCredits = 100;
    const playwrights = new Playwrights();
    player.playedCards.push(playwrights);

    const selectCard = cast(playwrights.action(player), SelectCard<IProjectCard>);
    selectCard.cb([comet]);
    runAllActions(game);

    expect(recorded(game, player2, 'played')).deep.eq([CardName.COMET]);
    expect(recorded(game, player, 'played')).deep.eq([CardName.SPONSORS]);
    expect(recorded(game, player, 'replayed')).deep.eq([CardName.COMET]);
  });

  it('a card returned to hand and played again is a replay', () => {
    const [game, player] = testGame(2);
    const events = [projectCard(CardName.TECHNOLOGY_DEMONSTRATION), projectCard(CardName.INVESTMENT_LOAN)];
    for (const event of events) {
      player.playCard(event);
    }
    runAllActions(game);
    const selectCard = cast(new AstraMechanica().play(player), SelectCard<IProjectCard>);
    selectCard.cb(events);
    player.playCard(events[1]);

    expect(recorded(game, player, 'returned')).deep.eq(events.map((c) => c.name));
    expect(recorded(game, player, 'played')).deep.eq(events.map((c) => c.name));
    expect(recorded(game, player, 'replayed')).deep.eq([CardName.INVESTMENT_LOAN]);
  });

  it('a game that started without card history stays without it', () => {
    const [game, player] = testGame(2);
    const serialized = game.serialize();
    delete serialized.cardHistory;

    const restored = Game.deserialize(JSON.parse(JSON.stringify(serialized)));
    restored.getPlayerById(player.id).playCard(projectCard(CardName.SPONSORS));

    expect(restored.cardHistory).is.undefined;
  });
});
