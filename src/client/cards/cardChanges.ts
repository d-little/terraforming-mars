import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {baseCardName} from '@/common/cards/CardVersion';
import {ClientCard} from '@/common/cards/ClientCard';
import {CardRequirementDescriptor, requirementType} from '@/common/cards/CardRequirementDescriptor';
import {RequirementType} from '@/common/cards/RequirementType';
import {getCard, getCardVersions} from '@/client/cards/ClientCardManifest';

/** One difference between a rebalanced card and the original. */
export type CardChange = {label: string, before: string, after: string};

const NONE = 'none';

/** What's different about this version of a card. Empty for an original card. */
export function getCardChanges(name: CardName): ReadonlyArray<CardChange> {
  const baseName = baseCardName(name);
  if (baseName === name) {
    return [];
  }
  const original = getCard(baseName);
  const card = getCard(name);
  return original === undefined || card === undefined ? [] : compareCards(original, card);
}

/** The rebalanced versions of a card that put the original values back, and so look the same as the original. */
export function getVersionsLikeOriginal(name: CardName): ReadonlyArray<CardName> {
  return getCardVersions(name).filter((version) => version !== baseCardName(version) && getCardChanges(version).length === 0);
}

export function compareCards(original: ClientCard, card: ClientCard): ReadonlyArray<CardChange> {
  const changes: Array<CardChange> = [];
  function compare(label: string, describe: (card: ClientCard) => string) {
    const [before, after] = [describe(original), describe(card)];
    if (before !== after) {
      changes.push({label, before, after});
    }
  }

  compare('Cost', (c) => String(c.cost ?? NONE));
  // The text of a prelude already says what it gains or costs.
  if (card.type === CardType.CORPORATION) {
    compare('Starting M€', (c) => String(c.startingMegaCredits ?? NONE));
  }
  compare('Card cost', (c) => String(c.cardCost ?? NONE));
  compare('Tags', (c) => c.tags.map(capitalize).join(', ') || NONE);
  compare('Requirement', (c) => (c.requirements ?? []).map(describeRequirement).join(', ') || NONE);
  compare('Points', describeVictoryPoints);

  // Leave out what both cards say.
  const [before, after] = [getTexts(original), getTexts(card)];
  const describeTexts = (texts: Array<string>, others: Array<string>) =>
    texts.filter((text) => !others.includes(text)).join(' ') || NONE;
  const textChange = {label: 'Text', before: describeTexts(before, after), after: describeTexts(after, before)};
  if (textChange.before !== textChange.after) {
    changes.push(textChange);
  }

  // The rest is drawn as icons, which can't be shown as text. Point it out unless the changed text already explains it.
  const icons = (c: ClientCard) => JSON.stringify(c.metadata.renderData);
  if (icons(original) !== icons(card) && !changes.some((change) => change.label === 'Text')) {
    changes.push({label: 'Icons', before: 'as on the original card', after: 'as shown'});
  }
  return changes;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function describeRequirement(requirement: CardRequirementDescriptor): string {
  const type = requirementType(requirement);
  const max = requirement.max ? 'max ' : '';
  const count = requirement.count ?? 1;
  switch (type) {
  case RequirementType.OXYGEN:
  case RequirementType.VENUS:
    return `${max}${count}% ${type}`;
  case RequirementType.TEMPERATURE:
    return `${max}${count}°C`;
  case RequirementType.TAG:
    return `${max}${count} ${requirement.tag} tag${count === 1 ? '' : 's'}`;
  case RequirementType.PRODUCTION:
    return `${max}${count} ${requirement.production} production`;
  case RequirementType.GENERATION:
    return `${max}generation ${count}`;
  case RequirementType.PARTY:
    return String(requirement.party);
  default:
    return `${max}${count} ${type}`;
  }
}

function describeVictoryPoints(card: ClientCard): string {
  const vps = card.victoryPoints;
  if (vps === undefined) {
    return NONE;
  }
  if (typeof vps !== 'object') {
    return String(vps);
  }
  const {each = 1, per = 1} = vps;
  const what = vps.resourcesHere !== undefined ? (card.resourceType ?? 'resource').toLowerCase() :
    vps.tag !== undefined ? `${vps.tag} tag` :
      vps.cities !== undefined ? 'city' :
        vps.oceans !== undefined ? 'ocean' :
          vps.colonies !== undefined ? 'colony' :
            vps.moon?.mine !== undefined ? 'mine tile' :
              vps.moon?.road !== undefined ? 'road tile' : 'item';
  const where = vps.nextToThis !== undefined ? ' next to this tile' : vps.all ? ' of any player' : '';
  return `${each} per ${per === 1 ? '' : per + ' '}${what}${where}`;
}

/** The texts on the card, including those of its effects and actions. */
function getTexts(card: ClientCard): Array<string> {
  const {description, renderData} = card.metadata;
  const texts: Array<string> = [];
  if (description !== undefined) {
    texts.push(typeof description === 'string' ? description : description.text);
  }
  function collect(node: unknown) {
    if (Array.isArray(node)) {
      node.forEach(collect);
    } else if (typeof node === 'string') {
      texts.push(node);
    } else if (typeof node === 'object' && node !== null) {
      const {rows, text} = node as {rows?: unknown, text?: unknown};
      if (typeof text === 'string') {
        texts.push(text);
      }
      collect(rows);
    }
  }
  collect(renderData);
  return texts;
}
