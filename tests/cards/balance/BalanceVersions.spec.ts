import {expect} from 'chai';
import fs from 'fs';
import path from 'path';
import {CardName} from '../../../src/common/cards/CardName';
import {BALANCE_VERSIONS, latestBalanceVersion} from '../../../src/common/cards/BalanceVersions';
import {baseCardName, compareBalanceVersions, parseCardVersion, versionedCardName} from '../../../src/common/cards/CardVersion';
import {allVersionNames, CARD_VERSIONS, cardNameInBalance} from '../../../src/server/cards/balance/CardVersions';
import {describeBalance} from '../../../src/server/cards/balance/BalanceHistory';
import {Game} from '../../../src/server/Game';
import {GameCards} from '../../../src/server/GameCards';
import {DEFAULT_GAME_OPTIONS} from '../../../src/server/game/GameOptions';
import {newCard, newProjectCard} from '../../../src/server/createCard';
import {IProjectCard} from '../../../src/server/cards/IProjectCard';
import {testGame} from '../../TestGame';
import {addTestReleases, removeTestReleases} from '../../testing/balanceReleases';
import {toName} from '../../../src/common/utils/utils';

const NEW_ALGAE = versionedCardName(CardName.ALGAE, '2652');

function deck(balanceVersion: string | undefined, options = {}): Array<CardName> {
  return new GameCards({...DEFAULT_GAME_OPTIONS, ...options, balanceVersion}).getProjectCards().map(toName);
}

/**
 * Finds files that mention a card by its exact name, other than to define it, describe a tile, or look in `PlayedCards`.
 *
 * Comparing `card.name` to a card misses its other versions.
 */
function filesUsingExactName(name: CardName): Array<string> {
  const key = Object.entries(CardName).find(([_key, value]) => value === name)?.[0];
  return SOURCES
    .filter(({text}) => {
      const rest = text
        .replaceAll(`name: CardName.${key},`, '')
        .replaceAll(`.cardName(CardName.${key})`, '')
        .replaceAll(`name = CardName.${key},`, '')
        .replaceAll(new RegExp(`super\\(\\s*CardName\\.${key},`, 'g'), '')
        .replaceAll(new RegExp(`\\[TileType\\.\\w+\\]: CardName\\.${key},`, 'g'), '')
        .replaceAll(new RegExp(`baseCardName\\([\\w.]+\\) [!=]== CardName\\.${key}\\b`, 'g'), '')
        .replaceAll(new RegExp(`(tableau|playedCards)\\.(has|get)\\(CardName\\.${key}\\)`, 'g'), '');
      return new RegExp(`CardName\\.${key}\\b`).test(rest);
    })
    .map(({file}) => file);
}

// These hold card names, but not to compare them, or they compare base names.
const IGNORED_SOURCES = /Manifests?\.ts$|cards[\\/]balance|CardCorporationLogo\.vue$|ActiveCardsSortingOrder\.ts$|BuildBuildBuild\.ts$|Warmonger\.ts$|AmazonisEngineer\.ts$|MoonCards\.ts$|Spendable\.ts$|WildlifeSponsors\.ts$|StarVegas\.ts$|Eris\.ts$|SelectInitialCards\.vue$/;

const SOURCES = fs.readdirSync('src', {recursive: true, encoding: 'utf8'})
  .filter((file) => /\.(ts|vue)$/.test(file) && !IGNORED_SOURCES.test(file))
  .map((file) => ({file, text: fs.readFileSync(path.join('src', file), 'utf8')}));

describe('balance versions', () => {
  beforeEach(() => addTestReleases());
  afterEach(() => removeTestReleases());

  it('parses names', () => {
    expect(parseCardVersion(CardName.ALGAE)).deep.eq({baseName: CardName.ALGAE, version: 'original'});
    expect(parseCardVersion(NEW_ALGAE)).deep.eq({baseName: CardName.ALGAE, version: '2652'});
    expect(parseCardVersion(CardName.DEIMOS_DOWN_PROMO)).deep.eq({baseName: CardName.DEIMOS_DOWN_PROMO, version: 'original'});
  });

  it('versions of a card exist side by side', () => {
    for (let i = 0; i < 2; i++) {
      expect(newProjectCard(CardName.ALGAE)!.cost).eq(10);
      expect(newProjectCard(NEW_ALGAE)!.cost).eq(9);
    }
    const [original, changed] = [newCard(CardName.ALGAE), newCard(NEW_ALGAE)];
    expect(changed.name).eq('Algae:2652');
    expect(changed.metadata.cardNumber).eq('047 (2652)');
    expect(original.metadata.cardNumber).eq('047');
    expect(changed.behavior).deep.eq(original.behavior);
    expect(changed.requirements).deep.eq(original.requirements);
    expect(() => newCard(versionedCardName(CardName.ALGAE, '9901'))).to.throw(/no card Algae:9901/);
  });

  it('a deck has one version of each card, in the same order', () => {
    expect(deck('original')).deep.eq(deck(undefined));
    expect(deck('original')).includes(CardName.ALGAE).and.not.includes(NEW_ALGAE);
    expect(deck('2652')).deep.eq(deck('original').map((name) => name === CardName.ALGAE ? NEW_ALGAE : name));
  });

  it('banning or adding a card applies to whichever version is in play', () => {
    expect(deck('2652', {bannedCards: [CardName.ALGAE]}).map(baseCardName)).does.not.include(CardName.ALGAE);
    expect(deck('2652', {includedCards: [CardName.ALGAE]}).filter((name) => baseCardName(name) === CardName.ALGAE)).deep.eq([NEW_ALGAE]);
  });

  it('a saved game keeps its version', () => {
    for (const [balanceVersion, name, cost] of [['original', CardName.ALGAE, 10], ['2652', NEW_ALGAE, 9]] as const) {
      const [game, player] = testGame(2, {balanceVersion});
      player.cardsInHand = [newProjectCard(name)!];
      const restored = Game.deserialize(JSON.parse(JSON.stringify(game.serialize())));
      expect(restored.gameOptions.balanceVersion).eq(balanceVersion);
      const card = restored.getPlayerById(player.id).cardsInHand[0];
      expect(card.name).eq(name);
      expect(card.cost).eq(cost);
    }
  });

  it('a played card is found by its original name', () => {
    const [/* game */, player] = testGame(2, {balanceVersion: '2652'});
    const card = newProjectCard(NEW_ALGAE)!;
    player.playedCards.push(card);
    expect(player.tableau.has(CardName.ALGAE)).is.true;
    expect(player.tableau.get(NEW_ALGAE)).eq(card);
    expect(() => player.playedCards.push(newProjectCard(CardName.ALGAE)!)).to.throw(/already exists/);
    player.playedCards.remove(card);
    expect(player.tableau.has(CardName.ALGAE)).is.false;
  });

  it('every listed version exists', () => {
    removeTestReleases();
    for (const baseName of Object.keys(CARD_VERSIONS) as Array<CardName>) {
      for (const name of allVersionNames(baseName)) {
        expect(BALANCE_VERSIONS[parseCardVersion(name).version], `${name} is from an unknown release`).is.not.undefined;
        expect(newCard(name).name).eq(name);
      }
    }
  });

  it('orders releases', () => {
    const versions = ['2701', '2652.10', 'original', '2652.2', '2652', '2653'];
    expect(versions.toSorted(compareBalanceVersions)).deep.eq(['original', '2652', '2652.2', '2652.10', '2653', '2701']);
    expect(Object.keys(BALANCE_VERSIONS).toSorted(compareBalanceVersions).at(-1)).eq(latestBalanceVersion());
  });

  describe('choosing a version', () => {
    const releases = ['2653', '2653.1', '2701'];
    const balances = BALANCE_VERSIONS as Record<string, string>;

    beforeEach(() => {
      releases.forEach((version) => balances[version] = 'test');
      CARD_VERSIONS[CardName.ALGAE] = {
        general: {'2652': {cost: 9}, '2653.1': {cost: 8}},
        players: {2: {'2652.1': {cost: 7}, '2701': null}},
      };
    });

    afterEach(() => {
      releases.forEach((version) => delete balances[version]);
    });

    function names(players?: number) {
      return ['original', '2652', '2652.1', '2653', '2653.1', '2701'].map((version) => cardNameInBalance(CardName.ALGAE, version, players));
    }

    it('uses the newest change up to the release', () => {
      const general = ['Algae', 'Algae:2652', 'Algae:2652', 'Algae:2652', 'Algae:2653.1', 'Algae:2653.1'];
      expect(names()).deep.eq(general);
      expect(names(3)).deep.eq(general);
    });

    it('uses the version for the player count, until it is withdrawn', () => {
      expect(names(2)).deep.eq(['Algae', 'Algae:2652', 'Algae:2652.1-2p', 'Algae:2652.1-2p', 'Algae:2652.1-2p', 'Algae:2653.1']);
    });
  });

  it('a deck uses the versions for its player count', () => {
    const algae = (balancePlayers: number | undefined) =>
      deck('2652.1', {balancePlayers}).filter((name) => baseCardName(name) === CardName.ALGAE);
    expect(algae(2)).deep.eq(['Algae:2652.1-2p']);
    expect(algae(3)).deep.eq(['Algae:2652']);
    expect(algae(4)).deep.eq(['Algae:2652']);
    expect(algae(undefined)).deep.eq(['Algae:2652']);
    const card = newCard('Algae:2652.1-2p' as CardName);
    expect(card.metadata.cardNumber).eq('047 (2652.1-2p)');
    expect(parseCardVersion(card.name)).deep.eq({baseName: CardName.ALGAE, version: '2652.1', players: 2});
    expect([newCard(CardName.ALGAE), newCard(NEW_ALGAE), card].map((c) => (c as IProjectCard).cost)).deep.eq([10, 9, 8]);
  });

  // A failure here means a published card was edited, which changes games in progress. Add a new version instead.
  // For `original`, it may mean the original project fixed a card. Then update the record.
  for (const version of Object.keys(BALANCE_VERSIONS)) {
    it(`published balance ${version} has not changed`, () => {
      removeTestReleases();
      const published = JSON.parse(fs.readFileSync(`src/server/cards/balance/history/${version}.json`, 'utf8'));
      expect(describeBalance(version)).deep.eq(published);
    });
  }

  it('records a changed card from an expansion', () => {
    CARD_VERSIONS[CardName.MARTIAN_SURVEY] = {players: {2: {'2652.1': {cost: 8}}}};
    expect(describeBalance('2652')).does.not.have.property(CardName.MARTIAN_SURVEY);
    expect(describeBalance('2652.1')[CardName.MARTIAN_SURVEY].players?.[2].cost).eq(8);
  });

  it('a version that changes the behavior of a card that builds a tile must list its tiles', () => {
    CARD_VERSIONS[CardName.CAPITAL] = {general: {'2652': {behavior: {production: {megacredits: 6}}}}};
    try {
      expect(() => newCard(versionedCardName(CardName.CAPITAL, '2652'))).to.throw(/must also list tilesBuilt/);
    } finally {
      delete CARD_VERSIONS[CardName.CAPITAL];
    }
  });

  it('finds code that depends on the exact name of a card', () => {
    expect(filesUsingExactName(CardName.CUTTING_EDGE_TECHNOLOGY).map((file) => path.basename(file))).includes('discounts.ts');
    expect(filesUsingExactName(CardName.SOIL_ENRICHMENT)).is.not.empty;
    expect(filesUsingExactName(CardName.ALGAE)).is.empty;
  });

  // To version a card that fails this, first compare `baseCardName(card.name)` in those files.
  for (const name of Object.keys(CARD_VERSIONS) as Array<CardName>) {
    it(`no code depends on the exact name of ${name}`, () => {
      expect(filesUsingExactName(name)).is.empty;
    });
  }
});
