import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {GameModule} from '@/common/cards/GameModule';
import {ClientCard} from '@/common/cards/ClientCard';
import {baseCardName} from '@/common/cards/CardVersion';
import cardJson from '@/genfiles/cards.json';

const cards: Map<CardName, ClientCard> = new Map();
const cardArray: Array<ClientCard> = [];
/** The names of the original card and its rebalanced versions, by the name of the original. */
const cardVersions: Map<CardName, Array<CardName>> = new Map();

export function getCard(cardName: CardName): ClientCard | undefined {
  return cards.get(cardName);
}

export function getCardOrThrow(cardName: CardName): ClientCard {
  const card = getCard(cardName);
  if (card === undefined) {
    throw new Error(`card not found ${cardName}`);
  }
  return card;
}

/** The original card followed by its rebalanced versions, given the name of any of them. */
export function getCardVersions(cardName: CardName): ReadonlyArray<CardName> {
  return cardVersions.get(baseCardName(cardName)) ?? [];
}

/** Only has original cards. See `getCardVersions` for the others. */
export function getCards(filter: (card: ClientCard) => boolean): Array<ClientCard> {
  return cardArray.filter(filter);
}

export function byType(cardType: CardType): (card: ClientCard) => boolean {
  return (card) => card.type === cardType;
}

export function byModule(module: GameModule): (card: ClientCard) => boolean {
  return (card) => card.module === module;
}

function initialize() {
  cardJson.forEach((card) => {
    cards.set(card.name, card);
    // The lists of cards show the originals. Other versions are only looked up by name.
    const baseName = baseCardName(card.name);
    if (baseName === card.name) {
      cardArray.push(card);
      cardVersions.set(baseName, [card.name]);
    } else {
      cardVersions.get(baseName)?.push(card.name);
    }
  });
}

initialize();
