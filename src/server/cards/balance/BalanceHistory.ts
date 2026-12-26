import {CardManifest} from '../ModuleManifest';
import {ICard} from '../ICard';
import {isICorporationCard} from '../corporation/ICorporationCard';
import {BASE_CARD_MANIFEST, CORP_ERA_CARD_MANIFEST} from '../StandardCardManifests';
import {newCard} from '../../createCard';
import {BalanceVersion, parseCardVersion} from '../../../common/cards/CardVersion';
import {CardName} from '../../../common/cards/CardName';
import {CARD_VERSIONS, cardNameInBalance, getCardChanges} from './CardVersions';

/**
 * A plain record of the core cards in a balance version, and of any others it changes, kept in `history/`.
 *
 * It lets card statistics be read next to the values the cards had, even after a card's code is gone.
 */
export type PublishedCard = {
  version: BalanceVersion,
  type: string,
  cost: number | undefined,
  tags: ReadonlyArray<string>,
  requirements: unknown,
  victoryPoints: unknown,
  startingMegaCredits?: number,
  behavior: unknown,
  text: unknown,
  /** Everything that differs from the original card, including what the other properties leave out. */
  changes?: unknown,
  /** Versions of the card for a number of players, where there are any. */
  players?: Record<string, PublishedCard>,
};

export function describeBalance(balanceVersion: BalanceVersion): Record<string, PublishedCard> {
  const result: Record<string, PublishedCard> = {};
  const names: Array<CardName> = [BASE_CARD_MANIFEST, CORP_ERA_CARD_MANIFEST].flatMap((manifest) => [
    ...CardManifest.keys(manifest.projectCards),
    ...CardManifest.keys(manifest.corporationCards),
  ]);
  // Cards from expansions are only recorded once a release changes them.
  const changed = (Object.keys(CARD_VERSIONS) as Array<CardName>).filter((name) => {
    const playerCounts = [undefined, ...Object.keys(CARD_VERSIONS[name]?.players ?? {}).map(Number)];
    return !names.includes(name) && playerCounts.some((players) => cardNameInBalance(name, balanceVersion, players) !== name);
  });
  for (const name of [...names, ...changed].toSorted()) {
    result[name] = describeCard(newCard(cardNameInBalance(name, balanceVersion)));
    for (const players of Object.keys(CARD_VERSIONS[name]?.players ?? {}).map(Number)) {
      const playersName = cardNameInBalance(name, balanceVersion, players);
      if (parseCardVersion(playersName).players !== undefined) {
        (result[name].players ??= {})[players] = describeCard(newCard(playersName));
      }
    }
  }
  // Drops undefined values, as the stored file does.
  return JSON.parse(JSON.stringify(result));
}

function describeCard(card: ICard): PublishedCard {
  const {baseName, version, players} = parseCardVersion(card.name);
  return {
    version,
    type: card.type,
    cost: card.cost,
    tags: card.tags,
    requirements: card.requirements,
    victoryPoints: card.victoryPoints,
    startingMegaCredits: isICorporationCard(card) ? card.startingMegaCredits : undefined,
    behavior: card.behavior,
    text: card.metadata.description,
    changes: getCardChanges(baseName, version, players),
  };
}
